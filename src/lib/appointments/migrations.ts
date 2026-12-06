/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Database Migration & Schema Provisioning
 */

import { query } from './db'

export const APPOINTMENT_SCHEMA_SQL = `
-- 1. Appointment Types
CREATE TABLE IF NOT EXISTS appointment_types (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name_en VARCHAR(150) NOT NULL,
  name_ur VARCHAR(150) NOT NULL,
  default_duration_minutes INT NOT NULL DEFAULT 15,
  booking_mode VARCHAR(30) NOT NULL DEFAULT 'request_to_confirm' CHECK (booking_mode IN ('request_to_confirm', 'instant_confirm')),
  advance_horizon_days INT NOT NULL DEFAULT 14,
  min_notice_hours INT NOT NULL DEFAULT 4,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Clinic Sessions (Rosters & Schedule Windows)
CREATE TABLE IF NOT EXISTS clinic_sessions (
  id SERIAL PRIMARY KEY,
  session_code VARCHAR(60) UNIQUE NOT NULL,
  doctor_id INT,
  doctor_name_snapshot VARCHAR(200) NOT NULL,
  department_id INT,
  department_name_snapshot VARCHAR(200) NOT NULL,
  facility_id INT,
  facility_name_snapshot VARCHAR(200) NOT NULL,
  appointment_type_id INT REFERENCES appointment_types(id) ON DELETE RESTRICT,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_duration_minutes INT NOT NULL DEFAULT 15,
  capacity_per_slot INT NOT NULL DEFAULT 1 CHECK (capacity_per_slot >= 1),
  booking_mode VARCHAR(30) NOT NULL DEFAULT 'request_to_confirm' CHECK (booking_mode IN ('request_to_confirm', 'instant_confirm')),
  status VARCHAR(30) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'delayed', 'in_progress', 'closed', 'cancelled')),
  status_reason TEXT,
  delay_minutes INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  approval_status VARCHAR(40) NOT NULL DEFAULT 'PENDING CLIENT APPROVAL',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clinic_sessions_active ON clinic_sessions(is_active, day_of_week);
CREATE INDEX IF NOT EXISTS idx_clinic_sessions_doctor ON clinic_sessions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_clinic_sessions_department ON clinic_sessions(department_id);

-- 3. Session Exceptions (Doctor Leave, Holidays, Emergency Closures)
CREATE TABLE IF NOT EXISTS session_exceptions (
  id SERIAL PRIMARY KEY,
  session_id INT REFERENCES clinic_sessions(id) ON DELETE CASCADE,
  exception_date DATE NOT NULL,
  exception_type VARCHAR(40) NOT NULL CHECK (exception_type IN ('doctor_leave', 'public_holiday', 'facility_closure', 'delayed_start', 'capacity_override', 'cancelled')),
  override_start_time TIME,
  override_end_time TIME,
  override_capacity INT,
  reason TEXT NOT NULL,
  created_by VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_session_exceptions_date ON session_exceptions(session_id, exception_date);

-- 4. Appointment Slots (Discrete Authoritative Inventory)
CREATE TABLE IF NOT EXISTS appointment_slots (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES clinic_sessions(id) ON DELETE CASCADE,
  slot_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  capacity INT NOT NULL DEFAULT 1 CHECK (capacity >= 1),
  booked_count INT NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity),
  status VARCHAR(30) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked', 'blocked', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_session_slot UNIQUE (session_id, slot_date, start_time)
);

CREATE INDEX IF NOT EXISTS idx_appointment_slots_query ON appointment_slots(slot_date, status, session_id);
CREATE INDEX IF NOT EXISTS idx_appointment_slots_capacity ON appointment_slots(id, booked_count, capacity);

-- 5. Appointments (Patient Booking Records)
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_reference VARCHAR(20) UNIQUE NOT NULL,
  slot_id INT REFERENCES appointment_slots(id) ON DELETE RESTRICT,
  session_id INT NOT NULL REFERENCES clinic_sessions(id) ON DELETE RESTRICT,
  doctor_id INT,
  department_id INT,
  facility_id INT,
  doctor_name_snapshot VARCHAR(200) NOT NULL,
  department_name_snapshot VARCHAR(200) NOT NULL,
  facility_name_snapshot VARCHAR(200) NOT NULL,
  appointment_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  booking_mode VARCHAR(30) NOT NULL CHECK (booking_mode IN ('request_to_confirm', 'instant_confirm')),
  status VARCHAR(40) NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN (
    'pending_confirmation',
    'confirmed',
    'checked_in',
    'in_consultation',
    'completed',
    'cancelled_by_patient',
    'cancelled_by_staff',
    'cancelled_by_clinic',
    'rescheduled',
    'rejected',
    'no_show'
  )),
  patient_name VARCHAR(150) NOT NULL,
  patient_phone_e164 VARCHAR(20) NOT NULL,
  patient_email VARCHAR(150),
  preferred_locale VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'ur')),
  preferred_channel VARCHAR(20) NOT NULL DEFAULT 'sms' CHECK (preferred_channel IN ('sms', 'whatsapp', 'phone', 'email')),
  is_minor BOOLEAN NOT NULL DEFAULT false,
  guardian_name VARCHAR(150),
  booking_source VARCHAR(30) NOT NULL DEFAULT 'online_guest' CHECK (booking_source IN ('online_guest', 'reception_phone', 'reception_walkin', 'staff_portal')),
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  management_token_hash VARCHAR(64) NOT NULL,
  management_token_expires_at TIMESTAMPTZ NOT NULL,
  cancellation_reason TEXT,
  operational_notes TEXT,
  rescheduled_from_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  rescheduled_to_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  consent_given_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_lookup ON appointments(public_reference);
CREATE INDEX IF NOT EXISTS idx_appointments_token ON appointments(management_token_hash);
CREATE INDEX IF NOT EXISTS idx_appointments_roster ON appointments(appointment_date, session_id, status);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_phone ON appointments(patient_phone_e164, appointment_date);

-- 6. Appointment Events (Append-Only Audit Log)
CREATE TABLE IF NOT EXISTS appointment_events (
  id BIGSERIAL PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  actor_type VARCHAR(30) NOT NULL CHECK (actor_type IN ('patient', 'staff', 'system')),
  actor_id VARCHAR(100) NOT NULL,
  action VARCHAR(50) NOT NULL,
  previous_status VARCHAR(40),
  new_status VARCHAR(40) NOT NULL,
  reason_code VARCHAR(50),
  reason_text TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointment_events_log ON appointment_events(appointment_id, created_at);

-- 7. Notification Outbox (Transactional Messaging Queue)
CREATE TABLE IF NOT EXISTS notification_outbox (
  id BIGSERIAL PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('sms', 'whatsapp', 'email', 'manual_callback')),
  recipient VARCHAR(150) NOT NULL,
  template_name VARCHAR(50) NOT NULL,
  locale VARCHAR(5) NOT NULL DEFAULT 'en',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(30) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sending', 'sent', 'delivered', 'failed', 'manual_followup_needed')),
  attempts INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  idempotency_key VARCHAR(100) UNIQUE NOT NULL,
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outbox_queue ON notification_outbox(status, next_retry_at) WHERE status IN ('queued', 'failed');

-- 8. Persistent Shared Rate Limiting (Multi-Instance & Edge Safe)
CREATE TABLE IF NOT EXISTS booking_rate_limits (
  key VARCHAR(120) PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  request_count INT NOT NULL DEFAULT 1,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_expiry ON booking_rate_limits(expires_at);

-- 9. Dynamic Schedule Management Extensions
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS parent_session_id INT REFERENCES clinic_sessions(id) ON DELETE SET NULL;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS revision_number INT NOT NULL DEFAULT 1;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS room_number VARCHAR(50) DEFAULT 'Room 101';
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS effective_from DATE NOT NULL DEFAULT CURRENT_DATE;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS effective_to DATE;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS iana_timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Karachi';
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS buffer_minutes INT NOT NULL DEFAULT 0;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS booking_lead_time_hours INT NOT NULL DEFAULT 2;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS booking_horizon_days INT NOT NULL DEFAULT 14;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS schedule_status VARCHAR(30) NOT NULL DEFAULT 'approved';
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS change_reason TEXT;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS approved_by VARCHAR(100);
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;
ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS is_booking_enabled BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_clinic_sessions_revision ON clinic_sessions(session_code, revision_number);
CREATE INDEX IF NOT EXISTS idx_clinic_sessions_booking_enabled ON clinic_sessions(doctor_id, is_booking_enabled);
CREATE INDEX IF NOT EXISTS idx_clinic_sessions_effective ON clinic_sessions(effective_from, effective_to);

ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS exception_code VARCHAR(60);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS doctor_id INT;
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS doctor_name_snapshot VARCHAR(200);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS room_number VARCHAR(50);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS substitute_doctor_id INT;
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS substitute_doctor_name VARCHAR(200);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS policy_authorization_ref VARCHAR(100);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS approval_status VARCHAR(40) NOT NULL DEFAULT 'APPROVED';
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS approved_by VARCHAR(100);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS disruption_type VARCHAR(40);
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS affected_appointment_count INT NOT NULL DEFAULT 0;
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS resolution_status VARCHAR(40) NOT NULL DEFAULT 'pending';
ALTER TABLE session_exceptions ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

ALTER TABLE session_exceptions DROP CONSTRAINT IF EXISTS session_exceptions_exception_type_check;
ALTER TABLE session_exceptions ADD CONSTRAINT session_exceptions_exception_type_check CHECK (exception_type IN (
  'doctor_leave',
  'public_holiday',
  'facility_closure',
  'delayed',
  'delayed_start',
  'capacity_override',
  'cancelled',
  'modified_hours',
  'doctor_absent',
  'session_cancelled',
  'room_unavailable',
  'substitute_doctor'
));

ALTER TABLE session_exceptions ALTER COLUMN exception_code TYPE VARCHAR(120);

CREATE UNIQUE INDEX IF NOT EXISTS uq_session_exceptions_date ON session_exceptions(session_id, exception_date);

ALTER TABLE appointment_slots ADD COLUMN IF NOT EXISTS exception_id INT REFERENCES session_exceptions(id) ON DELETE SET NULL;
ALTER TABLE appointment_slots ADD COLUMN IF NOT EXISTS generation_key VARCHAR(160);
ALTER TABLE appointment_slots ADD COLUMN IF NOT EXISTS is_override BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE appointment_slots ADD COLUMN IF NOT EXISTS closure_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_appointment_slots_exception ON appointment_slots(exception_id);
CREATE INDEX IF NOT EXISTS idx_appointment_slots_genkey ON appointment_slots(generation_key);

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS disruption_reason TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS followup_status VARCHAR(40) NOT NULL DEFAULT 'none';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS followup_due_at TIMESTAMPTZ;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS followup_notes TEXT;

ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE appointments ADD CONSTRAINT appointments_status_check CHECK (status IN (
  'pending_confirmation',
  'confirmed',
  'checked_in',
  'in_consultation',
  'completed',
  'cancelled_by_patient',
  'cancelled_by_staff',
  'cancelled_by_clinic',
  'rescheduled',
  'rejected',
  'no_show',
  'needs_rescheduling',
  'disrupted'
));

-- 9. Application Runtime Controls (Emergency Instant Switches)
CREATE TABLE IF NOT EXISTS app_runtime_controls (
  key VARCHAR(64) PRIMARY KEY,
  value VARCHAR(64) NOT NULL,
  description TEXT,
  updated_by VARCHAR(128),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_runtime_controls (key, value, description)
VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'Sub-second dynamic emergency pause switch for public appointment booking')
ON CONFLICT (key) DO NOTHING;
`

/**
 * Run migrations to ensure all Phase 2 appointment tables, constraints, and dynamic scheduling extensions exist.
 */
export async function runAppointmentMigrations(): Promise<void> {
  console.log('[Appointment DB] Running schema migration for Phase 2 Appointment Engine & Dynamic Scheduling...')
  await query(APPOINTMENT_SCHEMA_SQL)
  console.log('[Appointment DB] Schema migration completed successfully.')
}
