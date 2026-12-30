/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Bidirectional Real-Time Schedule Synchronization Engine
 *
 * Synchronizes schedules between:
 * 1. CMS Schedule Manager (PostgreSQL tables: doctors_opd_schedule, doctors_opd_schedule_days)
 * 2. Appointment System Admin Dashboard (PostgreSQL tables: clinic_sessions, appointment_slots)
 */

import { query } from './db'
import type { PoolClient } from 'pg'
import { clearCmsMemoryCache } from '@/lib/cms'
import { materializeSlotsForSession } from './schedule-service'

export const DAY_CODE_TO_INT: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
}

export const DAY_INT_TO_CODE: Record<number, string> = {
  0: 'sun',
  1: 'mon',
  2: 'tue',
  3: 'wed',
  4: 'thu',
  5: 'fri',
  6: 'sat',
}

/**
 * Normalizes time string to 24h format HH:mm:ss for clinic_sessions
 */
export function timeTo24h(timeStr?: string | null): string | null {
  if (!timeStr) return null
  const clean = timeStr.trim().toLowerCase()
  if (!clean) return null

  // If already 24h HH:mm:ss or HH:mm
  const m24 = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (m24 && m24[1] && m24[2]) {
    const h = parseInt(m24[1], 10)
    const m = m24[2]
    const s = m24[3] || '00'
    return `${String(h).padStart(2, '0')}:${m}:${s}`
  }

  // 12h format e.g. "04:00 pm", "4:00pm", "4pm", "11:30 am"
  const m12 = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/)
  if (m12 && m12[1]) {
    let h = parseInt(m12[1], 10)
    const m = m12[2] || '00'
    const isPm = m12[3] === 'pm'
    if (isPm && h < 12) h += 12
    if (!isPm && h === 12) h = 0
    return `${String(h).padStart(2, '0')}:${m}:00`
  }

  return null
}

/**
 * Converts 24h time HH:mm:ss to 12h format e.g. "04:00 PM"
 */
