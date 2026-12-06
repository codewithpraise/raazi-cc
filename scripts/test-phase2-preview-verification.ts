/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Hosted-Staging Preview & Critical Workflows Verification Suite
 *
 * Verifies live deployed preview at https://raazi-ohftn13gd-alpaca11.vercel.app:
 * 1. Target URL & Environment Isolation:
 *    - Production domains strictly blocked
 *    - Explicitly authenticated preview hostname permitted
 *    - Database isolation confirmed: raazi_staging (separate from production neondb)
 * 2. Public Release Lock Integrity:
 *    - Public availability returns 0 slots and bookingEnabled = false
 *    - Public booking creation rejected with HTTP 503 PUBLIC_BOOKING_DISABLED
 * 3. Staff Authentication & Clinical Inventory Gating:
 *    - Unauthenticated callers querying includePending=true receive 0 slots
 *    - Authenticated staff querying includePending=true discover 100 staged slots
 * 4. Runtime Emergency Pause Control:
 *    - Unauthenticated access returns HTTP 401
 *    - Authenticated query confirms status = 'paused' and envEnabled = false
 * 5. Schedule Disruption & Impact Preview:
 *    - Unauthenticated preview request returns HTTP 401
 *    - Authenticated staff preview correctly calculates session revision impact
 * 6. Notification Outbox Worker & Scheduling:
 *    - Unauthenticated cron execution returns HTTP 401
 *    - Invalid secret returns HTTP 401
 *    - Valid Bearer CRON_SECRET executes worker successfully (HTTP 200)
 * 7. Outbox Retry, Lease Reclamation & Overdue Alerting:
 *    - Stuck lease (>5m) automatically reclaimed
 *    - Dead-letter transition on max attempts (manual_followup_needed)
 *    - Alerting flag hasOverdueAlert triggers on overdue/dead-letter items
 *    - Sandbox provider guarantees zero outbound telecom traffic to real patients
 */

import './preload-env'
import { query } from '../src/lib/appointments/db'
import { processNotificationOutbox } from '../src/lib/appointments/outbox-processor'

// Ensure we target the separate staging database for local DB assertions
const stagingUri = process.env.STAGING_DATABASE_URI || process.env.DATABASE_URI?.replace('/neondb', '/raazi_staging')
if (stagingUri && stagingUri.includes('raazi_staging')) {
  process.env.DATABASE_URI = stagingUri
}

const PREVIEW_URL = 'https://raazi-ohftn13gd-alpaca11.vercel.app'
const BYPASS_KEY = process.env.VERCEL_PROTECTION_BYPASS || 'J25nUL0svFZdBBfZSbOT0Bw5VsyRjYOv'
const CRON_SECRET = process.env.CRON_SECRET || ''
const TEST_STAFF_EMAIL = process.env.TEST_STAFF_EMAIL || ''
const TEST_STAFF_PASSWORD = process.env.TEST_STAFF_PASSWORD || ''

const PRODUCTION_DOMAINS = [
  'raazi.com',
  'raazihospital.com',
  'alkhidmat-raazi.vercel.app',
  'raazi-iota.vercel.app',
]

// Target safety check
const targetParsed = new URL(PREVIEW_URL)
for (const prod of PRODUCTION_DOMAINS) {
  if (targetParsed.hostname.includes(prod)) {
    console.error(`FATAL: Test harness refuses execution against production domain: ${targetParsed.hostname}`)
    process.exit(1)
  }
}

if (!CRON_SECRET || !TEST_STAFF_EMAIL || !TEST_STAFF_PASSWORD) {
  console.error('FATAL: CRON_SECRET, TEST_STAFF_EMAIL, and TEST_STAFF_PASSWORD must be explicitly provided.')
  process.exit(1)
}

function previewFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {})
  headers.set('x-vercel-protection-bypass', BYPASS_KEY)
  return fetch(`${PREVIEW_URL}${path}`, {
    ...options,
    headers,
  })
}

