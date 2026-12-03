-- ============================================================================
-- SheFaro Logistics: Admin Account Creation SQL Script
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

-- 1. Ensure required extensions exist
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Configuration: Customize your admin email, password, and name here
DO $$
DECLARE
  v_admin_email TEXT := 'admin@shefaro.in';       -- Change to your desired admin email
  v_admin_password TEXT := 'SecureAdminPass#2026'; -- Change to your desired secure password
  v_admin_name TEXT := 'SheFaro System Admin';    -- Admin Full Name
  v_admin_mobile TEXT := '9475220019';            -- Admin Contact Number
  v_user_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  -- Generate bcrypt hash for the password
  v_encrypted_pw := crypt(v_admin_password, gen_salt('bf', 10));

  -- Check if user already exists in auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = lower(v_admin_email);

  IF v_user_id IS NULL THEN
    -- Generate fresh UUID
    v_user_id := gen_random_uuid();

    -- Create user in Supabase auth.users
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      role,
      aud,
      confirmation_token
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      lower(v_admin_email),
      v_encrypted_pw,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      json_build_object(
        'full_name', v_admin_name,
        'role', 'admin',
        'kyc_status', 'approved',
        'must_change_password', false,
        'shefaro_id', '000001'
      )::jsonb,
      now(),
      now(),
      'authenticated',
      'authenticated',
      ''
    );

    RAISE NOTICE 'Created new auth user with ID: %', v_user_id;
  ELSE
    -- User exists, update password and role metadata
    UPDATE auth.users
    SET 
      encrypted_password = v_encrypted_pw,
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      raw_user_meta_data = raw_user_meta_data || json_build_object(
        'role', 'admin',
        'kyc_status', 'approved',
        'must_change_password', false
      )::jsonb,
      updated_at = now()
    WHERE id = v_user_id;

    RAISE NOTICE 'Updated existing auth user with ID: %', v_user_id;
  END IF;

  -- Upsert into public.profiles with role = 'admin' and approved status
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    mobile_number,
    business_name,
    warehouse_address,
    address,
    pincode,
    document_type,
    document_name,
    document_number,
    role,
    account_status,
    verification_status,
    is_approved,
    shefaro_id,
    kyc_status,
    must_change_password,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_admin_name,
    lower(v_admin_email),
    v_admin_mobile,
    'SheFaro Logistics HQ',
    'Ranaghat-II, Nadia, West Bengal 741501',
    'Duttapulia',
    '741501',
    'pan',
    'Admin PAN Card',
    'AAACS1234F',
    'admin',
    'approved',
    'verified',
    true,
    '000001',
    'approved',
    false,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    account_status = 'approved',
    verification_status = 'verified',
    is_approved = true,
    kyc_status = 'approved',
    must_change_password = false,
    updated_at = now();

  RAISE NOTICE 'Admin profile verified and active for: %', v_admin_email;
END $$;