export function timeTo12h(timeStr?: string | null): string {
  if (!timeStr) return ''
  const clean = timeStr.trim()
  const m = clean.match(/^(\d{1,2}):(\d{2})/)
  if (!m || !m[1] || !m[2]) return clean
  let h = parseInt(m[1], 10)
  const mins = m[2]
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${String(h).padStart(2, '0')}:${mins} ${ampm}`
}

/**
 * Synchronizes CMS Schedule (doctors_opd_schedule) -> Appointment Sessions (clinic_sessions)
 * for a specific doctor.
 */
export async function syncDoctorOpdScheduleToClinicSessions(
  doctorId: number,
  client?: PoolClient
): Promise<{ sessionsCreated: number; sessionsUpdated: number; sessionsDeactivated: number }> {
  const runner = client ? client.query.bind(client) : query

  // 1. Fetch doctor details from CMS database
  const docRes = await runner(
    `SELECT d.id, d.title, d.slug, d.clinic_location_location_note, d.department_id,
            COALESCE(dl.name, d.slug, 'Doctor') as doctor_name,
            COALESCE(depl.name, dep.slug, 'Consultant OPD') as department_name
     FROM doctors d
     LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
     LEFT JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN departments_locales depl ON depl._parent_id = dep.id AND depl._locale = 'en'
     WHERE d.id = $1`,
    [doctorId]
  )

  if (docRes.rows.length === 0) {
    return { sessionsCreated: 0, sessionsUpdated: 0, sessionsDeactivated: 0 }
  }

  const doctor = docRes.rows[0]
  const doctorNameSnapshot = doctor.doctor_name || doctor.title || doctor.slug || `Doctor #${doctor.id}`
  const departmentId = doctor.department_id || null
  const departmentNameSnapshot = doctor.department_name || 'Consultant OPD'
  const roomNumber = doctor.clinic_location_location_note || 'Consultation Room'

  // 2. Fetch doctor's verified CMS schedule shifts & days
  const shiftsRes = await runner(
    `SELECT s.id as shift_id, s.start_time, s.end_time, s.schedule_note, s.schedule_verified,
            array_agg(sd.value ORDER BY sd.id) as days
     FROM doctors_opd_schedule s
     LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
     WHERE s._parent_id = $1
     GROUP BY s.id, s.start_time, s.end_time, s.schedule_note, s.schedule_verified`,
    [doctorId]
  )

  const activeSessionCodes: string[] = []
  let created = 0
  let updated = 0

  for (const shift of shiftsRes.rows) {
    const note = (shift.schedule_note || '').toLowerCase()
    const startRaw = (shift.start_time || '').toLowerCase()

    // Skip special non-clinic statuses from generating active booking slots
    if (
      note === 'ot_day' ||
      startRaw === 'ot day' ||
      note.includes('ot day') ||
      note.includes('operation theater') ||
      note === 'on_leave' ||
      startRaw === 'on leave' ||
      note.includes('on leave') ||
      note === 'revised_of' ||
      note === 'revised_off' ||
      startRaw === 'revised of' ||
      startRaw === 'revised off' ||
      note.includes('revised of')
    ) {
      continue
    }

    const start24 = timeTo24h(shift.start_time)
    const end24 = timeTo24h(shift.end_time)

    if (!start24 || !end24) continue

    // Normalize days
    let dayCodes: string[] = []
    if (Array.isArray(shift.days)) {
      dayCodes = shift.days
    } else if (typeof shift.days === 'string') {
      dayCodes = shift.days.replace(/[{}"'[\]]/g, '').split(',').map((s: string) => s.trim().toLowerCase())
    }

    for (const dCode of dayCodes) {
      const dayOfWeek = DAY_CODE_TO_INT[dCode]
      if (dayOfWeek === undefined) continue

      const cleanStart = start24.slice(0, 5).replace(':', '')
      const sessionCode = `SESS-D${doctorId}-W${dayOfWeek}-${cleanStart}`
      activeSessionCodes.push(sessionCode)

      // Upsert into clinic_sessions
      const upsertRes = await runner(
        `INSERT INTO clinic_sessions (
          session_code,
          doctor_id,
          doctor_name_snapshot,
          department_id,
          department_name_snapshot,
          facility_id,
          facility_name_snapshot,
          day_of_week,
          start_time,
          end_time,
          slot_duration_minutes,
          capacity_per_slot,
          booking_mode,
          status,
          is_active,
          approval_status,
          schedule_status,
          room_number,
          effective_from,
          iana_timezone,
          buffer_minutes,
          booking_lead_time_hours,
          booking_horizon_days,
          revision_number,
          version,
          updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, 1, 'Al-Khidmat Raazi Hospital Rawalpindi',
          $6, $7, $8, 15, 1, 'request_to_confirm', 'scheduled',
          true, 'APPROVED', 'approved', $9, CURRENT_DATE,
          'Asia/Karachi', 0, 2, 14, 1, 1, NOW()
        )
        ON CONFLICT (session_code) DO UPDATE SET
          doctor_id = EXCLUDED.doctor_id,
          doctor_name_snapshot = EXCLUDED.doctor_name_snapshot,
          department_id = EXCLUDED.department_id,
          department_name_snapshot = EXCLUDED.department_name_snapshot,
          day_of_week = EXCLUDED.day_of_week,
          start_time = EXCLUDED.start_time,
          end_time = EXCLUDED.end_time,
          room_number = EXCLUDED.room_number,
          is_active = true,
          approval_status = 'APPROVED',
          schedule_status = 'approved',
          status = 'scheduled',
          updated_at = NOW()
        RETURNING *, (xmax = 0) AS is_inserted`,
        [
          sessionCode,
          doctorId,
          doctorNameSnapshot,
          departmentId,
          departmentNameSnapshot,
          dayOfWeek,
          start24,
          end24,
          roomNumber,
        ]
      )

      const sessionRow = upsertRes.rows[0]
      if (sessionRow?.is_inserted) created++
      else updated++

      // Immediately materialize booking slots for this updated/inserted session
      if (sessionRow) {
        try {
          await materializeSlotsForSession(sessionRow, client)
        } catch (matErr) {
          console.error(`[ScheduleSync] Slot materialization error for ${sessionCode}:`, matErr)
        }
      }
    }
  }

  // 3. Supersede / Deactivate any older clinic_sessions for this doctor not in active schedule
  let deactivated = 0
  if (activeSessionCodes.length > 0) {
    const deactRes = await runner(
      `UPDATE clinic_sessions
       SET is_active = false,
           schedule_status = 'superseded',
           status = 'cancelled',
           updated_at = NOW()
       WHERE doctor_id = $1
         AND is_active = true
         AND session_code != ALL($2::text[])
       RETURNING id`,
      [doctorId, activeSessionCodes]
    )
    deactivated = deactRes.rowCount || 0

    // Also cancel future unbooked slots for deactivated sessions
    if (deactivated > 0) {
      const deactIds = deactRes.rows.map(r => r.id)
      await runner(
        `UPDATE appointment_slots
         SET status = 'cancelled',
             closure_reason = 'Schedule superseded by CMS update',
             updated_at = NOW()
         WHERE session_id = ANY($1::int[])
           AND slot_date >= CURRENT_DATE
           AND booked_count = 0`,
        [deactIds]
      )
    }
  } else {
    // If all shifts are OT Day, On Leave, or unconfigured, deactivate ALL active sessions for this doctor
    const deactRes = await runner(
      `UPDATE clinic_sessions
       SET is_active = false,
           schedule_status = 'superseded',
           status = 'cancelled',
           updated_at = NOW()
       WHERE doctor_id = $1
         AND is_active = true
       RETURNING id`,
      [doctorId]
    )
    deactivated = deactRes.rowCount || 0

    if (deactivated > 0) {
      const deactIds = deactRes.rows.map(r => r.id)
      await runner(
        `UPDATE appointment_slots
         SET status = 'cancelled',
             closure_reason = 'All doctor shifts suspended / superseded by CMS update',
             updated_at = NOW()
         WHERE session_id = ANY($1::int[])
           AND slot_date >= CURRENT_DATE
           AND booked_count = 0`,
        [deactIds]
      )
    }
  }

  // Invalidate memory caches
  try {
    clearCmsMemoryCache()
  } catch {}

  return { sessionsCreated: created, sessionsUpdated: updated, sessionsDeactivated: deactivated }
}

/**
 * Synchronizes Appointment System (clinic_sessions) -> CMS Schedule (doctors_opd_schedule)
 * for a specific doctor.
 */
export async function syncClinicSessionsToDoctorOpdSchedule(
  doctorId: number,
  client?: PoolClient
): Promise<{ shiftsSynced: number }> {
  const runner = client ? client.query.bind(client) : query

  // 1. Fetch active, approved sessions for this doctor
  const sessionsRes = await runner(
    `SELECT day_of_week, start_time, end_time, room_number
     FROM clinic_sessions
     WHERE doctor_id = $1
       AND is_active = true
       AND approval_status = 'APPROVED'
       AND schedule_status = 'approved'
     ORDER BY day_of_week ASC, start_time ASC`,
    [doctorId]
  )

  if (sessionsRes.rows.length === 0) {
    return { shiftsSynced: 0 }
  }

  // 2. Group sessions by identical start_time and end_time
  const shiftMap = new Map<string, { start: string; end: string; days: string[] }>()
  for (const s of sessionsRes.rows) {
    const s12 = timeTo12h(s.start_time)
    const e12 = timeTo12h(s.end_time)
    const key = `${s12}-${e12}`
    const dayCode = DAY_INT_TO_CODE[s.day_of_week]
    if (!dayCode) continue

    if (!shiftMap.has(key)) {
      shiftMap.set(key, { start: s12, end: e12, days: [] })
    }
    const group = shiftMap.get(key)!
    if (!group.days.includes(dayCode)) {
      group.days.push(dayCode)
    }
  }

  // 3. Replace rows in doctors_opd_schedule & doctors_opd_schedule_days
  // First delete existing days and schedule rows for this doctor
  const existingShifts = await runner(
    `SELECT id FROM doctors_opd_schedule WHERE _parent_id = $1`,
    [doctorId]
  )
  if (existingShifts.rows.length > 0) {
    const shiftIds = existingShifts.rows.map(r => r.id)
    await runner(
      `DELETE FROM doctors_opd_schedule_days WHERE parent_id = ANY($1::text[])`,
      [shiftIds]
    )
    await runner(
      `DELETE FROM doctors_opd_schedule WHERE _parent_id = $1`,
      [doctorId]
    )
  }

  let shiftIdx = 1
  for (const [, shift] of shiftMap.entries()) {
    const shiftId = `opd_doc_${doctorId}_shift_${shiftIdx}_${Date.now()}`
    await runner(
      `INSERT INTO doctors_opd_schedule (
        id, _parent_id, _order, start_time, end_time, schedule_note, schedule_verified
      ) VALUES ($1, $2, $3, $4, $5, 'Appointment Portal Synchronized', true)`,
      [shiftId, doctorId, shiftIdx, shift.start, shift.end]
    )

    let dayOrder = 1
    for (const d of shift.days) {
      await runner(
        `INSERT INTO doctors_opd_schedule_days (_order, parent_id, value)
         VALUES ($1, $2, $3)`,
        [dayOrder, shiftId, d]
      )
      dayOrder++
    }
    shiftIdx++
  }

  // Clear cache and revalidate
  try {
    clearCmsMemoryCache()
  } catch {}

  return { shiftsSynced: shiftMap.size }
}

/**
 * Syncs all active CMS schedules across the hospital into clinic_sessions
 */
export async function syncAllCmsSchedulesToClinicSessions(): Promise<{
  totalDoctors: number
  totalCreated: number
  totalUpdated: number
  totalDeactivated: number
}> {
  const doctorsRes = await query(
    `SELECT DISTINCT d.id
     FROM doctors d
     JOIN doctors_opd_schedule s ON s._parent_id = d.id
     WHERE d.is_active = true`
  )

  let totalCreated = 0
  let totalUpdated = 0
  let totalDeactivated = 0

  for (const row of doctorsRes.rows) {
    const res = await syncDoctorOpdScheduleToClinicSessions(row.id)
    totalCreated += res.sessionsCreated
    totalUpdated += res.sessionsUpdated
    totalDeactivated += res.sessionsDeactivated
  }

  return {
    totalDoctors: doctorsRes.rows.length,
    totalCreated,
    totalUpdated,
    totalDeactivated,
  }
}
