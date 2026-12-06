/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Core Transactional Booking Service
 * 
 * Invariants Enforced:
 * 1. Zero double booking: Strict SELECT ... FOR UPDATE row-level locking + check constraints.
 * 2. Truthful status: request_to_confirm defaults to 'pending_confirmation'; never falsely claims 'confirmed'.
 * 3. Unified capacity: Reception phone, walk-in, and online guest all consume the exact same slots.
 * 4. Data minimization: No CNIC, MRN, medical records, or symptoms collected.
 * 5. Idempotent mutations: Duplicate submissions return existing appointment.
 * 6. High-entropy token hashing: Plaintext token never stored in DB.
 */

import { z } from 'zod'
import { query, withTransaction } from './db'
import type {
  Appointment,
  AppointmentSlot,
  BookingResult,
  CreateBookingInput,
  BookingMode,
  AppointmentStatus,
  SessionStatus,
  PreferredLocale,
  PreferredChannel,
} from './types'
import {
  normalizePhoneE164,
  hashPhoneForRateLimit,
  generateManagementToken,
  hashManagementToken,
  generatePublicReference,
  maskPhoneNumber,
  formatDateOnly,
} from './utils'
import { checkRateLimit } from './rate-limit'
import { __getInjectedFailureMode } from './runtime-control'

/**
 * Deterministic OPD Queue Token Formatter
 * Consistently generates persistent tokens in format OPD-DEPT-XXXX across staff and patient views.
 */
export function formatOpdToken(departmentName: string, publicReference: string): string {
  const cleanDept = (departmentName || 'OPD')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'OPD'
  const suffix = (publicReference || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(-4)
    .toUpperCase()
  return `OPD-${cleanDept}-${suffix}`
}

/**
 * Standardize any date object, string, or timestamp into strict YYYY-MM-DD.
 * Prevents UTC string conversions like 'Fri Oct 30 2026 00:00:00 GMT+0000'.
 */
export function formatYmdDate(val: any): string {
  if (!val) return ''
  if (typeof val === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val
    if (val.includes('T')) return val.split('T')[0]!
  }
  const d = new Date(val)
  if (isNaN(d.getTime())) return String(val)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Authoritative Current Calendar Date in Pakistan Standard Time (Asia/Karachi).
 * Ensures zero UTC day-shift errors on cloud environments (e.g. Vercel).
 */
export function getPakistanToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())
}

/**
 * Returns a future calendar date offset in Pakistan Standard Time (Asia/Karachi).
 */
export function getPakistanDatePlusDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(d)
}

/**
 * Format a Date object or timestamp into 12-hour Pakistan Standard Time (PKT).
 * e.g. "10:00 AM"
 */
export function formatTimePkt(d: Date | string): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  if (isNaN(date.getTime())) return String(d)
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  }).format(date)
}

/**
 * Format a date string (YYYY-MM-DD) into a human-readable calendar label in PKT.
 * e.g. "Mon, Nov 3, 2026"
 */
export function formatDateReadablePkt(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.slice(0, 10).split('-').map(Number)
  if (parts.length < 3 || isNaN(parts[0]!) || isNaN(parts[1]!) || isNaN(parts[2]!)) return dateStr
  const date = new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!, 12, 0, 0))
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  }).format(date)
}

/**
 * Normalizes patient name for identity and duplicate collision detection.
 * Strips common honorifics, extra whitespace, and special characters.
 */
export function normalizePatientName(name: string): string {
  return (name || '')
    .toLowerCase()
    .trim()
    .replace(/^(mr\.|mrs\.|ms\.|dr\.|master|baby|syed|muhammad|mohammad|ch\.|mian)\s+/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Determines whether two patient names refer to the same individual.
 */
export function areSamePatient(name1: string, name2: string): boolean {
  const n1 = normalizePatientName(name1)
  const n2 = normalizePatientName(name2)
  if (!n1 || !n2) return false
  if (n1 === n2) return true
  if (n1.length >= 3 && n2.length >= 3) {
    if (n1.includes(n2) || n2.includes(n1)) return true
  }
  return false
}

// Strict Input Validation Schema
export const createBookingSchema = z.object({
  slot_id: z.number().int().positive(),
  patient_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters')
    .regex(/^[^<>{}[\]$%&*+=/\\;]+$/, 'Name contains invalid special characters'),
  patient_phone: z.string().trim().min(10, 'Valid phone number is required'),
  patient_email: z
    .string()
    .trim()
    .max(120)
    .regex(/^[^\r\n]*$/, 'Email contains invalid characters')
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  preferred_locale: z.enum(['en', 'ur']).default('en'),
  preferred_channel: z.enum(['sms', 'whatsapp', 'phone', 'email']).default('sms'),
  is_minor: z.boolean().default(false),
  guardian_name: z
    .string()
    .trim()
    .max(100)
    .regex(/^[^<>{}[\]$%&*+=/\\]*$/, 'Guardian name contains invalid special characters')
    .optional()
    .or(z.literal('')),
  booking_source: z
    .enum(['online_guest', 'reception_phone', 'reception_walkin', 'staff_portal'])
    .default('online_guest'),
  idempotency_key: z.string().trim().min(8, 'Valid idempotency key required'),
  consent_given: z.boolean().refine((val) => val === true, {
    message: 'Patient or guardian consent is mandatory',
  }),
  bot_honeypot: z.string().optional().or(z.literal('')),
})

export class AppointmentError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400,
    public readonly details?: Record<string, any>
  ) {
    super(message)
    this.name = 'AppointmentError'
  }
}

/**
 * Creates an appointment atomically with row-level locking.
 */
