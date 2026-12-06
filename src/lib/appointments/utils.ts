/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Secure Phone Normalization, Cryptographic Tokens, and Masking
 */

import crypto from 'crypto'

/**
 * Normalizes a phone number to standard E.164 format.
 * Defaults to Pakistan country code (+92) if local format (03xx...) is provided.
 */
export function normalizePhoneE164(input: string): string {
  // Strip all non-digit characters except leading plus
  let cleaned = input.trim().replace(/[^\d+]/g, '')

  if (cleaned.startsWith('0092')) {
    cleaned = '+92' + cleaned.slice(4)
  } else if (cleaned.startsWith('92') && !cleaned.startsWith('+92')) {
    cleaned = '+' + cleaned
  } else if (cleaned.startsWith('03')) {
    cleaned = '+92' + cleaned.slice(1)
  } else if (cleaned.startsWith('3') && cleaned.length === 10) {
    cleaned = '+92' + cleaned
  }

  // Validate E.164 pattern: + followed by 10 to 15 digits
  const e164Regex = /^\+[1-9]\d{9,14}$/
  if (!e164Regex.test(cleaned)) {
    throw new Error('Invalid phone number format. Please provide a valid mobile number (e.g. 03001234567 or +923001234567).')
  }

  // If Pakistani number, enforce mobile prefix 03xx (e.g. +923...) and exact 13 chars (+92 followed by 10 digits)
  if (cleaned.startsWith('+92')) {
    if (!/^\+923\d{9}$/.test(cleaned)) {
      throw new Error('Invalid Pakistani mobile number. Must be 11 digits starting with 03 (e.g. 03001234567).')
    }
  }

  return cleaned
}

/**
 * Computes an HMAC-SHA256 hash of a normalized phone number for privacy-preserving rate limiting.
 */
export function hashPhoneForRateLimit(normalizedPhone: string): string {
  const secret = process.env.PAYLOAD_SECRET || 'raazi-rate-limit-salt-2026'
  return crypto.createHmac('sha256', secret).update(normalizedPhone).digest('hex')
}

/**
 * Generates a cryptographically strong random management token (256 bits).
 */
export function generateManagementToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Computes SHA-256 hash of the management token for database storage.
 */
export function hashManagementToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex')
}

/**
 * Generates a user-friendly, non-sequential, random public reference number.
 * Format: RZ-XXXXXX (e.g. RZ-9D3K8W)
 */
export function generatePublicReference(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' // Excludes confusing characters (0, 1, I, O)
  let code = ''
  const bytes = crypto.randomBytes(6)
  for (let i = 0; i < 6; i++) {
    const byte = bytes[i] ?? 0
    code += chars[byte % chars.length] ?? ''
  }
  return `RZ-${code}`
}

/**
 * Masks a phone number for safe display in patient confirmation / receipt views.
 * e.g. +923001234567 -> +92 300 •••• 567
 */
export function maskPhoneNumber(phone: string): string {
  if (phone.length < 8) return '••••••'
  const start = phone.slice(0, 6)
  const end = phone.slice(-3)
  return `${start} •••• ${end}`
}

/**
 * Safely extracts YYYY-MM-DD from a Date object or string without UTC timezone day-shift.
 */
export function formatDateOnly(d: Date | string): string {
  if (typeof d === 'string') return d.slice(0, 10)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Validates request Origin/Host to prevent Cross-Site Request Forgery (CSRF)
 * on state-changing API mutations.
 */
export function validateRequestOrigin(request: { headers: { get: (name: string) => string | null } }): boolean {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host') || request.headers.get('x-forwarded-host')

  if (!origin) {
    const referer = request.headers.get('referer')
    if (referer) {
      try {
        const refUrl = new URL(referer)
        if (host && refUrl.host !== host) {
          return false
        }
      } catch {
        return false
      }
    }
    return true
  }

  try {
    const originUrl = new URL(origin)
    if (host) {
      if (originUrl.host === host) return true
      if (process.env.NODE_ENV !== 'production' && (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1')) return true
    }
    const configuredOrigin = process.env.NEXT_PUBLIC_SERVER_URL
    if (configuredOrigin) {
      const confUrl = new URL(configuredOrigin)
      if (originUrl.host === confUrl.host) return true
    }
    return false
  } catch {
    return false
  }
}

/**
 * Generates an HMAC-SHA256 signature for the admin portal gate cookie.
 */
export function generateGateSignature(secret: string): string {
  return crypto.createHmac('sha256', secret).update('raazi_admin_portal_gate_authorized').digest('hex')
}

/**
 * Verifies the admin gate cookie value against HMAC-SHA256 signature.
 */
export function verifyGateSignature(cookieValue: string | null | undefined, secret: string): boolean {
  if (!cookieValue || typeof cookieValue !== 'string') return false
  const expected = generateGateSignature(secret)
  if (cookieValue.length !== expected.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(cookieValue), Buffer.from(expected))
  } catch {
    return false
  }
}

