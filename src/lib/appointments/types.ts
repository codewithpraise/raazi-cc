/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Core Domain Types & State Machine Definitions
 */

export type BookingMode = 'request_to_confirm' | 'instant_confirm'

export type AppointmentStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'checked_in'
  | 'in_consultation'
  | 'completed'
  | 'cancelled_by_patient'
  | 'cancelled_by_staff'
  | 'cancelled_by_clinic'
  | 'rescheduled'
  | 'rejected'
  | 'no_show'
  | 'needs_rescheduling'
  | 'disrupted'

export type SessionStatus = 'scheduled' | 'delayed' | 'in_progress' | 'closed' | 'cancelled'
export type ScheduleStatus = 'draft' | 'pending_approval' | 'approved' | 'superseded' | 'cancelled'
export type DisruptionType =
  | 'delayed'
  | 'delayed_start'
  | 'doctor_absent'
  | 'session_cancelled'
  | 'room_unavailable'
  | 'doctor_leave'
  | 'public_holiday'
  | 'capacity_override'
  | 'extra_session'
  | 'substitute_doctor'
  | 'modified_hours'
  | 'closure'
  | 'holiday'

export type BookingSource =
  | 'online_guest'
  | 'reception_phone'
  | 'reception_walkin'
  | 'staff_portal'

export type PreferredLocale = 'en' | 'ur'
export type PreferredChannel = 'sms' | 'whatsapp' | 'phone' | 'email'

