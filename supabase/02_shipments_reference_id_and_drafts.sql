-- ============================================================================
-- Migration 02: Shipments Reference ID (SH + 8 Digits) and Pending Drafts
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Function to generate unique shipment reference ID (SH + exactly 8 digits)
CREATE OR REPLACE FUNCTION public.generate_shipment_reference_id()
RETURNS VARCHAR(10) AS $$
DECLARE
  v_new_ref VARCHAR(10);
  v_exists BOOLEAN;
  v_attempts INTEGER := 0;
BEGIN
  LOOP
    -- SH + 8 digits (from 10000000 to 99999999)
    v_new_ref := 'SH' || (FLOOR(10000000 + (RANDOM() * 90000000)))::BIGINT::VARCHAR(8);
    
    -- Check uniqueness across shipments table
    SELECT EXISTS (
      SELECT 1 FROM public.client_shipments WHERE reference_id = v_new_ref
    ) INTO v_exists;
    
    IF NOT v_exists THEN
      RETURN v_new_ref;
    END IF;
    
    v_attempts := v_attempts + 1;
    IF v_attempts > 1000 THEN
      RETURN 'SH' || LPAD((EXTRACT(EPOCH FROM now())::BIGINT % 90000000 + 10000000)::VARCHAR(8), 8, '0');
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- 2. Enhance public.client_shipments table to support Reference IDs, Pickup Address types, and Drafts
ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS reference_id VARCHAR(10);

-- Enforce Reference ID format: SH + exactly 8 numeric digits
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_shipments_reference_id_format'
  ) THEN
    ALTER TABLE public.client_shipments 
      ADD CONSTRAINT chk_shipments_reference_id_format 
      CHECK (reference_id IS NULL OR reference_id ~ '^SH[0-9]{8}$');
  END IF;
END $$;

-- Enforce Reference ID uniqueness
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_shipments_reference_id_unique'
  ) THEN
    ALTER TABLE public.client_shipments 
      ADD CONSTRAINT chk_shipments_reference_id_unique 
      UNIQUE (reference_id);
  END IF;
END $$;

-- Allow awb_number to be NULL for pending drafts (AWB is only generated after courier booking)
ALTER TABLE public.client_shipments 
  ALTER COLUMN awb_number DROP NOT NULL;

-- Add Pickup Option and Address details
ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_type TEXT DEFAULT 'saved' CHECK (pickup_type IN ('saved', 'manual'));

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_name TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_phone TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_address TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_pincode TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS pickup_state TEXT;

-- Add Receiver details
ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS receiver_name TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS receiver_phone TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS receiver_address TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS receiver_pincode TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS receiver_state TEXT;

-- Add Package / Parcel Dimensions & Product details
ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS length_cm NUMERIC(6, 2) DEFAULT 10;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS width_cm NUMERIC(6, 2) DEFAULT 10;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC(6, 2) DEFAULT 10;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS product_name TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS product_quantity INTEGER DEFAULT 1;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS unit_price NUMERIC(10, 2) DEFAULT 0;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS order_id TEXT;

ALTER TABLE public.client_shipments 
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- Update status check constraint to include 'pending_draft' and 'booked'
ALTER TABLE public.client_shipments 
  DROP CONSTRAINT IF EXISTS client_shipments_status_check;

ALTER TABLE public.client_shipments 
  ADD CONSTRAINT client_shipments_status_check 
  CHECK (status IN ('pending_draft', 'booked', 'manifested', 'in_transit', 'out_for_delivery', 'delivered', 'rto', 'cancelled'));

-- 3. Automatic trigger to generate Reference ID on new shipment draft insert if missing
CREATE OR REPLACE FUNCTION public.trg_assign_shipment_ref()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.reference_id IS NULL OR NEW.reference_id = '' THEN
    NEW.reference_id := public.generate_shipment_reference_id();
  END IF;
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_shipments_reference_id_assignment ON public.client_shipments;
CREATE TRIGGER trg_shipments_reference_id_assignment
  BEFORE INSERT ON public.client_shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_assign_shipment_ref();

-- 4. Standalone public.shipment_drafts table for draft persistence
CREATE TABLE IF NOT EXISTS public.shipment_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reference_id VARCHAR(10) NOT NULL UNIQUE CHECK (reference_id ~ '^SH[0-9]{8}$'),
  consignee_name TEXT,
  consignee_phone TEXT,
  delivery_address TEXT,
  destination_city TEXT,
  destination_pincode TEXT,
  carrier TEXT DEFAULT 'Delhivery',
  weight_kg NUMERIC(6, 2) DEFAULT 0.5,
  length_cm NUMERIC(6, 2) DEFAULT 10,
  width_cm NUMERIC(6, 2) DEFAULT 10,
  height_cm NUMERIC(6, 2) DEFAULT 10,
  shipment_amount NUMERIC(10, 2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_draft' CHECK (status IN ('pending_draft', 'booked', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.shipment_drafts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'shipment_drafts' AND policyname = 'Users can manage own drafts'
  ) THEN
    CREATE POLICY "Users can manage own drafts" ON public.shipment_drafts FOR ALL USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'shipment_drafts' AND policyname = 'Admins full access to drafts'
  ) THEN
    CREATE POLICY "Admins full access to drafts" ON public.shipment_drafts FOR ALL USING (public.is_admin());
  END IF;
END $$;

-- 5. Indexes for fast filtering & search
CREATE INDEX IF NOT EXISTS idx_client_shipments_ref_id ON public.client_shipments(reference_id);
CREATE INDEX IF NOT EXISTS idx_client_shipments_status ON public.client_shipments(status);
CREATE INDEX IF NOT EXISTS idx_client_shipments_awb ON public.client_shipments(awb_number);
CREATE INDEX IF NOT EXISTS idx_client_shipments_order_id ON public.client_shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipment_drafts_user ON public.shipment_drafts(user_id);
CREATE INDEX IF NOT EXISTS idx_shipment_drafts_ref ON public.shipment_drafts(reference_id);