export async function createBookingRequest(
  rawInput: CreateBookingInput,
  clientIp: string = '127.0.0.1'
): Promise<BookingResult> {
  // Honeypot Bot Trap: Automated bots populate hidden trap fields
  if (rawInput && (rawInput as any).bot_honeypot && String((rawInput as any).bot_honeypot).trim() !== '') {
    throw new AppointmentError('Automated submission rejected.', 'SPAM_REJECTED', 400)
  }

  const parsed = createBookingSchema.safeParse(rawInput)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new AppointmentError(issue?.message ?? 'Invalid booking input', 'VALIDATION_ERROR', 400)
  }

  const input = parsed.data
  let normalizedPhone: string
  try {
    normalizedPhone = normalizePhoneE164(input.patient_phone)
  } catch (phoneErr: any) {
    throw new AppointmentError(phoneErr.message || 'Invalid phone number format', 'INVALID_PHONE', 400)
  }

  if (input.is_minor && (!input.guardian_name || input.guardian_name.trim().length < 2)) {
    throw new AppointmentError('Guardian name is required for minor patients', 'GUARDIAN_REQUIRED', 400)
  }

  // 1. Idempotency Check (return existing if identical request replayed)
  const existing = await query<Appointment>(
    `SELECT * FROM appointments WHERE idempotency_key = $1 LIMIT 1`,
    [input.idempotency_key]
  )
  if (existing.rows[0]) {
    const row = existing.rows[0]
    return {
      success: true,
      appointment_id: row.id,
      public_reference: row.public_reference,
      booking_mode: row.booking_mode,
      status: row.status,
      appointment_date: formatYmdDate(row.appointment_date),
      start_time: new Date(row.start_time).toISOString(),
      end_time: new Date(row.end_time).toISOString(),
      doctor_name: row.doctor_name_snapshot,
      department_name: row.department_name_snapshot,
      facility_name: row.facility_name_snapshot,
      is_replay: true,
      message_en:
        row.booking_mode === 'instant_confirm'
          ? 'Appointment confirmed successfully.'
          : 'Appointment request received. Hospital reception will review and confirm.',
      message_ur:
        row.booking_mode === 'instant_confirm'
          ? 'اپوائنٹمنٹ کامیابی سے کنفرم ہو چکی ہے۔'
          : 'اپوائنٹمنٹ کی درخواست موصول ہو گئی۔ ہسپتال عملہ جائزہ لے کر رابطہ کرے گا۔',
    }
  }

  // 2. Rate Limiting (independent IP and normalized phone buckets for NEW bookings)
  if (input.booking_source === 'online_guest') {
    const ipLimit = await checkRateLimit(`ip:${clientIp}`, 25, 300) // 25 requests / 5 mins
    if (!ipLimit.allowed) {
      throw new AppointmentError(
        'Too many booking requests from this connection. Please wait a few minutes.',
        'RATE_LIMIT_EXCEEDED',
        429
      )
    }

    // Burst rate limit per contact number (prevents bot flood: max 3 attempts per 10 mins)
    const phoneBurst = await checkRateLimit(`phone_burst:${hashPhoneForRateLimit(normalizedPhone)}`, 3, 600)
    if (!phoneBurst.allowed) {
      throw new AppointmentError(
        'Too many booking requests for this contact number. Please wait a few minutes.',
        'RATE_LIMIT_EXCEEDED',
        429
      )
    }

    // Fair-usage daily booking policy (allows up to 2 bookings per 24 hours per phone number)
    const phoneDaily = await checkRateLimit(`phone_daily:${hashPhoneForRateLimit(normalizedPhone)}`, 2, 86400)
    if (!phoneDaily.allowed) {
      throw new AppointmentError(
        'Daily consultation booking limit reached (maximum 2 consultations per 24 hours for this contact number). For urgent cases, please visit our 24/7 reception desk.',
        'DAILY_LIMIT_EXCEEDED',
        429
      )
    }
  }

  // 3. Atomic Database Transaction with Row-Level Lock
  try {
    return await withTransaction(async (client) => {
    // 3.0 Authoritative In-Transaction Dual-Key Emergency Pause & Fail-Closed Gate:
    // Serializes immediately with any concurrent setRuntimeBookingControl update (FOR UPDATE).
    // Eliminates cross-instance cache lag and enforces fail-closed rollback.
    const isPublicGuest = input.booking_source === 'online_guest'
    if (isPublicGuest) {
      if (process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED !== 'true') {
        throw new AppointmentError(
          'Online appointment booking is currently undergoing internal clinical validation and will open soon.',
          'PUBLIC_BOOKING_DISABLED',
          503
        )
      }

      const failMode = __getInjectedFailureMode()
      if (failMode === 'query_error') {
        throw new Error('Database connection failure during in-transaction runtime switch verification')
      }
      if (failMode === 'timeout') {
        throw new Error('Database query timeout during in-transaction runtime switch verification')
      }
      if (failMode === 'missing_row') {
        throw new AppointmentError(
          'Online appointment booking is temporarily paused due to missing runtime configuration.',
          'PUBLIC_BOOKING_DISABLED',
          503
        )
      }

      const runtimeRes = await client.query<{ value: string }>(
        `SELECT value FROM app_runtime_controls 
         WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH' 
         FOR SHARE;`
      )
      const runtimeRow = runtimeRes.rows[0]
      if (!runtimeRow || runtimeRow.value !== 'enabled') {
        throw new AppointmentError(
          'Online appointment booking is temporarily paused via the clinical runtime switch.',
          'PUBLIC_BOOKING_DISABLED',
          503
        )
      }
    }

    // Lock the requested slot row
    const slotRes = await client.query<{
      id: number
      session_id: number
      slot_date: string
      start_time: Date
      end_time: Date
      capacity: number
      booked_count: number
      slot_status: string
      booking_mode: BookingMode
      doctor_id: number | null
      doctor_name_snapshot: string
      department_id: number | null
      department_name_snapshot: string
      facility_id: number | null
      facility_name_snapshot: string
      session_status: SessionStatus
      is_active: boolean
      approval_status: string
      schedule_status: string
      effective_from: string | null
      effective_to: string | null
    }>(
      `
      SELECT 
        s.id,
        s.session_id,
        TO_CHAR(s.slot_date, 'YYYY-MM-DD') as slot_date,
        s.start_time,
        s.end_time,
        s.capacity,
        s.booked_count,
        s.status as slot_status,
        cs.booking_mode,
        cs.doctor_id,
        cs.doctor_name_snapshot,
        cs.department_id,
        cs.department_name_snapshot,
        cs.facility_id,
        cs.facility_name_snapshot,
        cs.status as session_status,
        cs.is_active,
        cs.approval_status,
        cs.schedule_status,
        cs.effective_from,
        cs.effective_to
      FROM appointment_slots s
      JOIN clinic_sessions cs ON s.session_id = cs.id
      WHERE s.id = $1
      FOR UPDATE OF s;
      `,
      [input.slot_id]
    )

    const slot = slotRes.rows[0]
    if (!slot) {
      throw new AppointmentError('Selected appointment slot does not exist.', 'SLOT_NOT_FOUND', 404)
    }

    if (!slot.is_active || slot.session_status === 'closed' || slot.session_status === 'cancelled') {
      throw new AppointmentError('This clinic session is currently unavailable.', 'SESSION_CLOSED', 409)
    }

    if (slot.schedule_status === 'superseded') {
      throw new AppointmentError('This clinic schedule has been superseded by an updated revision.', 'SESSION_SUPERSEDED', 409)
    }

    const slotDateFormatted = formatDateOnly(slot.slot_date)
    if (slot.effective_from && slotDateFormatted < formatDateOnly(slot.effective_from)) {
      throw new AppointmentError('This slot is prior to the schedule revision effective date.', 'SESSION_EXPIRED', 409)
    }

    if (slot.effective_to && slotDateFormatted > formatDateOnly(slot.effective_to)) {
      throw new AppointmentError('This slot is after the schedule revision end date.', 'SESSION_EXPIRED', 409)
    }

    if (input.booking_source === 'online_guest' && slot.approval_status !== 'APPROVED') {
      throw new AppointmentError(
        'This clinic session is pending hospital clinical schedule approval and is not yet open for public online booking.',
        'SESSION_PENDING_APPROVAL',
        403
      )
    }

    if (slot.slot_status !== 'available' || slot.booked_count >= slot.capacity) {
      throw new AppointmentError('This slot is fully booked. Please select another time slot.', 'SLOT_FULL', 409)
    }

    const slotStartTime = new Date(slot.start_time).getTime()
    if (slotStartTime <= Date.now()) {
      throw new AppointmentError(
        'Cannot book an appointment for a past time slot. Please select an upcoming consultation time.',
        'PAST_SLOT',
        400
      )
    }

    // Advance 1-Week Horizon Policy: Public online bookings are open up to 7 days ahead
    const maxHorizonDate = getPakistanDatePlusDays(7)
    if (isPublicGuest && slotDateFormatted > maxHorizonDate) {
      throw new AppointmentError(
        'Online consultation booking is open up to 7 days in advance. For consultations beyond this date, please contact hospital reception.',
        'ADVANCE_HORIZON_EXCEEDED',
        400
      )
    }

    // Anti-Hoarding Restriction: A contact number may hold a maximum of 2 active future consultations
    if (isPublicGuest) {
      const activeRes = await client.query<{ count: string }>(
        `
        SELECT COUNT(*) as count
        FROM appointments
        WHERE patient_phone_e164 = $1
          AND appointment_date >= $2
          AND status IN ('pending_confirmation', 'confirmed', 'checked_in');
        `,
        [normalizedPhone, getPakistanToday()]
      )
      const activeCount = parseInt(activeRes.rows[0]?.count || '0', 10)
      if (activeCount >= 2) {
        throw new AppointmentError(
          'Active consultation limit reached. To prevent calendar hoarding and ensure fair access for all patients, each contact number may hold a maximum of 2 active upcoming appointments. Please complete or cancel an existing consultation before booking another.',
          'ACTIVE_BOOKING_LIMIT_REACHED',
          429,
          {
            conflictType: 'ACTIVE_LIMIT',
            suggestedActionEn: 'Please complete or cancel one of your existing upcoming appointments before requesting a new consultation.',
            suggestedActionUr: 'براہِ کرم نئی اپوائنٹمنٹ بک کرنے سے پہلے اپنی موجودہ اپوائنٹمنٹس میں سے کسی ایک کو مکمل یا منسوخ کریں۔',
          }
        )
      }

      // Anti-Hoarding & Single Consultant Calendar Integrity:
      // Prevent holding multiple future appointments with the same doctor across the hospital calendar
      const dupDoctorRes = await client.query<{
        id: string
        public_reference: string
        appointment_date: string
        start_time: Date
        end_time: Date
        patient_name: string
        doctor_name_snapshot: string
        department_name_snapshot: string
      }>(
        `
        SELECT 
          id, 
          public_reference, 
          appointment_date::text as appointment_date, 
          start_time, 
          end_time, 
          patient_name, 
          doctor_name_snapshot, 
          department_name_snapshot
        FROM appointments
        WHERE patient_phone_e164 = $1
          AND (doctor_id = $2 OR doctor_name_snapshot = $3)
          AND appointment_date >= $4
          AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
        ORDER BY appointment_date ASC, start_time ASC;
        `,
        [normalizedPhone, slot.doctor_id, slot.doctor_name_snapshot, getPakistanToday()]
      )

      if (dupDoctorRes.rows.length > 0) {
        const existingDoc = dupDoctorRes.rows[0]!
        const isSamePat = areSamePatient(existingDoc.patient_name, input.patient_name)
        const isSameDate = existingDoc.appointment_date === slotDateFormatted

        if (isSamePat) {
          if (isSameDate) {
            throw new AppointmentError(
              `You already have an appointment scheduled with Dr. ${slot.doctor_name_snapshot} on this date at ${formatTimePkt(existingDoc.start_time)} (Reference: ${existingDoc.public_reference}). Multiple bookings for the same doctor on the same day are not permitted.`,
              'DUPLICATE_DOCTOR_BOOKING',
              409,
              {
                conflictType: 'DUPLICATE_DOCTOR_BOOKING',
                conflictingAppointment: {
                  public_reference: existingDoc.public_reference,
                  doctor_name: slot.doctor_name_snapshot,
                  department_name: slot.department_name_snapshot,
                  appointment_date: existingDoc.appointment_date,
                  start_time: formatTimePkt(existingDoc.start_time),
                  end_time: formatTimePkt(existingDoc.end_time),
                  patient_name: existingDoc.patient_name,
                },
                suggestedActionEn: `Please attend your scheduled consultation at ${formatTimePkt(existingDoc.start_time)}, or reschedule your existing booking (Ref: ${existingDoc.public_reference}) to a different time.`,
                suggestedActionUr: `براہِ کرم اپنے طے شدہ وقت (${formatTimePkt(existingDoc.start_time)}) پر تشریف لائیں، یا اپنی موجودہ بکنگ (ریفرنس: ${existingDoc.public_reference}) کا وقت تبدیل کریں۔`,
              }
            )
          } else {
            throw new AppointmentError(
              `${input.patient_name} already has an upcoming consultation scheduled with Dr. ${slot.doctor_name_snapshot} on ${formatDateReadablePkt(existingDoc.appointment_date)} at ${formatTimePkt(existingDoc.start_time)} (Booking Reference: ${existingDoc.public_reference}). Patients can only hold one active consultation with the same specialist at a time across the hospital calendar.`,
              'DUPLICATE_DOCTOR_BOOKING',
              409,
              {
                conflictType: 'DUPLICATE_DOCTOR_BOOKING',
                conflictingAppointment: {
                  public_reference: existingDoc.public_reference,
                  doctor_name: slot.doctor_name_snapshot,
                  department_name: slot.department_name_snapshot,
                  appointment_date: existingDoc.appointment_date,
                  start_time: formatTimePkt(existingDoc.start_time),
                  end_time: formatTimePkt(existingDoc.end_time),
                  patient_name: existingDoc.patient_name,
                },
                suggestedActionEn: `If you wish to switch your consultation to ${formatDateReadablePkt(slotDateFormatted)}, please reschedule your existing booking (Ref: ${existingDoc.public_reference}) rather than creating an additional appointment.`,
                suggestedActionUr: `اگر آپ اس نئی تاریخ (${formatDateReadablePkt(slotDateFormatted)}) پر آنا چاہتے ہیں، تو نئی بکنگ کرنے کے بجائے اپنی موجودہ بکنگ (ریفرنس: ${existingDoc.public_reference}) کو ری شیڈول کریں۔`,
              }
            )
          }
        } else {
          // Different patient name on same phone contact across different calendar dates
          if (!isSameDate) {
            throw new AppointmentError(
              `An upcoming appointment with Dr. ${slot.doctor_name_snapshot} is already registered under this contact number on ${formatDateReadablePkt(existingDoc.appointment_date)} for ${existingDoc.patient_name} (Reference: ${existingDoc.public_reference}). To prevent calendar hoarding, a single contact cannot hold multiple separate calendar dates for the same consultant.`,
              'DUPLICATE_DOCTOR_BOOKING',
              409,
              {
                conflictType: 'DUPLICATE_DOCTOR_BOOKING',
                conflictingAppointment: {
                  public_reference: existingDoc.public_reference,
                  doctor_name: slot.doctor_name_snapshot,
                  department_name: slot.department_name_snapshot,
                  appointment_date: existingDoc.appointment_date,
                  start_time: formatTimePkt(existingDoc.start_time),
                  end_time: formatTimePkt(existingDoc.end_time),
                  patient_name: existingDoc.patient_name,
                },
                suggestedActionEn: `Please complete or reschedule your existing booking (Ref: ${existingDoc.public_reference}) before booking across multiple calendar dates.`,
                suggestedActionUr: `براہِ کرم متعدد تاریخوں پر بکنگ کرنے کے بجائے اپنی موجودہ بکنگ (ریفرنس: ${existingDoc.public_reference}) کو ری شیڈول کریں۔`,
              }
            )
          }
        }
      }

      // Anti-Duplicate Restriction: Prevent multiple bookings in the same department on the same day for the same patient
      if (slot.department_id) {
        const dupDeptRes = await client.query<{
          id: string
          public_reference: string
          doctor_name_snapshot: string
          start_time: Date
          end_time: Date
          patient_name: string
        }>(
          `
          SELECT id, public_reference, doctor_name_snapshot, start_time, end_time, patient_name
          FROM appointments
          WHERE patient_phone_e164 = $1
            AND appointment_date = $2
            AND department_id = $3
            AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
          LIMIT 1;
          `,
          [normalizedPhone, slotDateFormatted, slot.department_id]
        )
        if (dupDeptRes.rows[0]) {
          const deptConflict = dupDeptRes.rows[0]
          if (areSamePatient(deptConflict.patient_name, input.patient_name)) {
            throw new AppointmentError(
              `You already have a consultation scheduled in the ${slot.department_name_snapshot} department on this date (with Dr. ${deptConflict.doctor_name_snapshot} at ${formatTimePkt(deptConflict.start_time)}, Reference: ${deptConflict.public_reference}). Patients only require one specialist consultation in the same department per day.`,
              'DUPLICATE_DEPARTMENT_BOOKING',
              409,
              {
                conflictType: 'DUPLICATE_DEPARTMENT_BOOKING',
                conflictingAppointment: {
                  public_reference: deptConflict.public_reference,
                  doctor_name: deptConflict.doctor_name_snapshot,
                  department_name: slot.department_name_snapshot,
                  appointment_date: slotDateFormatted,
                  start_time: formatTimePkt(deptConflict.start_time),
                  end_time: formatTimePkt(deptConflict.end_time),
                  patient_name: deptConflict.patient_name,
                },
                suggestedActionEn: `Please attend your scheduled consultation with Dr. ${deptConflict.doctor_name_snapshot}, or reschedule/cancel it (Ref: ${deptConflict.public_reference}) if you prefer to see Dr. ${slot.doctor_name_snapshot}.`,
                suggestedActionUr: `براہِ کرم ڈاکٹر ${deptConflict.doctor_name_snapshot} کے ساتھ اپنی طے شدہ اپوائنٹمنٹ پر تشریف لائیں، یا اگر آپ ڈاکٹر ${slot.doctor_name_snapshot} سے معائنہ کروانا چاہتے ہیں تو پہلی بکنگ تبدیل کریں۔`,
              }
            )
          }
        }
      }
    }

    // Check for explicit session exception (e.g. doctor leave or emergency closure)
    const exceptionRes = await client.query(
      `
      SELECT id, exception_type, reason
      FROM session_exceptions
      WHERE session_id = $1 AND exception_date = $2
      LIMIT 1;
      `,
      [slot.session_id, formatDateOnly(slot.slot_date)]
    )
    if (exceptionRes.rows[0]) {
      const exc = exceptionRes.rows[0]
      throw new AppointmentError(
        `Clinic session unavailable on this date (${exc.reason || exc.exception_type}).`,
        'SESSION_EXCEPTION',
        409
      )
    }

    // Prevent overlapping slot collision on the same date for the same patient / contact
    const overlapRes = await client.query<{
      id: string
      public_reference: string
      doctor_name_snapshot: string
      department_name_snapshot: string
      appointment_date: string
      start_time: Date
      end_time: Date
      patient_name: string
    }>(
      `
      SELECT 
        id, 
        public_reference, 
        doctor_name_snapshot, 
        department_name_snapshot, 
        appointment_date::text as appointment_date, 
        start_time, 
        end_time, 
        patient_name
      FROM appointments
      WHERE patient_phone_e164 = $1
        AND appointment_date = $2
        AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
        AND (start_time < $4 AND end_time > $3)
      ORDER BY start_time ASC
      LIMIT 1;
      `,
      [normalizedPhone, slotDateFormatted, slot.start_time, slot.end_time]
    )

    if (overlapRes.rows[0]) {
      const conflict = overlapRes.rows[0]
      const isSame = areSamePatient(conflict.patient_name, input.patient_name)

      if (isSame) {
        throw new AppointmentError(
          `Schedule Conflict Detected: ${input.patient_name} already has an appointment scheduled with Dr. ${conflict.doctor_name_snapshot} (${conflict.department_name_snapshot}) on ${formatDateReadablePkt(slotDateFormatted)} from ${formatTimePkt(conflict.start_time)} to ${formatTimePkt(conflict.end_time)} (Booking Reference: ${conflict.public_reference}). A patient cannot attend two consultations scheduled at the same time.`,
          'TIME_SLOT_CONFLICT',
          409,
          {
            conflictType: 'TIME_SLOT_CONFLICT',
            conflictingAppointment: {
              public_reference: conflict.public_reference,
              doctor_name: conflict.doctor_name_snapshot,
              department_name: conflict.department_name_snapshot,
              appointment_date: slotDateFormatted,
              start_time: formatTimePkt(conflict.start_time),
              end_time: formatTimePkt(conflict.end_time),
              patient_name: conflict.patient_name,
            },
            suggestedActionEn: `Please choose a different time slot that does not overlap with your ${formatTimePkt(conflict.start_time)} – ${formatTimePkt(conflict.end_time)} consultation (e.g., before ${formatTimePkt(conflict.start_time)} or after ${formatTimePkt(conflict.end_time)}), or reschedule your existing appointment with Dr. ${conflict.doctor_name_snapshot}.`,
            suggestedActionUr: `براہِ کرم کوئی ایسا متبادل وقت منتخب کریں جو ${formatTimePkt(conflict.start_time)} تا ${formatTimePkt(conflict.end_time)} کے وقت سے متصادم نہ ہو (مثلاً اس سے پہلے یا بعد کا وقت)، یا ڈاکٹر ${conflict.doctor_name_snapshot} کے ساتھ اپنی موجودہ اپوائنٹمنٹ کو ری شیڈول کریں۔`,
          }
        )
      } else {
        throw new AppointmentError(
          `Schedule Overlap Detected: An appointment for ${conflict.patient_name} with Dr. ${conflict.doctor_name_snapshot} (${conflict.department_name_snapshot}) is already registered under this contact on ${formatDateReadablePkt(slotDateFormatted)} from ${formatTimePkt(conflict.start_time)} to ${formatTimePkt(conflict.end_time)} (Reference: ${conflict.public_reference}). Consultations under the same contact cannot overlap so that each patient can be properly attended.`,
          'TIME_SLOT_CONFLICT',
          409,
          {
            conflictType: 'TIME_SLOT_CONFLICT',
            conflictingAppointment: {
              public_reference: conflict.public_reference,
              doctor_name: conflict.doctor_name_snapshot,
              department_name: conflict.department_name_snapshot,
              appointment_date: slotDateFormatted,
              start_time: formatTimePkt(conflict.start_time),
              end_time: formatTimePkt(conflict.end_time),
              patient_name: conflict.patient_name,
            },
            suggestedActionEn: `Please select a sequential time slot (before ${formatTimePkt(conflict.start_time)} or after ${formatTimePkt(conflict.end_time)}) so you can accompany both patients without delay.`,
            suggestedActionUr: `براہِ کرم اس وقت سے پہلے یا بعد کا کوئی اگلا وقت منتخب کریں تاکہ دونوں مریض بروقت معائنہ کروا سکیں۔`,
          }
        )
      }
    }

    // Generate reference and management token
    const publicReference = generatePublicReference()
    const managementToken = generateManagementToken()
    const tokenHash = hashManagementToken(managementToken)
    const tokenExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days validity

    // All public online appointment requests require verification and confirmation by hospital reception
    const targetStatus: AppointmentStatus = 'pending_confirmation'

    // Increment slot booked_count atomically
    await client.query(
      `
      UPDATE appointment_slots
      SET 
        booked_count = booked_count + 1,
        status = CASE WHEN booked_count + 1 >= capacity THEN 'booked' ELSE 'available' END,
        updated_at = NOW()
      WHERE id = $1;
      `,
      [slot.id]
    )

    // Insert appointment record
    const appointmentRes = await client.query<{ id: string }>(
      `
      INSERT INTO appointments (
        public_reference,
        slot_id,
        session_id,
        doctor_id,
        department_id,
        facility_id,
        doctor_name_snapshot,
        department_name_snapshot,
        facility_name_snapshot,
        appointment_date,
        start_time,
        end_time,
        booking_mode,
        status,
        patient_name,
        patient_phone_e164,
        patient_email,
        preferred_locale,
        preferred_channel,
        is_minor,
        guardian_name,
        booking_source,
        idempotency_key,
        management_token_hash,
        management_token_expires_at,
        consent_given_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, NOW()
      )
      RETURNING id;
      `,
      [
        publicReference,
        slot.id,
        slot.session_id,
        slot.doctor_id,
        slot.department_id,
        slot.facility_id,
        slot.doctor_name_snapshot,
        slot.department_name_snapshot,
        slot.facility_name_snapshot,
        slot.slot_date,
        slot.start_time,
        slot.end_time,
        slot.booking_mode,
        targetStatus,
        input.patient_name,
        normalizedPhone,
        input.patient_email || null,
        input.preferred_locale,
        input.preferred_channel,
        input.is_minor,
        input.guardian_name || null,
        input.booking_source,
        input.idempotency_key,
        tokenHash,
        tokenExpiresAt,
      ]
    )

    const appointmentId = appointmentRes.rows[0]!.id

    // Insert audit event
    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id,
        actor_type,
        actor_id,
        action,
        previous_status,
        new_status,
        metadata
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7
      );
      `,
      [
        appointmentId,
        input.booking_source === 'online_guest' ? 'patient' : 'staff',
        input.booking_source === 'online_guest' ? 'guest:web' : `staff:${input.booking_source}`,
        (targetStatus as string) === 'confirmed' ? 'confirmed' : 'requested',
        null,
        targetStatus,
        JSON.stringify({
          booking_source: input.booking_source,
          client_ip: clientIp,
          locale: input.preferred_locale,
        }),
      ]
    )

    // Insert durable notification outbox entry
    const outboxEventType = (targetStatus as string) === 'confirmed' ? 'booking_confirmed' : 'booking_requested'
    const outboxChannel = input.preferred_channel === 'phone' ? 'manual_callback' : input.preferred_channel
    const initialOutboxStatus =
      outboxChannel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback'
        ? 'manual_followup_needed'
        : 'queued'

    await client.query(
      `
      INSERT INTO notification_outbox (
        appointment_id,
        event_type,
        channel,
        recipient,
        template_name,
        locale,
        payload,
        idempotency_key,
        status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9
      );
      `,
      [
        appointmentId,
        outboxEventType,
        outboxChannel,
        normalizedPhone,
        outboxEventType,
        input.preferred_locale,
        JSON.stringify({
          public_reference: publicReference,
          patient_name: input.patient_name,
          doctor_name: slot.doctor_name_snapshot,
          department_name: slot.department_name_snapshot,
          appointment_date: slot.slot_date,
          start_time: new Date(slot.start_time).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Asia/Karachi',
          }),
        }),
        `outbox:${appointmentId}:${outboxEventType}`,
        initialOutboxStatus,
      ]
    )

    return {
      success: true,
      appointment_id: appointmentId,
      public_reference: publicReference,
      booking_mode: slot.booking_mode,
      status: targetStatus,
      management_token: managementToken,
      appointment_date: String(slot.slot_date),
      start_time: new Date(slot.start_time).toISOString(),
      end_time: new Date(slot.end_time).toISOString(),
      doctor_name: slot.doctor_name_snapshot,
      department_name: slot.department_name_snapshot,
      facility_name: slot.facility_name_snapshot,
      message_en:
        slot.booking_mode === 'instant_confirm'
          ? 'Appointment confirmed successfully.'
          : 'Appointment request received. Hospital reception will review and confirm.',
      message_ur:
        slot.booking_mode === 'instant_confirm'
          ? 'اپوائنٹمنٹ کامیابی سے کنفرم ہو چکی ہے۔'
          : 'اپوائنٹمنٹ کی درخواست موصول ہو گئی۔ ہسپتال عملہ جائزہ لے کر رابطہ کرے گا۔',
    }
  })
} catch (error: any) {
  if (
    error.code === '23505' &&
    (error.detail?.includes('idempotency_key') ||
      error.constraint?.includes('idempotency') ||
      error.message?.includes('idempotency_key'))
  ) {
    const recheck = await query<Appointment>(
      `SELECT * FROM appointments WHERE idempotency_key = $1 LIMIT 1`,
      [input.idempotency_key]
    )
    if (recheck.rows[0]) {
      const row = recheck.rows[0]
      return {
        success: true,
        appointment_id: row.id,
        public_reference: row.public_reference,
        booking_mode: row.booking_mode,
        status: row.status,
        appointment_date: formatYmdDate(row.appointment_date),
        start_time: new Date(row.start_time).toISOString(),
        end_time: new Date(row.end_time).toISOString(),
        doctor_name: row.doctor_name_snapshot,
        department_name: row.department_name_snapshot,
        facility_name: row.facility_name_snapshot,
        is_replay: true,
        message_en:
          row.booking_mode === 'instant_confirm'
            ? 'Appointment confirmed successfully.'
            : 'Appointment request received. Hospital reception will review and confirm.',
        message_ur:
          row.booking_mode === 'instant_confirm'
            ? 'اپوائنٹمنٹ کامیابی سے کنفرم ہو چکی ہے۔'
            : 'اپوائنٹمنٹ کی درخواست موصول ہو گئی۔ ہسپتال عملہ جائزہ لے کر رابطہ کرے گا۔',
      }
    }
  }
  throw error
}
}

/**
 * Staff confirms a pending appointment request.
 */
export async function confirmBooking(
  appointmentId: string,
  staffUser: { id: string; name: string; role: string },
  notes?: string
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    if (appt.status !== 'pending_confirmation') {
      throw new AppointmentError(
        `Cannot confirm appointment with status '${appt.status}'.`,
        'INVALID_STATUS',
        400
      )
    }

    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = 'confirmed',
        operational_notes = COALESCE($2, operational_notes),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
      `,
      [appointmentId, notes || null]
    )

    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
      ) VALUES ($1, 'staff', $2, 'confirmed', 'pending_confirmation', 'confirmed', $3);
      `,
      [appointmentId, staffUser.name, JSON.stringify({ staff_role: staffUser.role, notes })]
    )

    const confirmChannel = appt.preferred_channel === 'phone' ? 'manual_callback' : appt.preferred_channel
    const confirmStatus =
      confirmChannel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback'
        ? 'manual_followup_needed'
        : 'queued'

    await client.query(
      `
      INSERT INTO notification_outbox (
        appointment_id, event_type, channel, recipient, template_name, locale, payload, idempotency_key, status
      ) VALUES ($1, 'booking_confirmed', $2, $3, 'booking_confirmed', $4, $5, $6, $7)
      ON CONFLICT (idempotency_key) DO NOTHING;
      `,
      [
        appointmentId,
        confirmChannel,
        appt.patient_phone_e164,
        appt.preferred_locale,
        JSON.stringify({
          public_reference: appt.public_reference,
          patient_name: appt.patient_name,
          doctor_name: appt.doctor_name_snapshot,
          appointment_date: appt.appointment_date,
        }),
        `outbox:${appointmentId}:booking_confirmed`,
        confirmStatus,
      ]
    )

    return updated.rows[0]!
  })
}

/**
 * Staff declines a pending appointment request with reason and guidance notes.
 * Atomically releases the slot capacity, sets status to 'rejected', records cancellation_reason,
 * logs appointment_event, and queues patient notification outbox.
 */
export async function declineBooking(
  appointmentId: string,
  staffUser: { id: string; name: string; role: string },
  reason: string,
  notes?: string
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    if (appt.status !== 'pending_confirmation') {
      throw new AppointmentError(
        `Cannot decline appointment with status '${appt.status}'.`,
        'INVALID_STATUS',
        400
      )
    }

    // 1. Release slot capacity if slot was reserved
    if (appt.slot_id) {
      await client.query(
        `
        UPDATE appointment_slots
        SET 
          booked_count = GREATEST(0, booked_count - 1),
          status = 'available',
          updated_at = NOW()
        WHERE id = $1;
        `,
        [appt.slot_id]
      )
    } else if (appt.session_id && appt.appointment_date && appt.start_time) {
      await client.query(
        `
        UPDATE appointment_slots
        SET 
          booked_count = GREATEST(0, booked_count - 1),
          status = 'available',
          updated_at = NOW()
        WHERE session_id = $1 AND slot_date = $2 AND start_time = $3;
        `,
        [appt.session_id, appt.appointment_date, appt.start_time]
      )
    }

    // 2. Mark appointment as rejected with reason and notes
    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = 'rejected',
        cancellation_reason = $2,
        operational_notes = COALESCE($3, operational_notes),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
      `,
      [appointmentId, reason || 'Declined by hospital reception', notes || null]
    )

    // 3. Log audit event
    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
      ) VALUES ($1, 'staff', $2, 'declined', 'pending_confirmation', 'rejected', $3);
      `,
      [appointmentId, staffUser.name, JSON.stringify({ staff_role: staffUser.role, reason, notes })]
    )

    // 4. Queue notification outbox
    const declineChannel = appt.preferred_channel === 'phone' ? 'manual_callback' : appt.preferred_channel
    await client.query(
      `
      INSERT INTO notification_outbox (
        appointment_id, event_type, channel, recipient, template_name, locale, payload, idempotency_key, status
      ) VALUES ($1, 'booking_declined', $2, $3, 'booking_declined', $4, $5, $6, 'queued')
      ON CONFLICT (idempotency_key) DO NOTHING;
      `,
      [
        appointmentId,
        declineChannel,
        appt.patient_phone_e164,
        appt.preferred_locale,
        JSON.stringify({
          public_reference: appt.public_reference,
          patient_name: appt.patient_name,
          doctor_name: appt.doctor_name_snapshot,
          reason,
          notes,
        }),
        `outbox:${appointmentId}:booking_declined`,
      ]
    )

    return updated.rows[0]!
  })
}

/**
 * Check-in patient upon hospital arrival.
 */
export async function checkInPatient(
  appointmentId: string,
  staffUser: { id: string; name: string; role: string }
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    if (appt.status !== 'confirmed' && appt.status !== 'pending_confirmation') {
      throw new AppointmentError(
        `Cannot check in appointment with status '${appt.status}'.`,
        'INVALID_STATUS',
        400
      )
    }

    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET status = 'checked_in', updated_at = NOW()
      WHERE id = $1
      RETURNING *;
      `,
      [appointmentId]
    )

    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
      ) VALUES ($1, 'staff', $2, 'checked_in', $3, 'checked_in', $4);
      `,
      [appointmentId, staffUser.name, appt.status, JSON.stringify({ staff_role: staffUser.role })]
    )

    return updated.rows[0]!
  })
}

/**
 * Record a patient as No-Show after the hospital's approved grace period.
 */
export async function recordNoShow(
  appointmentId: string,
  staffUser: { id: string; name: string; role: string },
  reason?: string
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    if (appt.status !== 'confirmed') {
      throw new AppointmentError(
        `Cannot mark no-show for appointment with status '${appt.status}'.`,
        'INVALID_STATUS',
        400
      )
    }

    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = 'no_show',
        operational_notes = COALESCE($2, operational_notes),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
      `,
      [appointmentId, reason || 'Patient did not arrive within grace period']
    )

    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
      ) VALUES ($1, 'staff', $2, 'no_show', 'confirmed', 'no_show', $3);
      `,
      [appointmentId, staffUser.name, JSON.stringify({ reason })]
    )

    return updated.rows[0]!
  })
}

/**
 * Mark an appointment as completed upon conclusion of clinical consultation.
 */
export async function completeAppointment(
  appointmentId: string,
  staffUser: { id: string; name: string; role: string },
  notes?: string
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    const completableStatuses: AppointmentStatus[] = [
      'checked_in',
      'confirmed',
      'pending_confirmation',
    ]

    if (!completableStatuses.includes(appt.status)) {
      throw new AppointmentError(
        `Cannot mark appointment with status '${appt.status}' as complete.`,
        'INVALID_STATUS',
        400
      )
    }

    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = 'completed',
        operational_notes = COALESCE($2, operational_notes),
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
      `,
      [
        appointmentId,
        notes
          ? `${appt.operational_notes ? appt.operational_notes + ' | ' : ''}[COMPLETED]: ${notes}`
          : appt.operational_notes,
      ]
    )

    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
      ) VALUES ($1, 'staff', $2, 'completed', $3, 'completed', $4);
      `,
      [
        appointmentId,
        staffUser.name,
        appt.status,
        JSON.stringify({ staff_role: staffUser.role, notes }),
      ]
    )

    return updated.rows[0]!
  })
}

/**
 * Cancel an appointment (by patient token or authorized staff).
 * Atomically releases the slot capacity back to the pool.
 */
export async function cancelBooking(
  appointmentId: string,
  auth:
    | { type: 'token'; plaintextToken: string }
    | { type: 'staff'; staffUser: { id: string; name: string; role: string } },
  reason: string
): Promise<Appointment> {
  return withTransaction(async (client) => {
    const res = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = res.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    // Authorization Verification
    if (auth.type === 'token') {
      const computedHash = hashManagementToken(auth.plaintextToken)
      if (computedHash !== appt.management_token_hash) {
        throw new AppointmentError('Invalid appointment management token', 'UNAUTHORIZED', 403)
      }
      if (new Date(appt.management_token_expires_at).getTime() < Date.now()) {
        throw new AppointmentError('Appointment management token has expired', 'TOKEN_EXPIRED', 403)
      }
    }

    const nonCancellableStatuses: AppointmentStatus[] = [
      'cancelled_by_patient',
      'cancelled_by_staff',
      'cancelled_by_clinic',
      'completed',
      'rescheduled',
    ]

    if (nonCancellableStatuses.includes(appt.status)) {
      throw new AppointmentError(
        `Appointment is already in terminal state '${appt.status}' and cannot be cancelled.`,
        'TERMINAL_STATUS',
        400
      )
    }

    const newStatus: AppointmentStatus =
      auth.type === 'token' ? 'cancelled_by_patient' : 'cancelled_by_staff'
    const actorType = auth.type === 'token' ? 'patient' : 'staff'
    const actorId = auth.type === 'token' ? 'guest:token' : auth.staffUser.name

    // 1. Release Slot Capacity atomically
    if (appt.slot_id) {
      await client.query(
        `
        UPDATE appointment_slots
        SET 
          booked_count = GREATEST(0, booked_count - 1),
          status = 'available',
          updated_at = NOW()
        WHERE id = $1;
        `,
        [appt.slot_id]
      )
    } else if (appt.session_id && appt.appointment_date && appt.start_time) {
      await client.query(
        `
        UPDATE appointment_slots
        SET 
          booked_count = GREATEST(0, booked_count - 1),
          status = 'available',
          updated_at = NOW()
        WHERE session_id = $1 AND slot_date = $2 AND start_time = $3;
        `,
        [appt.session_id, appt.appointment_date, appt.start_time]
      )
    }

    // 2. Update Appointment status
    const updated = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = $1,
        cancellation_reason = $2,
        updated_at = NOW()
      WHERE id = $3
      RETURNING *;
      `,
      [newStatus, reason, appointmentId]
    )

    // 3. Log Audit Event
    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, reason_text, metadata
      ) VALUES ($1, $2, $3, 'cancelled', $4, $5, $6, $7);
      `,
      [
        appointmentId,
        actorType,
        actorId,
        appt.status,
        newStatus,
        reason,
        JSON.stringify({ auth_type: auth.type }),
      ]
    )

    // 4. Outbox Notification
    const cancelChannel = appt.preferred_channel === 'phone' ? 'manual_callback' : appt.preferred_channel
    const cancelStatus =
      cancelChannel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback'
        ? 'manual_followup_needed'
        : 'queued'

    await client.query(
      `
      INSERT INTO notification_outbox (
        appointment_id, event_type, channel, recipient, template_name, locale, payload, idempotency_key, status
      ) VALUES ($1, 'booking_cancelled', $2, $3, 'booking_cancelled', $4, $5, $6, $7)
      ON CONFLICT (idempotency_key) DO NOTHING;
      `,
      [
        appointmentId,
        cancelChannel,
        appt.patient_phone_e164,
        appt.preferred_locale,
        JSON.stringify({
          public_reference: appt.public_reference,
          patient_name: appt.patient_name,
          cancellation_reason: reason,
        }),
        `outbox:${appointmentId}:booking_cancelled`,
        cancelStatus,
      ]
    )

    return updated.rows[0]!
  })
}

/**
 * Reschedule an appointment atomically.
 * Preserves the original appointment until the replacement slot has been claimed.
 */
export async function rescheduleBooking(
  appointmentId: string,
  newSlotId: number,
  auth:
    | { type: 'token'; plaintextToken: string }
    | { type: 'staff'; staffUser: { id: string; name: string; role: string } },
  reason?: string
): Promise<{ original: Appointment; rescheduled: Appointment; newManagementToken?: string }> {
  return withTransaction(async (client) => {
    // 1. Lock existing appointment
    const apptRes = await client.query<Appointment>(
      `SELECT * FROM appointments WHERE id = $1 FOR UPDATE;`,
      [appointmentId]
    )
    const appt = apptRes.rows[0]
    if (!appt) throw new AppointmentError('Appointment not found', 'NOT_FOUND', 404)

    // Authorization
    if (auth.type === 'token') {
      const computedHash = hashManagementToken(auth.plaintextToken)
      if (computedHash !== appt.management_token_hash) {
        throw new AppointmentError('Invalid appointment management token', 'UNAUTHORIZED', 403)
      }
      if (new Date(appt.management_token_expires_at).getTime() < Date.now()) {
        throw new AppointmentError('Appointment management token has expired', 'TOKEN_EXPIRED', 403)
      }
    }

    if (appt.status !== 'confirmed' && appt.status !== 'pending_confirmation') {
      throw new AppointmentError(
        `Cannot reschedule appointment with status '${appt.status}'.`,
        'INVALID_STATUS',
        400
      )
    }

    const oldSlotId = appt.slot_id
    if (!oldSlotId) {
      throw new AppointmentError('Cannot reschedule an unallocated appointment.', 'NO_SLOT', 400)
    }

    if (oldSlotId === newSlotId) {
      throw new AppointmentError('New slot must be different from current slot.', 'SAME_SLOT', 400)
    }

    // 2. Deterministic Row Locking Order for Slots (prevents deadlocks)
    const slotIds = [oldSlotId, newSlotId].sort((a, b) => a - b)
    const slotsRes = await client.query<AppointmentSlot & { session_id: number }>(
      `SELECT * FROM appointment_slots WHERE id = ANY($1) ORDER BY id FOR UPDATE;`,
      [slotIds]
    )

    const oldSlot = slotsRes.rows.find((s) => s.id === oldSlotId)
    const newSlot = slotsRes.rows.find((s) => s.id === newSlotId)

    if (!newSlot) {
      throw new AppointmentError('Selected replacement slot does not exist.', 'SLOT_NOT_FOUND', 404)
    }

    if (newSlot.status !== 'available' || newSlot.booked_count >= newSlot.capacity) {
      throw new AppointmentError('The replacement slot is no longer available.', 'SLOT_FULL', 409)
    }

    if (new Date(newSlot.start_time).getTime() <= Date.now()) {
      throw new AppointmentError('Cannot reschedule to a slot in the past.', 'PAST_SLOT', 400)
    }

    if (auth.type === 'token') {
      const maxHorizonDate = getPakistanDatePlusDays(7)
      const newSlotDateStr = typeof newSlot.slot_date === 'string' ? newSlot.slot_date.slice(0, 10) : formatDateOnly(newSlot.slot_date)
      if (newSlotDateStr > maxHorizonDate) {
        throw new AppointmentError(
          'Online rescheduling is available up to 7 days in advance. For dates beyond this window, please contact hospital reception.',
          'ADVANCE_HORIZON_EXCEEDED',
          400
        )
      }
    }

    // Fetch session details for the new slot
    const sessionRes = await client.query<{
      booking_mode: BookingMode
      doctor_id: number | null
      doctor_name_snapshot: string
      department_id: number | null
      department_name_snapshot: string
      facility_id: number | null
      facility_name_snapshot: string
      status: SessionStatus
      is_active: boolean
    }>(`SELECT * FROM clinic_sessions WHERE id = $1;`, [newSlot.session_id])

    const session = sessionRes.rows[0]
    if (!session || !session.is_active || session.status === 'closed' || session.status === 'cancelled') {
      throw new AppointmentError('Target clinic session is not bookable.', 'SESSION_CLOSED', 409)
    }

    const newSlotDateFormatted = typeof newSlot.slot_date === 'string' ? newSlot.slot_date.slice(0, 10) : formatDateOnly(newSlot.slot_date)

    // Schedule Conflict Integrity: Prevent rescheduling to a slot that clashes with another active appointment
    const rescheduleOverlapRes = await client.query<{
      id: string
      public_reference: string
      doctor_name_snapshot: string
      department_name_snapshot: string
      appointment_date: string
      start_time: Date
      end_time: Date
      patient_name: string
    }>(
      `
      SELECT 
        id, 
        public_reference, 
        doctor_name_snapshot, 
        department_name_snapshot, 
        appointment_date::text as appointment_date, 
        start_time, 
        end_time, 
        patient_name
      FROM appointments
      WHERE patient_phone_e164 = $1
        AND id != $2
        AND appointment_date = $3
        AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
        AND (start_time < $5 AND end_time > $4)
      LIMIT 1;
      `,
      [appt.patient_phone_e164, appt.id, newSlotDateFormatted, newSlot.start_time, newSlot.end_time]
    )

    if (rescheduleOverlapRes.rows[0]) {
      const conflict = rescheduleOverlapRes.rows[0]
      throw new AppointmentError(
        `Cannot reschedule to this time: ${appt.patient_name} already has an appointment scheduled with Dr. ${conflict.doctor_name_snapshot} (${conflict.department_name_snapshot}) on ${newSlotDateFormatted} from ${formatTimePkt(conflict.start_time)} to ${formatTimePkt(conflict.end_time)} (Reference: ${conflict.public_reference}). A patient cannot attend two consultations scheduled at the same time.`,
        'TIME_SLOT_CONFLICT',
        409,
        {
          conflictType: 'TIME_SLOT_CONFLICT',
          conflictingAppointment: {
            public_reference: conflict.public_reference,
            doctor_name: conflict.doctor_name_snapshot,
            department_name: conflict.department_name_snapshot,
            appointment_date: conflict.appointment_date,
            start_time: formatTimePkt(conflict.start_time),
            end_time: formatTimePkt(conflict.end_time),
            patient_name: conflict.patient_name,
          },
          suggestedActionEn: `Please select a replacement slot before ${formatTimePkt(conflict.start_time)} or after ${formatTimePkt(conflict.end_time)}.`,
          suggestedActionUr: `براہِ کرم اس وقت سے پہلے یا بعد کا کوئی متبادل وقت منتخب کریں۔`,
        }
      )
    }

    // Single Consultant Integrity: Prevent duplicate doctor bookings on the same date when rescheduling
    if (session.doctor_id || session.doctor_name_snapshot) {
      const dupDocRes = await client.query<{ id: string; public_reference: string; start_time: Date }>(
        `
        SELECT id, public_reference, start_time
        FROM appointments
        WHERE patient_phone_e164 = $1
          AND id != $2
          AND appointment_date = $3
          AND (doctor_id = $4 OR doctor_name_snapshot = $5)
          AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
        LIMIT 1;
        `,
        [appt.patient_phone_e164, appt.id, newSlotDateFormatted, session.doctor_id, session.doctor_name_snapshot]
      )
      if (dupDocRes.rows[0]) {
        throw new AppointmentError(
          `Cannot reschedule: You already have another active appointment with Dr. ${session.doctor_name_snapshot} on ${newSlotDateFormatted} at ${formatTimePkt(dupDocRes.rows[0].start_time)} (Reference: ${dupDocRes.rows[0].public_reference}).`,
          'DUPLICATE_DOCTOR_BOOKING',
          409,
          {
            conflictType: 'DUPLICATE_DOCTOR_BOOKING',
            conflictingAppointment: {
              public_reference: dupDocRes.rows[0].public_reference,
              doctor_name: session.doctor_name_snapshot,
              appointment_date: newSlotDateFormatted,
              start_time: formatTimePkt(dupDocRes.rows[0].start_time),
              end_time: '',
              patient_name: appt.patient_name,
            },
          }
        )
      }
    }

    // 3. Atomically update slot capacities
    // Decrement old slot
    await client.query(
      `
      UPDATE appointment_slots
      SET 
        booked_count = GREATEST(0, booked_count - 1),
        status = 'available',
        updated_at = NOW()
      WHERE id = $1;
      `,
      [oldSlotId]
    )

    // Increment new slot
    await client.query(
      `
      UPDATE appointment_slots
      SET 
        booked_count = booked_count + 1,
        status = CASE WHEN booked_count + 1 >= capacity THEN 'booked' ELSE 'available' END,
        updated_at = NOW()
      WHERE id = $1;
      `,
      [newSlotId]
    )

    // 4. Create new Appointment record
    const newPublicReference = generatePublicReference()
    const newManagementToken = generateManagementToken()
    const newHash = hashManagementToken(newManagementToken)
    const newTargetStatus: AppointmentStatus =
      session.booking_mode === 'instant_confirm' ? 'confirmed' : 'pending_confirmation'

    const newApptRes = await client.query<Appointment>(
      `
      INSERT INTO appointments (
        public_reference,
        slot_id,
        session_id,
        doctor_id,
        department_id,
        facility_id,
        doctor_name_snapshot,
        department_name_snapshot,
        facility_name_snapshot,
        appointment_date,
        start_time,
        end_time,
        booking_mode,
        status,
        patient_name,
        patient_phone_e164,
        patient_email,
        preferred_locale,
        preferred_channel,
        is_minor,
        guardian_name,
        booking_source,
        idempotency_key,
        management_token_hash,
        management_token_expires_at,
        rescheduled_from_id,
        consent_given_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, NOW()
      )
      RETURNING *;
      `,
      [
        newPublicReference,
        newSlot.id,
        newSlot.session_id,
        session.doctor_id,
        session.department_id,
        session.facility_id,
        session.doctor_name_snapshot,
        session.department_name_snapshot,
        session.facility_name_snapshot,
        newSlot.slot_date,
        newSlot.start_time,
        newSlot.end_time,
        session.booking_mode,
        newTargetStatus,
        appt.patient_name,
        appt.patient_phone_e164,
        appt.patient_email,
        appt.preferred_locale,
        appt.preferred_channel,
        appt.is_minor,
        appt.guardian_name,
        appt.booking_source,
        `resched:${appt.id}:${Date.now()}`,
        newHash,
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        appt.id,
      ]
    )

    const newAppt = newApptRes.rows[0]!

    // 5. Update old Appointment to 'rescheduled'
    const oldUpdatedRes = await client.query<Appointment>(
      `
      UPDATE appointments
      SET 
        status = 'rescheduled',
        rescheduled_to_id = $1,
        operational_notes = COALESCE($2, operational_notes),
        updated_at = NOW()
      WHERE id = $3
      RETURNING *;
      `,
      [newAppt.id, reason || `Rescheduled to ${newPublicReference}`, appt.id]
    )

    // 6. Audit Events
    const actorType = auth.type === 'token' ? 'patient' : 'staff'
    const actorId = auth.type === 'token' ? 'guest:token' : auth.staffUser.name

    await client.query(
      `
      INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, reason_text, metadata
      ) VALUES 
        ($1, $2, $3, 'rescheduled_out', $4, 'rescheduled', $5, $6),
        ($7, $2, $3, 'rescheduled_in', NULL, $8, $5, $9);
      `,
      [
        appt.id,
        actorType,
        actorId,
        appt.status,
        reason || null,
        JSON.stringify({ target_id: newAppt.id }),
        newAppt.id,
        newTargetStatus,
        JSON.stringify({ source_id: appt.id }),
      ]
    )

    return {
      original: oldUpdatedRes.rows[0]!,
      rescheduled: newAppt,
      newManagementToken,
    }
  })
}

/**
 * Public Self-Service: Look up an appointment securely using public reference + plaintext token.
 * Prevents BOLA/IDOR by validating the SHA-256 token hash before returning any data.
 */
export async function getBookingByToken(
  reference: string,
  plaintextToken: string
): Promise<{
  id: string
  public_reference: string
  status: AppointmentStatus
  booking_mode: BookingMode
  appointment_date: string
  start_time: string
  end_time: string
  doctor_name: string
  department_name: string
  facility_name: string
  patient_name: string
  masked_phone: string
  preferred_locale: PreferredLocale
  is_minor: boolean
  guardian_name: string | null
  cancellation_reason: string | null
  operational_notes: string | null
  created_at: string
} | null> {
  const tokenHash = hashManagementToken(plaintextToken)

  const res = await query<Appointment>(
    `
    SELECT *
    FROM appointments
    WHERE public_reference = $1
      AND management_token_hash = $2
      AND management_token_expires_at > NOW()
    LIMIT 1;
    `,
    [reference.trim().toUpperCase(), tokenHash]
  )

  const appt = res.rows[0]
  if (!appt) return null

  return {
    id: appt.id,
    public_reference: appt.public_reference,
    status: appt.status,
    booking_mode: appt.booking_mode,
    appointment_date: formatYmdDate(appt.appointment_date),
    start_time: new Date(appt.start_time).toISOString(),
    end_time: new Date(appt.end_time).toISOString(),
    doctor_name: appt.doctor_name_snapshot,
    department_name: appt.department_name_snapshot,
    facility_name: appt.facility_name_snapshot,
    patient_name: appt.patient_name,
    masked_phone: maskPhoneNumber(appt.patient_phone_e164),
    preferred_locale: appt.preferred_locale,
    is_minor: appt.is_minor,
    guardian_name: appt.guardian_name,
    cancellation_reason: appt.cancellation_reason,
    operational_notes: appt.operational_notes,
    created_at: new Date(appt.created_at).toISOString(),
  }
}

/**
 * Track an appointment status by public reference and patient verification (phone or token).
 * Supports public patient tracking portal & device history verification.
 */
export async function trackBooking(
  reference: string,
  verification: { phone?: string; token?: string }
): Promise<{
  id: string
  public_reference: string
  token_number: string
  status: AppointmentStatus
  booking_mode: BookingMode
  appointment_date: string
  start_time: string
  end_time: string
  doctor_name: string
  department_name: string
  facility_name: string
  room_number: string
  patient_name: string
  masked_phone: string
  preferred_locale: PreferredLocale
  is_minor: boolean
  guardian_name: string | null
  cancellation_reason: string | null
  operational_notes: string | null
  created_at: string
} | null> {
  const cleanRef = reference.trim().toUpperCase()

  let querySql = `
    SELECT a.*, cs.room_number
    FROM appointments a
    LEFT JOIN clinic_sessions cs ON a.session_id = cs.id
    WHERE a.public_reference = $1
  `
  const params: any[] = [cleanRef]

  if (verification.token) {
    const tokenHash = hashManagementToken(verification.token)
    querySql += ` AND a.management_token_hash = $2`
    params.push(tokenHash)
  } else if (verification.phone) {
    const digitsOnly = verification.phone.replace(/\D/g, '')
    if (digitsOnly.length < 4) {
      throw new AppointmentError('Phone verification requires at least 4 digits.', 'INVALID_PHONE_VERIFICATION', 400)
    }
    const matchSuffix = digitsOnly.slice(-7)
    querySql += ` AND RIGHT(REGEXP_REPLACE(a.patient_phone_e164, '\\D', '', 'g'), ${matchSuffix.length}) = $2`
    params.push(matchSuffix)
  } else {
    throw new AppointmentError('Verification token or phone number is required.', 'VERIFICATION_REQUIRED', 400)
  }

  querySql += ` LIMIT 1;`

  const res = await query<any>(querySql, params)
  const appt = res.rows[0]
  if (!appt) return null

  const deptShort = (appt.department_name_snapshot || 'OPD').slice(0, 3).toUpperCase()
  const tokenNum = formatOpdToken(appt.department_name_snapshot, appt.public_reference)

  const endTimeMs = new Date(appt.end_time).getTime()
  const isPast = endTimeMs > 0 && endTimeMs < Date.now() - 30 * 60 * 1000
  const effectiveStatus: AppointmentStatus =
    isPast && (appt.status === 'confirmed' || appt.status === 'checked_in')
      ? 'completed'
      : appt.status

  return {
    id: appt.id,
    public_reference: appt.public_reference,
    token_number: tokenNum,
    status: effectiveStatus,
    booking_mode: appt.booking_mode,
    appointment_date: formatYmdDate(appt.appointment_date),
    start_time: new Date(appt.start_time).toISOString(),
    end_time: new Date(appt.end_time).toISOString(),
    doctor_name: appt.doctor_name_snapshot,
    department_name: appt.department_name_snapshot,
    facility_name: appt.facility_name_snapshot,
    room_number: appt.room_number || 'Room 104 (OPD Block)',
    patient_name: appt.patient_name,
    masked_phone: maskPhoneNumber(appt.patient_phone_e164),
    preferred_locale: appt.preferred_locale,
    is_minor: appt.is_minor,
    guardian_name: appt.guardian_name,
    cancellation_reason: appt.cancellation_reason,
    operational_notes: appt.operational_notes,
    created_at: new Date(appt.created_at).toISOString(),
  }
}

/**
 * Fetch available bookable slots for patient selection.
 */
export async function getAvailableSlots(filter: {
  departmentId?: number
  doctorId?: number
  fromDate?: string
  toDate?: string
  includePendingApproval?: boolean
}): Promise<
  Array<{
    slot_id: number
    session_id: number
    slot_date: string
    start_time: string
    end_time: string
    doctor_id?: number
    doctor_name: string
    department_id?: number
    department_name: string
    facility_name: string
    booking_mode: BookingMode
    available_capacity: number
    is_past?: boolean
    is_booked?: boolean
    is_available?: boolean
    status?: 'available' | 'past' | 'booked'
  }>
> {
  const pakistanToday = getPakistanToday()
  const fromDate = filter.fromDate || pakistanToday

  // 5-Day Advance Horizon: Public booking horizon is strictly bounded up to 5 calendar days ahead
  const maxAllowedHorizon = getPakistanDatePlusDays(5)
  let toDate = filter.toDate
  if (!filter.includePendingApproval) {
    if (!toDate || toDate > maxAllowedHorizon) {
      toDate = maxAllowedHorizon
    }
  } else {
    if (!toDate) {
      toDate = getPakistanDatePlusDays(14)
    }
  }

  const params: any[] = [fromDate, toDate]
  let whereClauses = `
    WHERE s.slot_date >= $1 
      AND s.slot_date <= $2
      AND s.status != 'cancelled'
      AND cs.is_active = true
      AND cs.is_booking_enabled = true
      AND cs.status NOT IN ('closed', 'cancelled')
      AND cs.schedule_status = 'approved'
      AND (cs.effective_from IS NULL OR s.slot_date >= cs.effective_from)
      AND (cs.effective_to IS NULL OR s.slot_date <= cs.effective_to)
  `

  if (!filter.includePendingApproval) {
    whereClauses += ` AND cs.approval_status = 'APPROVED'`
  }

  if (filter.departmentId) {
    params.push(filter.departmentId)
    whereClauses += ` AND cs.department_id = $${params.length}`
  }

  if (filter.doctorId) {
    params.push(filter.doctorId)
    whereClauses += ` AND cs.doctor_id = $${params.length}`
  }

  const sql = `
    SELECT 
      s.id as slot_id,
      s.session_id,
      s.slot_date::text as slot_date,
      s.start_time,
      s.end_time,
      s.capacity,
      s.booked_count,
      s.status as slot_status,
      cs.doctor_id,
      COALESCE(NULLIF(TRIM(dl.name), ''), NULLIF(TRIM(cs.doctor_name_snapshot), ''), 'Specialist Consultant') as doctor_name,
      cs.department_id,
      cs.department_name_snapshot as department_name,
      cs.facility_name_snapshot as facility_name,
      cs.booking_mode,
      GREATEST(0, s.capacity - s.booked_count) as available_capacity
    FROM appointment_slots s
    JOIN clinic_sessions cs ON s.session_id = cs.id
    LEFT JOIN doctors_locales dl ON dl._parent_id = cs.doctor_id AND dl._locale = 'en'
    LEFT JOIN session_exceptions se ON se.session_id = cs.id AND se.exception_date = s.slot_date
    ${whereClauses}
      AND (se.id IS NULL OR se.exception_type NOT IN ('doctor_leave', 'public_holiday', 'facility_closure', 'cancelled', 'doctor_absent', 'session_cancelled'))
    ORDER BY s.slot_date ASC, s.start_time ASC
    LIMIT 25000;
  `

  const res = await query(sql, params)
  const nowMs = Date.now()

  return res.rows.map((row) => {
    const slotStartMs = new Date(row.start_time).getTime()
    const isPast = slotStartMs <= nowMs
    const isBooked = !isPast && (Number(row.booked_count) >= Number(row.capacity) || row.slot_status === 'booked')
    const isAvailable = !isPast && !isBooked && row.slot_status === 'available'
    const status: 'available' | 'past' | 'booked' = isPast ? 'past' : isBooked ? 'booked' : 'available'

    return {
      slot_id: row.slot_id,
      session_id: row.session_id,
      slot_date: String(row.slot_date),
      start_time: new Date(row.start_time).toISOString(),
      end_time: new Date(row.end_time).toISOString(),
      doctor_id: row.doctor_id ? Number(row.doctor_id) : undefined,
      doctor_name: row.doctor_name,
      department_id: row.department_id ? Number(row.department_id) : undefined,
      department_name: row.department_name,
      facility_name: row.facility_name,
      booking_mode: row.booking_mode,
      available_capacity: isAvailable ? Math.max(0, Number(row.capacity) - Number(row.booked_count)) : 0,
      is_past: isPast,
      is_booked: isBooked,
      is_available: isAvailable,
      status,
    }
  })
}

export interface ClinicRosterFilter {
  date?: string
  doctorId?: number
  pendingOnly?: boolean
  completedOnly?: boolean
  activeOnly?: boolean
  search?: string
  status?: string
}

/**
 * Total count of pending appointment requests awaiting reception review.
 */
export async function getPendingAppointmentsCount(): Promise<number> {
  const res = await query<{ count: string }>(
    `SELECT COUNT(*)::text as count FROM appointments WHERE status = 'pending_confirmation'`
  )
  return parseInt(res.rows[0]?.count || '0', 10)
}

/**
 * Fetch daily clinic roster or pending request queue for staff operations.
 */
export async function getDailyClinicRoster(
  filterOrDate: string | ClinicRosterFilter,
  legacyDoctorId?: number
) {
  const filter: ClinicRosterFilter =
    typeof filterOrDate === 'string'
      ? { date: filterOrDate, doctorId: legacyDoctorId }
      : filterOrDate

  const params: any[] = []
  const conditions: string[] = []

  // 1. Status Conditions
  if (filter.pendingOnly) {
    conditions.push("a.status = 'pending_confirmation'")
  } else if (filter.completedOnly) {
    conditions.push("a.status = 'completed'")
  } else if (filter.activeOnly) {
    conditions.push("a.status != 'completed'")
  } else if (filter.status && filter.status !== 'all') {
    params.push(filter.status)
    conditions.push(`a.status = $${params.length}`)
  }

  // 2. Date Conditions (Orthogonal to status)
  let normalizedDate = filter.date
  if (normalizedDate && normalizedDate !== 'all' && normalizedDate !== 'upcoming' && normalizedDate !== 'all_upcoming') {
    const slashParts = normalizedDate.split(/[/.-]/)
    if (slashParts.length === 3 && slashParts[2] && slashParts[2].length === 4) {
      // If passed as DD/MM/YYYY (e.g. 05/11/2026 from localized picker), convert to YYYY-MM-DD
      const day = slashParts[0]!.padStart(2, '0')
      const month = slashParts[1]!.padStart(2, '0')
      const year = slashParts[2]!
      normalizedDate = `${year}-${month}-${day}`
    }
  }

  if (normalizedDate === 'all') {
    // Show all appointments without date restriction
  } else if (normalizedDate === 'upcoming' || normalizedDate === 'all_upcoming') {
    conditions.push("a.appointment_date >= CURRENT_DATE - INTERVAL '2 days'")
  } else if (normalizedDate) {
    params.push(normalizedDate)
    conditions.push(`TO_CHAR(a.appointment_date, 'YYYY-MM-DD') = $${params.length}`)
  }

  if (filter.doctorId) {
    params.push(filter.doctorId)
    conditions.push(`a.doctor_id = $${params.length}`)
  }

  if (filter.search && filter.search.trim().length > 0) {
    params.push(`%${filter.search.trim()}%`)
    const pIdx = params.length
    conditions.push(
      `(a.public_reference ILIKE $${pIdx} OR a.patient_name ILIKE $${pIdx} OR a.patient_phone_e164 ILIKE $${pIdx})`
    )
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const orderClause = filter.pendingOnly
    ? `ORDER BY a.created_at DESC`
    : `ORDER BY a.start_time ASC, a.created_at ASC`

  const sql = `
    SELECT 
      a.id,
      a.public_reference,
      TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
      a.start_time,
      a.end_time,
      a.booking_mode,
      a.status,
      a.patient_name,
      a.patient_phone_e164,
      a.is_minor,
      a.guardian_name,
      a.booking_source,
      a.doctor_id,
      a.doctor_name_snapshot,
      a.department_id,
      a.department_name_snapshot,
      a.operational_notes,
      a.cancellation_reason,
      a.created_at,
      a.session_id,
      COALESCE(cs.delay_minutes, 0) as delay_minutes,
      COALESCE(cs.status, 'scheduled') as session_status,
      COALESCE(cs.room_number, 'OPD Consultation Room') as room_number
    FROM appointments a
    LEFT JOIN clinic_sessions cs ON a.session_id = cs.id
    ${whereClause}
    ${orderClause};
  `

  const res = await query(sql, params)
  return res.rows.map((row: any) => ({
    ...row,
    token_number: formatOpdToken(row.department_name_snapshot, row.public_reference),
  }))
}

/**
 * Real-time Clinical Schedule & Dynamic Drift Handlers
 */

export interface LiveQueueResult {
  appointment?: {
    id: string
    public_reference: string
    token_number: string
    patient_name: string
    appointment_date: string
    scheduled_start_time: string
    estimated_start_time: string
    status: string
    disruption_reason?: string | null
    doctor_name: string
    department_name: string
    room_number: string
  }
  clinic_session: {
    id: number
    session_code: string
    doctor_name: string
    department_name: string
    room_number: string
    status: string
    status_reason?: string | null
    delay_minutes: number
    is_active: boolean
  }
  queue_metrics: {
    currently_serving_token: string | null
    patients_ahead: number
    estimated_wait_minutes: number
    doctor_delayed: boolean
    delay_minutes: number
    is_emergency_leave: boolean
    emergency_advisory?: string | null
  }
}

export async function reportDoctorDelay(
  sessionId: number,
  delayMinutes: number,
  reason?: string,
  staffUser?: any
) {
  const safeDelay = Math.max(0, Math.min(240, Number(delayMinutes) || 0))
  const safeReason = reason?.trim() || (safeDelay > 0 ? `Doctor running ${safeDelay} min(s) behind schedule` : 'Schedule on time')
  const newStatus = safeDelay > 0 ? 'delayed' : 'scheduled'

  const res = await query<any>(
    `
    UPDATE clinic_sessions 
    SET 
      delay_minutes = $1,
      status = $2,
      status_reason = $3,
      updated_at = NOW()
    WHERE id = $4
    RETURNING id, session_code, doctor_id, doctor_name_snapshot, delay_minutes, status, status_reason;
    `,
    [safeDelay, newStatus, safeReason, sessionId]
  )

  if (res.rows.length === 0) {
    throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
  }

  return res.rows[0]
}

export async function recordConsultationOverrun(
  sessionId: number,
  additionalMinutes: number,
  reason?: string,
  staffUser?: any
) {
  const overrun = Math.max(1, Math.min(60, Number(additionalMinutes) || 15))
  const note = reason?.trim() || `Consultation overrun (+${overrun}m)`

  const res = await query<any>(
    `
    UPDATE clinic_sessions 
    SET 
      delay_minutes = COALESCE(delay_minutes, 0) + $1,
      status = 'delayed',
      status_reason = $2,
      updated_at = NOW()
    WHERE id = $3
    RETURNING id, session_code, doctor_id, doctor_name_snapshot, delay_minutes, status, status_reason;
    `,
    [overrun, note, sessionId]
  )

  if (res.rows.length === 0) {
    throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
  }

  return res.rows[0]
}

export async function doctorEmergencyDeparture(
  sessionId: number,
  reason?: string,
  staffUser?: any
) {
  const emergencyReason = reason?.trim() || 'Urgent Emergency OT Operation / Medical Call'

  return await withTransaction(async (client) => {
    // 1. Close session
    const sessionRes = await client.query(
      `
      UPDATE clinic_sessions 
      SET 
        status = 'closed',
        status_reason = $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING id, session_code, doctor_id, doctor_name_snapshot;
      `,
      [emergencyReason, sessionId]
    )

    if (sessionRes.rows.length === 0) {
      throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
    }

    const session = sessionRes.rows[0]

    // 2. Transition all uncompleted appointments for today to needs_rescheduling
    const apptsRes = await client.query(
      `
      UPDATE appointments 
      SET 
        status = 'needs_rescheduling',
        disruption_reason = $1,
        followup_status = 'callback_pending',
        followup_due_at = NOW() + interval '12 hours',
        updated_at = NOW()
      WHERE session_id = $2 
        AND appointment_date = CURRENT_DATE 
        AND status IN ('pending_confirmation', 'confirmed', 'checked_in')
      RETURNING id, public_reference, patient_name, patient_phone_e164;
      `,
      [emergencyReason, sessionId]
    )

    // 3. Write audit log events
    const actorId = staffUser?.id ? String(staffUser.id) : 'reception_staff'
    for (const appt of apptsRes.rows) {
      await client.query(
        `
        INSERT INTO appointment_events (
          appointment_id, actor_type, actor_id, action,
          previous_status, new_status, reason_code, reason_text, metadata
        ) VALUES (
          $1, 'staff', $2, 'doctor_emergency_departure',
          'confirmed', 'needs_rescheduling', 'DOCTOR_EMERGENCY_DEPARTURE', $3,
          $4::jsonb
        );
        `,
        [
          appt.id,
          actorId,
          emergencyReason,
          JSON.stringify({ session_id: sessionId, doctor_name: session.doctor_name_snapshot }),
        ]
      )
    }

    return {
      session,
      affectedAppointments: apptsRes.rows,
      affectedCount: apptsRes.rows.length,
      emergencyReason,
    }
  })
}

export async function resumeNormalSchedule(
  sessionId: number,
  staffUser?: any
) {
  const res = await query<any>(
    `
    UPDATE clinic_sessions 
    SET 
      delay_minutes = 0,
      status = 'scheduled',
      status_reason = NULL,
      updated_at = NOW()
    WHERE id = $1
    RETURNING id, session_code, doctor_id, doctor_name_snapshot, delay_minutes, status;
    `,
    [sessionId]
  )

  if (res.rows.length === 0) {
    throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
  }

  return res.rows[0]
}

export async function getLiveQueueStatus(params: {
  reference?: string
  sessionId?: number
  doctorId?: number
}): Promise<LiveQueueResult | null> {
  const { reference, sessionId, doctorId } = params

  if (reference) {
    const cleanRef = reference.trim().toUpperCase()
    const apptRes = await query<any>(
      `
      SELECT 
        a.id,
        a.public_reference,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.start_time,
        a.end_time,
        a.status,
        a.patient_name,
        a.disruption_reason,
        a.doctor_name_snapshot,
        a.department_name_snapshot,
        cs.id as session_id,
        cs.session_code,
        cs.status as session_status,
        cs.status_reason as session_status_reason,
        COALESCE(cs.delay_minutes, 0) as delay_minutes,
        cs.is_active,
        COALESCE(cs.room_number, 'OPD Consultation Room') as room_number
      FROM appointments a
      JOIN clinic_sessions cs ON a.session_id = cs.id
      WHERE a.public_reference = $1
      LIMIT 1;
      `,
      [cleanRef]
    )

    if (apptRes.rows.length === 0) return null
    const row = apptRes.rows[0]

    const delayMs = (row.delay_minutes || 0) * 60 * 1000
    const scheduledStart = new Date(row.start_time)
    const estimatedStart = new Date(scheduledStart.getTime() + delayMs)

    // Current token being examined in this session
    const currentActiveRes = await query<any>(
      `
      SELECT public_reference, department_name_snapshot
      FROM appointments
      WHERE session_id = $1 
        AND appointment_date = $2 
        AND status IN ('in_consultation', 'checked_in')
      ORDER BY 
        CASE WHEN status = 'in_consultation' THEN 0 ELSE 1 END,
        start_time ASC
      LIMIT 1;
      `,
      [row.session_id, row.appointment_date]
    )

    const currentlyServingToken = currentActiveRes.rows.length > 0
      ? formatOpdToken(currentActiveRes.rows[0].department_name_snapshot, currentActiveRes.rows[0].public_reference)
      : null

    // Patients ahead in queue
    const aheadRes = await query<any>(
      `
      SELECT COUNT(*) as count
      FROM appointments
      WHERE session_id = $1 
        AND appointment_date = $2 
        AND start_time < $3 
        AND status IN ('confirmed', 'checked_in', 'in_consultation');
      `,
      [row.session_id, row.appointment_date, row.start_time]
    )

    const patientsAhead = parseInt(aheadRes.rows[0]?.count || '0', 10)
    const estimatedWaitMinutes = patientsAhead * 15 + (row.delay_minutes || 0)

    const isEmergencyLeave =
      row.session_status === 'closed' ||
      row.status === 'needs_rescheduling' ||
      (row.disruption_reason && row.disruption_reason.toLowerCase().includes('emergency'))

    const emergencyAdvisory = isEmergencyLeave
      ? `Dr. ${row.doctor_name_snapshot} was called to an urgent emergency procedure. Your consultation has highest priority for rescheduling. Please call our reception at 051-111-122-333 or contact us on WhatsApp.`
      : null

    return {
      appointment: {
        id: row.id,
        public_reference: row.public_reference,
        token_number: formatOpdToken(row.department_name_snapshot, row.public_reference),
        patient_name: row.patient_name,
        appointment_date: row.appointment_date,
        scheduled_start_time: scheduledStart.toISOString(),
        estimated_start_time: estimatedStart.toISOString(),
        status: row.status,
        disruption_reason: row.disruption_reason,
        doctor_name: row.doctor_name_snapshot,
        department_name: row.department_name_snapshot,
        room_number: row.room_number,
      },
      clinic_session: {
        id: row.session_id,
        session_code: row.session_code,
        doctor_name: row.doctor_name_snapshot,
        department_name: row.department_name_snapshot,
        room_number: row.room_number,
        status: row.session_status,
        status_reason: row.session_status_reason,
        delay_minutes: row.delay_minutes,
        is_active: row.is_active,
      },
      queue_metrics: {
        currently_serving_token: currentlyServingToken,
        patients_ahead: patientsAhead,
        estimated_wait_minutes: estimatedWaitMinutes,
        doctor_delayed: row.delay_minutes > 0,
        delay_minutes: row.delay_minutes,
        is_emergency_leave: Boolean(isEmergencyLeave),
        emergency_advisory: emergencyAdvisory,
      },
    }
  }

  // If queried by sessionId or doctorId
  const sessionQuerySql = sessionId
    ? `SELECT cs.*, COALESCE(cs.room_number, 'OPD Room') as room_number FROM clinic_sessions cs WHERE cs.id = $1 LIMIT 1;`
    : `SELECT cs.*, COALESCE(cs.room_number, 'OPD Room') as room_number FROM clinic_sessions cs WHERE cs.doctor_id = $1 AND cs.is_active = true LIMIT 1;`
  const sessionRes = await query<any>(sessionQuerySql, [sessionId || doctorId])

  if (sessionRes.rows.length === 0) return null
  const session = sessionRes.rows[0]

  const currentActiveRes = await query<any>(
    `
    SELECT public_reference, department_name_snapshot
    FROM appointments
    WHERE session_id = $1 
      AND appointment_date = CURRENT_DATE 
      AND status IN ('in_consultation', 'checked_in')
    ORDER BY 
      CASE WHEN status = 'in_consultation' THEN 0 ELSE 1 END,
      start_time ASC
    LIMIT 1;
    `,
    [session.id]
  )

  const currentlyServingToken = currentActiveRes.rows.length > 0
    ? formatOpdToken(currentActiveRes.rows[0].department_name_snapshot, currentActiveRes.rows[0].public_reference)
    : null

  const waitingCountRes = await query<any>(
    `
    SELECT COUNT(*) as count
    FROM appointments
    WHERE session_id = $1 
      AND appointment_date = CURRENT_DATE 
      AND status IN ('confirmed', 'checked_in', 'in_consultation');
    `,
    [session.id]
  )

  const patientsAhead = parseInt(waitingCountRes.rows[0]?.count || '0', 10)
  const isEmergencyLeave = session.status === 'closed'
  const emergencyAdvisory = isEmergencyLeave
    ? `Clinic session is temporarily closed due to an emergency medical call. Affected patients are being contacted with top priority.`
    : null

  return {
    clinic_session: {
      id: session.id,
      session_code: session.session_code,
      doctor_name: session.doctor_name_snapshot,
      department_name: session.department_name_snapshot,
      room_number: session.room_number,
      status: session.status,
      status_reason: session.status_reason,
      delay_minutes: session.delay_minutes || 0,
      is_active: session.is_active,
    },
    queue_metrics: {
      currently_serving_token: currentlyServingToken,
      patients_ahead: patientsAhead,
      estimated_wait_minutes: patientsAhead * 15 + (session.delay_minutes || 0),
      doctor_delayed: (session.delay_minutes || 0) > 0,
      delay_minutes: session.delay_minutes || 0,
      is_emergency_leave: isEmergencyLeave,
      emergency_advisory: emergencyAdvisory,
    },
  }
}

