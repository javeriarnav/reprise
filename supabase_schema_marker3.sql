-- ============================================================================
-- REPRISE — Marker 3 Schema Additions
-- Run AFTER supabase_schema.sql AND supabase_schema_marker1.sql
-- ============================================================================

-- ─── Add columns to patients ──────────────────────────────────────────────────
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS routed_to TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS thank_you_sent BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS ai_check_result TEXT;

-- ─── Add columns to screenshots ───────────────────────────────────────────────
ALTER TABLE screenshots
  ADD COLUMN IF NOT EXISTS ai_check_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS ai_check_confidence FLOAT,
  ADD COLUMN IF NOT EXISTS ai_check_reason TEXT;

-- ─── Feedback responses table ─────────────────────────────────────────────────
-- Stores complaint form submissions from 1-2 star patients
CREATE TABLE IF NOT EXISTS feedback_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  form_url_token TEXT UNIQUE NOT NULL,
  form_opened_at TIMESTAMP,
  form_submitted_at TIMESTAMP,
  q1_what_went_wrong TEXT,
  q2_how_we_can_improve TEXT,
  q3_overall_sentiment TEXT,
  additional_comments TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── Weekly digest reports table ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS weekly_digest_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  total_feedback_responses INT DEFAULT 0,
  top_themes JSONB,
  summary_text TEXT,
  raw_responses_snapshot JSONB,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ─── Supabase Storage bucket: review-screenshots ──────────────────────────────
-- Create in Supabase Dashboard → Storage → New bucket
-- Name: review-screenshots
-- Public: NO (private — only accessible via signed URLs)
-- (Cannot create storage buckets via SQL — do this in the dashboard)

-- ─── RLS for new tables ────────────────────────────────────────────────────────

ALTER TABLE feedback_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_digest_reports ENABLE ROW LEVEL SECURITY;

-- Feedback responses: users can view responses from their clinic
CREATE POLICY "feedback_responses_select_clinic" ON feedback_responses
  FOR SELECT USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- Allow public insert (patient filling out the form — no auth)
-- We use a unique token for access control instead
CREATE POLICY "feedback_responses_insert_public" ON feedback_responses
  FOR INSERT WITH CHECK (true);

CREATE POLICY "feedback_responses_update_public" ON feedback_responses
  FOR UPDATE USING (true);

-- Weekly digest: users can view digests for their clinic
CREATE POLICY "weekly_digest_select_clinic" ON weekly_digest_reports
  FOR SELECT USING (
    clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- ─── Patients: write policies for the API routes ──────────────────────────────
-- Allow authenticated users to insert patients in their clinic's branches
CREATE POLICY "patients_insert_clinic" ON patients
  FOR INSERT WITH CHECK (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- Allow authenticated users to update patients in their clinic
CREATE POLICY "patients_update_clinic" ON patients
  FOR UPDATE USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- Screenshots: insert policy (for webhook — uses service role, bypass RLS)
CREATE POLICY "screenshots_insert_service" ON screenshots
  FOR INSERT WITH CHECK (true);

CREATE POLICY "screenshots_update_service" ON screenshots
  FOR UPDATE USING (true);

-- WhatsApp messages: insert policy (for webhook)
CREATE POLICY "whatsapp_messages_insert" ON whatsapp_messages
  FOR INSERT WITH CHECK (true);

-- ─── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_patients_whatsapp_status ON patients(whatsapp_status);
CREATE INDEX IF NOT EXISTS idx_patients_send_scheduled_at ON patients(send_scheduled_at)
  WHERE whatsapp_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_patients_review_status ON patients(review_status);
CREATE INDEX IF NOT EXISTS idx_feedback_token ON feedback_responses(form_url_token);
CREATE INDEX IF NOT EXISTS idx_screenshots_status ON screenshots(status);
CREATE INDEX IF NOT EXISTS idx_weekly_digest_clinic ON weekly_digest_reports(clinic_id, week_start);

-- ─── Done ────────────────────────────────────────────────────────────────────
-- Storage: go to Supabase → Storage and create 'review-screenshots' bucket (PRIVATE).
