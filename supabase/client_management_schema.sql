-- ============================================================================
-- SheFaro Client Management, Billing Ledger & Single-Use Login Tokens
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

-- 1. Ensure pgcrypto extension is available for token generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Enhance public.profiles table with Client Management fields
-- Reuses existing columns: id, full_name, email, mobile_number, business_name,
-- warehouse_address, address, landmark, pincode, document_type, document_name,
-- document_number, role, account_status, verification_status, is_approved, shefaro_id,
-- kyc_status, kyc_rejection_reason, created_at, updated_at.

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS billing_mode TEXT NOT NULL DEFAULT 'prepaid' 
  CHECK (billing_mode IN ('prepaid', 'postpaid'));

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS is_deactivated BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;

-- 3. One-Time Login Tokens Table (Single-Use, Time-Limited, Password-Free)
CREATE TABLE IF NOT EXISTS public.client_login_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  is_used BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_client_login_tokens_hash ON public.client_login_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_client_login_tokens_user ON public.client_login_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_client_login_tokens_expiry ON public.client_login_tokens(expires_at);

-- 4. Client Ledger & Transactions Table (Prepaid/Postpaid Balance Tracking)
CREATE TABLE IF NOT EXISTS public.client_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('shipment_charge', 'payment', 'credit_note', 'adjustment', 'refund')),
  amount NUMERIC(12, 2) NOT NULL, -- Positive values
  description TEXT NOT NULL,
  reference_id TEXT, -- e.g., AWB number or Payment Transaction ID
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_client_ledger_user ON public.client_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_client_ledger_date ON public.client_ledger(created_at);

-- 5. Client Shipments Table for Activity & Analytics (7, 30, 60, 90 days)
CREATE TABLE IF NOT EXISTS public.client_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  awb_number TEXT NOT NULL UNIQUE,
  carrier TEXT NOT NULL,
  pickup_city TEXT,
  delivery_city TEXT,
  weight_kg NUMERIC(6, 2) NOT NULL DEFAULT 0.5,
  shipment_amount NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'manifested' CHECK (status IN ('manifested', 'in_transit', 'out_for_delivery', 'delivered', 'rto', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  delivered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_client_shipments_user ON public.client_shipments(user_id);
CREATE INDEX IF NOT EXISTS idx_client_shipments_date ON public.client_shipments(created_at);

-- 6. Row Level Security (RLS) Policies
ALTER TABLE public.client_login_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_shipments ENABLE ROW LEVEL SECURITY;

-- Helper check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_approved = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin access policies
CREATE POLICY "Admins full access to tokens"
  ON public.client_login_tokens
  FOR ALL
  USING (public.is_admin());

CREATE POLICY "Admins full access to ledger"
  ON public.client_ledger
  FOR ALL
  USING (public.is_admin());

CREATE POLICY "Clients can view own ledger"
  ON public.client_ledger
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to shipments"
  ON public.client_shipments
  FOR ALL
  USING (public.is_admin());

CREATE POLICY "Clients can view own shipments"
  ON public.client_shipments
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role full access bypass for server-side endpoints
CREATE POLICY "Service role full access tokens"
  ON public.client_login_tokens
  FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access ledger"
  ON public.client_ledger
  FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access shipments"
  ON public.client_shipments
  FOR ALL
  USING (auth.role() = 'service_role');
