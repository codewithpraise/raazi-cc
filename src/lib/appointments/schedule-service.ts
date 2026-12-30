/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Dynamic Doctor Schedule Management Service
 * 
 * Invariants Enforced:
 * 1. Operational data: No code changes or redeployments required for schedule revisions.
 * 2. Zero silent moves: Existing bookings are NEVER silently reassigned, rescheduled, or cancelled.
 * 3. Clinical approval gate: Only approved revisions and approved date exceptions generate public slots.
 * 4. Immutable audit history: Past session versions and completed appointments remain unmolested.
 * 5. Database truth: Authoritative row locking (FOR UPDATE) serializes concurrent bookings vs schedule edits.
 * 6. Doctor substitution gate: Requires explicit administrative policy authorization ref and patient disclosure.
 * 7. State separation: Proposed != Approved != Generated Slot != Booking Request != Confirmed.
 */

import { query, withTransaction } from './db'
import type { PoolClient } from 'pg'
import type {
  ClinicSession,
  SessionException,
  AppointmentSlot,
  Appointment,
  ScheduleStatus,
  DisruptionType,
  ScheduleChangePreview,
  AffectedAppointmentSummary,
} from './types'
import { AppointmentError } from './booking-service'
import type { StaffUser } from './staff-auth'
import { formatDateOnly } from './utils'

// ─────────────────────────────────────────────────────────────────────────────
// 1. Availability & Roster Discovery
// ─────────────────────────────────────────────────────────────────────────────

export interface GetSessionsFilter {
  departmentId?: number
  doctorId?: number
  includeSuperseded?: boolean
  includeUnapproved?: boolean
}

/**
 * Fetch clinic sessions with revision metadata and active exceptions.
 */
