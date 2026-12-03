-- ============================================================================
-- Migration 03: Prepaid Wallet Top-Up Requests, Admin Verification & Ledger
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Create Wallet Top-Up Requests Table
CREATE TABLE IF NOT EXISTS public.wallet_topup_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_shefaro_id VARCHAR(10),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  reference_id VARCHAR(30) NOT NULL UNIQUE, -- e.g. TOP202610091234
  payment_method TEXT NOT NULL DEFAULT 'upi_qr',
  upi_ref_number TEXT,                      -- Customer-submitted UTR / transaction ref
  status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_reviewed_at TIMESTAMPTZ,
  admin_notes TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_topup_requests_user ON public.wallet_topup_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_topup_requests_ref ON public.wallet_topup_requests(reference_id);
CREATE INDEX IF NOT EXISTS idx_topup_requests_status ON public.wallet_topup_requests(status);
CREATE INDEX IF NOT EXISTS idx_topup_requests_created ON public.wallet_topup_requests(created_at);

-- 2. Enhance Client Ledger with transaction_type and balance_after
ALTER TABLE public.client_ledger 
  ADD COLUMN IF NOT EXISTS balance_after NUMERIC(12, 2);

-- Update entry_type check constraint to support all transaction types
ALTER TABLE public.client_ledger 
  DROP CONSTRAINT IF EXISTS client_ledger_entry_type_check;

ALTER TABLE public.client_ledger 
  ADD CONSTRAINT client_ledger_entry_type_check 
  CHECK (entry_type IN ('shipment_charge', 'payment', 'wallet_topup', 'invoice_payment', 'credit_note', 'adjustment', 'refund'));

-- 3. Function to atomically approve a wallet top-up and record ledger credit
-- Prevents race conditions and duplicate crediting
CREATE OR REPLACE FUNCTION public.approve_wallet_topup(
  p_request_id UUID,
  p_admin_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_request RECORD;
  v_current_balance NUMERIC(12, 2) := 0;
  v_new_balance NUMERIC(12, 2);
  v_ledger_id UUID;
BEGIN
  -- Lock row for update to prevent concurrent duplicate approvals
  SELECT * INTO v_request 
  FROM public.wallet_topup_requests 
  WHERE id = p_request_id 
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Top-up request not found');
  END IF;

  IF v_request.status <> 'pending' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Top-up request is already ' || v_request.status);
  END IF;

  -- Calculate current balance from ledger
  SELECT COALESCE(
    SUM(CASE 
      WHEN entry_type IN ('payment', 'wallet_topup', 'credit_note', 'refund') THEN amount 
      ELSE -amount 
    END), 0
  ) INTO v_current_balance
  FROM public.client_ledger
  WHERE user_id = v_request.user_id;

  v_new_balance := v_current_balance + v_request.amount;

  -- 1. Insert into client_ledger
  INSERT INTO public.client_ledger (
    user_id,
    entry_type,
    amount,
    balance_after,
    description,
    reference_id,
    created_by,
    created_at
  ) VALUES (
    v_request.user_id,
    'wallet_topup',
    v_request.amount,
    v_new_balance,
    'Prepaid Wallet Top-up (Confirmed Receipt: ' || v_request.reference_id || ')',
    v_request.reference_id,
    p_admin_id,
    timezone('utc'::text, now())
  ) RETURNING id INTO v_ledger_id;

  -- 2. Mark request as approved
  UPDATE public.wallet_topup_requests
  SET 
    status = 'approved',
    admin_reviewed_by = p_admin_id,
    admin_reviewed_at = timezone('utc'::text, now()),
    admin_notes = p_notes,
    updated_at = timezone('utc'::text, now())
  WHERE id = p_request_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Wallet top-up approved successfully',
    'credited_amount', v_request.amount,
    'new_balance', v_new_balance,
    'ledger_id', v_ledger_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Function to reject a wallet top-up request
CREATE OR REPLACE FUNCTION public.reject_wallet_topup(
  p_request_id UUID,
  p_admin_id UUID,
  p_reason TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_request RECORD;
BEGIN
  IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Rejection reason is mandatory');
  END IF;

  SELECT * INTO v_request 
  FROM public.wallet_topup_requests 
  WHERE id = p_request_id 
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Top-up request not found');
  END IF;

  IF v_request.status <> 'pending' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Top-up request is already ' || v_request.status);
  END IF;

  UPDATE public.wallet_topup_requests
  SET 
    status = 'rejected',
    rejection_reason = TRIM(p_reason),
    admin_reviewed_by = p_admin_id,
    admin_reviewed_at = timezone('utc'::text, now()),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_request_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Wallet top-up rejected. Wallet balance unchanged.'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Row Level Security for wallet_topup_requests
ALTER TABLE public.wallet_topup_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own topup requests"
  ON public.wallet_topup_requests
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own topup requests"
  ON public.wallet_topup_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admins full access to topup requests"
  ON public.wallet_topup_requests
  FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access topup requests"
  ON public.wallet_topup_requests
  FOR ALL
  USING (auth.role() = 'service_role');
