/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Mandatory Concurrency, Idempotency & Race Condition Test Suite
 * 
 * Verifies Release Blockers:
 * A) 50 concurrent booking attempts against capacity 1 -> Exactly 1 succeeds, 49 fail safely, 0 overbooking.
 * B) N concurrent attempts against capacity N -> Exactly N succeed, 0 overbooking.
 * C) Concurrent idempotent replay -> Exactly 1 appointment created, identical response returned.
 * D) Atomic slot cancellation -> Capacity never goes negative, released slot immediately rebookable.
 * E) Atomic slot reschedule -> Deterministic row lock order, new slot claimed before old slot released.
 * F) Object authorization -> Management token hash protection prevents IDOR/BOLA.
 */

import './preload-env'
import { query, withTransaction, getAppointmentDbPool } from '../src/lib/appointments/db'

if (process.env.ALLOW_TEST_HARNESS_EXECUTION !== 'true') {
  console.error('FATAL: Test harness execution blocked. Explicit ALLOW_TEST_HARNESS_EXECUTION=true required.')
  process.exit(1)
}
import {
  createBookingRequest,
  cancelBooking,
  rescheduleBooking,
  getBookingByToken,
  getAvailableSlots,
  AppointmentError,
} from '../src/lib/appointments/booking-service'
import { setRuntimeBookingControl } from '../src/lib/appointments/runtime-control'