export interface AppointmentType {
  id: number
  code: string
  name_en: string
  name_ur: string
  default_duration_minutes: number
  booking_mode: BookingMode
  advance_horizon_days: number
  min_notice_hours: number
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface ClinicSession {
  id: number
  session_code: string
  parent_session_id: number | null
  revision_number: number
  doctor_id: number | null
  doctor_name_snapshot: string
  department_id: number | null
  department_name_snapshot: string
  facility_id: number | null
  facility_name_snapshot: string
  room_number: string
  appointment_type_id: number
  day_of_week: number // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  start_time: string // HH:mm:ss
  end_time: string // HH:mm:ss
  slot_duration_minutes: number
  buffer_minutes: number
  capacity_per_slot: number
  booking_mode: BookingMode
  booking_lead_time_hours: number
  booking_horizon_days: number
  iana_timezone: string
  status: SessionStatus
  status_reason: string | null
  delay_minutes: number
  schedule_status: ScheduleStatus
  is_active: boolean
  approval_status: string // 'APPROVED' | 'PENDING CLIENT APPROVAL'
  change_reason: string | null
  created_by: string | null
  approved_by: string | null
  approved_at: Date | null
  version: number
  effective_from: string // YYYY-MM-DD
  effective_to: string | null // YYYY-MM-DD
  created_at: Date
  updated_at: Date
}

export interface SessionException {
  id: number
  session_id: number
  exception_code?: string
  exception_date: string // YYYY-MM-DD
  exception_type:
    | 'doctor_leave'
    | 'public_holiday'
    | 'facility_closure'
    | 'delayed_start'
    | 'capacity_override'
    | 'cancelled'
    | 'extra_session'
    | 'substitute_doctor'
  doctor_id?: number | null
  doctor_name_snapshot?: string | null
  room_number?: string | null
  override_start_time: string | null
  override_end_time: string | null
  override_capacity: number | null
  substitute_doctor_id?: number | null
  substitute_doctor_name?: string | null
  policy_authorization_ref?: string | null
  approval_status: string // 'APPROVED' | 'PENDING APPROVAL' | 'REJECTED' | 'CANCELLED'
  approved_by?: string | null
  approved_at?: Date | null
  is_urgent: boolean
  disruption_type?: string | null
  affected_appointment_count: number
  resolution_status: 'pending' | 'in_progress' | 'resolved'
  reason: string
  created_by: string
  version: number
  created_at: Date
}

export interface AppointmentSlot {
  id: number
  session_id: number
  exception_id?: number | null
  generation_key?: string | null
  slot_date: string // YYYY-MM-DD
  start_time: Date
  end_time: Date
  capacity: number
  booked_count: number
  status: 'available' | 'booked' | 'blocked' | 'cancelled'
  is_override?: boolean
  closure_reason?: string | null
  created_at: Date
  updated_at: Date
}

export interface Appointment {
  id: string // UUID
  public_reference: string // e.g. RZ-8A2F9C
  slot_id: number | null
  session_id: number
  doctor_id: number | null
  department_id: number | null
  facility_id: number | null
  doctor_name_snapshot: string
  department_name_snapshot: string
  facility_name_snapshot: string
  appointment_date: string // YYYY-MM-DD
  start_time: Date
  end_time: Date
  booking_mode: BookingMode
  status: AppointmentStatus
  patient_name: string
  patient_phone_e164: string
  patient_email: string | null
  preferred_locale: PreferredLocale
  preferred_channel: PreferredChannel
  is_minor: boolean
  guardian_name: string | null
  booking_source: BookingSource
  idempotency_key: string
  management_token_hash: string
  management_token_expires_at: Date
  cancellation_reason: string | null
  operational_notes: string | null
  disruption_reason?: string | null
  followup_status: 'none' | 'callback_pending' | 'contacted' | 'resolved' | 'escalated'
  followup_due_at?: Date | null
  followup_notes?: string | null
  rescheduled_from_id: string | null
  rescheduled_to_id: string | null
  consent_given_at: Date
  created_at: Date
  updated_at: Date
}

export interface AffectedAppointmentSummary {
  id: string
  public_reference: string
  patient_name: string
  patient_phone_e164: string
  appointment_date: string
  start_time: string
  end_time: string
  status: AppointmentStatus
  booking_mode: BookingMode
  reason_affected: string
}

export interface ScheduleChangePreview {
  session_id: number
  session_code: string
  doctor_name: string
  effective_from: string
  effective_to?: string | null
  proposed_start_time: string
  proposed_end_time: string
  proposed_day_of_week: number
  proposed_capacity: number
  current_start_time: string
  current_end_time: string
  current_day_of_week: number
  current_capacity: number
  affected_pending_count: number
  affected_confirmed_count: number
  unaffected_count: number
  affected_appointments: AffectedAppointmentSummary[]
  capacity_delta: number
  overlap_conflicts: Array<{
    conflict_type: 'doctor_busy' | 'room_occupied' | 'internal_overlap'
    conflicting_session_code?: string
    conflicting_time: string
    message: string
  }>
  warnings: string[]
}

export interface AppointmentEvent {
  id: number
  appointment_id: string
  actor_type: 'patient' | 'staff' | 'system'
  actor_id: string
  action: string
  previous_status: AppointmentStatus | null
  new_status: AppointmentStatus
  reason_code: string | null
  reason_text: string | null
  metadata: Record<string, unknown>
  created_at: Date
}

export interface NotificationOutboxItem {
  id: number
  appointment_id: string
  event_type: string
  channel: 'sms' | 'whatsapp' | 'email' | 'manual_callback'
  recipient: string
  template_name: string
  locale: PreferredLocale
  payload: Record<string, unknown>
  status: 'queued' | 'sending' | 'sent' | 'delivered' | 'failed' | 'manual_followup_needed'
  attempts: number
  max_attempts: number
  next_retry_at: Date
  idempotency_key: string
  error_message: string | null
  sent_at: Date | null
  created_at: Date
  updated_at: Date
}

export interface CreateBookingInput {
  slot_id: number
  patient_name: string
  patient_phone: string
  patient_email?: string
  preferred_locale?: PreferredLocale
  preferred_channel?: PreferredChannel
  is_minor?: boolean
  guardian_name?: string
  booking_source?: BookingSource
  idempotency_key: string
  consent_given: boolean
}

export interface BookingResult {
  success: boolean
  appointment_id: string
  public_reference: string
  booking_mode: BookingMode
  status: AppointmentStatus
  management_token?: string // Plaintext returned ONLY ONCE upon creation
  appointment_date: string
  start_time: string
  end_time: string
  doctor_name: string
  department_name: string
  facility_name: string
  is_replay?: boolean
  message_en: string
  message_ur: string
}
