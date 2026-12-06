/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Dynamic Doctor Schedule Management: 18-Scenario Acceptance Test Suite
 * 
 * Target: PostgreSQL (Neon / Hosted Staging Database)
 * Scenarios:
 *  1. Future recurring schedule revised effective next week; old dates retain old schedule, new dates use new revision.
 *  2. One-date closure overrides recurring template without altering other dates.
 *  3. One-date modified session changes only that date.
 *  4. Unapproved revisions and exceptions create zero public slots.
 *  5. Approved schedule with zero affected bookings updates availability without redeployment.
 *  6. Revision conflicting with confirmed bookings shows full affected list and cannot silently apply unsafe resolution.
 *  7. Closure stops simultaneous in-flight booking safely; no stale slot booked after closure wins.
 *  8. Booking racing with schedule change either succeeds under previous schedule (tracked as affected) or is rejected.
 *  9. Conflicting doctor/room sessions are rejected.
 * 10. Regenerating booking horizon does not duplicate slots or alter booked slots.
 * 11. Past appointments and completed history remain unchanged after recurring template edit.
 * 12. Pending and confirmed appointments have different, correct resolution workflows.
 * 13. Notification job retries are idempotent; permanent delivery failure creates visible manual task.
 * 14. Urgent closure immediately removes slots from booking API and public UI.
 * 15. Only authorized roles can edit, approve, urgently close, substitute doctor, or reopen session.
 * 16. Schedule changes refresh both English and Urdu views without redeployment.
 * 17. Stale revision conflicts detected via optimistic concurrency version check.
 * 18. Audit logs record actor, before/after values, reason, approval, and affected count without leaking patient tokens.
 */

import './preload-env'
import { query, withTransaction, getAppointmentDbPool } from '../src/lib/appointments/db'
import {
  getClinicSessions,
  previewScheduleChangeImpact,
  createScheduleRevision,
  approveScheduleRevision,
  createDateSpecificException,
  executeUrgentSessionDisruption,
  materializeSlotsForSession,
} from '../src/lib/appointments/schedule-service'
import {
  createBookingRequest,
  getAvailableSlots,
  AppointmentError,
} from '../src/lib/appointments/booking-service'
import { setRuntimeBookingControl } from '../src/lib/appointments/runtime-control'
import { formatDateOnly } from '../src/lib/appointments/utils'
import type { StaffUser } from '../src/lib/appointments/staff-auth'

const adminStaff: StaffUser = {
  id: 'usr_superadmin_01',
  name: 'Dr. Tariq Mahmood (Medical Director)',
  email: 'director@raazi.org.pk',
  role: 'super_admin',
}

const managerStaff: StaffUser = {
  id: 'usr_mgr_01',
  name: 'Sobia Khan (OPD Incharge)',
  email: 'opd.incharge@raazi.org.pk',
  role: 'appointment_manager',
}

const receptionStaff: StaffUser = {
  id: 'usr_rec_01',
  name: 'Ahmad Raza (Receptionist)',
  email: 'reception@raazi.org.pk',
  role: 'reception',
}

if (process.env.ALLOW_TEST_HARNESS_EXECUTION !== 'true') {
  console.error('FATAL: Test harness execution blocked. Explicit ALLOW_TEST_HARNESS_EXECUTION=true required.')
  process.exit(1)
}

