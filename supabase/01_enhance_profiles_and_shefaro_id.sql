-- ============================================================================
-- Migration 01: Enhance Profiles and Enforce 10-Digit Unique SheFaro ID
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Ensure required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Modify public.profiles to enforce 10-digit SheFaro ID and billing mode
-- Increase column length to VARCHAR(10) to support exact 10-digit numeric ID
ALTER TABLE public.profiles 
  ALTER COLUMN shefaro_id TYPE VARCHAR(10);

-- Ensure billing_mode and deactivation fields exist
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS billing_mode TEXT NOT NULL DEFAULT 'prepaid' 
  CHECK (billing_mode IN ('prepaid', 'postpaid'));

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS is_deactivated BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;

-- 3. Function to securely generate a unique 10-digit numeric SheFaro ID
-- Guarantees exactly 10 digits (from 1000000000 to 9999999999)
CREATE OR REPLACE FUNCTION public.generate_unique_shefaro_id()
RETURNS VARCHAR(10) AS $$
DECLARE
  v_new_id VARCHAR(10);
  v_exists BOOLEAN;
  v_attempts INTEGER := 0;
BEGIN
  LOOP
    -- Generate random 10-digit numeric string
    v_new_id := (FLOOR(1000000000 + (RANDOM() * 9000000000)))::BIGINT::VARCHAR(10);
    
    -- Check uniqueness against profiles table
    SELECT EXISTS (
      SELECT 1 FROM public.profiles WHERE shefaro_id = v_new_id
    ) INTO v_exists;
    
    IF NOT v_exists THEN
      RETURN v_new_id;
    END IF;
    
    v_attempts := v_attempts + 1;
    IF v_attempts > 1000 THEN
      -- Fallback with timestamp guarantee
      RETURN LPAD((EXTRACT(EPOCH FROM now())::BIGINT % 9000000000 + 1000000000)::VARCHAR(10), 10, '1');
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- 4. Cleanly upgrade any existing legacy 6-digit IDs to 10 digits before adding constraints
UPDATE public.profiles
SET shefaro_id = '10' || shefaro_id || LPAD((MOD(EXTRACT(MICROSECONDS FROM now())::BIGINT, 100))::TEXT, 2, '0')
WHERE shefaro_id IS NOT NULL AND LENGTH(shefaro_id) = 6 AND shefaro_id ~ '^[0-9]+$';

-- 5. Format and Unique Constraints on shefaro_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_profiles_shefaro_id_10_digits'
  ) THEN
    ALTER TABLE public.profiles 
      ADD CONSTRAINT chk_profiles_shefaro_id_10_digits 
      CHECK (shefaro_id IS NULL OR shefaro_id ~ '^[0-9]{10}$');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_shefaro_id_unique'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_shefaro_id_unique UNIQUE (shefaro_id);
  END IF;
END $$;

-- 6. Trigger to assign unique 10-digit SheFaro ID upon KYC approval if not already assigned
CREATE OR REPLACE FUNCTION public.trg_assign_shefaro_id()
RETURNS TRIGGER AS $$
BEGIN
  -- If account becomes verified or approved and doesn't have a 10-digit SheFaro ID yet
  IF (NEW.is_approved = true OR NEW.account_status = 'verified' OR NEW.kyc_status = 'approved') 
     AND (NEW.shefaro_id IS NULL OR LENGTH(NEW.shefaro_id) < 10) THEN
    
    -- If existing valid numeric ID is present (e.g. 6 digits), pad with prefix '10' or generate fresh 10 digits
    IF NEW.shefaro_id IS NOT NULL AND NEW.shefaro_id ~ '^[0-9]+$' AND LENGTH(NEW.shefaro_id) = 6 THEN
      NEW.shefaro_id := '10' || NEW.shefaro_id || LPAD(FLOOR(RANDOM() * 100)::TEXT, 2, '0');
    ELSE
      NEW.shefaro_id := public.generate_unique_shefaro_id();
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_shefaro_id_assignment ON public.profiles;
CREATE TRIGGER trg_profiles_shefaro_id_assignment
  BEFORE INSERT OR UPDATE OF is_approved, account_status, kyc_status ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_assign_shefaro_id();

-- 6. Index for fast search by 10-digit SheFaro ID
CREATE INDEX IF NOT EXISTS idx_profiles_shefaro_id_10 ON public.profiles(shefaro_id);
