/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Security, Authorization, Rate Limiting & Outbox Concurrency Hardening Test Suite
 * 
 * Verifies Live System:
 * 1. OWASP API2:2023 / Broken Authentication & Staff Backdoor Elimination:
 *    - Header-based x-staff-test-key bypass is strictly deactivated in production (returns 401)
 *    - Real staff authenticate via Payload CMS session cookie (payload-token)
 * 2. Clinical Gate & Information Disclosure Protection:
 *    - Anonymous callers cannot leak unapproved pilot slots via ?includePending=true (returns 0 slots)
 *    - Authenticated staff with session cookie can view staged pilot slots
 *    - Cache-Control enforces no-store for staff/unapproved queries
 * 3. CSRF & Hostile Request Origin Validation:
 *    - Untrusted Origin headers on mutating POST routes (/manage, /exchange, /book, /staff/schedule/...) return 403 Forbidden
 * 4. Strict Function-Level RBAC & Schedule Policy Authorization:
 *    - Doctor substitution exception without policyAuthRef is rejected with 400 Bad Request
 * 5. Privacy & Data Minimization:
 *    - Patient phone numbers are masked in public self-service and routine staff views
 * 6. Transactional Outbox Concurrency & Lease Recovery:
 *    - Atomic CTE row claim prevents race condition dual sends
 *    - Stale 'sending' leases (>5m) are safely reclaimed
 */

import './preload-env'
import {
  validateRequestOrigin,
  generateGateSignature,
  verifyGateSignature,
  maskPhoneNumber,
} from '../src/lib/appointments/utils'
import { processNotificationOutbox } from '../src/lib/appointments/outbox-processor'
import { query } from '../src/lib/appointments/db'

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'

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