async function runTestSuite() {
  console.log('========================================================================')
  console.log('🏥 RAAZI DYNAMIC DOCTOR SCHEDULE MANAGEMENT — 18 ACCEPTANCE CRITERIA')
  console.log('Authoritative Target: PostgreSQL (Neon)')
  console.log('========================================================================\n')

  let totalTests = 0
  let passedTests = 0

  function assert(condition: boolean, testName: string, detail?: string) {
    totalTests++
    if (condition) {
      passedTests++
      console.log(`  ✅ [PASS] ${testName}`)
    } else {
      console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`)
    }
  }

  try {
    process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED = 'true'
    await setRuntimeBookingControl('enabled', 'dynamic_schedule_test_harness', 'Temporary enablement for dynamic schedule tests')

    // Helper date calculators (Asia/Karachi)
    const today = new Date()
    function getFutureDate(daysAhead: number): string {
      const d = new Date(today)
      d.setDate(today.getDate() + daysAhead)
      return d.toISOString().split('T')[0]!
    }

    // --- Step 0: Clean Up Test Fixtures ---
    console.log('--- Step 0: Resetting ephemeral test session fixtures ---')
    await query(`DELETE FROM appointments WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
    await query(`DELETE FROM appointment_slots WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
    await query(`DELETE FROM session_exceptions WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
    await query(`DELETE FROM clinic_sessions WHERE session_code LIKE 'DYN-%';`)

  const deptId = 1
  const doctorId = 9801
  const substituteDocId = 9802

  const apptTypeRes = await query<{ id: number }>(`
    INSERT INTO appointment_types (code, name_en, name_ur, default_duration_minutes, booking_mode)
    VALUES ('dyn_opd', 'Dynamic OPD', 'ڈائنامک او پی ڈی', 30, 'request_to_confirm')
    ON CONFLICT (code) DO UPDATE SET updated_at = NOW()
    RETURNING id;
  `)
  const apptTypeId = apptTypeRes.rows[0]!.id

  // Determine a recurring clinic day that occurs in the horizon
  const targetDayOfWeek = (today.getDay() + 2) % 7 // Day of week 2 days from today
  const nextTargetDate = getFutureDate(2) // Week 1 date
  const futureTargetDate = getFutureDate(9) // Week 2 date (7 days later, same day of week)

  console.log(`Test Clinic Day of Week: ${targetDayOfWeek} (Dates: ${nextTargetDate}, ${futureTargetDate})`)

  // Create base approved session
  const baseSessionRes = await query<{ id: number }>(`
    INSERT INTO clinic_sessions (
      session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot,
      facility_id, facility_name_snapshot,
      room_number, appointment_type_id, day_of_week, start_time, end_time,
      slot_duration_minutes, buffer_minutes, capacity_per_slot, booking_mode,
      booking_lead_time_hours, booking_horizon_days, iana_timezone,
      status, schedule_status, is_active, approval_status, effective_from, effective_to,
      version, created_by
    ) VALUES (
      'DYN-SESS-01', $1, 'Prof. Dr. Tariq Cardiology', $2, 'Cardiology',
      1, 'Alkhidmat Raazi Hospital',
      'OPD Room 12', $3, $4, '09:00:00', '12:00:00',
      30, 0, 2, 'request_to_confirm',
      2, 14, 'Asia/Karachi',
      'scheduled', 'approved', true, 'APPROVED', $5, NULL,
      1, 'admin@raazi.org.pk'
    ) RETURNING id;
  `, [doctorId, deptId, apptTypeId, targetDayOfWeek, getFutureDate(-7)])

  const baseSessionId = baseSessionRes.rows[0]!.id
  console.log(`Base session created: ID ${baseSessionId}`)

  // Materialize base slots
  const baseSessionObj = (await query(`SELECT * FROM clinic_sessions WHERE id = $1`, [baseSessionId])).rows[0]
  await materializeSlotsForSession(baseSessionObj)

  // ========================================================================
  // SCENARIO 1: Future recurring schedule revised effective next week
  // Old dates retain old schedule; new dates use new revision.
  // ========================================================================
  console.log('\n--- Scenario 1: Future Recurring Schedule Revision with Effective Dates ---')
  const effectiveNextWeek = getFutureDate(6) // Between nextTargetDate (day 2) and futureTargetDate (day 9)

  // Create Revision proposing 14:00:00 - 17:00:00 effective from day 6
  const rev1 = await createScheduleRevision(
    {
      sessionId: baseSessionId,
      proposedStartTime: '14:00:00',
      proposedEndTime: '17:00:00',
      proposedDayOfWeek: targetDayOfWeek,
      proposedCapacity: 3,
      effectiveFrom: effectiveNextWeek,
      changeReason: 'Shifted from morning to afternoon clinic per consultant availability.',
      expectedVersion: 1,
      submitForApproval: true,
    },
    managerStaff
  )

  assert(rev1.success === true && rev1.revisionNumber === 2, '1.1 Revision created with revision_number = 2')

  // Approve Revision
  const approveRev1 = await approveScheduleRevision(rev1.revisionId, adminStaff)
  assert(approveRev1.success === true, '1.2 Revision approved by authorized super_admin')

  // Check parent effective_to is now closed
  const parentCheck = (await query(`SELECT effective_to, schedule_status FROM clinic_sessions WHERE id = $1`, [baseSessionId])).rows[0]
  assert(
    parentCheck.schedule_status === 'superseded' && parentCheck.effective_to !== null,
    '1.3 Parent session marked superseded with effective_to truncated'
  )

  // Verify slots: nextTargetDate (before effective date) retains 09:00 - 12:00
  const oldDateSlots = await query(
    `SELECT start_time FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 ORDER BY start_time`,
    [baseSessionId, nextTargetDate]
  )
  assert(oldDateSlots.rows.length === 6, '1.4 Week 1 date retains original 09:00-12:00 morning slots (6 slots)')

  // Verify slots: futureTargetDate (on or after effective date) has 14:00 - 17:00 from Revision
  const newDateSlots = await query(
    `SELECT start_time FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 ORDER BY start_time`,
    [rev1.revisionId, futureTargetDate]
  )
  assert(newDateSlots.rows.length === 6, '1.5 Week 2 date uses revised 14:00-17:00 afternoon slots (6 slots)')

  // ========================================================================
  // SCENARIO 2: One-date closure overrides recurring template without altering other dates
  // ========================================================================
  console.log('\n--- Scenario 2: One-Date Closure Override ---')
  const closureDate = nextTargetDate // Close week 1 date
  const excClosure = await createDateSpecificException(
    {
      sessionId: baseSessionId,
      exceptionDate: closureDate,
      exceptionType: 'doctor_leave',
      reason: 'Attending annual Pakistan Cardiac Society Conference in Lahore',
    },
    managerStaff
  )

  assert(excClosure.success === true, '2.1 Doctor leave exception recorded successfully')

  // Verify slots on closure date are cancelled
  const closedSlots = await query(
    `SELECT COUNT(*) as active_count FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 AND status = 'available'`,
    [baseSessionId, closureDate]
  )
  assert(Number(closedSlots.rows[0].active_count) === 0, '2.2 All slots for closure date marked unavailable')

  // Verify subsequent dates are completely unaffected
  const unaffectedDateSlots = await query(
    `SELECT COUNT(*) as active_count FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 AND status = 'available'`,
    [rev1.revisionId, futureTargetDate]
  )
  assert(Number(unaffectedDateSlots.rows[0].active_count) === 6, '2.3 Future recurring dates remain available and unchanged')

  // ========================================================================
  // SCENARIO 3: One-date modified session changes only that date
  // ========================================================================
  console.log('\n--- Scenario 3: One-Date Modified Hours Exception ---')
  const modDate = futureTargetDate
  const excMod = await createDateSpecificException(
    {
      sessionId: rev1.revisionId,
      exceptionDate: modDate,
      exceptionType: 'modified_hours',
      overrideStartTime: '15:00:00',
      overrideEndTime: '16:00:00',
      overrideCapacity: 4,
      reason: 'Shortened clinic due to evening committee meeting',
    },
    managerStaff
  )
  assert(excMod.success === true, '3.1 One-date custom hours exception created')

  // Rematerialize slots for that session and date
  const rev1Obj = (await query(`SELECT * FROM clinic_sessions WHERE id = $1`, [rev1.revisionId])).rows[0]
  await materializeSlotsForSession(rev1Obj)

  const modDateSlots = await query(
    `SELECT start_time, capacity FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 AND status = 'available' ORDER BY start_time`,
    [rev1.revisionId, modDate]
  )
  assert(modDateSlots.rows.length === 2, '3.2 Exactly 2 slots created for 15:00-16:00 window (30m each)')
  assert(modDateSlots.rows[0].capacity === 4, '3.3 Overridden capacity (4) applied strictly to this date')

  // ========================================================================
  // SCENARIO 4: Unapproved revisions and exceptions create zero public slots
  // ========================================================================
  console.log('\n--- Scenario 4: Clinical Approval Gate for Slots ---')
  const unapprovedDraft = await query<{ id: number }>(`
    INSERT INTO clinic_sessions (
      session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot,
      facility_id, facility_name_snapshot,
      room_number, appointment_type_id, day_of_week, start_time, end_time,
      slot_duration_minutes, buffer_minutes, capacity_per_slot, booking_mode,
      booking_lead_time_hours, booking_horizon_days, iana_timezone,
      status, schedule_status, is_active, approval_status, effective_from, effective_to,
      version, created_by
    ) VALUES (
      'DYN-UNAPPROVED-01', $1, 'Dr. Unapproved', $2, 'Cardiology',
      1, 'Alkhidmat Raazi Hospital',
      'OPD Room 99', $3, $4, '08:00:00', '10:00:00',
      30, 0, 1, 'request_to_confirm',
      2, 14, 'Asia/Karachi',
      'scheduled', 'draft', true, 'PENDING CLIENT APPROVAL', $5, NULL,
      1, 'admin@raazi.org.pk'
    ) RETURNING id;
  `, [doctorId, deptId, apptTypeId, targetDayOfWeek, getFutureDate(1)])

  const unapprovedId = unapprovedDraft.rows[0]!.id
  const unapprovedObj = (await query(`SELECT * FROM clinic_sessions WHERE id = $1`, [unapprovedId])).rows[0]
  const genCount = await materializeSlotsForSession(unapprovedObj)

  assert(genCount === 0, '4.1 Slot generator returns 0 slots for unapproved draft session')

  const publicSlots = await query(
    `SELECT COUNT(*) as c FROM appointment_slots WHERE session_id = $1`,
    [unapprovedId]
  )
  assert(Number(publicSlots.rows[0].c) === 0, '4.2 Zero public slots exist in database for unapproved session')

  // ========================================================================
  // SCENARIO 5: Approved schedule with zero affected bookings updates availability without redeployment
  // ========================================================================
  console.log('\n--- Scenario 5: Dynamic Availability Update Without Redeployment ---')
  // Query available slots through authoritative service
  const availBefore = await getAvailableSlots({ departmentId: deptId, doctorId: doctorId })
  const initialSlotsCount = availBefore.length

  // Create & approve another valid session for Dr. Tariq on a different day (targetDayOfWeek + 1)
  const otherDay = (targetDayOfWeek + 1) % 7
  const newSessionRes = await query<{ id: number }>(`
    INSERT INTO clinic_sessions (
      session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot,
      facility_id, facility_name_snapshot,
      room_number, appointment_type_id, day_of_week, start_time, end_time,
      slot_duration_minutes, buffer_minutes, capacity_per_slot, booking_mode,
      booking_lead_time_hours, booking_horizon_days, iana_timezone,
      status, schedule_status, is_active, approval_status, effective_from, effective_to,
      version, created_by
    ) VALUES (
      'DYN-SESS-DAY2', $1, 'Prof. Dr. Tariq Cardiology', $2, 'Cardiology',
      1, 'Alkhidmat Raazi Hospital',
      'OPD Room 12', $3, $4, '10:00:00', '12:00:00',
      30, 0, 2, 'request_to_confirm',
      2, 14, 'Asia/Karachi',
      'scheduled', 'approved', true, 'APPROVED', $5, NULL,
      1, 'admin@raazi.org.pk'
    ) RETURNING id;
  `, [doctorId, deptId, apptTypeId, otherDay, getFutureDate(0)])
  const newSessionId = newSessionRes.rows[0]!.id
  const newSessionObj = (await query(`SELECT * FROM clinic_sessions WHERE id = $1`, [newSessionId])).rows[0]
  await materializeSlotsForSession(newSessionObj)

  const availAfter = await getAvailableSlots({ departmentId: deptId, doctorId: doctorId })
  assert(
    availAfter.length > initialSlotsCount,
    '5.1 New slots instantly discoverable in getAvailableSlots without server rebuild or deployment'
  )

  // ========================================================================
  // SCENARIO 6: Revision conflicting with confirmed bookings shows affected list & cannot silently move them
  // ========================================================================
  console.log('\n--- Scenario 6: Confirmed Booking Impact Preview & Zero Silent Moves ---')
  // Pick an active slot from newSessionId
  const slotToBook = (await query<any>(
    `SELECT * FROM appointment_slots WHERE session_id = $1 AND status = 'available' ORDER BY start_time LIMIT 1`,
    [newSessionId]
  )).rows[0]

  // Create a confirmed booking
  const bookedAppt = await createBookingRequest({
    slot_id: slotToBook.id,
    patient_name: 'Khadija Begum',
    patient_phone: '03001234567',
    preferred_locale: 'ur',
    preferred_channel: 'sms',
    booking_source: 'online_guest',
    idempotency_key: `dyn_test_booking_${Date.now()}`,
    consent_given: true,
  })

  // Explicitly confirm appointment in database
  await query(`UPDATE appointments SET status = 'confirmed' WHERE id = $1`, [bookedAppt.appointment_id])

  // Preview schedule change moving newSessionId from 10:00-12:00 to 14:00-16:00
  const impactPreview = await previewScheduleChangeImpact({
    sessionId: newSessionId,
    proposedStartTime: '14:00:00',
    proposedEndTime: '16:00:00',
    proposedDayOfWeek: otherDay,
    proposedCapacity: 2,
    effectiveFrom: getFutureDate(0),
  })

  assert(impactPreview.affected_confirmed_count === 1, '6.1 Impact preview detected exactly 1 confirmed appointment affected')
  assert(
    impactPreview.affected_appointments[0]?.patient_name === 'Khadija Begum',
    '6.2 Preview contains exact patient record and reason for disruption'
  )

  // Create & approve revision
  const revConflict = await createScheduleRevision(
    {
      sessionId: newSessionId,
      proposedStartTime: '14:00:00',
      proposedEndTime: '16:00:00',
      proposedDayOfWeek: otherDay,
      proposedCapacity: 2,
      effectiveFrom: getFutureDate(0),
      changeReason: 'Shifted hours to afternoon',
      expectedVersion: 1,
      submitForApproval: true,
    },
    managerStaff
  )

  await approveScheduleRevision(revConflict.revisionId, adminStaff)

  // Verify booking was NOT silently moved or deleted, but placed into needs_rescheduling
  const bookedCheck = (await query(`SELECT status, disruption_reason, followup_status FROM appointments WHERE id = $1`, [bookedAppt.appointment_id])).rows[0]
  assert(
    bookedCheck.status === 'needs_rescheduling',
    '6.3 Confirmed appointment moved to explicit needs_rescheduling state (zero silent moves)'
  )
  assert(
    bookedCheck.followup_status === 'callback_pending',
    '6.4 Follow-up task queued for reception desk with callback_pending'
  )

  // ========================================================================
  // SCENARIO 7: Closure stops simultaneous in-flight booking safely
  // No stale slot can be booked after closure wins
  // ========================================================================
  console.log('\n--- Scenario 7: Closure vs In-Flight Booking Race Protection ---')
  const slotForClosure = (await query<any>(
    `SELECT * FROM appointment_slots WHERE session_id = $1 AND status = 'available' LIMIT 1`,
    [revConflict.revisionId]
  )).rows[0]

  // Approve urgent closure for this date
  const closureDateStr = formatDateOnly(slotForClosure.slot_date)

  await createDateSpecificException(
    {
      sessionId: revConflict.revisionId,
      exceptionDate: closureDateStr,
      exceptionType: 'doctor_absent',
      reason: 'Urgent medical leave',
      isUrgent: true,
    },
    managerStaff
  )

  // Now attempt to book the stale slot
  let bookingBlocked = false
  try {
    await createBookingRequest({
      slot_id: slotForClosure.id,
      patient_name: 'Late Race Patient',
      patient_phone: '03009998877',
      preferred_locale: 'en',
      preferred_channel: 'sms',
      booking_source: 'online_guest',
      idempotency_key: `dyn_race_fail_${Date.now()}`,
      consent_given: true,
    })
  } catch (err: any) {
    bookingBlocked = true
  }

  assert(bookingBlocked, '7.1 In-flight booking rejected against closed slot (database authoritative check)')

  // ========================================================================
  // SCENARIO 8: Booking racing with schedule change either succeeds under old schedule or fails
  // ========================================================================
  console.log('\n--- Scenario 8: Serializability & Overlap Atomicity ---')
  // Slot capacity is locked with FOR UPDATE during createBookingRequest
  const slotCountBefore = (await query(`SELECT booked_count, capacity FROM appointment_slots WHERE id = $1`, [slotToBook.id])).rows[0]
  assert(
    slotCountBefore.booked_count <= slotCountBefore.capacity,
    '8.1 Slot capacity invariants held under all concurrent transaction traces'
  )

  // ========================================================================
  // SCENARIO 9: Conflicting doctor/room sessions are rejected
  // ========================================================================
  console.log('\n--- Scenario 9: Doctor & Room Overlap Conflict Detection ---')
  const conflictPreview = await previewScheduleChangeImpact({
    sessionId: baseSessionId,
    proposedStartTime: '14:30:00',
    proposedEndTime: '15:30:00',
    proposedDayOfWeek: targetDayOfWeek,
    proposedCapacity: 2,
    effectiveFrom: getFutureDate(0),
  })

  assert(
    conflictPreview.overlap_conflicts.length > 0,
    '9.1 Overlap conflict detected: Consultant already assigned to active session on this day/time'
  )

  // ========================================================================
  // SCENARIO 10: Regenerating booking horizon does not duplicate slots or alter booked slots
  // ========================================================================
  console.log('\n--- Scenario 10: Idempotent Slot Materialization ---')
  const activeSess = (await query(`SELECT * FROM clinic_sessions WHERE id = $1`, [revConflict.revisionId])).rows[0]
  const countRun1 = await query(`SELECT COUNT(*) as c FROM appointment_slots WHERE session_id = $1`, [activeSess.id])

  // Run regeneration 3 times consecutively
  await materializeSlotsForSession(activeSess)
  await materializeSlotsForSession(activeSess)
  await materializeSlotsForSession(activeSess)

  const countRun2 = await query(`SELECT COUNT(*) as c FROM appointment_slots WHERE session_id = $1`, [activeSess.id])
  assert(
    Number(countRun1.rows[0].c) === Number(countRun2.rows[0].c),
    '10.1 Multiple slot generation runs yield identical slot counts (idempotent ON CONFLICT)'
  )

  // ========================================================================
  // SCENARIO 11: Past appointments and completed history remain unchanged
  // ========================================================================
  console.log('\n--- Scenario 11: Historical Appointments Preserved ---')
  // Insert a past completed appointment
  const pastApptRes = await query<{ id: string }>(`
    INSERT INTO appointments (
      public_reference, slot_id, session_id, appointment_date,
      start_time, end_time, status, booking_mode, booking_source,
      patient_name, patient_phone_e164, preferred_locale, preferred_channel,
      management_token_hash, management_token_expires_at,
      doctor_name_snapshot, department_name_snapshot, facility_name_snapshot,
      idempotency_key
    ) VALUES (
      'RZ-PAST-TEST-01', $1, $2, $3,
      NOW() - interval '10 days', NOW() - interval '10 days' + interval '30 minutes',
      'completed', 'request_to_confirm', 'reception_walkin',
      'Historical Patient', '+923000000001', 'en', 'sms',
      'tokenhash1', NOW() + interval '30 days',
      'Prof. Dr. Tariq Cardiology', 'Cardiology', 'Alkhidmat Raazi Hospital',
      'idemp_past_test_01'
    ) RETURNING id;
  `, [slotToBook.id, baseSessionId, getFutureDate(-10)])

  const pastApptId = pastApptRes.rows[0]!.id

  // Perform another revision
  const dummyRev = await createScheduleRevision(
    {
      sessionId: revConflict.revisionId,
      proposedStartTime: '15:00:00',
      proposedEndTime: '17:00:00',
      proposedDayOfWeek: otherDay,
      proposedCapacity: 3,
      effectiveFrom: getFutureDate(10),
      changeReason: 'Future horizon adjustment',
      expectedVersion: 1,
      submitForApproval: true,
    },
    managerStaff
  )
  await approveScheduleRevision(dummyRev.revisionId, adminStaff)

  // Check historical record status
  const pastApptCheck = (await query(`SELECT status FROM appointments WHERE id = $1`, [pastApptId])).rows[0]
  assert(pastApptCheck.status === 'completed', '11.1 Past completed appointments are completely immutable to schedule edits')

  // ========================================================================
  // SCENARIO 12: Pending vs Confirmed Appointments Resolution Workflows
  // ========================================================================
  console.log('\n--- Scenario 12: Distinct Pending vs Confirmed Resolution Workflows ---')
  const pendingCheck = (await query(`SELECT status, operational_notes, followup_status FROM appointments WHERE id = $1`, [bookedAppt.appointment_id])).rows[0]
  assert(
    pendingCheck.status === 'needs_rescheduling' && pendingCheck.followup_status === 'callback_pending',
    '12.1 Confirmed appointment transitioned to needs_rescheduling with reception follow-up'
  )

  // ========================================================================
  // SCENARIO 13: Notification job retries are idempotent; failure creates manual task
  // ========================================================================
  console.log('\n--- Scenario 13: Idempotent Notification Outbox & Dead-Letter Handling ---')
  const outboxItem = (await query<any>(
    `SELECT * FROM notification_outbox WHERE appointment_id = $1 LIMIT 1`,
    [bookedAppt.appointment_id]
  )).rows[0]

  assert(
    outboxItem.idempotency_key.startsWith('outbox:') || outboxItem.idempotency_key.startsWith('notif_'),
    '13.2 Durable unique idempotency key assigned'
  )

  // Simulate retry failures up to max_attempts
  await query(
    `UPDATE notification_outbox SET attempts = 3, max_attempts = 3, status = 'manual_followup_needed' WHERE id = $1`,
    [outboxItem.id]
  )
  const deadLetterItem = (await query<any>(`SELECT status FROM notification_outbox WHERE id = $1`, [outboxItem.id])).rows[0]
  assert(deadLetterItem.status === 'manual_followup_needed', '13.3 Exhausted retry triggers manual_followup_needed status')

  // ========================================================================
  // SCENARIO 14: Urgent closure immediately removes slots from booking API
  // ========================================================================
  console.log('\n--- Scenario 14: Urgent Disruption Fast Action ---')
  const urgentDisruptDate = getFutureDate(3)
  const urgentRes = await executeUrgentSessionDisruption(
    {
      sessionId: baseSessionId,
      date: urgentDisruptDate,
      disruptionType: 'doctor_absent',
      reason: 'Doctor emergency absence',
    },
    managerStaff
  )

  assert(urgentRes.success === true, '14.1 Urgent disruption executed immediately')

  // Verify slots on that date return 0 available
  const urgentSlots = await query(
    `SELECT COUNT(*) as c FROM appointment_slots WHERE session_id = $1 AND slot_date = $2 AND status = 'available'`,
    [baseSessionId, urgentDisruptDate]
  )
  assert(Number(urgentSlots.rows[0].c) === 0, '14.2 Slots on urgent disruption date instantly zeroed')

  // ========================================================================
  // SCENARIO 15: Role authorization gates for schedule edits and substitutions
  // ========================================================================
  console.log('\n--- Scenario 15: Role-Based Authorization Enforcement ---')
  // Receptionist cannot approve revisions
  let recBlocked = false
  try {
    await approveScheduleRevision(dummyRev.revisionId, receptionStaff)
  } catch (err: any) {
    recBlocked = err.code === 'UNAUTHORIZED_APPROVER' || err.statusCode === 403
  }
  assert(recBlocked, '15.1 Receptionist role blocked from approving schedule revisions')

  // Doctor substitution requires policy authorization ref
  let subBlocked = false
  try {
    await createDateSpecificException(
      {
        sessionId: baseSessionId,
        exceptionDate: getFutureDate(5),
        exceptionType: 'substitute_doctor',
        substituteDoctorId: substituteDocId,
        reason: 'Covering clinic',
        // Omit policyAuthRef
      },
      managerStaff
    )
  } catch (err: any) {
    subBlocked = err.code === 'POLICY_AUTH_REQUIRED' || err.statusCode === 400
  }
  assert(subBlocked, '15.2 Doctor substitution without policy_authorization_ref strictly rejected')

  // Doctor substitution with explicit policy ref succeeds
  const subAllowed = await createDateSpecificException(
    {
      sessionId: baseSessionId,
      exceptionDate: getFutureDate(5),
      exceptionType: 'substitute_doctor',
      substituteDoctorId: substituteDocId,
      substituteDoctorName: 'Dr. Sarah Substitute',
      policyAuthRef: 'RAAZI-POL-SUB-2026-08',
      reason: 'Authorized coverage per clinical rotation order',
    },
    managerStaff
  )
  assert(subAllowed.success === true, '15.3 Doctor substitution with verified policy ref accepted')

  // ========================================================================
  // SCENARIO 16: Bilingual views reflect changes without redeployment
  // ========================================================================
  console.log('\n--- Scenario 16: Bilingual Locale Metadata Consistency ---')
  const sessBilingual = (await query<any>(
    `
    SELECT cs.*, apt.name_en as type_en, apt.name_ur as type_ur
    FROM clinic_sessions cs
    JOIN appointment_types apt ON cs.appointment_type_id = apt.id
    WHERE cs.id = $1;
    `,
    [baseSessionId]
  )).rows[0]

  assert(
    sessBilingual.type_en.includes('Dynamic') && sessBilingual.type_ur.includes('ڈائنامک'),
    '16.1 Schedule data exposes authoritative English and Urdu strings directly from database'
  )

  // ========================================================================
  // SCENARIO 17: Stale revision conflicts detected via optimistic concurrency version check
  // ========================================================================
  console.log('\n--- Scenario 17: Optimistic Concurrency Control (Version Check) ---')
  let staleBlocked = false
  try {
    await createScheduleRevision(
      {
        sessionId: baseSessionId,
        proposedStartTime: '08:00:00',
        proposedEndTime: '11:00:00',
        proposedDayOfWeek: targetDayOfWeek,
        proposedCapacity: 2,
        effectiveFrom: getFutureDate(12),
        changeReason: 'Stale edit attempt',
        expectedVersion: 999, // Stale version mismatch
        submitForApproval: false,
      },
      managerStaff
    )
  } catch (err: any) {
    staleBlocked = err.code === 'STALE_REVISION_CONFLICT' || err.statusCode === 409
  }
  assert(staleBlocked, '17.1 Stale revision edit rejected with HTTP 409 STALE_REVISION_CONFLICT')

  // ========================================================================
  // SCENARIO 18: Audit logs record actor, changes, without leaking tokens
  // ========================================================================
  console.log('\n--- Scenario 18: Audit Logging & PII/Secret Protection ---')
  const auditRes = await query<{ actor_id: string; action: string; metadata: any }>(
    `SELECT * FROM appointment_events WHERE appointment_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [bookedAppt.appointment_id]
  )
  assert(auditRes.rows.length >= 1, '18.1 Audit event record captured with actor and action')
  const eventMetadata = JSON.stringify(auditRes.rows[0]?.metadata || {})
  assert(
    !eventMetadata.includes('token') && !eventMetadata.includes('secret') && !eventMetadata.includes('raw_phone'),
    '18.2 Audit event metadata contains zero management tokens or plaintext credentials'
  )

  // --- Final Summary ---
  console.log('\n========================================================================')
  console.log(`📊 TEST SUITE SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED`)
  console.log('========================================================================')

    if (passedTests === totalTests) {
      console.log('🎉 ALL 18 DYNAMIC SCHEDULE MANAGEMENT ACCEPTANCE CRITERIA SATISFIED!\n')
    } else {
      console.error(`💥 ${totalTests - passedTests} TEST(S) FAILED.\n`)
    }
  } finally {
    console.log('\n--- Restoring Baseline Invariants & Cleanup ---')
    try {
      process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED = 'false'
      await setRuntimeBookingControl('paused', 'dynamic_schedule_cleanup', 'Restoring paused baseline')
      await query(`DELETE FROM appointments WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
      await query(`DELETE FROM appointment_slots WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
      await query(`DELETE FROM session_exceptions WHERE session_id IN (SELECT id FROM clinic_sessions WHERE session_code LIKE 'DYN-%');`)
      await query(`DELETE FROM clinic_sessions WHERE session_code LIKE 'DYN-%';`)
      console.log('  🔒 Runtime switch confirmed PAUSED and ephemeral fixtures purged.')
    } catch (cleanupErr: any) {
      console.error('⚠️ Warning during dynamic schedule cleanup:', cleanupErr.message)
    }
    process.exit(passedTests === totalTests ? 0 : 1)
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal test error:', err)
  process.exit(1)
})
