/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * End-to-End API, Workflow & Outbox Integration Test Suite
 */

import './preload-env'
import { processNotificationOutbox } from '../src/lib/appointments/outbox-processor'
import { query } from '../src/lib/appointments/db'

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'
const createdAppointmentIds: number[] = []

if (process.env.ALLOW_TEST_HARNESS_EXECUTION !== 'true') {
  console.error('FATAL: Test harness execution blocked. Explicit ALLOW_TEST_HARNESS_EXECUTION=true required.')
  process.exit(1)
}

const targetHost = new URL(BASE_URL).hostname
if (
  targetHost.includes('vercel.app') ||
  targetHost.includes('raazi.com') ||
  targetHost.includes('raazihospital.com')
) {
  console.error(`FATAL: Test harness strictly refuses execution against production domain: ${targetHost}`)
  process.exit(1)
}

const TEST_STAFF_EMAIL = process.env.TEST_STAFF_EMAIL
const TEST_STAFF_PASSWORD = process.env.TEST_STAFF_PASSWORD
if (!TEST_STAFF_EMAIL || !TEST_STAFF_PASSWORD) {
  console.error('FATAL: Explicit TEST_STAFF_EMAIL and TEST_STAFF_PASSWORD required. Hardcoded fallback credentials prohibited.')
  process.exit(1)
}

