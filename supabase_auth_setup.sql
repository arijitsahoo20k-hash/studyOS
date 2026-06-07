-- ============================================================
-- StudyOS — Supabase Auth & Google OAuth Setup Guide
-- ============================================================

-- STEP 1: Enable Email Auth (already enabled by default)
-- Supabase Dashboard → Authentication → Providers → Email → Enable

-- STEP 2: Enable Google OAuth
-- Supabase Dashboard → Authentication → Providers → Google → Enable
-- Add your Google Client ID and Secret
-- (Get from: https://console.cloud.google.com → Credentials → OAuth 2.0)

-- Authorized redirect URIs to add in Google Console:
-- https://your-project-id.supabase.co/auth/v1/callback

-- STEP 3: Configure email templates (optional but recommended)
-- Supabase Dashboard → Authentication → Email Templates
-- Customize the confirmation and password reset emails

-- STEP 4: Set Site URL
-- Supabase Dashboard → Authentication → URL Configuration
-- Site URL: https://your-studyos-domain.com
-- Redirect URLs: https://your-studyos-domain.com/dashboard

-- ============================================================
-- Useful Auth queries for debugging
-- ============================================================

-- View all users
SELECT id, email, created_at, last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;

-- View users with profiles
SELECT u.id, u.email, p.full_name, p.onboarded, p.created_at
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
ORDER BY u.created_at DESC;

-- Check RLS is working (run as authenticated user)
SELECT * FROM profiles WHERE id = auth.uid();
