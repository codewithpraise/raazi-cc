/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Distributed Multi-Instance Rate Limiting backed by PostgreSQL
 */

import { query } from './db'

export interface RateLimitResult {
  allowed: boolean
  currentCount: number
  limit: number
  resetInSeconds: number
}

/**
 * Checks and increments rate limit counter atomically in PostgreSQL.
 * @param key Unique key (e.g. `ip:203.0.113.1` or `phone_hmac:abc123...`)
 * @param limit Maximum allowed requests within window
 * @param windowSeconds Window duration in seconds
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  try {
    const res = await query<{ request_count: number; expires_at: Date }>(
      `
      INSERT INTO booking_rate_limits (key, window_start, request_count, expires_at)
      VALUES ($1, NOW(), 1, NOW() + ($2 || ' seconds')::interval)
      ON CONFLICT (key) DO UPDATE
      SET
        request_count = CASE
          WHEN booking_rate_limits.expires_at < NOW() THEN 1
          ELSE booking_rate_limits.request_count + 1
        END,
        window_start = CASE
          WHEN booking_rate_limits.expires_at < NOW() THEN NOW()
          ELSE booking_rate_limits.window_start
        END,
        expires_at = CASE
          WHEN booking_rate_limits.expires_at < NOW() THEN NOW() + ($2 || ' seconds')::interval
          ELSE booking_rate_limits.expires_at
        END
      RETURNING request_count, expires_at;
      `,
      [key, windowSeconds]
    )

    const row = res.rows[0]
    if (!row) {
      return { allowed: true, currentCount: 1, limit, resetInSeconds: windowSeconds }
    }

    const currentCount = row.request_count
    const expiresAt = new Date(row.expires_at).getTime()
    const now = Date.now()
    const resetInSeconds = Math.max(0, Math.ceil((expiresAt - now) / 1000))

    return {
      allowed: currentCount <= limit,
      currentCount,
      limit,
      resetInSeconds,
    }
  } catch {
    console.error('[Rate Limit Error]: Fallback to permissive mode triggered.')
    // Fail-open for rate limiter to avoid blocking legitimate patients during temporary DB hiccup,
    // while the core transactional booking invariant still strictly protects capacity.
    return { allowed: true, currentCount: 1, limit, resetInSeconds: windowSeconds }
  }
}
