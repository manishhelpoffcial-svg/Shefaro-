-- ============================================================================
-- Migration 04: Postpaid Invoices, Billing Periods, Partial Payments & Ledger
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Create Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(30) NOT NULL UNIQUE, -- e.g. INV-2026-W41-0082
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  billing_cycle TEXT NOT NULL DEFAULT 'weekly' CHECK (billing_cycle IN ('weekly', 'monthly', 'custom')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  subtotal_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  outstanding_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'due' 
    CHECK (status IN ('due', 'partially_paid', 'paid', 'payment_under_review', 'cancelled')),
  shipments_count INTEGER NOT NULL DEFAULT 0,
  pdf_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_invoices_user ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON public.invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_period ON public.invoices(period_start, period_end);

-- 2. Invoice Items / Shipments Mapping Table (Guarantees no shipment is billed twice)
CREATE TABLE IF NOT EXISTS public.invoice_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  shipment_id UUID NOT NULL REFERENCES public.client_shipments(id) ON DELETE CASCADE,
  reference_id VARCHAR(10),
  awb_number TEXT,
  freight_amount NUMERIC(10, 2) NOT NULL,
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unq_invoice_shipment UNIQUE (shipment_id) -- Prevents duplicate billing of any shipment
);

CREATE INDEX IF NOT EXISTS idx_invoice_shipments_invoice ON public.invoice_shipments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_shipments_shipment ON public.invoice_shipments(shipment_id);

-- 3. Invoice Payments Table (Supports multiple/partial payments per invoice)
CREATE TABLE IF NOT EXISTS public.invoice_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'upi_qr',
  transaction_ref TEXT NOT NULL, -- UTR or Bank ref
  status TEXT NOT NULL DEFAULT 'under_review' 
    CHECK (status IN ('under_review', 'confirmed', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice ON public.invoice_payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_user ON public.invoice_payments(user_id);

-- 4. Function to atomically confirm an invoice payment (Handles partial & full payments)
CREATE OR REPLACE FUNCTION public.confirm_invoice_payment(
  p_payment_id UUID,
  p_admin_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_payment RECORD;
  v_invoice RECORD;
  v_new_paid NUMERIC(12, 2);
  v_new_outstanding NUMERIC(12, 2);
  v_new_status TEXT;
  v_ledger_id UUID;
BEGIN
  SELECT * INTO v_payment 
  FROM public.invoice_payments 
  WHERE id = p_payment_id 
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment record not found');
  END IF;

  IF v_payment.status = 'confirmed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment has already been confirmed');
  END IF;

  SELECT * INTO v_invoice 
  FROM public.invoices 
  WHERE id = v_payment.invoice_id 
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Associated invoice not found');
  END IF;

  v_new_paid := v_invoice.paid_amount + v_payment.amount;
  v_new_outstanding := GREATEST(0, v_invoice.total_amount - v_new_paid);

  IF v_new_outstanding = 0 THEN
    v_new_status := 'paid';
  ELSE
    v_new_status := 'partially_paid';
  END IF;

  -- 1. Mark payment as confirmed
  UPDATE public.invoice_payments
  SET 
    status = 'confirmed',
    reviewed_by = p_admin_id,
    reviewed_at = timezone('utc'::text, now()),
    notes = p_notes
  WHERE id = p_payment_id;

  -- 2. Update invoice amounts and status
  UPDATE public.invoices
  SET 
    paid_amount = v_new_paid,
    outstanding_amount = v_new_outstanding,
    status = v_new_status,
    updated_at = timezone('utc'::text, now())
  WHERE id = v_invoice.id;

  -- 3. Record credit in client ledger
  INSERT INTO public.client_ledger (
    user_id,
    entry_type,
    amount,
    description,
    reference_id,
    created_by,
    created_at
  ) VALUES (
    v_invoice.user_id,
    'invoice_payment',
    v_payment.amount,
    'Confirmed Payment for Invoice ' || v_invoice.invoice_number || ' (Ref: ' || v_payment.transaction_ref || ')',
    v_payment.transaction_ref,
    p_admin_id,
    timezone('utc'::text, now())
  ) RETURNING id INTO v_ledger_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Invoice payment confirmed successfully',
    'invoice_number', v_invoice.invoice_number,
    'paid_amount', v_new_paid,
    'outstanding_amount', v_new_outstanding,
    'status', v_new_status,
    'ledger_id', v_ledger_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Row Level Security for Invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invoices"
  ON public.invoices FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to invoices"
  ON public.invoices FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to invoices"
  ON public.invoices FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Users can view own invoice shipments"
  ON public.invoice_shipments FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid()));

CREATE POLICY "Admins full access to invoice shipments"
  ON public.invoice_shipments FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to invoice shipments"
  ON public.invoice_shipments FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Users can view and submit own invoice payments"
  ON public.invoice_payments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own invoice payments"
  ON public.invoice_payments FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'under_review');

CREATE POLICY "Admins full access to invoice payments"
  ON public.invoice_payments FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to invoice payments"
  ON public.invoice_payments FOR ALL
  USING (auth.role() = 'service_role');
