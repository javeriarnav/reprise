-- ============================================================================
-- REPRISE — Marker 1 Schema Additions
-- Run this in Supabase SQL Editor AFTER the base schema (supabase_schema.sql)
-- ============================================================================

-- ─── Add new columns to existing tables ──────────────────────────────────────

-- clinics: onboarding status + multi-branch flag
ALTER TABLE clinics
  ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS multi_branch BOOLEAN DEFAULT FALSE;

-- branches: WATI credentials + message templates
ALTER TABLE branches
  ADD COLUMN IF NOT EXISTS wati_api_endpoint TEXT,
  ADD COLUMN IF NOT EXISTS wati_access_token TEXT,
  ADD COLUMN IF NOT EXISTS message_templates JSONB DEFAULT '{}'::jsonb;

-- ─── Storage bucket for clinic assets (logos) ────────────────────────────────
-- Run this in Supabase Dashboard → Storage → New bucket
-- Name: clinic-assets
-- Public: YES (logos need to be publicly readable)
-- (Cannot create buckets via SQL — do this in the Supabase dashboard)

-- ─── INSERT / UPDATE RLS policies needed for onboarding ──────────────────────
-- (The base schema only has SELECT policies. These add write access.)

-- CLINICS: owner can insert their own clinic
CREATE POLICY "clinics_insert_own" ON clinics
  FOR INSERT WITH CHECK (true);

-- CLINICS: owner can update their own clinic
CREATE POLICY "clinics_update_own" ON clinics
  FOR UPDATE USING (
    id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- BRANCHES: owner/admin can insert branches for their clinic
CREATE POLICY "branches_insert_own_clinic" ON branches
  FOR INSERT WITH CHECK (
    clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- BRANCHES: owner/admin can update branches for their clinic
CREATE POLICY "branches_update_own_clinic" ON branches
  FOR UPDATE USING (
    clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- USERS: allow user to insert their own record during onboarding
CREATE POLICY "users_insert_own" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

-- USERS: allow user to update their own record
CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (id = auth.uid());

-- ─── Index: fast lookup of branches by clinic ────────────────────────────────
-- Already exists from base schema, but just in case:
CREATE INDEX IF NOT EXISTS idx_branches_clinic_id_v2 ON branches(clinic_id)
  WHERE is_active = TRUE;

-- ─── Done ────────────────────────────────────────────────────────────────────
-- After running this, go to Supabase → Storage and create the 'clinic-assets' bucket (public).
