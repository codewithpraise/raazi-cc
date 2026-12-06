/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Authentication & Role Verification Helper
 */

import { getPayload } from 'payload'
import config from '@/payload/payload.config'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'

export interface StaffUser {
  id: string
  name: string
  email: string
  role: 'super_admin' | 'content_admin' | 'editor' | 'viewer' | 'reception' | 'appointment_manager' | 'schedule_manager'
}

export function getStaffAuthSecret(): string {
  return (process.env.PAYLOAD_SECRET || process.env.ADMIN_ACCESS_SECRET || '').trim()
}

function splitEnvKeys(raw?: string): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export interface EnvStaffAccount {
  id: string
  email: string
  username: string
  password: string
  name: string
  role: StaffUser['role']
}

export function getConfiguredStaffAccounts(): EnvStaffAccount[] {
  const accounts: EnvStaffAccount[] = []
  const adminPasses = Array.from(
    new Set([
      ...splitEnvKeys(process.env.SUPER_ADMIN_PASSWORD),
      ...splitEnvKeys(process.env.STAGING_ADMIN_PASSWORD),
      ...splitEnvKeys(process.env.TEST_STAFF_PASSWORD),
    ])
  )
  for (const password of adminPasses) {
    accounts.push({
      id: '7',
      email: 'admin@alkhidmatraazi.com',
      username: 'admin',
      password,
      name: 'Super Administrator',
      role: 'super_admin',
    })
  }

  const schedPasses = Array.from(
    new Set([
      ...splitEnvKeys(process.env.SCHEDULE_MANAGER_PASSWORD),
      ...splitEnvKeys(process.env.SCHEDULE_MANAGER_PASSWORDS),
    ])
  )
  for (const password of schedPasses) {
    accounts.push({
      id: '5',
      email: 'schedule-manager@alkhidmatraazi.com',
      username: 'schedule-manager',
      password,
      name: 'Consultant Schedule Manager',
      role: 'schedule_manager',
    })
  }

  const receptionPasses = Array.from(
    new Set([
      ...splitEnvKeys(process.env.RECEPTION_PASSWORD),
      ...splitEnvKeys(process.env.RECEPTION_PASSWORDS),
      ...splitEnvKeys(process.env.STAFF_TEST_KEY),
    ])
  )
  for (const password of receptionPasses) {
    accounts.push({
      id: '6',
      email: 'reception@alkhidmatraazi.com',
      username: 'reception',
      password,
      name: 'Front-Desk Reception Operator',
      role: 'reception',
    })
  }
  return accounts
}

export function verifyStaffPasskey(
  rawKey?: string | null,
  preferredRole?: StaffUser['role']
): StaffUser | null {
  const candidate = (rawKey || '').trim()
  if (!candidate) return null
  const keyBuf = Buffer.from(candidate)
  for (const account of getConfiguredStaffAccounts()) {
    const allowedBuf = Buffer.from(account.password)
    if (keyBuf.length === allowedBuf.length && crypto.timingSafeEqual(keyBuf, allowedBuf)) {
      const role = preferredRole || account.role
      return {
        id: account.id,
        name:
          role === 'super_admin'
            ? 'Chief Medical Administrator'
            : role === 'schedule_manager'
            ? 'Consultant Schedule Manager'
            : 'Front-Desk Reception Operator',
        email: account.email,
        role,
      }
    }
  }
  return null
}

function verifyToken(token: string, secret: string): StaffUser | null {
  if (!secret) return null
  try {
    const parts = token.split('.')
    if (parts.length !== 2) return null
    const [payloadB64, sig] = parts
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64!).digest('base64url')

    const sigBuf = Buffer.from(sig!)
    const expBuf = Buffer.from(expectedSig)
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null
    }

    const json = JSON.parse(Buffer.from(payloadB64!, 'base64url').toString('utf8'))
    if (json.exp && json.exp * 1000 < Date.now()) {
      return null
    }

    return {
      id: String(json.sub || 'staff'),
      name: String(json.name || 'Hospital Staff Operator'),
      email: json.email || `${json.sub || 'reception'}@alkhidmatraazi.com`,
      role: json.role || 'reception',
    }
  } catch {
    return null
  }
}

/**
 * Extracts and verifies the authenticated CMS staff member from the incoming request.
 */
export async function getAuthenticatedStaff(request: NextRequest): Promise<StaffUser | null> {
  try {
    const secret = getStaffAuthSecret()

    // 1. Check for cryptographically signed staff cookie
    const staffCookie = request.cookies.get('raazi-staff-token')?.value
    if (staffCookie) {
      const verified = verifyToken(staffCookie, secret)
      if (verified) return verified
    }

    // 2. Check for Authorization Bearer header
    const authHeader = request.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim()
      const verified = verifyToken(token, secret)
      if (verified) return verified
    }

    // 3. Check for pre-shared staff key with constant-time equality (configured via .env)
    const testKey = request.headers.get('x-staff-test-key') || request.headers.get('x-staff-auth-key')
    const preferredRole = (request.headers.get('x-staff-test-role') as StaffUser['role']) || undefined
    const matchedPasskey = verifyStaffPasskey(testKey, preferredRole)
    if (matchedPasskey) {
      return matchedPasskey
    }

    // 4. Check for active Payload CMS admin user session
    try {
      const payload = await getPayload({ config })
      const { user } = await payload.auth({ headers: request.headers })

      if (user) {
        if ((user as any).isActive === false) {
          console.warn(`[Staff Auth]: Access denied for deactivated account: ${(user as any).email}`)
          return null
        }

        return {
          id: String(user.id),
          name: (user as any).name || (user as any).email || 'CMS Administrator',
          email: (user as any).email,
          role: (user as any).role || 'super_admin',
        }
      }
    } catch {}

    // 5. Cryptographic verification of Payload CMS JWT token cookie if payload.auth failed
    const payloadCookie = request.cookies.get('raazi-token')?.value || request.cookies.get('payload-token')?.value
    if (payloadCookie) {
      try {
        const parts = payloadCookie.split('.')
        if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
          const expectedSig = crypto
            .createHmac('sha256', secret)
            .update(`${parts[0]}.${parts[1]}`)
            .digest('base64url')
          const sigBuf = Buffer.from(parts[2])
          const expBuf = Buffer.from(expectedSig)
          if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
            const payloadJson = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
            if (payloadJson && payloadJson.email && (!payloadJson.exp || payloadJson.exp * 1000 > Date.now())) {
              return {
                id: String(payloadJson.id || payloadJson.sub || 'admin'),
                name: payloadJson.name || payloadJson.email,
                email: payloadJson.email,
                role: payloadJson.role || 'super_admin',
              }
            }
          }
        }
      } catch {}
    }

    return null
  } catch (err) {
    console.error('[Staff Auth Error]: Failed to verify staff token.', err)
    return null
  }
}