export async function getClinicSessions(filter: GetSessionsFilter = {}): Promise<ClinicSession[]> {
  const params: any[] = []
  let whereClauses = 'WHERE 1=1'

  if (!filter.includeSuperseded) {
    whereClauses += " AND cs.schedule_status != 'superseded'"
  }

  if (!filter.includeUnapproved) {
    whereClauses += " AND cs.approval_status = 'APPROVED'"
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
      cs.*,
      COALESCE(
        (SELECT json_agg(se.*) FROM session_exceptions se 
         WHERE se.session_id = cs.id AND se.exception_date >= CURRENT_DATE),
        '[]'::json
      ) as active_exceptions
    FROM clinic_sessions cs
    ${whereClauses}
    ORDER BY cs.department_name_snapshot, cs.doctor_name_snapshot, cs.day_of_week, cs.start_time;
  `

  const res = await query<ClinicSession>(sql, params)
  return res.rows
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Schedule Change Preview & Conflict Analysis
// ─────────────────────────────────────────────────────────────────────────────

export interface ScheduleInstanceItem {
  dayOfWeek: number // 0-6 (0=Sun, 1=Mon, ..., 6=Sat)
  startTime: string // HH:mm:ss or HH:mm
  endTime: string // HH:mm:ss or HH:mm
  roomNumber?: string
  capacity?: number
}

export interface ScheduleChangePreviewInput {
  sessionId: number
  proposedStartTime?: string // HH:mm:ss
  proposedEndTime?: string // HH:mm:ss
  proposedDayOfWeek?: number // 0-6
  proposedCapacity?: number
  roomNumber?: string
  instances?: ScheduleInstanceItem[]
  effectiveFrom: string // YYYY-MM-DD
  effectiveTo?: string | null // YYYY-MM-DD
}

/**
 * Mandatory Impact Preview: Computes exact before/after difference and lists
 * all affected pending and confirmed bookings without modifying the database.
 * Supports multi-day schedules, multiple shift instances per day, independent rooms,
 * and comprehensive doctor overlap + room collision checks.
 */
export async function previewScheduleChangeImpact(
  input: ScheduleChangePreviewInput
): Promise<ScheduleChangePreview> {
  const sessionRes = await query<ClinicSession>(
    `SELECT * FROM clinic_sessions WHERE id = $1 LIMIT 1;`,
    [input.sessionId]
  )
  const session = sessionRes.rows[0]
  if (!session) {
    throw new AppointmentError('Clinic session not found.', 'SESSION_NOT_FOUND', 404)
  }

  // 1. Resolve normalized list of proposed instances (multi-day & multi-shift)
  const rawInstances: ScheduleInstanceItem[] = (input.instances && input.instances.length > 0)
    ? input.instances
    : [{
        dayOfWeek: input.proposedDayOfWeek ?? session.day_of_week,
        startTime: input.proposedStartTime ?? session.start_time,
        endTime: input.proposedEndTime ?? session.end_time,
        roomNumber: input.roomNumber ?? session.room_number ?? 'Room 101',
        capacity: input.proposedCapacity ?? session.capacity_per_slot ?? 1,
      }]

  const instances = rawInstances.map((inst) => {
    let start = (inst.startTime || '09:00').trim()
    let end = (inst.endTime || '13:00').trim()
    if (start.length === 5) start += ':00'
    if (end.length === 5) end += ':00'
    return {
      dayOfWeek: Number(inst.dayOfWeek),
      startTime: start,
      endTime: end,
      roomNumber: (inst.roomNumber || session.room_number || 'Room 101').trim(),
      capacity: inst.capacity ?? session.capacity_per_slot ?? 1,
    }
  })

  // 2. Overlap Conflicts: Check for internal shift collisions on same day
  const overlapConflicts: ScheduleChangePreview['overlap_conflicts'] = []

  for (let i = 0; i < instances.length; i++) {
    for (let j = i + 1; j < instances.length; j++) {
      const a = instances[i]!
      const b = instances[j]!
      if (a.dayOfWeek === b.dayOfWeek) {
        if (a.startTime < b.endTime && a.endTime > b.startTime) {
          overlapConflicts.push({
            conflict_type: 'internal_overlap',
            conflicting_time: `${a.startTime.slice(0, 5)}–${a.endTime.slice(0, 5)} vs ${b.startTime.slice(0, 5)}–${b.endTime.slice(0, 5)}`,
            message: `Overlapping shifts configured on ${getDayName(a.dayOfWeek)}: (${a.startTime.slice(0, 5)}–${a.endTime.slice(0, 5)}) overlaps with (${b.startTime.slice(0, 5)}–${b.endTime.slice(0, 5)}).`,
          })
        }
      }
    }
  }

  // 3. Doctor Collisions: Check if consultant is booked elsewhere during proposed hours
  if (session.doctor_id) {
    for (const inst of instances) {
      const doctorConflicts = await query<{ session_code: string; start_time: string; end_time: string; day_of_week: number }>(
        `
        SELECT session_code, start_time, end_time, day_of_week 
        FROM clinic_sessions 
        WHERE doctor_id = $1 
          AND id != $2 
          AND day_of_week = $3 
          AND schedule_status = 'approved'
          AND is_active = true
          AND NOT (end_time <= $4 OR start_time >= $5);
        `,
        [session.doctor_id, session.id, inst.dayOfWeek, inst.startTime, inst.endTime]
      )

      for (const c of doctorConflicts.rows) {
        overlapConflicts.push({
          conflict_type: 'doctor_busy',
          conflicting_session_code: c.session_code,
          conflicting_time: `${c.start_time.slice(0, 5)} - ${c.end_time.slice(0, 5)}`,
          message: `Consultant is already scheduled in session ${c.session_code} on ${getDayName(inst.dayOfWeek)} at ${c.start_time.slice(0, 5)} - ${c.end_time.slice(0, 5)}.`,
        })
      }
    }
  }

  // 4. Room Collisions: Check if ANY other doctor is occupying the assigned room during proposed hours
  for (const inst of instances) {
    if (inst.roomNumber) {
      const roomConflicts = await query<{
        session_code: string
        doctor_name_snapshot: string
        start_time: string
        end_time: string
        room_number: string
      }>(
        `
        SELECT cs.session_code, cs.doctor_name_snapshot, cs.start_time, cs.end_time, cs.room_number 
        FROM clinic_sessions cs
        WHERE LOWER(TRIM(cs.room_number)) = LOWER(TRIM($1))
          AND cs.id != $2
          AND (cs.doctor_id IS NULL OR cs.doctor_id != $3)
          AND cs.day_of_week = $4
          AND cs.schedule_status = 'approved'
          AND cs.is_active = true
          AND NOT (cs.end_time <= $5 OR cs.start_time >= $6);
        `,
        [inst.roomNumber, session.id, session.doctor_id || -1, inst.dayOfWeek, inst.startTime, inst.endTime]
      )

      for (const r of roomConflicts.rows) {
        overlapConflicts.push({
          conflict_type: 'room_occupied',
          conflicting_session_code: r.session_code,
          conflicting_time: `${r.start_time.slice(0, 5)} - ${r.end_time.slice(0, 5)}`,
          message: `Room Collision: ${inst.roomNumber} is reserved by ${r.doctor_name_snapshot || 'another physician'} on ${getDayName(inst.dayOfWeek)} at ${r.start_time.slice(0, 5)} - ${r.end_time.slice(0, 5)} (${r.session_code}).`,
        })
      }
    }
  }

  // 5. Patient Impact Analysis: Fetch non-terminal bookings on or after effectiveFrom
  const apptRes = await query<Appointment>(
    `
    SELECT * 
    FROM appointments 
    WHERE (session_id = $1 OR (doctor_id = $2 AND doctor_id IS NOT NULL))
      AND appointment_date >= $3
      ${input.effectiveTo ? 'AND appointment_date <= $4' : ''}
      AND status NOT IN ('completed', 'cancelled_by_patient', 'cancelled_by_staff', 'cancelled_by_clinic', 'rescheduled')
    ORDER BY appointment_date, start_time;
    `,
    input.effectiveTo ? [input.sessionId, session.doctor_id, input.effectiveFrom, input.effectiveTo] : [input.sessionId, session.doctor_id, input.effectiveFrom]
  )

  const appointments = apptRes.rows
  const affectedList: AffectedAppointmentSummary[] = []
  let pendingAffected = 0
  let confirmedAffected = 0
  let unaffected = 0

  for (const appt of appointments) {
    const apptDate = new Date(appt.appointment_date)
    const apptDayOfWeek = apptDate.getDay()

    const apptStartTime = new Date(appt.start_time)
    const apptHour = apptStartTime.getHours()
    const apptMinute = apptStartTime.getMinutes()
    const apptMinutes = apptHour * 60 + apptMinute

    const matchingDayInstances = instances.filter((inst) => inst.dayOfWeek === apptDayOfWeek)

    let isAffected = false
    let reason = ''

    if (matchingDayInstances.length === 0) {
      isAffected = true
      reason = `Clinic session is no longer scheduled on ${getDayName(apptDayOfWeek)}`
    } else {
      // Check if slot fits inside ANY shift instance on that day
      const fitsInAnyShift = matchingDayInstances.some((inst) => {
        const [instStartH, instStartM] = inst.startTime.split(':').map(Number)
        const [instEndH, instEndM] = inst.endTime.split(':').map(Number)
        const instStartMinutes = (instStartH || 0) * 60 + (instStartM || 0)
        const instEndMinutes = (instEndH || 0) * 60 + (instEndM || 0)
        return apptMinutes >= instStartMinutes && apptMinutes < instEndMinutes
      })

      if (!fitsInAnyShift) {
        isAffected = true
        const shiftTimesStr = matchingDayInstances.map((i) => `${i.startTime.slice(0, 5)}–${i.endTime.slice(0, 5)}`).join(', ')
        reason = `Slot starts at ${formatMinutesTo12h(apptMinutes)}, outside new clinic shifts (${shiftTimesStr}) on ${getDayName(apptDayOfWeek)}`
      }
    }

    if (isAffected) {
      if (appt.status === 'pending_confirmation') pendingAffected++
      if (appt.status === 'confirmed') confirmedAffected++

      affectedList.push({
        id: appt.id,
        public_reference: appt.public_reference,
        patient_name: appt.patient_name,
        patient_phone_e164: appt.patient_phone_e164,
        appointment_date: String(appt.appointment_date).split('T')[0] || String(appt.appointment_date),
        start_time: appt.start_time.toISOString ? appt.start_time.toISOString() : String(appt.start_time),
        end_time: appt.end_time.toISOString ? appt.end_time.toISOString() : String(appt.end_time),
        status: appt.status,
        booking_mode: appt.booking_mode,
        reason_affected: reason,
      })
    } else {
      unaffected++
    }
  }

  // 6. Assemble Warnings
  const warnings: string[] = []
  if (pendingAffected > 0) {
    warnings.push(`${pendingAffected} pending request(s) fall outside proposed clinic hours and will require callback rescheduling.`)
  }
  if (confirmedAffected > 0) {
    warnings.push(`${confirmedAffected} confirmed patient appointment(s) are disrupted and will transition to 'needs_rescheduling'.`)
  }
  const roomCollisionsCount = overlapConflicts.filter((c) => c.conflict_type === 'room_occupied').length
  if (roomCollisionsCount > 0) {
    warnings.push(`Room collision detected: ${roomCollisionsCount} consultation room conflict(s) with other physicians.`)
  }
  const doctorOverlapCount = overlapConflicts.filter((c) => c.conflict_type === 'doctor_busy').length
  if (doctorOverlapCount > 0) {
    warnings.push(`Schedule collision detected: consultant has ${doctorOverlapCount} overlapping clinic commitment(s).`)
  }
  const internalCollisionsCount = overlapConflicts.filter((c) => c.conflict_type === 'internal_overlap').length
  if (internalCollisionsCount > 0) {
    warnings.push(`Internal shift overlap: configured shifts for this doctor overlap on the same day.`)
  }

  const primaryInstance = instances[0] || {
    startTime: session.start_time,
    endTime: session.end_time,
    dayOfWeek: session.day_of_week,
    capacity: session.capacity_per_slot,
  }

  return {
    session_id: session.id,
    session_code: session.session_code,
    doctor_name: session.doctor_name_snapshot,
    effective_from: input.effectiveFrom,
    effective_to: input.effectiveTo,
    proposed_start_time: primaryInstance.startTime,
    proposed_end_time: primaryInstance.endTime,
    proposed_day_of_week: primaryInstance.dayOfWeek,
    proposed_capacity: primaryInstance.capacity,
    current_start_time: session.start_time,
    current_end_time: session.end_time,
    current_day_of_week: session.day_of_week,
    current_capacity: session.capacity_per_slot,
    affected_pending_count: pendingAffected,
    affected_confirmed_count: confirmedAffected,
    unaffected_count: unaffected,
    affected_appointments: affectedList,
    capacity_delta: primaryInstance.capacity - session.capacity_per_slot,
    overlap_conflicts: overlapConflicts,
    warnings,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Versioned Recurring Schedule Management
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateScheduleRevisionInput {
  sessionId: number
  proposedStartTime?: string
  proposedEndTime?: string
  proposedDayOfWeek?: number
  proposedCapacity?: number
  roomNumber?: string
  instances?: ScheduleInstanceItem[]
  effectiveFrom: string
  effectiveTo?: string | null
  changeReason: string
  expectedVersion: number
  submitForApproval?: boolean
}

/**
 * Creates a new proposed revision of a recurring clinic session.
 * Supports multi-day and multi-instance revisions across weeks/months.
 * Does NOT edit the active session in place.
 */
export async function createScheduleRevision(
  input: CreateScheduleRevisionInput,
  staffUser: StaffUser
): Promise<{ success: boolean; revisionId: number; revisionNumber: number; preview: ScheduleChangePreview; createdCount?: number }> {
  const preview = await previewScheduleChangeImpact({
    sessionId: input.sessionId,
    proposedStartTime: input.proposedStartTime,
    proposedEndTime: input.proposedEndTime,
    proposedDayOfWeek: input.proposedDayOfWeek,
    proposedCapacity: input.proposedCapacity,
    roomNumber: input.roomNumber,
    instances: input.instances,
    effectiveFrom: input.effectiveFrom,
    effectiveTo: input.effectiveTo,
  })

  const currentSessionRes = await query<ClinicSession>(
    `SELECT * FROM clinic_sessions WHERE id = $1 LIMIT 1;`,
    [input.sessionId]
  )
  const current = currentSessionRes.rows[0]
  if (!current) {
    throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
  }

  // Optimistic concurrency check
  if (current.version !== input.expectedVersion) {
    throw new AppointmentError(
      'Schedule revision conflict: This schedule was modified by another staff member. Please reload.',
      'STALE_REVISION_CONFLICT',
      409
    )
  }

  const rawInstances: ScheduleInstanceItem[] = (input.instances && input.instances.length > 0)
    ? input.instances
    : [{
        dayOfWeek: input.proposedDayOfWeek ?? current.day_of_week,
        startTime: input.proposedStartTime ?? current.start_time,
        endTime: input.proposedEndTime ?? current.end_time,
        roomNumber: input.roomNumber || current.room_number || 'Room 101',
        capacity: input.proposedCapacity ?? current.capacity_per_slot ?? 1,
      }]

  let firstRevisionId = 0
  let revisionCounter = current.revision_number

  for (let idx = 0; idx < rawInstances.length; idx++) {
    const inst = rawInstances[idx]!
    revisionCounter += 1
    const newSessionCode = `${current.session_code.replace(/-R\d+$/, '')}-D${inst.dayOfWeek}-S${idx + 1}-R${revisionCounter}`

    let start = (inst.startTime || '09:00').trim()
    let end = (inst.endTime || '13:00').trim()
    if (start.length === 5) start += ':00'
    if (end.length === 5) end += ':00'

    const insertRes = await query<{ id: number }>(
      `
      INSERT INTO clinic_sessions (
        session_code, parent_session_id, revision_number, doctor_id, doctor_name_snapshot,
        department_id, department_name_snapshot, facility_id, facility_name_snapshot,
        room_number, appointment_type_id, day_of_week, start_time, end_time,
        slot_duration_minutes, buffer_minutes, capacity_per_slot, booking_mode,
        booking_lead_time_hours, booking_horizon_days, iana_timezone,
        status, schedule_status, is_active, approval_status, change_reason,
        created_by, version, effective_from, effective_to
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11, $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20, $21,
        'scheduled', $22, true, 'PENDING CLIENT APPROVAL', $23,
        $24, 1, $25, $26
      ) RETURNING id;
      `,
      [
        newSessionCode,
        current.id,
        revisionCounter,
        current.doctor_id,
        current.doctor_name_snapshot,
        current.department_id,
        current.department_name_snapshot,
        current.facility_id,
        current.facility_name_snapshot,
        inst.roomNumber || input.roomNumber || current.room_number || 'Room 101',
        current.appointment_type_id,
        inst.dayOfWeek,
        start,
        end,
        current.slot_duration_minutes,
        current.buffer_minutes,
        inst.capacity ?? input.proposedCapacity ?? current.capacity_per_slot ?? 1,
        current.booking_mode,
        current.booking_lead_time_hours,
        current.booking_horizon_days,
        current.iana_timezone || 'Asia/Karachi',
        input.submitForApproval ? 'pending_approval' : 'draft',
        input.changeReason,
        staffUser.name || staffUser.email,
        input.effectiveFrom,
        input.effectiveTo || null,
      ]
    )

    if (idx === 0) {
      firstRevisionId = insertRes.rows[0]!.id
    }
  }

  return {
    success: true,
    revisionId: firstRevisionId,
    revisionNumber: revisionCounter,
    preview,
    createdCount: rawInstances.length,
  }
}

/**
 * Approves and activates a schedule revision transactionally.
 * Supersedes the old revision from effective_from date, transitions affected
 * bookings to needs_rescheduling, enqueues notifications, and materializes new slots.
 */
export async function approveScheduleRevision(
  revisionId: number,
  staffUser: StaffUser,
  notes?: string
): Promise<{ success: boolean; affectedAppointmentsCount: number; slotsGenerated: number }> {
  // Authorization check: Must be super_admin or appointment_manager
  if (staffUser.role !== 'super_admin' && staffUser.role !== 'appointment_manager') {
    throw new AppointmentError(
      'Unauthorized: Only Super Administrators and Appointment Managers can approve schedule revisions.',
      'UNAUTHORIZED_APPROVER',
      403
    )
  }

  return await withTransaction(async (client) => {
    // 1. Lock the revision row
    const revRes = await client.query<ClinicSession>(
      `SELECT * FROM clinic_sessions WHERE id = $1 FOR UPDATE;`,
      [revisionId]
    )
    const revision = revRes.rows[0]
    if (!revision) {
      throw new AppointmentError('Revision not found.', 'REVISION_NOT_FOUND', 404)
    }

    if (!revision.parent_session_id) {
      throw new AppointmentError('Revision has no parent session record.', 'INVALID_REVISION', 400)
    }

    // 2. Lock parent session row
    const parentRes = await client.query<ClinicSession>(
      `SELECT * FROM clinic_sessions WHERE id = $1 FOR UPDATE;`,
      [revision.parent_session_id]
    )
    const parent = parentRes.rows[0]
    if (!parent) {
      throw new AppointmentError('Parent session not found.', 'PARENT_NOT_FOUND', 404)
    }

    // 3. Mark parent session effective_to and superseded
    await client.query(
      `
      UPDATE clinic_sessions 
      SET 
        effective_to = ($1::date - interval '1 day')::date,
        schedule_status = 'superseded',
        updated_at = NOW()
      WHERE id = $2;
      `,
      [revision.effective_from, parent.id]
    )

    // 4. Mark revision as approved
    const updatedRevRes = await client.query<ClinicSession>(
      `
      UPDATE clinic_sessions 
      SET 
        schedule_status = 'approved',
        approval_status = 'APPROVED',
        approved_by = $1,
        approved_at = NOW(),
        updated_at = NOW()
      WHERE id = $2
      RETURNING *;
      `,
      [staffUser.name || staffUser.email, revision.id]
    )
    const approvedRevision = updatedRevRes.rows[0] || revision

    // 5. Identify all affected appointments on parent session from effective_from
    const [revStartH, revStartM] = revision.start_time.split(':').map(Number)
    const [revEndH, revEndM] = revision.end_time.split(':').map(Number)
    const revStartMinutes = (revStartH || 0) * 60 + (revStartM || 0)
    const revEndMinutes = (revEndH || 0) * 60 + (revEndM || 0)

    const affectedApptRes = await client.query<Appointment>(
      `
      SELECT * 
      FROM appointments 
      WHERE session_id = $1 
        AND appointment_date >= $2
        ${revision.effective_to ? 'AND appointment_date <= $3' : ''}
        AND status IN ('pending_confirmation', 'confirmed')
      FOR UPDATE;
      `,
      revision.effective_to ? [parent.id, revision.effective_from, revision.effective_to] : [parent.id, revision.effective_from]
    )

    let affectedCount = 0
    for (const appt of affectedApptRes.rows) {
      const apptDate = new Date(appt.appointment_date)
      const apptDayOfWeek = apptDate.getDay()
      const apptStartTime = new Date(appt.start_time)
      const apptMinutes = apptStartTime.getHours() * 60 + apptStartTime.getMinutes()

      const isDisrupted =
        apptDayOfWeek !== revision.day_of_week ||
        apptMinutes < revStartMinutes ||
        apptMinutes >= revEndMinutes

      if (isDisrupted) {
        affectedCount++
        const disruptionReason = `Clinic schedule revised by ${staffUser.name || 'Management'} effective ${revision.effective_from}. Previous slot no longer offered.`

        if (appt.status === 'confirmed') {
          // Transition confirmed appointments to 'needs_rescheduling'
          await client.query(
            `
            UPDATE appointments 
            SET 
              status = 'needs_rescheduling',
              disruption_reason = $1,
              followup_status = 'callback_pending',
              followup_due_at = NOW() + interval '24 hours',
              updated_at = NOW()
            WHERE id = $2;
            `,
            [disruptionReason, appt.id]
          )

          // Audit Event
          await client.query(
            `
            INSERT INTO appointment_events (
              appointment_id, actor_type, actor_id, action,
              previous_status, new_status, reason_code, reason_text, metadata
            ) VALUES (
              $1, 'staff', $2, 'schedule_revision_disruption',
              'confirmed', 'needs_rescheduling', 'SCHEDULE_REVISED', $3,
              $4::jsonb
            );
            `,
            [
              appt.id,
              staffUser.id,
              disruptionReason,
              JSON.stringify({ revision_id: revision.id, revision_number: revision.revision_number }),
            ]
          )

          // Enqueue Notification Outbox
          const idempotencyKey = `notif_sched_disrupt_${appt.id}_rev${revision.id}`
          const disruptionChannel = appt.preferred_channel === 'phone' ? 'manual_callback' : appt.preferred_channel
          const disruptionStatus =
            disruptionChannel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback'
              ? 'manual_followup_needed'
              : 'queued'

          await client.query(
            `
            INSERT INTO notification_outbox (
              appointment_id, event_type, channel, recipient, template_name, locale,
              payload, status, idempotency_key
            ) VALUES (
              $1, 'schedule_disruption', $2, $3, 'schedule_revision_notice', $4,
              $5::jsonb, $6, $7
            ) ON CONFLICT (idempotency_key) DO NOTHING;
            `,
            [
              appt.id,
              disruptionChannel,
              appt.patient_phone_e164,
              appt.preferred_locale,
              JSON.stringify({
                patient_name: appt.patient_name,
                public_reference: appt.public_reference,
                doctor_name: revision.doctor_name_snapshot,
                effective_from: revision.effective_from,
                disruption_reason: disruptionReason,
                reception_phone: '051-111-122-333',
              }),
              disruptionStatus,
              idempotencyKey,
            ]
          )
        } else if (appt.status === 'pending_confirmation') {
          // Flag pending request with operational note
          await client.query(
            `
            UPDATE appointments 
            SET 
              operational_notes = COALESCE(operational_notes || ' | ', '') || 'Roster revised effective ' || $1 || '. Propose alternative slot on callback.',
              followup_status = 'callback_pending',
              updated_at = NOW()
            WHERE id = $2;
            `,
            [revision.effective_from, appt.id]
          )
        }
      }
    }

    // 6. Cancel or purge empty superseded slots from effective_from date
    await client.query(
      `
      UPDATE appointment_slots 
      SET status = 'cancelled', closure_reason = 'Superseded by schedule revision ' || $1
      WHERE session_id = $2 
        AND slot_date >= $3
        ${revision.effective_to ? 'AND slot_date <= $4' : ''}
        AND booked_count = 0;
      `,
      revision.effective_to ? [revision.session_code, parent.id, revision.effective_from, revision.effective_to] : [revision.session_code, parent.id, revision.effective_from]
    )

    // 7. Materialize new valid slots for the approved revision
    const slotsGenerated = await materializeSlotsForSession(approvedRevision, client)

    return {
      success: true,
      affectedAppointmentsCount: affectedCount,
      slotsGenerated,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Date-Specific Exceptions & Overrides
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateDateExceptionInput {
  sessionId: number
  exceptionDate: string // YYYY-MM-DD
  exceptionType: DisruptionType
  overrideStartTime?: string | null
  overrideEndTime?: string | null
  overrideCapacity?: number | null
  roomNumber?: string | null
  substituteDoctorId?: number | null
  substituteDoctorName?: string | null
  policyAuthRef?: string | null
  reason: string
  isUrgent?: boolean
}

/**
 * Creates and applies an approved date-specific exception (closure, leave, holiday, delay).
 * Date exception takes precedence over recurring template.
 */
export async function createDateSpecificException(
  input: CreateDateExceptionInput,
  staffUser: StaffUser
): Promise<{ success: boolean; exceptionId: number; affectedCount: number }> {
  // Doctor substitution rule check
  if (input.exceptionType === 'substitute_doctor' && !input.policyAuthRef) {
    throw new AppointmentError(
      'Doctor substitution requires an explicit hospital administrative policy authorization reference.',
      'POLICY_AUTH_REQUIRED',
      400
    )
  }

  return await withTransaction(async (client) => {
    // 1. Lock clinic session
    const sessionRes = await client.query<ClinicSession>(
      `SELECT * FROM clinic_sessions WHERE id = $1 FOR UPDATE;`,
      [input.sessionId]
    )
    const session = sessionRes.rows[0]
    if (!session) {
      throw new AppointmentError('Session not found', 'SESSION_NOT_FOUND', 404)
    }

    // 2. Insert into session_exceptions
    const excCode = `EXC-${session.session_code}-${input.exceptionDate}`.slice(0, 100)
    const excRes = await client.query<{ id: number }>(
      `
      INSERT INTO session_exceptions (
        session_id, exception_code, exception_date, exception_type,
        doctor_id, doctor_name_snapshot, room_number,
        override_start_time, override_end_time, override_capacity,
        substitute_doctor_id, substitute_doctor_name, policy_authorization_ref,
        approval_status, approved_by, approved_at, is_urgent, disruption_type,
        reason, created_by, version
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10,
        $11, $12, $13,
        'APPROVED', $14, NOW(), $15, $16,
        $17, $18, 1
      )
      ON CONFLICT (session_id, exception_date) DO UPDATE
      SET 
        exception_type = EXCLUDED.exception_type,
        override_start_time = EXCLUDED.override_start_time,
        override_end_time = EXCLUDED.override_end_time,
        override_capacity = EXCLUDED.override_capacity,
        reason = EXCLUDED.reason,
        is_urgent = EXCLUDED.is_urgent,
        disruption_type = EXCLUDED.disruption_type,
        version = session_exceptions.version + 1
      RETURNING id;
      `,
      [
        session.id,
        excCode,
        input.exceptionDate,
        input.exceptionType,
        session.doctor_id,
        session.doctor_name_snapshot,
        input.roomNumber || session.room_number,
        input.overrideStartTime || null,
        input.overrideEndTime || null,
        input.overrideCapacity || null,
        input.substituteDoctorId || null,
        input.substituteDoctorName || null,
        input.policyAuthRef || null,
        staffUser.name || staffUser.email,
        input.isUrgent || false,
        input.exceptionType,
        input.reason,
        staffUser.name || staffUser.email,
      ]
    )

    const exceptionId = excRes.rows[0]!.id

    // 3. Apply Exception to Slots and Appointments
    const isClosure = [
      'doctor_leave',
      'public_holiday',
      'facility_closure',
      'cancelled',
      'doctor_absent',
      'session_cancelled',
    ].includes(input.exceptionType)

    let affectedCount = 0

    if (isClosure) {
      // Mark all slots for this date as cancelled
      await client.query(
        `
        UPDATE appointment_slots 
        SET status = 'cancelled', exception_id = $1, closure_reason = $2, updated_at = NOW()
        WHERE session_id = $3 AND slot_date = $4;
        `,
        [exceptionId, input.reason, session.id, input.exceptionDate]
      )

      // Fetch confirmed appointments on this date
      const apptRes = await client.query<Appointment>(
        `
        SELECT * FROM appointments 
        WHERE session_id = $1 AND appointment_date = $2 
          AND status IN ('pending_confirmation', 'confirmed')
        FOR UPDATE;
        `,
        [session.id, input.exceptionDate]
      )

      affectedCount = apptRes.rows.length
      for (const appt of apptRes.rows) {
        if (appt.status === 'confirmed') {
          await client.query(
            `
            UPDATE appointments 
            SET 
              status = 'needs_rescheduling',
              disruption_reason = $1,
              followup_status = 'callback_pending',
              followup_due_at = NOW() + interval '24 hours',
              updated_at = NOW()
            WHERE id = $2;
            `,
            [input.reason, appt.id]
          )

          // Outbox Notice
          const idempotencyKey = `notif_exc_${appt.id}_${exceptionId}`
          const closureChannel = appt.preferred_channel === 'phone' ? 'manual_callback' : appt.preferred_channel
          const closureStatus =
            closureChannel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback'
              ? 'manual_followup_needed'
              : 'queued'

          await client.query(
            `
            INSERT INTO notification_outbox (
              appointment_id, event_type, channel, recipient, template_name, locale,
              payload, status, idempotency_key
            ) VALUES (
              $1, 'schedule_disruption', $2, $3, 'clinic_closure_notice', $4,
              $5::jsonb, $6, $7
            ) ON CONFLICT (idempotency_key) DO NOTHING;
            `,
            [
              appt.id,
              closureChannel,
              appt.patient_phone_e164,
              appt.preferred_locale,
              JSON.stringify({
                patient_name: appt.patient_name,
                public_reference: appt.public_reference,
                doctor_name: session.doctor_name_snapshot,
                appointment_date: input.exceptionDate,
                closure_reason: input.reason,
                reception_phone: '051-111-122-333',
              }),
              closureStatus,
              idempotencyKey,
            ]
          )
        } else if (appt.status === 'pending_confirmation') {
          await client.query(
            `
            UPDATE appointments 
            SET 
              operational_notes = COALESCE(operational_notes || ' | ', '') || 'Date closed: ' || $1,
              followup_status = 'callback_pending',
              updated_at = NOW()
            WHERE id = $2;
            `,
            [input.reason, appt.id]
          )
        }
      }
    } else if (input.exceptionType === 'delayed' && input.overrideStartTime) {
      // Mark slots before delayed start as blocked
      const [startH, startM] = input.overrideStartTime.split(':').map(Number)
      await client.query(
        `
        UPDATE appointment_slots 
        SET status = 'blocked', exception_id = $1, closure_reason = 'Delayed start: ' || $2
        WHERE session_id = $3 
          AND slot_date = $4 
          AND (EXTRACT(HOUR FROM start_time AT TIME ZONE 'Asia/Karachi') * 60 + EXTRACT(MINUTE FROM start_time AT TIME ZONE 'Asia/Karachi')) < ($5 * 60 + $6);
        `,
        [exceptionId, input.reason, session.id, input.exceptionDate, startH, startM]
      )
    } else if (input.exceptionType === 'modified_hours' || (input.overrideStartTime && input.overrideEndTime)) {
      const oStart = input.overrideStartTime || session.start_time
      const oEnd = input.overrideEndTime || session.end_time
      const [osH, osM] = oStart.split(':').map(Number)
      const [oeH, oeM] = oEnd.split(':').map(Number)
      const startMin = (osH || 0) * 60 + (osM || 0)
      const endMin = (oeH || 0) * 60 + (oeM || 0)

      await client.query(
        `
        UPDATE appointment_slots 
        SET status = 'cancelled', exception_id = $1, closure_reason = 'Modified clinic hours: ' || $2
        WHERE session_id = $3 
          AND slot_date = $4 
          AND booked_count = 0
          AND (
            (EXTRACT(HOUR FROM start_time AT TIME ZONE 'Asia/Karachi') * 60 + EXTRACT(MINUTE FROM start_time AT TIME ZONE 'Asia/Karachi')) < $5
            OR (EXTRACT(HOUR FROM start_time AT TIME ZONE 'Asia/Karachi') * 60 + EXTRACT(MINUTE FROM start_time AT TIME ZONE 'Asia/Karachi')) >= $6
          );
        `,
        [exceptionId, input.reason, session.id, input.exceptionDate, startMin, endMin]
      )

      if (input.overrideCapacity) {
        await client.query(
          `
          UPDATE appointment_slots 
          SET capacity = $1, exception_id = $2
          WHERE session_id = $3 AND slot_date = $4 AND status = 'available';
          `,
          [input.overrideCapacity, exceptionId, session.id, input.exceptionDate]
        )
      }
    }

    // Update exception affected count
    await client.query(
      `UPDATE session_exceptions SET affected_appointment_count = $1 WHERE id = $2;`,
      [affectedCount, exceptionId]
    )

    return {
      success: true,
      exceptionId,
      affectedCount,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Urgent Doctor Disruption & Lateness Action
// ─────────────────────────────────────────────────────────────────────────────

export interface UrgentDisruptionInput {
  sessionId: number
  date: string // YYYY-MM-DD
  disruptionType: 'delayed' | 'doctor_absent' | 'session_cancelled' | 'room_unavailable'
  delayMinutes?: number
  expectedStartTime?: string | null
  reason: string
}

/**
 * Fast staff action to declare urgent doctor disruption.
 * Immediately closes affected slots at the API/database layer, assigns follow-up
 * tasks, and dispatches bilingual notification outbox records.
 */
export async function executeUrgentSessionDisruption(
  input: UrgentDisruptionInput,
  staffUser: StaffUser
): Promise<{ success: boolean; affectedCount: number; message: string }> {
  const result = await createDateSpecificException(
    {
      sessionId: input.sessionId,
      exceptionDate: input.date,
      exceptionType: input.disruptionType,
      overrideStartTime: input.expectedStartTime || null,
      reason: input.reason,
      isUrgent: true,
    },
    staffUser
  )

  return {
    success: true,
    affectedCount: result.affectedCount,
    message: `Urgent disruption applied. ${result.affectedCount} patient(s) flagged for reception callback.`,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Slot Materialization Engine (Idempotent Bounded Horizon)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Materializes slots for an approved clinic session across the next 14 calendar days.
 * Idempotent: Never duplicates slots or overwrites booked appointments.
 */
export async function materializeSlotsForSession(
  session: ClinicSession,
  client?: PoolClient
): Promise<number> {
  const executor = client ? client.query.bind(client) : query

  if (session.schedule_status !== 'approved' || session.approval_status !== 'APPROVED') {
    // Unapproved revisions must NOT create public slots
    return 0
  }

  const horizonDays = session.booking_horizon_days || 14
  const now = new Date()
  let generatedCount = 0

  const [startH, startM] = session.start_time.split(':').map(Number)
  const [endH, endM] = session.end_time.split(':').map(Number)

  for (let dayOffset = 0; dayOffset <= horizonDays; dayOffset++) {
    const targetDate = new Date(now)
    targetDate.setDate(now.getDate() + dayOffset)

    const dateStr = targetDate.toISOString().split('T')[0]! // YYYY-MM-DD

    // Check effective dates
    const effFromStr = session.effective_from ? formatDateOnly(session.effective_from) : null
    const effToStr = session.effective_to ? formatDateOnly(session.effective_to) : null

    if (effFromStr && dateStr < effFromStr) continue
    if (effToStr && dateStr > effToStr) continue

    // Day of week match
    if (targetDate.getDay() !== session.day_of_week) continue

    // Check active date exceptions for this date
    const excRes = await executor<SessionException>(
      `SELECT * FROM session_exceptions WHERE session_id = $1 AND exception_date = $2 LIMIT 1;`,
      [session.id, dateStr]
    )
    const exception = excRes.rows[0]

    // If closure exception, do not generate open slots
    if (
      exception &&
      ['doctor_leave', 'public_holiday', 'facility_closure', 'cancelled', 'doctor_absent', 'session_cancelled'].includes(
        exception.exception_type
      )
    ) {
      continue
    }

    // Determine actual start & end hours for the date
    let effectiveStartH = startH!
    let effectiveStartM = startM!
    let effectiveEndH = endH!
    let effectiveEndM = endM!
    let effectiveCapacity = session.capacity_per_slot

    if (exception) {
      if (exception.override_start_time) {
        const [oH, oM] = exception.override_start_time.split(':').map(Number)
        effectiveStartH = oH!
        effectiveStartM = oM!
      }
      if (exception.override_end_time) {
        const [oH, oM] = exception.override_end_time.split(':').map(Number)
        effectiveEndH = oH!
        effectiveEndM = oM!
      }
      if (exception.override_capacity) {
        effectiveCapacity = exception.override_capacity
      }
    }

    let slotStart = new Date(targetDate)
    slotStart.setHours(effectiveStartH, effectiveStartM, 0, 0)

    const sessionEnd = new Date(targetDate)
    sessionEnd.setHours(effectiveEndH, effectiveEndM, 0, 0)

    while (slotStart.getTime() + session.slot_duration_minutes * 60 * 1000 <= sessionEnd.getTime()) {
      const slotEnd = new Date(slotStart.getTime() + session.slot_duration_minutes * 60 * 1000)
      const genKey = `sess_${session.id}_d_${dateStr}_t_${slotStart.toTimeString().slice(0, 8)}`

      const res = await executor(
        `
        INSERT INTO appointment_slots (
          session_id, slot_date, start_time, end_time, capacity, booked_count, status, generation_key
        ) VALUES ($1, $2, $3, $4, $5, 0, 'available', $6)
        ON CONFLICT (session_id, slot_date, start_time) DO UPDATE 
        SET 
          capacity = GREATEST(appointment_slots.booked_count, EXCLUDED.capacity),
          generation_key = EXCLUDED.generation_key,
          updated_at = NOW()
        WHERE appointment_slots.status != 'booked' AND appointment_slots.status != 'blocked';
        `,
        [session.id, dateStr, slotStart.toISOString(), slotEnd.toISOString(), effectiveCapacity, genKey]
      )

      if (res.rowCount && res.rowCount > 0) {
        generatedCount++
      }

      slotStart = slotEnd
    }
  }

  return generatedCount
}

export interface CreateClinicSessionInput {
  doctorId: number
  departmentId: number
  roomNumber: string
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes?: number
  capacityPerSlot?: number
  bookingHorizonDays?: number
  effectiveFrom?: string
  effectiveTo?: string | null
}

/**
 * Creates an authoritative clinic session from the staff management interface
 * and immediately materializes upcoming slots.
 */
export async function createClinicSession(
  input: CreateClinicSessionInput,
  staff: StaffUser
): Promise<ClinicSession> {
  const docRes = await query<{ name: string; title: string }>(
    `SELECT dl.name, d.title FROM doctors d LEFT JOIN doctors_locales dl ON d.id = dl._parent_id AND dl._locale = 'en' WHERE d.id = $1 LIMIT 1;`,
    [input.doctorId]
  )
  if (!docRes.rows.length) {
    throw new AppointmentError('Doctor not found in clinic records', 'DOCTOR_NOT_FOUND', 404)
  }
  const doctorName = docRes.rows[0]?.name || 'Consultant'

  const deptRes = await query<{ name: string }>(
    `SELECT depl.name FROM departments dep LEFT JOIN departments_locales depl ON dep.id = depl._parent_id AND depl._locale = 'en' WHERE dep.id = $1 LIMIT 1;`,
    [input.departmentId]
  )
  if (!deptRes.rows.length) {
    throw new AppointmentError('Department not found in clinic records', 'DEPARTMENT_NOT_FOUND', 404)
  }
  const departmentName = deptRes.rows[0]?.name || 'Clinical OPD'

  const cleanStart = input.startTime.length === 5 ? `${input.startTime}:00` : input.startTime
  const cleanEnd = input.endTime.length === 5 ? `${input.endTime}:00` : input.endTime
  const code = `SESS-D${input.doctorId}-W${input.dayOfWeek}-${cleanStart.replace(/:/g, '').slice(0, 4)}`

  const insertSql = `
    INSERT INTO clinic_sessions (
      session_code, doctor_id, doctor_name_snapshot,
      department_id, department_name_snapshot,
      facility_id, facility_name_snapshot,
      day_of_week, start_time, end_time,
      slot_duration_minutes, capacity_per_slot,
      booking_mode, status, delay_minutes, is_active,
      approval_status, parent_session_id, revision_number,
      room_number, effective_from, effective_to,
      iana_timezone, buffer_minutes, booking_lead_time_hours,
      booking_horizon_days, schedule_status, change_reason,
      created_by, approved_by, approved_at, version
    ) VALUES (
      $1, $2, $3,
      $4, $5,
      1, 'Al-Khidmat Raazi Hospital Rawalpindi',
      $6, $7, $8,
      $9, $10,
      'request_to_confirm', 'scheduled', 0, true,
      'APPROVED', NULL, 1,
      $11, COALESCE($12, CURRENT_DATE), $13,
      'Asia/Karachi', 5, 2,
      $14, 'approved', 'Authorized OPD Roster Creation',
      $15, $15, NOW(), 1
    ) RETURNING *;
  `
  const params = [
    code,
    input.doctorId,
    doctorName,
    input.departmentId,
    departmentName,
    input.dayOfWeek,
    cleanStart,
    cleanEnd,
    input.slotDurationMinutes || 15,
    input.capacityPerSlot || 1,
    input.roomNumber || 'Consultation Room',
    input.effectiveFrom || null,
    input.effectiveTo || null,
    input.bookingHorizonDays || 14,
    staff.name || staff.id,
  ]

  const res = await query<ClinicSession>(insertSql, params)
  const session = res.rows[0]
  if (!session) {
    throw new AppointmentError('Failed to create clinic session', 'SESSION_CREATION_FAILED', 500)
  }

  // Materialize slots immediately
  await materializeSlotsForSession(session)

  return session
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getDayName(dayIndex: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return days[dayIndex] || `Day ${dayIndex}`
}

function formatMinutesTo12h(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const ampm = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  const minStr = minutes < 10 ? `0${minutes}` : String(minutes)
  return `${hours12}:${minStr} ${ampm}`
}
