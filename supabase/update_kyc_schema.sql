-- ============================================================================
-- SheFaro Account Creation & KYC Verification Migration Script
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

-- 1. Relax or update constraints on account_status
-- Allows: 'unverified', 'pending', 'verified', 'approved', 'rejected'
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_account_status_check;

ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_account_status_check 
  CHECK (account_status IN ('unverified', 'pending', 'verified', 'approved', 'rejected'));

-- 2. Relax or update constraints on verification_status
-- Allows: 'unverified', 'pending', 'approved', 'verified', 'rejected'
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_verification_status_check;

ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_verification_status_check 
  CHECK (verification_status IN ('unverified', 'pending', 'approved', 'verified', 'rejected'));

-- 3. Relax or update constraints on kyc_status
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_kyc_status_check;

ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_kyc_status_check 
  CHECK (kyc_status IN ('unverified', 'pending', 'approved', 'rejected'));

-- 4. Allow document fields to be NULL during initial 4-field sign up
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_document_type_check;

ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_document_type_check 
  CHECK (document_type IS NULL OR document_type = '' OR document_type IN ('aadhaar', 'pan'));

-- 5. Ensure all necessary columns exist on public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS shefaro_id VARCHAR(6);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'unverified';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_rejection_reason TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS document_type TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS document_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS document_number TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS document_front_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS document_back_url TEXT;

-- 6. Set defaults to 'unverified' for new signups
ALTER TABLE public.profiles ALTER COLUMN account_status SET DEFAULT 'unverified';
ALTER TABLE public.profiles ALTER COLUMN verification_status SET DEFAULT 'unverified';
ALTER TABLE public.profiles ALTER COLUMN is_approved SET DEFAULT false;

-- 7. Ensure fast indexing for lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON public.profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_profiles_shefaro_id ON public.profiles(shefaro_id);
