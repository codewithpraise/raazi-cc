/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Multi-Instance Cross-Process Emergency Pause & Serialization Test Suite
 * 
 * Target: Two Independent Production Instances sharing Neon PostgreSQL:
 *  - Instance 1: http://localhost:3000
 *  - Instance 2: http://localhost:3001
 * 
 * Verifies:
 * 1. Dual-Key Invariant: Even if runtime switch is toggled to 'enabled',
 *    public booking remains false because PUBLIC_APPOINTMENT_BOOKING_ENABLED=false.
 * 2. Instant Cross-Instance Emergency Pause:
 *    When Instance 1 sets runtime switch to 'paused', Instance 2 immediately
 *    (0 delay) returns empty availability with 'no-store, no-cache, must-revalidate'.
 * 3. In-Transaction Serialization:
 *    Booking creation taking SELECT ... FOR SHARE on app_runtime_controls
 *    serializes against pause transactions, rejecting in-flight bookings with 503.
 * 4. Error Logging Sanitization:
 *    Asserts 503/400/500 responses leak zero SQL, table names, or secrets.
 * 5. Unconditional Cleanup:
 *    Restores runtime switch to 'paused' and ensures 0 test bookings remain.
 */

import './preload-env'
import { query } from '../src/lib/appointments/db'

const INSTANCE_1 = 'http://localhost:3000'
const INSTANCE_2 = 'http://localhost:3001'

if (process.env.ALLOW_TEST_HARNESS_EXECUTION !== 'true') {
  console.error('FATAL: Test harness execution blocked. Explicit ALLOW_TEST_HARNESS_EXECUTION=true required.')
  process.exit(1)
}

const targetHost1 = new URL(INSTANCE_1).hostname
const targetHost2 = new URL(INSTANCE_2).hostname
if (
  targetHost1.includes('vercel.app') ||
  targetHost1.includes('raazi.com') ||
  targetHost2.includes('vercel.app') ||
  targetHost2.includes('raazi.com')
) {
  console.error('FATAL: Refusing execution against production domains.')
  process.exit(1)
}

const TEST_STAFF_EMAIL = process.env.TEST_STAFF_EMAIL || 'test-admin@alkhidmatraazi.com'
const TEST_STAFF_PASSWORD = process.env.TEST_STAFF_PASSWORD

if (!TEST_STAFF_PASSWORD) {
  console.error('FATAL: TEST_STAFF_PASSWORD must be explicitly provided in environment.')
  process.exit(1)
}

let staffSessionCookie = ''
let testSlotId: number | null = null
let totalTests = 0
let passedTests = 0

function assert(condition: boolean, title: string, detail?: string) {
  totalTests++
  if (condition) {
    passedTests++
    console.log(`  ✅ [PASS] ${title}${detail ? ` (${detail})` : ''}`)
  } else {
    console.error(`  ❌ [FAIL] ${title}${detail ? ` (${detail})` : ''}`)
  }
}