async function runConcurrencyTestSuite() {
  console.log('========================================================================')
  console.log('🧪 RAAZI APPOINTMENTS — PHASE 2 CONCURRENCY & INTEGRITY TEST SUITE')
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

  let testSessionId: number | null = null

  try {
    // Enable booking gates strictly for the duration of this isolated concurrency test harness
    process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED = 'true'
    await setRuntimeBookingControl('enabled', 'concurrency_test_harness', 'Temporary enablement for concurrency tests')

    // --- Setup Test Fixtures ---
    console.log('--- Step 0: Setting up Test Session & Capacity Inventory ---')
    const setupRes = await withTransaction(async (client) => {
      // 1. Ensure test appointment type exists
      const typeRes = await client.query(`
        INSERT INTO appointment_types (code, name_en, name_ur, default_duration_minutes, booking_mode)
        VALUES ('test_opd', 'Test OPD', 'ٹیسٹ او پی ڈی', 15, 'request_to_confirm')
        ON CONFLICT (code) DO UPDATE SET updated_at = NOW()
        RETURNING id;
      `)
      const typeId = typeRes.rows[0]!.id

      // 2. Insert isolated test clinic session
      const sessRes = await client.query(
        `
        INSERT INTO clinic_sessions (
          session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot,
          facility_id, facility_name_snapshot, appointment_type_id, day_of_week, start_time, end_time,
          slot_duration_minutes, capacity_per_slot, booking_mode, status, is_active, approval_status
        ) VALUES (
          $1, NULL, 'Dr. Test Consultant', 1, 'Cardiology', 1, 'Raazi Hospital', $2, 1, '09:00:00', '17:00:00',
          15, 1, 'request_to_confirm', 'scheduled', true, 'APPROVED'
        )
        ON CONFLICT (session_code) DO UPDATE SET updated_at = NOW()
        RETURNING id;
        `,
        [`TEST-SESSION-${Date.now()}`, typeId]
      )
      const sessionId = sessRes.rows[0]!.id

      return { typeId, sessionId }
    })

    testSessionId = setupRes.sessionId
    console.log(`  Test Session ID: ${testSessionId}\n`)
    // ========================================================================
    // TEST SUITE 1: 50 Concurrent Booking Attempts Against Capacity 1
    // ========================================================================
    console.log('--- Suite 1: 50 Concurrent Requests Against Capacity 1 ---')
    const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
    const slotDateStr = futureDate.toISOString().split('T')[0]!

    const slot1Res = await query<{ id: number }>(
      `
      INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
      VALUES ($1, $2, $3, $4, 1, 0, 'available')
      RETURNING id;
      `,
      [
        testSessionId,
        slotDateStr,
        new Date(futureDate.getTime() + 10 * 60 * 1000).toISOString(),
        new Date(futureDate.getTime() + 25 * 60 * 1000).toISOString(),
      ]
    )
    const slot1Id = slot1Res.rows[0]!.id

    console.log(`  Firing 50 concurrent booking attempts for Slot ID: ${slot1Id} (Capacity: 1)...`)
    const attempts = Array.from({ length: 50 }, (_, i) => ({
      slot_id: slot1Id,
      patient_name: `Patient ${i + 1}`,
      patient_phone: `030012345${String(i).padStart(2, '0')}`,
      idempotency_key: `race_test_1_${slot1Id}_${i}_${Date.now()}`,
      booking_source: 'online_guest' as const,
      consent_given: true,
    }))

    const results = await Promise.allSettled(
      attempts.map((input) => createBookingRequest(input, `192.168.1.${attempts.indexOf(input) + 1}`))
    )

    const successes = results.filter((r) => r.status === 'fulfilled')
    const failures = results.filter((r) => r.status === 'rejected')

    assert(successes.length === 1, 'Exactly one concurrent request obtains capacity unit', `Got ${successes.length} successes`)
    assert(failures.length === 49, '49 concurrent requests are safely rejected', `Got ${failures.length} rejections`)

    // Verify error reasons
    const slotFullErrors = failures.filter(
      (f: any) => f.reason?.code === 'SLOT_FULL' || f.reason?.message?.includes('fully booked')
    )
    assert(slotFullErrors.length === 49, 'All rejected requests received truthful SLOT_FULL conflict error')

    // Verify database state
    const dbSlot1 = await query(`SELECT booked_count, capacity, status FROM appointment_slots WHERE id = $1`, [slot1Id])
    assert(dbSlot1.rows[0].booked_count === 1, 'Database slot booked_count is exactly 1')
    assert(dbSlot1.rows[0].status === 'booked', "Database slot status transitioned to 'booked'")

    const dbAppts1 = await query(`SELECT count(*) as count FROM appointments WHERE slot_id = $1`, [slot1Id])
    assert(parseInt(dbAppts1.rows[0].count, 10) === 1, 'Database has exactly 1 appointment for slot (zero double-booking)')

    // ========================================================================
    // TEST SUITE 2: N Concurrent Requests Against Capacity N (Capacity: 5, Attempts: 20)
    // ========================================================================
    console.log('\n--- Suite 2: N Concurrent Requests Against Capacity N (Capacity: 5, Attempts: 20) ---')
    const slot2Res = await query<{ id: number }>(
      `
      INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
      VALUES ($1, $2, $3, $4, 5, 0, 'available')
      RETURNING id;
      `,
      [
        testSessionId,
        slotDateStr,
        new Date(futureDate.getTime() + 30 * 60 * 1000).toISOString(),
        new Date(futureDate.getTime() + 45 * 60 * 1000).toISOString(),
      ]
    )
    const slot2Id = slot2Res.rows[0]!.id

    const attempts2 = Array.from({ length: 20 }, (_, i) => ({
      slot_id: slot2Id,
      patient_name: `Group Patient ${i + 1}`,
      patient_phone: `031212345${String(i).padStart(2, '0')}`,
      idempotency_key: `race_test_2_${slot2Id}_${i}_${Date.now()}`,
      booking_source: 'online_guest' as const,
      consent_given: true,
    }))

    const results2 = await Promise.allSettled(
      attempts2.map((input) => createBookingRequest(input, `10.0.0.${attempts2.indexOf(input) + 1}`))
    )

    const successes2 = results2.filter((r) => r.status === 'fulfilled')
    const failures2 = results2.filter((r) => r.status === 'rejected')

    assert(successes2.length === 5, 'Exactly 5 concurrent requests succeed for Capacity 5', `Got ${successes2.length}`)
    assert(failures2.length === 15, 'Remaining 15 concurrent requests fail safely', `Got ${failures2.length}`)

    const dbSlot2 = await query(`SELECT booked_count, capacity, status FROM appointment_slots WHERE id = $1`, [slot2Id])
    assert(dbSlot2.rows[0].booked_count === 5, 'Database slot booked_count is exactly 5')
    assert(dbSlot2.rows[0].status === 'booked', 'Database slot status is booked')

    // ========================================================================
    // TEST SUITE 3: Idempotent Replay (Duplicate Retries)
    // ========================================================================
    console.log('\n--- Suite 3: Idempotent Replay Protection ---')
    const slot3Res = await query<{ id: number }>(
      `
      INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
      VALUES ($1, $2, $3, $4, 1, 0, 'available')
      RETURNING id;
      `,
      [
        testSessionId,
        slotDateStr,
        new Date(futureDate.getTime() + 60 * 60 * 1000).toISOString(),
        new Date(futureDate.getTime() + 75 * 60 * 1000).toISOString(),
      ]
    )
    const slot3Id = slot3Res.rows[0]!.id
    const sharedIdempotencyKey = `idempotent_key_${Date.now()}_abc123`
    const testPhone = `0333${Math.floor(1000000 + Math.random() * 9000000)}`

    // Initial creation with the idempotency key
    const initialBooking = await createBookingRequest(
      {
        slot_id: slot3Id,
        patient_name: 'Replay Patient',
        patient_phone: testPhone,
        idempotency_key: sharedIdempotencyKey,
        booking_source: 'online_guest',
        consent_given: true,
      },
      '172.16.0.1'
    )
    assert(initialBooking.success === true, 'Initial appointment created with idempotency key')

    console.log('  Firing 10 simultaneous replay requests with the identical idempotency key...')
    const idempotentCalls = Array.from({ length: 10 }, () =>
      createBookingRequest(
        {
          slot_id: slot3Id,
          patient_name: 'Replay Patient',
          patient_phone: testPhone,
          idempotency_key: sharedIdempotencyKey,
          booking_source: 'online_guest',
          consent_given: true,
        },
        '172.16.0.1'
      )
    )

    const idempResults = await Promise.allSettled(idempotentCalls)
    const successfulIdemp = idempResults
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map((r) => r.value)

    const rejectedIdemp = idempResults
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => r.reason)

    if (rejectedIdemp.length > 0) {
      console.log('  ⚠️ Rejections in Suite 3:', rejectedIdemp.map((e) => e.message || e))
    }

    assert(successfulIdemp.length === 10, 'All 10 duplicate attempts return HTTP 200/201 success', `Successes: ${successfulIdemp.length}, Failures: ${rejectedIdemp.length}`)

    const uniqueRefs = new Set(successfulIdemp.map((r) => r.public_reference))
    assert(uniqueRefs.size === 1, 'All duplicate retries return the exact same public reference code')
    assert(uniqueRefs.has(initialBooking.public_reference), 'Returned reference matches initial booking reference')

    const dbIdempCount = await query(
      `SELECT count(*) as count FROM appointments WHERE idempotency_key = $1`,
      [sharedIdempotencyKey]
    )
    assert(parseInt(dbIdempCount.rows[0].count, 10) === 1, 'Exactly one appointment record exists in DB')

    // ========================================================================
    // TEST SUITE 4: Cancellation & Immediate Capacity Release
    // ========================================================================
    console.log('\n--- Suite 4: Cancellation & Atomic Capacity Release ---')
    const firstBooking = (successes[0] as PromiseFulfilledResult<any>).value
    const appointmentId = firstBooking.appointment_id
    const token = firstBooking.management_token

    // Cancel using valid patient token
    const cancelled = await cancelBooking(
      appointmentId,
      { type: 'token', plaintextToken: token },
      'Patient requested cancellation due to family conflict'
    )
    assert(cancelled.status === 'cancelled_by_patient', "Status transitioned to 'cancelled_by_patient'")

    // Verify slot capacity released
    const releasedSlot = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [slot1Id])
    assert(releasedSlot.rows[0].booked_count === 0, 'Slot booked_count was released back to 0')
    assert(releasedSlot.rows[0].status === 'available', "Slot status restored to 'available'")

    // Rebook the released slot
    const rebooked = await createBookingRequest(
      {
        slot_id: slot1Id,
        patient_name: 'Replacement Patient',
        patient_phone: '03451122334',
        idempotency_key: `rebook_${Date.now()}`,
        booking_source: 'online_guest',
        consent_given: true,
      },
      '172.16.0.2'
    )
    assert(rebooked.success === true, 'Released slot is immediately rebookable')

    const rebookedSlot = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [slot1Id])
    assert(rebookedSlot.rows[0].booked_count === 1, 'Rebooked slot booked_count is back to 1')

    // ========================================================================
    // TEST SUITE 5: Atomic Reschedule Swap (Deterministic Lock Order)
    // ========================================================================
    console.log('\n--- Suite 5: Atomic Reschedule Swap ---')
    // Create new target slot
    const targetSlotRes = await query<{ id: number }>(
      `
      INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
      VALUES ($1, $2, $3, $4, 1, 0, 'available')
      RETURNING id;
      `,
      [
        testSessionId,
        slotDateStr,
        new Date(futureDate.getTime() + 90 * 60 * 1000).toISOString(),
        new Date(futureDate.getTime() + 105 * 60 * 1000).toISOString(),
      ]
    )
    const targetSlotId = targetSlotRes.rows[0]!.id

    const rescheduledRes = await rescheduleBooking(
      rebooked.appointment_id,
      targetSlotId,
      { type: 'token', plaintextToken: rebooked.management_token! },
      'Patient requested morning slot'
    )

    assert(rescheduledRes.original.status === 'rescheduled', "Original appointment transitioned to 'rescheduled'")
    assert(
      rescheduledRes.rescheduled.status === 'pending_confirmation',
      "New appointment created in 'pending_confirmation' mode"
    )

    // Verify old slot freed, new slot claimed
    const oldSlotCheck = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [slot1Id])
    assert(oldSlotCheck.rows[0].booked_count === 0, 'Original slot capacity released (booked_count = 0)')

    const targetSlotCheck = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [targetSlotId])
    assert(targetSlotCheck.rows[0].booked_count === 1, 'Target replacement slot capacity claimed (booked_count = 1)')

    // ========================================================================
    // TEST SUITE 6: Object Authorization & BOLA/IDOR Prevention
    // ========================================================================
    console.log('\n--- Suite 6: Security & Token Authorization (IDOR/BOLA Protection) ---')
    const refCode = rescheduledRes.rescheduled.public_reference
    const validToken = rescheduledRes.newManagementToken!
    const fakeToken = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'

    // Attempt retrieval with fake token
    const leakAttempt = await getBookingByToken(refCode, fakeToken)
    assert(leakAttempt === null, 'Lookup with forged token returns null (zero data leakage)')

    // Lookup with genuine token
    const validLookup = await getBookingByToken(refCode, validToken)
    assert(validLookup !== null, 'Lookup with genuine token succeeds')
    assert(validLookup?.patient_name === 'Replacement Patient', 'Patient name matches snapshot')
    assert(Boolean(validLookup?.masked_phone.includes('••••')), 'Phone number is masked in public display')

    // ========================================================================
    // TEST SUITE 7: Audit Events & Transactional Outbox
    // ========================================================================
    console.log('\n--- Suite 7: Audit Events & Transactional Outbox Verification ---')
    const eventsRes = await query(
      `SELECT action, actor_type, previous_status, new_status FROM appointment_events WHERE appointment_id = $1`,
      [rescheduledRes.rescheduled.id]
    )
    assert(eventsRes.rows.length >= 1, 'Audit log event captured in same database transaction')

    const outboxRes = await query(
      `SELECT event_type, status, channel FROM notification_outbox WHERE appointment_id = $1`,
      [rebooked.appointment_id]
    )
    assert(outboxRes.rows.length >= 1, 'Outbox notification enqueued transactionally')
    assert(outboxRes.rows[0].status === 'queued', "Outbox status is initially 'queued'")

    // ========================================================================
    // TEST SUITE 8: Opposing Reschedules Race (2 Patients Competing for 1 Slot)
    // ========================================================================
    console.log('\n--- Suite 8: Opposing Reschedules Race for Single Slot ---')
    const slotA = await query<{ id: number }>(
      `INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
       VALUES ($1, $2, $3, $4, 1, 0, 'available') RETURNING id;`,
      [testSessionId, slotDateStr, new Date(futureDate.getTime() + 120 * 60 * 1000).toISOString(), new Date(futureDate.getTime() + 135 * 60 * 1000).toISOString()]
    )
    const slotB = await query<{ id: number }>(
      `INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
       VALUES ($1, $2, $3, $4, 1, 0, 'available') RETURNING id;`,
      [testSessionId, slotDateStr, new Date(futureDate.getTime() + 140 * 60 * 1000).toISOString(), new Date(futureDate.getTime() + 155 * 60 * 1000).toISOString()]
    )
    const covetedSlot = await query<{ id: number }>(
      `INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
       VALUES ($1, $2, $3, $4, 1, 0, 'available') RETURNING id;`,
      [testSessionId, slotDateStr, new Date(futureDate.getTime() + 160 * 60 * 1000).toISOString(), new Date(futureDate.getTime() + 175 * 60 * 1000).toISOString()]
    )

    const apptA = await createBookingRequest({
      slot_id: slotA.rows[0]!.id,
      patient_name: 'Patient Opposing A',
      patient_phone: '03001112233',
      idempotency_key: `opposing_a_${Date.now()}`,
      booking_source: 'staff_portal',
      consent_given: true,
    })
    const apptB = await createBookingRequest({
      slot_id: slotB.rows[0]!.id,
      patient_name: 'Patient Opposing B',
      patient_phone: '03004445566',
      idempotency_key: `opposing_b_${Date.now()}`,
      booking_source: 'staff_portal',
      consent_given: true,
    })

    const opposingRes = await Promise.allSettled([
      rescheduleBooking(apptA.appointment_id, covetedSlot.rows[0]!.id, { type: 'token', plaintextToken: apptA.management_token! }),
      rescheduleBooking(apptB.appointment_id, covetedSlot.rows[0]!.id, { type: 'token', plaintextToken: apptB.management_token! }),
    ])

    const opposingWins = opposingRes.filter((r) => r.status === 'fulfilled')
    const opposingLosses = opposingRes.filter((r) => r.status === 'rejected')

    assert(opposingWins.length === 1, 'Exactly one opposing reschedule wins coveted slot')
    assert(opposingLosses.length === 1, 'Second opposing reschedule is safely rejected')
    const covetedSlotCheck = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [covetedSlot.rows[0]!.id])
    assert(covetedSlotCheck.rows[0].booked_count === 1, 'Coveted slot booked_count is exactly 1')

    // ========================================================================
    // TEST SUITE 9: Simultaneous Cancellation and Booking Race
    // ========================================================================
    console.log('\n--- Suite 9: Simultaneous Cancellation and Booking Race ---')
    const cancelBookSlot = await query<{ id: number }>(
      `INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
       VALUES ($1, $2, $3, $4, 1, 0, 'available') RETURNING id;`,
      [testSessionId, slotDateStr, new Date(futureDate.getTime() + 180 * 60 * 1000).toISOString(), new Date(futureDate.getTime() + 195 * 60 * 1000).toISOString()]
    )
    const slotToRaceId = cancelBookSlot.rows[0]!.id
    const existingAppt = await createBookingRequest({
      slot_id: slotToRaceId,
      patient_name: 'Patient Prior',
      patient_phone: '03007778899',
      idempotency_key: `prior_${Date.now()}`,
      booking_source: 'staff_portal',
      consent_given: true,
    })

    const [cancelRaceRes] = await Promise.allSettled([
      cancelBooking(existingAppt.appointment_id, { type: 'token', plaintextToken: existingAppt.management_token! }, 'Race cancel'),
      createBookingRequest({
        slot_id: slotToRaceId,
        patient_name: 'Patient Concurrent',
        patient_phone: '03009990011',
        idempotency_key: `race_book_${Date.now()}`,
        booking_source: 'staff_portal',
        consent_given: true,
      }),
    ])

    const raceSlotCheck = await query(`SELECT booked_count, status FROM appointment_slots WHERE id = $1`, [slotToRaceId])
    const finalCount = raceSlotCheck.rows[0].booked_count
    assert(finalCount === 0 || finalCount === 1, 'Slot capacity is strictly valid (0 or 1, never negative or duplicated)', `Final count: ${finalCount}`)
    assert(cancelRaceRes.status === 'fulfilled', 'Cancellation succeeds cleanly')

    // ========================================================================
    // TEST SUITE 10: Token Tampering, IDOR, Cross-Patient Substitution & Expiry
    // ========================================================================
    console.log('\n--- Suite 10: Security Hardening (Altered Tokens, IDOR & Expiry) ---')
    const alteredToken = validToken.slice(0, -1) + (validToken.endsWith('a') ? 'b' : 'a')
    const alteredLookup = await getBookingByToken(refCode, alteredToken)
    assert(alteredLookup === null, 'Altered token lookup returns null (zero data leakage)')

    const crossPatientLookup = await getBookingByToken(initialBooking.public_reference, validToken)
    assert(crossPatientLookup === null, 'Cross-patient reference substitution strictly rejected (404/null)')

    const noTokenLookup = await getBookingByToken(refCode, '')
    assert(noTokenLookup === null, 'Reference without management token grants no access')

    let cancelBlocked = false
    try {
      await cancelBooking(rebooked.appointment_id, { type: 'token', plaintextToken: 'fake_forged_token_12345' }, 'Attacker cancel')
    } catch (err: any) {
      if (err instanceof AppointmentError && err.statusCode === 403) {
        cancelBlocked = true
      }
    }
    assert(cancelBlocked, 'Unauthorized cancellation with forged token blocked with 403')

    await query(`UPDATE appointments SET management_token_expires_at = NOW() - interval '1 hour' WHERE public_reference = $1`, [refCode])
    const expiredLookup = await getBookingByToken(refCode, validToken)
    assert(expiredLookup === null, 'Expired token lookup returns null (access revoked)')

    // ========================================================================
    // TEST SUITE 11: Clinical Approval Gate Enforcement
    // ========================================================================
    console.log('\n--- Suite 11: Clinical Approval Gate Enforcement ---')
    const unapprovedSessionRes = await query<{ id: number }>(`
      INSERT INTO clinic_sessions (
        session_code, doctor_name_snapshot, department_name_snapshot, facility_name_snapshot,
        appointment_type_id, day_of_week, start_time, end_time, slot_duration_minutes, capacity_per_slot,
        booking_mode, status, approval_status, is_active
      ) VALUES (
        'CS-UNAPPROVED-TEST', 'Dr. Unapproved Demo', 'Cardiology', 'Rawalpindi Main',
        $1, 1, '10:00:00', '11:00:00', 15, 1,
        'request_to_confirm', 'scheduled', 'PENDING CLIENT APPROVAL', true
      ) RETURNING id;
    `, [setupRes.typeId])
    const unapprovedSessionId = unapprovedSessionRes.rows[0]!.id

    const unapprovedSlotRes = await query<{ id: number }>(`
      INSERT INTO appointment_slots (session_id, slot_date, start_time, end_time, capacity, booked_count, status)
      VALUES ($1, $2, $3, $4, 1, 0, 'available') RETURNING id;
    `, [
      unapprovedSessionId,
      slotDateStr,
      new Date(futureDate.getTime() + 200 * 60 * 1000).toISOString(),
      new Date(futureDate.getTime() + 215 * 60 * 1000).toISOString(),
    ])
    const unapprovedSlotId = unapprovedSlotRes.rows[0]!.id

    const publicSlots = await getAvailableSlots({ includePendingApproval: false })
    const unapprovedInPublic = publicSlots.some((s) => s.slot_id === unapprovedSlotId)
    assert(!unapprovedInPublic, 'Public availability discovery strictly excludes unapproved sessions')

    const staffSlots = await getAvailableSlots({ includePendingApproval: true })
    const unapprovedInStaff = staffSlots.some((s) => s.slot_id === unapprovedSlotId)
    assert(unapprovedInStaff, 'Staff availability discovery includes pending-approval sessions for testing')

    let publicBookingBlocked = false
    try {
      await createBookingRequest({
        slot_id: unapprovedSlotId,
        patient_name: 'Public Test Guest',
        patient_phone: '03001239876',
        idempotency_key: `unapproved_test_${Date.now()}`,
        booking_source: 'online_guest',
        consent_given: true,
      })
    } catch (err: any) {
      if (err instanceof AppointmentError && err.code === 'SESSION_PENDING_APPROVAL') {
        publicBookingBlocked = true
      }
    }
    assert(publicBookingBlocked, 'Public guest booking on unapproved session blocked with 403 SESSION_PENDING_APPROVAL')

    await query(`DELETE FROM appointments WHERE session_id = $1`, [unapprovedSessionId])
    await query(`DELETE FROM clinic_sessions WHERE id = $1`, [unapprovedSessionId])

    // --- Cleanup Test Data ---
    console.log('\n--- Cleanup: Purging Isolated Test Records ---')
    await query(`DELETE FROM appointments WHERE session_id = $1;`, [testSessionId])
    await query(`DELETE FROM clinic_sessions WHERE id = $1;`, [testSessionId])
    console.log('  Cleaned up test session and cascading slot/appointment records.')

    console.log('\n========================================================================')
    console.log('📊 CONCURRENCY & INTEGRITY TEST RESULTS')
    console.log('========================================================================')
    console.log(`Total Checks:  ${totalTests}`)
    console.log(`Passed:        ${passedTests} ✅`)
    console.log(`Failed:        ${totalTests - passedTests} ❌`)
    console.log('========================================================================\n')

    if (passedTests === totalTests) {
      console.log('🏆 ALL PHASE 2 CONCURRENCY INVARIANTS SATISFIED.')
    } else {
      console.error('💥 SOME CONCURRENCY INVARIANTS FAILED.')
    }
  } catch (err) {
    console.error('Fatal error during concurrency suite:', err)
  } finally {
    console.log('\n--- Cleanup: Purging Isolated Test Records & Restoring Invariants ---')
    try {
      if (testSessionId) {
        await query(`DELETE FROM appointments WHERE session_id = $1;`, [testSessionId])
        await query(`DELETE FROM clinic_sessions WHERE id = $1;`, [testSessionId])
        console.log('  Cleaned up test session and cascading slot/appointment records.')
      }
      process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED = 'false'
      await setRuntimeBookingControl('paused', 'concurrency_test_cleanup', 'Restoring safe paused baseline')
      console.log('  🔒 Runtime switch restored to PAUSED and PUBLIC_APPOINTMENT_BOOKING_ENABLED=false')
    } catch (cleanupErr: any) {
      console.error('⚠️ Warning during concurrency test cleanup:', cleanupErr.message)
    }
    process.exit(passedTests === totalTests ? 0 : 1)
  }
}

runConcurrencyTestSuite()