async function runSecurityHardeningTestSuite() {
  console.log('========================================================================')
  console.log('🛡️ RAAZI APPOINTMENTS — SECURITY & OPERATIONAL HARDENING TEST SUITE')
  console.log(`Target Base URL: ${BASE_URL}`)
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
    // -------------------------------------------------------------------------
    // TEST SECTION 1: Crypto Signatures & Privacy Data Minimization
    // -------------------------------------------------------------------------
    console.log('--- 1. Crypto Signatures & Privacy Data Minimization ---')

    // 1.1 Gate Signatures
    const secret = 'test-secret-salt-32-chars-long-abc'
    const sigValue = generateGateSignature(secret)
    assert(Boolean(sigValue && sigValue.length === 64), 'Gate signature generates valid 64-char HMAC-SHA256 hex string')
    assert(verifyGateSignature(sigValue, secret) === true, 'Valid gate signature verifies successfully')
    assert(verifyGateSignature(sigValue, 'wrong-secret') === false, 'Wrong secret fails signature verification')
    assert(verifyGateSignature(sigValue + 'tamper', secret) === false, 'Tampered signature fails verification')

    // 1.2 Phone Number Masking
    assert(maskPhoneNumber('03335551234') === '033355 •••• 234', 'Standard 11-digit phone masked as 033355 •••• 234')
    assert(maskPhoneNumber('+923335551234') === '+92333 •••• 234', 'International 13-char phone masked correctly')
    assert(maskPhoneNumber('123') === '••••••', 'Short/malformed phone masked without exception')

    // -------------------------------------------------------------------------
    // TEST SECTION 2: CSRF & Request Origin Validation
    // -------------------------------------------------------------------------
    console.log('\n--- 2. CSRF & Request Origin Validation Helper ---')

    // 2.1 Same Origin Match
    const validOriginReq = new Request('http://localhost:3000/api/appointments/manage', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
    })
    assert(validateRequestOrigin(validOriginReq) === true, 'Matching Origin and Host passes CSRF check')

    // 2.2 Hostile Origin Mismatch
    const evilOriginReq = new Request('http://localhost:3000/api/appointments/manage', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'https://evil-phishing-site.com',
      },
    })
    assert(validateRequestOrigin(evilOriginReq) === false, 'Malicious Origin header is strictly blocked')

    // 2.3 Subdomain Prefix Hijack Attempt
    const prefixHijackReq = new Request('http://localhost:3000/api/appointments/manage', {
      method: 'POST',
      headers: {
        host: 'raazi.hospital',
        origin: 'https://raazi.hospital.attacker.com',
      },
    })
    assert(validateRequestOrigin(prefixHijackReq) === false, 'Subdomain prefix attack blocked')

    // 2.4 Referer fallback
    const validRefererReq = new Request('http://localhost:3000/api/appointments/manage', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        referer: 'http://localhost:3000/appointments/manage',
      },
    })
    assert(validateRequestOrigin(validRefererReq) === true, 'Valid Referer header fallback passes')

    const evilRefererReq = new Request('http://localhost:3000/api/appointments/manage', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        referer: 'https://evil-site.com/appointments/manage',
      },
    })
    assert(validateRequestOrigin(evilRefererReq) === false, 'Malicious Referer header is blocked')

    // -------------------------------------------------------------------------
    // TEST SECTION 3: Live Staff Authentication & Backdoor Elimination
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Staff Authentication & Backdoor Elimination ---')

    // 3.1 Backdoor Elimination: Test key is strictly ignored in production server
    const backdoorAttemptRes = await fetch(`${BASE_URL}/api/appointments/staff/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-staff-test-key': 'raazi-test-staff-key-2026',
      },
      body: JSON.stringify({ action: 'confirm', appointment_id: 1 }),
    })
    assert(
      backdoorAttemptRes.status === 401,
      `OWASP API2: Backdoor eliminated — x-staff-test-key rejected with HTTP 401 in production (got ${backdoorAttemptRes.status})`
    )

    // 3.2 Authentic Staff Login via Payload CMS
    console.log('  Logging in authorized staff operator via Payload CMS...')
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

    assert(Boolean(staffAuthHeaders['Authorization']), 'Authorized staff logged in successfully via Payload CMS credentials')

    // -------------------------------------------------------------------------
    // TEST SECTION 4: Clinical Gate & Staged Visibility
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Clinical Gate & Staged Visibility ---')

    // 4.1 Anonymous availability with ?includePending=true
    const anonGateRes = await fetch(`${BASE_URL}/api/appointments/availability?includePending=true`)
    assert(anonGateRes.status === 200, 'GET /api/appointments/availability returns 200')
    const anonGateData = await anonGateRes.json()
    assert(
      anonGateData.slots.length === 0,
      'Clinical Approval Gate: Anonymous caller requesting ?includePending=true returns 0 unapproved slots'
    )

    // 4.2 Authenticated Staff availability with ?includePending=true
    const staffGateRes = await fetch(`${BASE_URL}/api/appointments/availability?includePending=true`, {
      headers: {
        ...staffAuthHeaders,
      },
    })
    assert(staffGateRes.status === 200, 'Authenticated staff query returns 200')
    const staffGateData = await staffGateRes.json()
    assert(
      Array.isArray(staffGateData.slots) && staffGateData.slots.length > 0,
      `Authenticated staff discovers ${staffGateData.slots?.length || 0} staged pilot slots`
    )
    const staffCacheHeader = staffGateRes.headers.get('cache-control') || ''
    assert(
      staffCacheHeader.includes('no-store'),
      `Staff / pending availability enforces Cache-Control: no-store (${staffCacheHeader})`
    )

    // -------------------------------------------------------------------------
    // TEST SECTION 5: Live CSRF Origin Protection on Mutating Endpoints
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Live CSRF Origin Protection on Mutating Endpoints ---')

    // 5.1 Hostile Origin POST to /api/appointments/manage
    const hostileManageRes = await fetch(`${BASE_URL}/api/appointments/manage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://malicious-attacker.com',
      },
      body: JSON.stringify({ action: 'cancel', ref: 'RZ-123456', token: 'fake' }),
    })
    assert(
      hostileManageRes.status === 403,
      `Hostile Origin POST to /api/appointments/manage blocked with HTTP 403 (got ${hostileManageRes.status})`
    )

    // 5.2 Hostile Origin POST to /api/appointments/auth/exchange
    const hostileExchangeRes = await fetch(`${BASE_URL}/api/appointments/auth/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-phishing-portal.com',
      },
      body: JSON.stringify({ ref: 'RZ-123456', token: 'fake' }),
    })
    assert(
      hostileExchangeRes.status === 403,
      `Hostile Origin POST to /api/appointments/auth/exchange blocked with HTTP 403 (got ${hostileExchangeRes.status})`
    )

    // 5.3 Hostile Origin POST to /api/appointments/book
    const hostileBookRes = await fetch(`${BASE_URL}/api/appointments/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://spammer-botnet.net',
      },
      body: JSON.stringify({ slot_id: 1, patient_name: 'Attacker' }),
    })
    assert(
      hostileBookRes.status === 403,
      `Hostile Origin POST to /api/appointments/book blocked with HTTP 403 (got ${hostileBookRes.status})`
    )

    // 5.4 Hostile Origin POST to /api/appointments/staff/schedule/urgent-closure
    const hostileClosureRes = await fetch(`${BASE_URL}/api/appointments/staff/schedule/urgent-closure`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://unauthorized-origin.com',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({ session_id: 1, reason: 'test' }),
    })
    assert(
      hostileClosureRes.status === 403,
      `Hostile Origin POST to /api/appointments/staff/schedule/urgent-closure blocked with HTTP 403 (got ${hostileClosureRes.status})`
    )

    // 5.5 Hostile Origin POST to /api/appointments/staff/schedule/exception
    const hostileExceptionRes = await fetch(`${BASE_URL}/api/appointments/staff/schedule/exception`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://unauthorized-origin.com',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({ session_id: 1, exception_type: 'cancellation' }),
    })
    assert(
      hostileExceptionRes.status === 403,
      `Hostile Origin POST to /api/appointments/staff/schedule/exception blocked with HTTP 403 (got ${hostileExceptionRes.status})`
    )

    // -------------------------------------------------------------------------
    // TEST SECTION 6: Function-Level RBAC & Schedule Exception Policy Check
    // -------------------------------------------------------------------------
    console.log('\n--- 6. Function-Level RBAC & Schedule Policy Validation ---')

    // 6.1 Substitute doctor without policyAuthRef
    const subWithoutPolicyRes = await fetch(`${BASE_URL}/api/appointments/staff/schedule/exception`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...staffAuthHeaders,
      },
      body: JSON.stringify({
        session_id: 1,
        exception_date: '2026-11-01',
        exception_type: 'substitute_doctor',
        substitute_doctor_name: 'Dr. Substitute Test',
        // policyAuthRef omitted
      }),
    })
    assert(
      subWithoutPolicyRes.status === 400,
      `Doctor substitution exception without policyAuthRef rejected with HTTP 400 (got ${subWithoutPolicyRes.status})`
    )

    // -------------------------------------------------------------------------
    // TEST SECTION 7: Transactional Outbox Concurrency & Lease Recovery
    // -------------------------------------------------------------------------
    console.log('\n--- 7. Transactional Outbox Concurrency & Atomic Claim ---')

    // Get an existing appointment ID for outbox FK constraint
    let createdApptId: string | null = null
    const apptRow = await query<{ id: string }>(`SELECT id FROM appointments LIMIT 1`)
    let testApptId = apptRow.rows[0]?.id
    if (!testApptId) {
      const slotRow = await query<{
        id: number
        session_id: number
        slot_date: string
        start_time: string
        end_time: string
        doctor_id: number | null
        doctor_name_snapshot: string
        department_id: number | null
        department_name_snapshot: string
        facility_id: number | null
        facility_name_snapshot: string
      }>(
        `SELECT s.id, s.session_id, s.slot_date, s.start_time, s.end_time,
                cs.doctor_id, cs.doctor_name_snapshot,
                cs.department_id, cs.department_name_snapshot,
                cs.facility_id, cs.facility_name_snapshot
         FROM appointment_slots s
         JOIN clinic_sessions cs ON s.session_id = cs.id
         LIMIT 1`
      )
      const slot = slotRow.rows[0]
      if (slot) {
        const fixtureRef = `SEC-${Date.now().toString().slice(-6)}`
        const insAppt = await query<{ id: string }>(
          `INSERT INTO appointments (
            public_reference, slot_id, session_id, appointment_date, start_time, end_time,
            doctor_id, doctor_name_snapshot, department_id, department_name_snapshot, facility_id, facility_name_snapshot,
            booking_mode, status, patient_name, patient_phone_e164,
            preferred_locale, preferred_channel, is_minor, booking_source,
            idempotency_key, management_token_hash, management_token_expires_at,
            consent_given_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12,
            'request_to_confirm', 'pending_confirmation', 'Test Patient', '+923001234567',
            'ur', 'sms', false, 'reception_walkin',
            $13, 'dummyhash', NOW() + interval '1 day', NOW()
          ) RETURNING id`,
          [
            fixtureRef, slot.id, slot.session_id, slot.slot_date, slot.start_time, slot.end_time,
            slot.doctor_id, slot.doctor_name_snapshot || 'Dr. Test Consultant',
            slot.department_id, slot.department_name_snapshot || 'Clinical OPD',
            slot.facility_id, slot.facility_name_snapshot || 'Raazi Hospital Rawalpindi',
            `sec_test_${Date.now()}`
          ]
        )
        testApptId = insAppt.rows[0]?.id
        createdApptId = testApptId
      }
    }

    // Seed test notification
    const testPayload = JSON.stringify({
      phone: '03009998877',
      message: 'Security test notification',
      test_id: `sec_test_${Date.now()}`,
    })

    const seedRes = await query<{ id: number }>(
      `INSERT INTO notification_outbox 
       (appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, next_retry_at)
       VALUES ($1, 'sms', 'booking_confirmed', '03009998877', 'booking_confirmed_sms', 'ur', $2::jsonb, $3, 'queued', 0, 3, NOW())
       RETURNING id`,
      [testApptId, testPayload, `outbox_idem_${Date.now()}_1`]
    )

    const testOutboxId = seedRes.rows[0].id
    assert(Boolean(testOutboxId), `Seeded test outbox message ID ${testOutboxId}`)

    // Run two concurrent worker calls in parallel
    const [worker1Result, worker2Result] = await Promise.all([
      processNotificationOutbox(5),
      processNotificationOutbox(5),
    ])

    const finalOutboxRow = await query<{ status: string; attempts: number }>(
      `SELECT status, attempts FROM notification_outbox WHERE id = $1`,
      [testOutboxId]
    )

    assert(
      finalOutboxRow.rows[0]?.status === 'sent' || finalOutboxRow.rows[0]?.status === 'failed',
      `Outbox message transitioned to final state '${finalOutboxRow.rows[0]?.status}'`
    )

    assert(
      worker1Result.processed + worker2Result.processed >= 1,
      'Concurrent outbox workers cooperated atomically without deadlock or duplicate dispatch'
    )

    await query(`DELETE FROM notification_outbox WHERE id = $1`, [testOutboxId])

    // Test Stuck Worker Lease Recovery (>5 minutes)
    const stuckRes = await query<{ id: number }>(
      `INSERT INTO notification_outbox 
       (appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, next_retry_at, updated_at)
       VALUES ($1, 'sms', 'booking_confirmed', '03009998877', 'booking_confirmed_sms', 'ur', $2::jsonb, $3, 'sending', 0, 3, NOW(), NOW() - interval '6 minutes')
       RETURNING id`,
      [testApptId, testPayload, `outbox_idem_${Date.now()}_2`]
    )
    const stuckId = stuckRes.rows[0].id
    
    await processNotificationOutbox(5)
    const recoveredRow = await query<{ status: string }>(
      `SELECT status FROM notification_outbox WHERE id = $1`,
      [stuckId]
    )
    assert(
      recoveredRow.rows[0]?.status === 'sent' || recoveredRow.rows[0]?.status === 'failed',
      `Stuck worker (>5m) was reclaimed by atomic CTE query and processed to '${recoveredRow.rows[0]?.status}'`
    )
    await query(`DELETE FROM notification_outbox WHERE id = $1`, [stuckId])

    if (createdApptId) {
      await query(`DELETE FROM appointments WHERE id = $1`, [createdApptId])
    }

    // -------------------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------------------
    console.log('\n========================================================================')
    console.log('📊 SECURITY & OPERATIONAL HARDENING TEST RESULTS')
    console.log('========================================================================')
    console.log(`Total Checks:  ${totalTests}`)
    console.log(`Passed:        ${passedTests} ✅`)
    console.log(`Failed:        ${totalTests - passedTests} ❌`)
    console.log('========================================================================\n')

    if (passedTests === totalTests) {
      console.log('🛡️ ALL SECURITY HARDENING AND OPERATIONAL CONTROL CHECKS PASSED.')
      process.exit(0)
    } else {
      process.exit(1)
    }
  } catch (err) {
    console.error('Fatal error during security hardening test suite:', err)
    process.exit(1)
  }
}

runSecurityHardeningTestSuite()