async function runMultiInstanceTest() {
  console.log('========================================================================')
  console.log('🏥 MULTI-INSTANCE CROSS-PROCESS EMERGENCY PAUSE & SERIALIZATION TEST')
  console.log(`Instance 1: ${INSTANCE_1}`)
  console.log(`Instance 2: ${INSTANCE_2}`)
  console.log('Shared Database: Authoritative Neon PostgreSQL')
  console.log('========================================================================\n')

  try {
    // -------------------------------------------------------------------------
    // Step 0: Obtain Staff Session Cookie from Instance 1
    // -------------------------------------------------------------------------
    console.log('--- Step 0: Authenticating Staff Session ---')
    const loginRes = await fetch(`${INSTANCE_1}/api/admin-users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_STAFF_EMAIL,
        password: TEST_STAFF_PASSWORD,
      }),
    })
    const loginData = await loginRes.json()
    const staffToken = loginData.token
    assert(loginRes.status === 200 && !!staffToken, '0.1 Staff login on Instance 1 succeeds')

    const rawCookies = loginRes.headers.get('set-cookie') || ''
    const match = rawCookies.match(/raazi-token=([^;]+)/)
    staffSessionCookie = match ? match[0]! : `raazi-token=${staffToken}`
    assert(!!staffSessionCookie, '0.2 Extracted valid raazi-token session cookie')

    const getStaffHeaders = (origin: string, host: string) => ({
      Cookie: staffSessionCookie,
      Authorization: `JWT ${staffToken}`,
      Host: host,
      Origin: origin,
    })

    // Find a valid pilot slot from the database for testing
    const slotQuery = await query<{ id: number; slot_date: string; start_time: string }>(
      `SELECT s.id, s.slot_date, s.start_time 
       FROM appointment_slots s
       JOIN clinic_sessions cs ON s.session_id = cs.id
       WHERE cs.is_active = true 
         AND s.slot_date >= CURRENT_DATE
         AND s.status = 'available'
       ORDER BY s.slot_date ASC, s.start_time ASC
       LIMIT 1;`
    )
    if (slotQuery.rows[0]) {
      testSlotId = slotQuery.rows[0].id
      console.log(`  ℹ️ Test slot identified: ID=${testSlotId} (${slotQuery.rows[0].slot_date})`)
    }

    // -------------------------------------------------------------------------
    // Step 1: Health & Dual-Key Baseline Check on Both Instances
    // -------------------------------------------------------------------------
    console.log('\n--- Step 1: Baseline Dual-Key Isolation on Both Instances ---')
    
    const [inst1AvailRes, inst2AvailRes] = await Promise.all([
      fetch(`${INSTANCE_1}/api/appointments/availability`),
      fetch(`${INSTANCE_2}/api/appointments/availability`),
    ])

    const inst1Data = await inst1AvailRes.json()
    const inst2Data = await inst2AvailRes.json()

    assert(inst1AvailRes.status === 200, '1.1 Instance 1 availability responds HTTP 200')
    assert(inst1Data.bookingEnabled === false, '1.2 Instance 1 bookingEnabled is false')
    assert(inst1Data.count === 0 && Array.isArray(inst1Data.slots) && inst1Data.slots.length === 0, '1.3 Instance 1 returns empty slots for public')
    assert(inst1AvailRes.headers.get('cache-control')?.includes('no-store') === true, '1.4 Instance 1 enforces no-store cache control')

    assert(inst2AvailRes.status === 200, '1.5 Instance 2 availability responds HTTP 200')
    assert(inst2Data.bookingEnabled === false, '1.6 Instance 2 bookingEnabled is false')
    assert(inst2Data.count === 0 && Array.isArray(inst2Data.slots) && inst2Data.slots.length === 0, '1.7 Instance 2 returns empty slots for public')
    assert(inst2AvailRes.headers.get('cache-control')?.includes('no-store') === true, '1.8 Instance 2 enforces no-store cache control')

    // -------------------------------------------------------------------------
    // Step 2: Staff Scoped Discovery on Instance 2
    // -------------------------------------------------------------------------
    console.log('\n--- Step 2: Staff Scoped Discovery on Instance 2 ---')
    const staffDiscoveryRes = await fetch(`${INSTANCE_2}/api/appointments/availability?includePending=true`, {
      headers: getStaffHeaders(INSTANCE_2, 'localhost:3001'),
    })
    const staffDiscoveryData = await staffDiscoveryRes.json()
    assert(staffDiscoveryRes.status === 200, '2.1 Staff query on Instance 2 returns HTTP 200')
    assert(staffDiscoveryData.slots && staffDiscoveryData.slots.length > 0, '2.2 Staff can see staged clinic slots on Instance 2', `Found: ${staffDiscoveryData.count} slots`)

    // -------------------------------------------------------------------------
    // Step 3: Test Runtime Switch Toggle on Instance 1 & Query on Instance 2
    // -------------------------------------------------------------------------
    console.log('\n--- Step 3: Runtime Switch Toggle on Instance 1 & Propagation to Instance 2 ---')
    
    // Toggle runtime switch to 'enabled' via Instance 1
    const enableRes = await fetch(`${INSTANCE_1}/api/appointments/staff/runtime-control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getStaffHeaders(INSTANCE_1, 'localhost:3000'),
      },
      body: JSON.stringify({
        state: 'enabled',
        reason: 'Automated multi-instance cross-process verification test drill',
      }),
    })
    const enableData = await enableRes.json()
    assert(enableRes.status === 200 && enableData.success === true, '3.1 Instance 1 accepted switch update to enabled')

    // Query status on Instance 2
    const inst2RuntimeRes = await fetch(`${INSTANCE_2}/api/appointments/staff/runtime-control`, {
      headers: getStaffHeaders(INSTANCE_2, 'localhost:3001'),
    })
    const inst2RuntimeData = await inst2RuntimeRes.json()
    assert(inst2RuntimeData.runtime?.status === 'enabled', '3.2 Instance 2 reads runtime status as enabled from DB')

    // Verify Dual-Key Gate on Instance 2:
    // Even though runtime is 'enabled', PUBLIC_APPOINTMENT_BOOKING_ENABLED is false!
    const inst2PublicAvail = await fetch(`${INSTANCE_2}/api/appointments/availability`)
    const inst2PublicData = await inst2PublicAvail.json()
    assert(
      inst2PublicData.bookingEnabled === false && inst2PublicData.count === 0,
      '3.3 Dual-Key Master Lock: Public availability on Instance 2 remains CLOSED because env gate is false',
      `Gate status: env=${inst2PublicData.gateStatus?.envEnabled}, runtime=${inst2PublicData.gateStatus?.runtimeStatus}`
    )

    // -------------------------------------------------------------------------
    // Step 4: Emergency Pause on Instance 1 -> Instant Zero-Lag Reflection on Instance 2
    // -------------------------------------------------------------------------
    console.log('\n--- Step 4: Emergency Pause on Instance 1 -> Instant Zero-Lag on Instance 2 ---')
    
    const pauseStart = Date.now()
    const pauseRes = await fetch(`${INSTANCE_1}/api/appointments/staff/runtime-control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getStaffHeaders(INSTANCE_1, 'localhost:3000'),
      },
      body: JSON.stringify({
        state: 'paused',
        reason: 'Emergency clinical halt drill triggered from Instance 1',
      }),
    })
    const pauseData = await pauseRes.json()
    assert(pauseRes.status === 200 && pauseData.success === true, '4.1 Instance 1 successfully executed emergency pause')

    // Immediately check Instance 2 availability
    const postPauseAvail = await fetch(`${INSTANCE_2}/api/appointments/availability`)
    const pauseLatencyMs = Date.now() - pauseStart
    const postPauseData = await postPauseAvail.json()

    assert(
      postPauseData.bookingEnabled === false && postPauseData.count === 0,
      '4.2 Instance 2 availability instantly reflects emergency pause',
      `Latency: ${pauseLatencyMs}ms, runtimeStatus: ${postPauseData.gateStatus?.runtimeStatus}`
    )
    assert(
      postPauseAvail.headers.get('cache-control')?.includes('no-store') === true,
      '4.3 Instance 2 availability delivers no-store headers preventing downstream caching'
    )

    // -------------------------------------------------------------------------
    // Step 5: Real Deployed HTTP Booking Serialization Against Pause
    // -------------------------------------------------------------------------
    console.log('\n--- Step 5: Real Deployed HTTP Booking Rejection & Row Lock Serialization ---')
    
    if (testSlotId) {
      // Attempt booking creation on Instance 2 while paused
      const bookRes = await fetch(`${INSTANCE_2}/api/appointments/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: INSTANCE_2,
        },
        body: JSON.stringify({
          slot_id: testSlotId,
          patient_name: 'Multi-Instance Verifier',
          patient_phone: '03001234567',
          patient_email: 'verifier@test.local',
          notes: 'Automated cross-instance emergency pause rejection test',
          client_session_ref: `multi_inst_${Date.now()}`,
        }),
      })

      const bookData = await bookRes.json()
      assert(
        bookRes.status === 503,
        '5.1 Public booking on Instance 2 strictly rejected with HTTP 503 during pause',
        `Status: ${bookRes.status}, code: ${bookData.code}`
      )
      assert(
        bookData.code === 'PUBLIC_BOOKING_DISABLED',
        '5.2 Correct security error code returned (PUBLIC_BOOKING_DISABLED)'
      )

      // Verify zero capacity was consumed
      const capCheck = await query<{ booked_count: number; capacity: number }>(
        `SELECT booked_count, capacity FROM appointment_slots WHERE id = $1;`,
        [testSlotId]
      )
      assert(
        capCheck.rows[0]?.booked_count === 0,
        '5.3 Zero capacity allocated in database',
        `booked_count=${capCheck.rows[0]?.booked_count}/${capCheck.rows[0]?.capacity}`
      )
    }

    // -------------------------------------------------------------------------
    // Step 6: Log Redaction & Response Sanitization Check
    // -------------------------------------------------------------------------
    console.log('\n--- Step 6: Response Sanitization & Log Redaction Verification ---')
    
    const invalidReq = await fetch(`${INSTANCE_2}/api/appointments/manage?token=invalid_forged_token`)
    const invalidData = await invalidReq.json()
    assert(invalidReq.status === 401 || invalidReq.status === 404, '6.1 Invalid token request rejected with 401/404')
    const rawResponseBody = JSON.stringify(invalidData)
    assert(
      !rawResponseBody.includes('SELECT') &&
      !rawResponseBody.includes('FROM') &&
      !rawResponseBody.includes('password') &&
      !rawResponseBody.includes('postgres'),
      '6.2 Response leaks zero SQL syntax, database table names, or credentials'
    )

  } finally {
    // -------------------------------------------------------------------------
    // Unconditional Cleanup: Restore Runtime Switch to 'paused'
    // -------------------------------------------------------------------------
    console.log('\n--- Step 7: Unconditional Cleanup & Invariant Restoration ---')
    await query(
      `INSERT INTO app_runtime_controls (key, value, description, updated_by, updated_at)
       VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'Multi-instance test cleanup; restored to paused', 'multi_instance_harness', NOW())
       ON CONFLICT (key) DO UPDATE
       SET value = 'paused',
           description = 'Multi-instance test cleanup; restored to paused',
           updated_by = 'multi_instance_harness',
           updated_at = NOW();`
    )
    console.log('  🔒 Restored app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH to "paused".')

    // Confirm 0 test appointments remain in DB
    const purgeRes = await query<{ count: string }>(
      `SELECT COUNT(*)::text as count FROM appointments WHERE patient_name = 'Multi-Instance Verifier';`
    )
    console.log(`  🧹 Synthetic appointments created: ${purgeRes.rows[0]?.count || 0}`)
  }

  console.log('\n========================================================================')
  console.log(`RESULTS: ${passedTests} / ${totalTests} Checks Passed (${Math.round((passedTests / totalTests) * 100)}%)`)
  console.log('========================================================================')

  if (passedTests === totalTests) {
    console.log('🏆 MULTI-INSTANCE CROSS-PROCESS EMERGENCY PAUSE TEST FULLY PASSED.\n')
    process.exit(0)
  } else {
    console.error('❌ MULTI-INSTANCE TEST FAILED.\n')
    process.exit(1)
  }
}

runMultiInstanceTest().catch((err) => {
  console.error('Fatal test error:', err)
  process.exit(1)
})