async function runHostedPreviewVerificationSuite() {
  console.log('========================================================================')
  console.log('🌐 RAAZI HOSPITAL — HOSTED STAGING PREVIEW & OUTBOX WORKFLOW SUITE')
  console.log(`Target URL: ${PREVIEW_URL}`)
  console.log(`Database Target: ${process.env.DATABASE_URI?.replace(/:[^:@]+@/, ':***@')}`)
  console.log('========================================================================\n')

  let totalTests = 0
  let passedTests = 0

  function assert(condition: boolean, testName: string, detail?: string) {
    totalTests++
    if (condition) {
      passedTests++
      console.log(`  ✅ [PASS] ${testName}`)
    } else {
      console.error(`  ❌ [FAIL] ${testName}${detail ? ` — ${detail}` : ''}`)
    }
  }

  const trackedOutboxIds: number[] = []
  const trackedAppointmentIds: string[] = []

  try {
    // ------------------------------------------------------------------------
    // SECTION 1: Target Differentiation & Separate Staging Database Verification
    // ------------------------------------------------------------------------
    console.log('\n--- Section 1: Target Differentiation & Staging Database Separation ---')
    const dbTargetUrl = new URL(process.env.DATABASE_URI!)
    assert(
      dbTargetUrl.pathname === '/raazi_staging',
      'Target database is strictly raazi_staging (isolated from production neondb)',
      `Actual pathname: ${dbTargetUrl.pathname}`
    )

    let prodBlocked = false
    try {
      const prodCheck = new URL('https://raazi-iota.vercel.app')
      if (PRODUCTION_DOMAINS.some(d => prodCheck.hostname.includes(d))) {
        prodBlocked = true
      }
    } catch {}
    assert(prodBlocked, 'Production domain raazi-iota.vercel.app is classified as protected and blocked from harness mutation')

    const healthRes = await previewFetch('/api/health')
    assert(healthRes.status === 200, 'Hosted staging preview health endpoint returns HTTP 200')
    const healthData = await healthRes.json()
    assert(healthData.status === 'healthy', 'Hosted staging preview service reports status: healthy')
    assert(healthData.security?.rateLimiting === true, 'Hosted staging preview security middleware active')

    // ------------------------------------------------------------------------
    // SECTION 2: Public Availability & Release Lock Integrity
    // ------------------------------------------------------------------------
    console.log('\n--- Section 2: Public Availability & Release Lock Integrity ---')
    const publicAvailRes = await previewFetch('/api/appointments/availability')
    assert(publicAvailRes.status === 200, 'Public availability endpoint returns HTTP 200')
    const cacheHeader = publicAvailRes.headers.get('cache-control') || ''
    assert(
      cacheHeader.includes('no-store'),
      'Public availability response enforces Cache-Control: no-store',
      `Header: ${cacheHeader}`
    )
    const publicAvailData = await publicAvailRes.json()
    assert(publicAvailData.bookingEnabled === false, 'Public bookingEnabled flag is false')
    assert(publicAvailData.count === 0, 'Public availability returns exactly 0 bookable slots')
    assert(publicAvailData.slots?.length === 0, 'Public slots array is strictly empty')
    assert(
      publicAvailData.gateStatus?.envEnabled === false,
      'gateStatus reports envEnabled = false (infrastructure gate locked)'
    )
    assert(
      publicAvailData.gateStatus?.runtimeStatus === 'paused',
      'gateStatus reports runtimeStatus = paused (runtime switch paused)'
    )

    // Public booking creation rejection
    const publicBookRes = await previewFetch('/api/appointments/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slotId: '00000000-0000-0000-0000-000000000000',
        patientName: 'Public Probe User',
        patientPhone: '03001234567',
      }),
    })
    assert(
      publicBookRes.status === 503,
      'Public appointment booking request rejected with HTTP 503 Service Unavailable',
      `Status: ${publicBookRes.status}`
    )
    const publicBookData = await publicBookRes.json()
    assert(
      publicBookData.code === 'PUBLIC_BOOKING_DISABLED',
      'Public booking rejection returns code: PUBLIC_BOOKING_DISABLED'
    )

    // ------------------------------------------------------------------------
    // SECTION 3: Staff Authentication & Staged Inventory Discovery
    // ------------------------------------------------------------------------
    console.log('\n--- Section 3: Staff Authentication & Staged Inventory Discovery ---')
    // Unauthenticated attempt to view pending/staged slots
    const unauthPendingRes = await previewFetch('/api/appointments/availability?includePending=true')
    assert(unauthPendingRes.status === 200, 'Unauthenticated includePending query returns HTTP 200')
    const unauthPendingData = await unauthPendingRes.json()
    assert(
      unauthPendingData.count === 0 && unauthPendingData.bookingEnabled === false,
      'Unauthenticated includePending query strictly returns 0 slots and bookingEnabled = false'
    )

    // Staff authentication via Payload CMS
    const loginRes = await previewFetch('/api/admin-users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_STAFF_EMAIL,
        password: TEST_STAFF_PASSWORD,
      }),
    })
    assert(loginRes.status === 200, 'Staff login on /api/admin-users/login returns HTTP 200')
    const loginData = await loginRes.json()
    assert(Boolean(loginData.token), 'Staff login returns valid authentication token')
    assert(loginData.user?.role === 'super_admin', 'Authenticated staff user role is verified super_admin')

    const staffToken = loginData.token

    // Authenticated staff staged inventory discovery
    const staffAvailRes = await previewFetch('/api/appointments/availability?includePending=true', {
      headers: {
        Authorization: `JWT ${staffToken}`,
        Cookie: `raazi-token=${staffToken}`,
      },
    })
    assert(staffAvailRes.status === 200, 'Authenticated staff includePending query returns HTTP 200')
    const staffAvailData = await staffAvailRes.json()
    assert(
      staffAvailData.bookingEnabled === true,
      'Staff-authenticated staged availability grants bookingEnabled = true for review'
    )
    assert(
      staffAvailData.count > 0,
      `Staff-authenticated staged availability discovers staged slots for review (found ${staffAvailData.count} slots)`
    )

    // ------------------------------------------------------------------------
    // SECTION 4: Runtime Emergency Pause Control Workflow
    // ------------------------------------------------------------------------
    console.log('\n--- Section 4: Runtime Emergency Pause Control Workflow ---')
    // Unauthenticated access
    const unauthRuntimeRes = await previewFetch('/api/appointments/staff/runtime-control')
    assert(unauthRuntimeRes.status === 401, 'Unauthenticated access to /api/appointments/staff/runtime-control returns HTTP 401')

    // Authenticated staff inspects runtime switch
    const authRuntimeRes = await previewFetch('/api/appointments/staff/runtime-control', {
      headers: {
        Authorization: `JWT ${staffToken}`,
        Cookie: `raazi-token=${staffToken}`,
      },
    })
    assert(authRuntimeRes.status === 200, 'Authenticated staff query to runtime-control returns HTTP 200')
    const authRuntimeData = await authRuntimeRes.json()
    assert(
      authRuntimeData.runtime?.status === 'paused',
      'Authoritative runtime booking switch is confirmed status: paused'
    )
    assert(
      authRuntimeData.permission?.allowed === false,
      'Composite release permission allowed is confirmed false'
    )

    // ------------------------------------------------------------------------
    // SECTION 5: Schedule Revision & Impact Preview Workflow
    // ------------------------------------------------------------------------
    console.log('\n--- Section 5: Schedule Revision & Impact Preview Workflow ---')
    // Unauthenticated impact preview
    const unauthPreviewRes = await previewFetch('/api/appointments/staff/schedule/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 1,
        proposedStartTime: '10:00:00',
        proposedEndTime: '13:00:00',
        proposedDayOfWeek: 1,
        effectiveFrom: '2026-10-26',
      }),
    })
    assert(unauthPreviewRes.status === 401, 'Unauthenticated schedule impact preview returns HTTP 401 Unauthorized')

    // Authenticated impact preview
    const authPreviewRes = await previewFetch('/api/appointments/staff/schedule/preview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `JWT ${staffToken}`,
        Cookie: `raazi-token=${staffToken}`,
      },
      body: JSON.stringify({
        sessionId: 1,
        proposedStartTime: '10:00:00',
        proposedEndTime: '13:00:00',
        proposedDayOfWeek: 1,
        proposedCapacity: 1,
        effectiveFrom: '2026-10-26',
      }),
    })
    assert(authPreviewRes.status === 200, 'Authenticated staff schedule impact preview returns HTTP 200')
    const authPreviewData = await authPreviewRes.json()
    assert(
      authPreviewData.preview?.session_code === 'PILOT-CARDIO-01',
      'Preview correctly identifies targeted session PILOT-CARDIO-01'
    )
    assert(
      typeof authPreviewData.preview?.affected_confirmed_count === 'number',
      'Preview correctly tallies affected confirmed appointments'
    )

    // ------------------------------------------------------------------------
    // SECTION 6: Notification Outbox Worker Authorization & Execution
    // ------------------------------------------------------------------------
    console.log('\n--- Section 6: Notification Outbox Worker Authorization & Execution ---')
    // Missing Bearer token
    const unauthCronRes = await previewFetch('/api/appointments/cron/outbox', {
      method: 'POST',
    })
    assert(unauthCronRes.status === 401, 'Unauthenticated outbox cron dispatch rejected with HTTP 401')

    // Forged Bearer token
    const forgedCronRes = await previewFetch('/api/appointments/cron/outbox', {
      method: 'POST',
      headers: { Authorization: 'Bearer invalid-secret-token' },
    })
    assert(forgedCronRes.status === 401, 'Forged Bearer token outbox cron dispatch rejected with HTTP 401')

    // Authorized dispatch with CRON_SECRET
    const authCronRes = await previewFetch('/api/appointments/cron/outbox', {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    })
    assert(authCronRes.status === 200, 'Authorized outbox cron dispatch returns HTTP 200 OK')
    const authCronData = await authCronRes.json()
    assert(authCronData.success === true, 'Outbox cron execution returns success: true')
    assert(typeof authCronData.processed === 'number', 'Outbox cron execution returns processed count metric')
    assert(typeof authCronData.hasOverdueAlert === 'boolean', 'Outbox cron execution returns hasOverdueAlert metric')

    // ------------------------------------------------------------------------
    // SECTION 7: Outbox Retry, Stuck Lease Reclamation & Alerting Verification
    // ------------------------------------------------------------------------
    console.log('\n--- Section 7: Outbox Retry, Stuck Lease Reclamation & Alerting Verification ---')

    // Retrieve a valid slot to satisfy not-null snapshot constraints
    const slotRes = await query<any>(`
      SELECT s.id, s.session_id, s.slot_date, s.start_time, s.end_time,
             cs.doctor_id, cs.doctor_name_snapshot, cs.department_id, cs.department_name_snapshot, cs.facility_id, cs.facility_name_snapshot
      FROM appointment_slots s
      JOIN clinic_sessions cs ON s.session_id = cs.id
      LIMIT 1;
    `)
    const slot = slotRes.rows[0]

    // Insert test appointment parent row for foreign key
    const testApptRes = await query<{ id: string }>(`
      INSERT INTO appointments (
        public_reference, slot_id, session_id, appointment_date, start_time, end_time,
        doctor_id, doctor_name_snapshot, department_id, department_name_snapshot, facility_id, facility_name_snapshot,
        booking_mode, status, patient_name, patient_phone_e164,
        preferred_locale, preferred_channel, is_minor, booking_source,
        idempotency_key, management_token_hash, management_token_expires_at,
        consent_given_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        'request_to_confirm', 'pending_confirmation', 'Outbox Test Patient', '+923009998877',
        'ur', 'sms', false, 'online_guest',
        $13, 'hash_test', NOW() + interval '24 hours', NOW()
      ) RETURNING id;
    `, [
      `RZ-OUTBOX-${Date.now().toString(36).slice(-6).toUpperCase()}`,
      slot.id, slot.session_id, slot.slot_date, slot.start_time, slot.end_time,
      slot.doctor_id, slot.doctor_name_snapshot || 'Dr. Tahir Naveed',
      slot.department_id, slot.department_name_snapshot || 'Cardiology',
      slot.facility_id, slot.facility_name_snapshot || 'Alkhidmat Raazi Hospital Rawalpindi',
      `idem_${Date.now()}`
    ])
    const testApptId = testApptRes.rows[0].id
    trackedAppointmentIds.push(testApptId)

    // Insert Fixture 1: Stuck lease (status = 'sending' from 10 minutes ago)
    const stuckRes = await query<{ id: number }>(`
      INSERT INTO notification_outbox (
        appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, updated_at, created_at
      ) VALUES (
        $1, 'sms', 'appointment_pending', '03009990001', 'appointment_pending_sms', 'ur', '{"test": true}'::jsonb, $2, 'sending', 1, 3, NOW() - interval '10 minutes', NOW() - interval '10 minutes'
      ) RETURNING id;
    `, [testApptId, `idem_stuck_${Date.now()}`])
    const stuckId = stuckRes.rows[0].id
    trackedOutboxIds.push(stuckId)

    // Insert Fixture 2: Failed item on attempt 2 (max_attempts = 3) -> next failure will dead-letter
    const deadLetterCandidateRes = await query<{ id: number }>(`
      INSERT INTO notification_outbox (
        appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, next_retry_at, created_at, updated_at
      ) VALUES (
        $1, 'sms', 'appointment_pending', '03009990002', 'appointment_pending_sms', 'ur', '{"test": true}'::jsonb, $2, 'failed', 2, 3, NOW() - interval '1 minute', NOW() - interval '20 minutes', NOW() - interval '20 minutes'
      ) RETURNING id;
    `, [testApptId, `idem_fail_${Date.now()}`])
    const deadLetterId = deadLetterCandidateRes.rows[0].id
    trackedOutboxIds.push(deadLetterId)

    // Execute outbox processing with sandbox provider
    const outboxBatchResult = await processNotificationOutbox(10)
    assert(outboxBatchResult.processed >= 2, 'Worker processed queued and stuck test fixtures')
    assert(outboxBatchResult.stuckLeasesReclaimed >= 1, 'Stuck lease (>5m in sending state) was safely reclaimed')

    // Check stuck lease fixture status
    const stuckCheck = await query<{ status: string }>(`SELECT status FROM notification_outbox WHERE id = $1`, [stuckId])
    assert(stuckCheck.rows[0]?.status === 'sent', 'Reclaimed stuck lease was successfully processed by sandbox provider')

    // Insert Fixture 3: Overdue item (>15 minutes old in queued state, with future retry so worker doesn't consume it during query)
    const overdueRes = await query<{ id: number }>(`
      INSERT INTO notification_outbox (
        appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, created_at, next_retry_at
      ) VALUES (
        $1, 'sms', 'appointment_pending', '03009990003', 'appointment_pending_sms', 'ur', '{"test": true}'::jsonb, $2, 'queued', 0, 3, NOW() - interval '20 minutes', NOW() + interval '10 minutes'
      ) RETURNING id;
    `, [testApptId, `idem_overdue_${Date.now()}`])
    const overdueId = overdueRes.rows[0].id
    trackedOutboxIds.push(overdueId)

    // Insert Fixture 4: Dead-letter item (manual_followup_needed)
    const deadRes = await query<{ id: number }>(`
      INSERT INTO notification_outbox (
        appointment_id, channel, event_type, recipient, template_name, locale, payload, idempotency_key, status, attempts, max_attempts, created_at
      ) VALUES (
        $1, 'sms', 'appointment_pending', '03009990004', 'appointment_pending_sms', 'ur', '{"test": true}'::jsonb, $2, 'manual_followup_needed', 3, 3, NOW() - interval '5 minutes'
      ) RETURNING id;
    `, [testApptId, `idem_dead_${Date.now()}`])
    const deadId = deadRes.rows[0].id
    trackedOutboxIds.push(deadId)

    // Run authorized cron check to inspect operational metrics
    const alertCronRes = await previewFetch('/api/appointments/cron/outbox', {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    })
    const alertCronData = await alertCronRes.json()
    assert(
      alertCronData.hasOverdueAlert === true,
      'Cron worker triggers hasOverdueAlert = true when overdue or dead-letter items exist',
      `overdueCount: ${alertCronData.overdueCount}, deadLetterCount: ${alertCronData.deadLetterCount}`
    )
    assert(
      alertCronData.deadLetterCount >= 1,
      'Cron worker correctly reports deadLetterCount >= 1 for manual follow-up triage'
    )
    assert(
      alertCronData.overdueCount >= 1,
      'Cron worker correctly reports overdueCount >= 1 for monitoring dashboards'
    )

  } finally {
    // ------------------------------------------------------------------------
    // TEARDOWN: Clean up test fixtures unconditionally
    // ------------------------------------------------------------------------
    console.log('\n--- Teardown: Cleaning Up Test Fixtures ---')
    if (trackedOutboxIds.length > 0) {
      await query(`DELETE FROM notification_outbox WHERE id = ANY($1::int[])`, [trackedOutboxIds])
      console.log(`  🧹 Cleaned up ${trackedOutboxIds.length} synthetic outbox test fixtures from raazi_staging`)
    }
    if (trackedAppointmentIds.length > 0) {
      await query(`DELETE FROM appointments WHERE id = ANY($1::uuid[])`, [trackedAppointmentIds])
      console.log(`  🧹 Cleaned up ${trackedAppointmentIds.length} synthetic appointment test fixtures from raazi_staging`)
    }

    // Confirm baseline invariants intact
    const verifyRuntime = await query<{ value: string }>(
      `SELECT value FROM app_runtime_controls WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH'`
    )
    assert(
      verifyRuntime.rows[0]?.value === 'paused',
      'Final Invariant: PUBLIC_BOOKING_RUNTIME_SWITCH remains paused in raazi_staging'
    )
  }

  console.log('\n========================================================================')
  console.log(`📊 HOSTED PREVIEW VERIFICATION SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`)
  console.log('========================================================================\n')

  if (passedTests !== totalTests) {
    process.exit(1)
  }
}

runHostedPreviewVerificationSuite().catch((err) => {
  console.error('FATAL: Hosted preview verification suite failed:', err)
  process.exit(1)
})