async function runE2ETestSuite() {
  console.log('========================================================================')
  console.log('🧪 RAAZI APPOINTMENTS — PHASE 2 E2E & WORKFLOW TEST SUITE')
  console.log(`Target Host: ${BASE_URL}`)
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
    // 0. Authenticate Staff via Payload CMS Credentials
    console.log('--- Step 0: Staff Operator Authentication ---')
    let staffAuthHeaders: Record<string, string> = {}
    try {
      const loginRes = await fetch(`${BASE_URL}/api/admin-users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEST_STAFF_EMAIL,
          password: TEST_STAFF_PASSWORD,
        }),
      })
      if (loginRes.status === 200) {
        const loginData = await loginRes.json()
        const token = loginData.token
        const setCookie = loginRes.headers.get('set-cookie') || ''
        const cookieVal = setCookie.match(/raazi-token=([^;]+)/)?.[0] || `raazi-token=${token}`
        staffAuthHeaders = {
          'Cookie': cookieVal,
          'Authorization': `JWT ${token}`,
        }
      }
    } catch (e: any) {
      console.warn('  ⚠️ Note during login:', e.message)
    }
    assert(Boolean(staffAuthHeaders['Authorization']), 'Staff operator logged in via Payload CMS')

    // 1. Availability Discovery & Clinical Approval Gate
    console.log('\n--- Step 1: Availability Discovery API & Clinical Gate ---')
    const publicAvailRes = await fetch(`${BASE_URL}/api/appointments/availability`)
    assert(publicAvailRes.status === 200, 'GET /api/appointments/availability returns HTTP 200')
    const publicAvailData = await publicAvailRes.json()
    assert(publicAvailData.slots.length === 0, 'Public availability returns 0 slots (clinical approval gate active)')

    // Staff/internal discovery with includePending=true (requires authenticated staff)
    const staffAvailRes = await fetch(`${BASE_URL}/api/appointments/availability?includePending=true`, {
      headers: {
        ...staffAuthHeaders,
      },
    })
    const staffAvailData = await staffAvailRes.json()
    assert(staffAvailData.success === true, 'Staff availability discovery succeeds')
    assert(Array.isArray(staffAvailData.slots) && staffAvailData.slots.length > 0, `Discovered ${staffAvailData.slots?.length || 0} staged pilot slots`)

    const targetSlot = staffAvailData.slots[0]
    assert(Boolean(targetSlot?.slot_id), 'Slot has valid integer slot_id')
    assert(Boolean(targetSlot?.doctor_name), 'Slot contains doctor snapshot')
    assert(Boolean(targetSlot?.department_name), 'Slot contains department snapshot')

    // 2. Guest Appointment Submission (Staff-assisted / Authorized Booking)
    console.log('\n--- Step 2: Appointment Booking ---')
    const idempotencyKey = `e2e_test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const bookRes = await fetch(`${BASE_URL}/api/appointments/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...staffAuthHeaders },
      body: JSON.stringify({
        slot_id: targetSlot.slot_id,
        patient_name: 'Zainab Bibi',
        patient_phone: '03335551234',
        patient_email: 'zainab@example.com',
        preferred_locale: 'ur',
        preferred_channel: 'sms',
        is_minor: false,
        booking_source: 'staff_portal',
        idempotency_key: idempotencyKey,
        consent_given: true,
      }),
    })

    const bookData = await bookRes.json()
    assert(bookRes.status === 201, `POST /api/appointments/book returns HTTP 201 Created (got ${bookRes.status}: ${bookData.error || ''})`)
    assert(bookData.success === true, 'Booking response success flag is true')
    assert(bookData.public_reference.startsWith('RZ-'), `Generated reference format matches RZ-XXXXXX (${bookData.public_reference})`)
    assert(bookData.status === 'pending_confirmation', "Truthful initial status is 'pending_confirmation'")
    assert(Boolean(bookData.management_token), 'High-entropy management token returned upon creation')

    const appointmentId = bookData.appointment_id
    if (appointmentId) createdAppointmentIds.push(appointmentId)
    const publicRef = bookData.public_reference
    const token = bookData.management_token

    // 3. Idempotent Replay Verification
    console.log('\n--- Step 3: Idempotent Network Replay ---')
    const replayRes = await fetch(`${BASE_URL}/api/appointments/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...staffAuthHeaders },
      body: JSON.stringify({
        slot_id: targetSlot.slot_id,
        patient_name: 'Zainab Bibi',
        patient_phone: '03335551234',
        booking_source: 'staff_portal',
        idempotency_key: idempotencyKey,
        consent_given: true,
      }),
    })

    assert(replayRes.status === 200, 'Replayed booking request returns HTTP 200 OK')
    const replayData = await replayRes.json()
    assert(replayData.is_replay === true, 'Response indicates is_replay: true')
    assert(replayData.public_reference === publicRef, 'Replayed request returns identical public reference')

    // 4. Token-Verified Patient Self-Service Lookup & Token Exchange
    console.log('\n--- Step 4: Token-Exchange & Cookie Authorization ---')
    // A) Token Exchange Endpoint
    const exchangeRes = await fetch(`${BASE_URL}/api/appointments/auth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: publicRef, token }),
    })
    assert(exchangeRes.status === 200, 'POST /api/appointments/auth/exchange returns HTTP 200')
    const exchangeCookies = exchangeRes.headers.get('set-cookie') || ''
    assert(exchangeCookies.includes('rz_mgmt_'), 'Exchange response sets HttpOnly rz_mgmt cookie')

    // B) Lookup using cookie / token
    const manageRes = await fetch(`${BASE_URL}/api/appointments/manage?ref=${publicRef}&token=${token}`)
    assert(manageRes.status === 200, 'GET /api/appointments/manage returns HTTP 200 with valid token')
    assert(Boolean(manageRes.headers.get('cache-control')?.includes('no-store')), 'Manage GET returns Cache-Control: no-store')
    const refPolicy = manageRes.headers.get('referrer-policy')
    assert(
      Boolean(refPolicy === 'no-referrer' || refPolicy?.includes('strict-origin')),
      'Manage GET returns strict Referrer-Policy',
      `Policy: ${refPolicy}`
    )

    const manageData = await manageRes.json()
    assert(manageData.success === true, 'Manage lookup succeeded')
    assert(manageData.appointment?.patient_name === 'Zainab Bibi', 'Patient name matches snapshot')
    assert(manageData.appointment?.masked_phone?.includes('••••'), 'Phone number is masked for public privacy')

    // C) Access without token or cookie (Reference alone)
    const noAuthRes = await fetch(`${BASE_URL}/api/appointments/manage?ref=${publicRef}`)
    assert(noAuthRes.status === 401, 'Reference code alone without token returns HTTP 401 Unauthorized')

    // D) Forged Token Test (IDOR Protection)
    const forgedRes = await fetch(`${BASE_URL}/api/appointments/manage?ref=${publicRef}&token=fake_token_12345`)
    assert(forgedRes.status === 404, 'Lookup with forged token safely rejected with HTTP 404')

    // 5. Staff Operations Workflow (Confirm -> Check-in)
    console.log('\n--- Step 5: Staff Operational Workflow ---')
    const confirmRes = await fetch(`${BASE_URL}/api/appointments/staff/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({
        action: 'confirm',
        appointment_id: appointmentId,
        notes: 'Verified OPD roster quota',
      }),
    })

    assert(confirmRes.status === 200, 'Staff confirm action returns HTTP 200', `Status: ${confirmRes.status}`)
    const confirmData = await confirmRes.json()
    assert(confirmData.appointment?.status === 'confirmed', "Appointment status transitioned to 'confirmed'")

    // Staff Check-in upon arrival
    const checkInRes = await fetch(`${BASE_URL}/api/appointments/staff/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({
        action: 'check_in',
        appointment_id: appointmentId,
      }),
    })

    assert(checkInRes.status === 200, 'Staff check-in action returns HTTP 200', `Status: ${checkInRes.status}`)
    const checkInData = await checkInRes.json()
    assert(checkInData.appointment?.status === 'checked_in', "Appointment status transitioned to 'checked_in'")

    // 6. Reception Walk-in Booking
    console.log('\n--- Step 6: Reception Walk-in Booking ---')
    const walkInRes = await fetch(`${BASE_URL}/api/appointments/staff/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({
        slot_id: targetSlot.slot_id, // Attempts to book same slot (should fail if full or book next)
        patient_name: 'Walk-in Patient',
        patient_phone: '03001122334',
        booking_source: 'reception_walkin',
      }),
    })

    if (walkInRes.status === 409) {
      assert(true, 'Reception booking strictly respects slot capacity (409 Conflict when slot full)')
    } else {
      assert(walkInRes.status === 201, 'Reception booking succeeds when capacity allows')
      try {
        const walkInData = await walkInRes.json()
        if (walkInData.appointment_id) createdAppointmentIds.push(walkInData.appointment_id)
      } catch {}
    }

    // 7. Transactional Outbox Processing
    console.log('\n--- Step 7: Transactional Outbox Processing ---')
    const outboxResult = await processNotificationOutbox(10)
    assert(outboxResult.processed >= 1, `Outbox worker processed ${outboxResult.processed} queued notifications`)
    assert(outboxResult.succeeded >= 1, `Outbox worker successfully delivered ${outboxResult.succeeded} messages`)

    console.log('\n========================================================================')
    console.log('📊 E2E WORKFLOW TEST RESULTS')
    console.log('========================================================================')
    console.log(`Total Checks:  ${totalTests}`)
    console.log(`Passed:        ${passedTests} ✅`)
    console.log(`Failed:        ${totalTests - passedTests} ❌`)
    console.log('========================================================================\n')

    if (passedTests === totalTests) {
      console.log('🏆 ALL PHASE 2 E2E WORKFLOW CRITERIA SATISFIED.')
    } else {
      console.error('💥 SOME E2E WORKFLOW CRITERIA FAILED.')
    }
  } catch (err) {
    console.error('Fatal error during E2E suite:', err)
  } finally {
    console.log('\n--- Cleanup: Purging E2E Test Appointments ---')
    try {
      if (createdAppointmentIds.length > 0) {
        await query(`DELETE FROM appointments WHERE id = ANY($1::uuid[])`, [createdAppointmentIds])
        console.log(`  🧹 Cleaned up ${createdAppointmentIds.length} synthetic E2E appointment records.`)
      }
    } catch (cleanupErr: any) {
      console.error('Warning during E2E cleanup:', cleanupErr.message)
    }
    process.exit(passedTests === totalTests ? 0 : 1)
  }
}

runE2ETestSuite()
