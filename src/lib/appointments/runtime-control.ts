/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Dynamic Runtime Control & Fail-Closed Dual-Key Release Manager
 * 
 * Provides sub-second emergency clinical pause capabilities without requiring
 * a multi-minute Vercel / serverless rebuild & deployment.
 * 
 * Architecture:
 * - Hard Gate (Infra): process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED === 'true'
 * - Runtime Gate (DB): app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH === 'enabled'
 * - Fail-Closed: If DB query fails or throws, booking is unconditionally treated as 'paused'.
 */

import { query } from './db'

export type RuntimeBookingState = 'enabled' | 'paused'

export interface RuntimeControlRecord {
  key: string
  value: RuntimeBookingState
  description: string | null
  updated_by: string | null
  updated_at: string
}

export interface RuntimeBookingStatus {
  status: RuntimeBookingState
  isAvailable: boolean
  updatedBy: string | null
  updatedAt: string | null
  reason: string | null
  cached: boolean
}

export interface GlobalBookingPermission {
  allowed: boolean
  envEnabled: boolean
  runtimeStatus: RuntimeBookingState
  reason: string
}

// Stale-While-Revalidate In-Memory Cache (5-second TTL)
let cachedStatus: {
  status: RuntimeBookingStatus
  expiresAt: number
} | null = null

const CACHE_TTL_MS = 5000 // 5 seconds

export type InjectedFailureMode = 'query_error' | 'timeout' | 'missing_row' | null
let injectedFailureMode: InjectedFailureMode = null

/**
 * Test failure injector for isolated fail-closed behavioral drills.
 */
export function __injectRuntimeControlFailureForTest(mode: InjectedFailureMode) {
  injectedFailureMode = mode
  cachedStatus = null // Evict cache immediately
}

export function __getInjectedFailureMode(): InjectedFailureMode {
  return injectedFailureMode
}

/**
 * Reads the runtime booking switch state with fail-closed error handling.
 */
export async function getRuntimeBookingControl(forceFresh: boolean = false): Promise<RuntimeBookingStatus> {
  const now = Date.now()

  if (injectedFailureMode === 'query_error') {
    return {
      status: 'paused',
      isAvailable: false,
      updatedBy: 'fail_closed_guard',
      updatedAt: new Date().toISOString(),
      reason: 'Database service unavailable. Runtime switch failing closed for patient safety.',
      cached: false,
    }
  }

  if (injectedFailureMode === 'timeout') {
    return {
      status: 'paused',
      isAvailable: false,
      updatedBy: 'fail_closed_guard',
      updatedAt: new Date().toISOString(),
      reason: 'Database query timed out. Runtime switch failing closed for patient safety.',
      cached: false,
    }
  }

  if (!forceFresh && cachedStatus && cachedStatus.expiresAt > now && !injectedFailureMode) {
    return { ...cachedStatus.status, cached: true }
  }

  try {
    if (injectedFailureMode === 'missing_row') {
      const fallback: RuntimeBookingStatus = {
        status: 'paused',
        isAvailable: false,
        updatedBy: 'system_default',
        updatedAt: new Date().toISOString(),
        reason: 'Runtime switch record missing; failing closed for safety.',
        cached: false,
      }
      return fallback
    }

    const res = await query<RuntimeControlRecord>(
      `SELECT key, value, description, updated_by, updated_at 
       FROM app_runtime_controls 
       WHERE key = 'PUBLIC_BOOKING_RUNTIME_SWITCH' 
       LIMIT 1;`
    )

    const row = res.rows[0]

    if (!row) {
      // Missing row: Fail-closed to 'paused'
      const fallback: RuntimeBookingStatus = {
        status: 'paused',
        isAvailable: false,
        updatedBy: 'system_default',
        updatedAt: new Date().toISOString(),
        reason: 'Runtime switch record missing; failing closed for safety.',
        cached: false,
      }
      cachedStatus = { status: fallback, expiresAt: now + CACHE_TTL_MS }
      return fallback
    }

    const state: RuntimeBookingState = row.value === 'enabled' ? 'enabled' : 'paused'
    const statusResult: RuntimeBookingStatus = {
      status: state,
      isAvailable: state === 'enabled',
      updatedBy: row.updated_by,
      updatedAt: row.updated_at,
      reason: row.description,
      cached: false,
    }

    cachedStatus = { status: statusResult, expiresAt: now + CACHE_TTL_MS }
    return statusResult
  } catch (err: any) {
    // Database outage or error: FAIL CLOSED immediately with sanitized reason
    console.error('[RuntimeControl FAIL-CLOSED Triggered]: Database query failed. Failing closed.')
    return {
      status: 'paused',
      isAvailable: false,
      updatedBy: 'fail_closed_guard',
      updatedAt: new Date().toISOString(),
      reason: 'Database service unavailable. Runtime switch failing closed for patient safety.',
      cached: false,
    }
  }
}

/**
 * Updates the runtime booking switch state (requires authorized staff operator).
 */
export async function setRuntimeBookingControl(
  state: RuntimeBookingState,
  updatedBy: string,
  reason: string
): Promise<RuntimeBookingStatus> {
  const res = await query<RuntimeControlRecord>(
    `INSERT INTO app_runtime_controls (key, value, description, updated_by, updated_at)
     VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', $1, $2, $3, NOW())
     ON CONFLICT (key) DO UPDATE
     SET value = EXCLUDED.value,
         description = EXCLUDED.description,
         updated_by = EXCLUDED.updated_by,
         updated_at = NOW()
     RETURNING key, value, description, updated_by, updated_at;`,
    [state, reason, updatedBy]
  )

  const row = res.rows[0]
  if (!row) throw new Error('Failed to update app_runtime_controls')

  const statusResult: RuntimeBookingStatus = {
    status: row.value === 'enabled' ? 'enabled' : 'paused',
    isAvailable: row.value === 'enabled',
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
    reason: row.description,
    cached: false,
  }

  // Invalidate cache immediately on update
  cachedStatus = { status: statusResult, expiresAt: Date.now() + CACHE_TTL_MS }
  return statusResult
}

/**
 * Evaluates the Dual-Key Master Release Lock:
 * Key 1 (Hard): process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED === 'true'
 * Key 2 (Runtime): app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH === 'enabled'
 * Both MUST be true for public booking to be active.
 */
export async function isPublicBookingGloballyAllowed(forceFresh: boolean = false): Promise<GlobalBookingPermission> {
  const envDisabled = process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED === 'false'
  const runtime = await getRuntimeBookingControl(forceFresh)

  if (envDisabled) {
    return {
      allowed: false,
      envEnabled: false,
      runtimeStatus: runtime.status,
      reason: 'Public booking is disabled at the environment infrastructure gate (PUBLIC_APPOINTMENT_BOOKING_ENABLED=false).',
    }
  }

  if (runtime.status !== 'enabled') {
    return {
      allowed: false,
      envEnabled: true,
      runtimeStatus: runtime.status,
      reason: runtime.reason || 'Public booking is currently paused via the dynamic runtime clinical switch.',
    }
  }

  return {
    allowed: true,
    envEnabled: true,
    runtimeStatus: 'enabled',
    reason: 'Public booking is authorized across both infrastructure and runtime clinical gates.',
  }
}
