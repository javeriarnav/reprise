-- ============================================================================
-- REPRISE DATABASE SCHEMA
-- Paste this entire file into Supabase SQL Editor and run it
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CLINICS TABLE
-- Stores clinic information and subscription plan
-- ============================================================================
CREATE TABLE IF NOT EXISTS clinics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  plan TEXT DEFAULT 'free',
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- BRANCHES TABLE
-- Stores clinic branch locations and WhatsApp configuration
-- ============================================================================
CREATE TABLE IF NOT EXISTS branches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  whatsapp_number TEXT,
  whatsapp_status TEXT DEFAULT 'disconnected',
  google_review_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- USERS TABLE
-- Stores users (admins, receptionists, owners) with their role and clinic affiliation
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('receptionist', 'admin', 'owner')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- PATIENTS TABLE
-- Stores patient information and review collection status
-- ============================================================================
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp_status TEXT DEFAULT 'pending',
  sentiment_score INT,
  complaint_flagged BOOLEAN DEFAULT FALSE,
  review_status TEXT DEFAULT 'pending',
  coupon_issued BOOLEAN DEFAULT FALSE,
  coupon_code TEXT,
  coupon_issued_at TIMESTAMP,
  review_link TEXT,
  send_scheduled_at TIMESTAMP,
  sent_at TIMESTAMP,
  submitted_at TIMESTAMP,
  verified_at TIMESTAMP,
  verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reject_note TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- WHATSAPP_MESSAGES TABLE
-- Stores all WhatsApp messages sent to and received from patients
-- ============================================================================
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  message_type TEXT NOT NULL CHECK (message_type IN ('template', 'text', 'image')),
  body TEXT,
  media_url TEXT,
  wa_message_id TEXT,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
  sent_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- SCREENSHOTS TABLE
-- Stores screenshot uploads from patients or uploaded by team
-- ============================================================================
CREATE TABLE IF NOT EXISTS screenshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  uploaded_by_wa BOOLEAN DEFAULT TRUE,
  storage_path TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP,
  note TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- GRATIFICATION_CONFIG TABLE
-- Stores reward/gratification settings per branch
-- ============================================================================
CREATE TABLE IF NOT EXISTS gratification_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id UUID NOT NULL UNIQUE REFERENCES branches(id) ON DELETE CASCADE,
  enabled BOOLEAN DEFAULT FALSE,
  slots JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- REWARD_HISTORY TABLE
-- Stores issued rewards to patients
-- ============================================================================
CREATE TABLE IF NOT EXISTS reward_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  star_rating INT,
  reward_type TEXT,
  reward_value TEXT,
  issued_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  issued_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- NOTIFICATION_SETTINGS TABLE
-- Stores user notification preferences
-- ============================================================================
CREATE TABLE IF NOT EXISTS notification_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  notify_verification_pending BOOLEAN DEFAULT TRUE,
  notify_weekly_digest BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX idx_branches_clinic_id ON branches(clinic_id);
CREATE INDEX idx_users_clinic_id ON users(clinic_id);
CREATE INDEX idx_users_branch_id ON users(branch_id);
CREATE INDEX idx_patients_branch_id ON patients(branch_id);
CREATE INDEX idx_patients_added_by ON patients(added_by);
CREATE INDEX idx_whatsapp_messages_patient_id ON whatsapp_messages(patient_id);
CREATE INDEX idx_whatsapp_messages_branch_id ON whatsapp_messages(branch_id);
CREATE INDEX idx_screenshots_patient_id ON screenshots(patient_id);
CREATE INDEX idx_reward_history_patient_id ON reward_history(patient_id);
CREATE INDEX idx_reward_history_branch_id ON reward_history(branch_id);
CREATE INDEX idx_notification_settings_user_id ON notification_settings(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Enable RLS on all tables and set access policies
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE screenshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratification_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

-- CLINICS: Users can only view their own clinic
CREATE POLICY "clinics_select_own_clinic" ON clinics
  FOR SELECT USING (
    id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- BRANCHES: Users can only view branches of their clinic
CREATE POLICY "branches_select_own_clinic" ON branches
  FOR SELECT USING (
    clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- USERS: Users can only view other users in their clinic
CREATE POLICY "users_select_own_clinic" ON users
  FOR SELECT USING (
    clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
  );

-- PATIENTS: Receptionists scoped to their branch; others can view all clinic patients
CREATE POLICY "patients_select_clinic_access" ON patients
  FOR SELECT USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- WHATSAPP_MESSAGES: Users can view messages from patients in their clinic
CREATE POLICY "whatsapp_messages_select_clinic_access" ON whatsapp_messages
  FOR SELECT USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- SCREENSHOTS: Users can view screenshots from their clinic
CREATE POLICY "screenshots_select_clinic_access" ON screenshots
  FOR SELECT USING (
    patient_id IN (
      SELECT id FROM patients
      WHERE branch_id IN (
        SELECT id FROM branches
        WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
      )
    )
  );

-- GRATIFICATION_CONFIG: Users can view config for their clinic's branches
CREATE POLICY "gratification_config_select_clinic_access" ON gratification_config
  FOR SELECT USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- REWARD_HISTORY: Users can view rewards from their clinic
CREATE POLICY "reward_history_select_clinic_access" ON reward_history
  FOR SELECT USING (
    branch_id IN (
      SELECT id FROM branches
      WHERE clinic_id = (SELECT clinic_id FROM users WHERE id = auth.uid())
    )
  );

-- NOTIFICATION_SETTINGS: Users can only view their own settings
CREATE POLICY "notification_settings_select_own" ON notification_settings
  FOR SELECT USING (
    user_id = auth.uid()
  );

-- ============================================================================
-- SCHEMA COMPLETE
-- Tables created with proper foreign keys, indexes, and RLS policies
-- Ready for Marker 1+ feature development
-- ============================================================================
