import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { getPayload } from 'payload'
import configPromise from '@/payload/payload.config'
import { getStaffAuthSecret, verifyStaffPasskey } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

function createSignature(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url')
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const rawIdentifier =
      typeof body.staffId === 'string' && body.staffId.trim()
        ? body.staffId.trim()
        : typeof body.email === 'string' && body.email.trim()
        ? body.email.trim()
        : typeof body.username === 'string' && body.username.trim()
        ? body.username.trim()
        : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Staff ID and Authorization Password are required.' },
        { status: 400 }
      )
    }

    const cleanStaffId = rawIdentifier
    const cleanEmail = rawIdentifier.includes('@')
      ? rawIdentifier.toLowerCase()
      : `${rawIdentifier.toLowerCase()}@alkhidmatraazi.com`
    const cleanPassword = password.trim()
    const secret = getStaffAuthSecret()
    if (!secret) {
      return NextResponse.json(
        { success: false, error: 'Server authentication secret is not configured.' },
        { status: 500 }
      )
    }

    let isAuthenticated = false
    let staffName = 'Hospital Reception Staff'
    let staffRole: 'reception' | 'super_admin' | 'schedule_manager' | 'appointment_manager' = 'reception'

    // 1. Check against configured environment staff passkeys with timingSafeEqual
    const matchedStaff = verifyStaffPasskey(cleanPassword)
    if (matchedStaff) {
      isAuthenticated = true
      staffRole =
        matchedStaff.role === 'super_admin' ||
        matchedStaff.role === 'schedule_manager' ||
        matchedStaff.role === 'appointment_manager'
          ? matchedStaff.role
          : 'reception'
      staffName =
        staffRole === 'reception'
          ? 'Clinical Reception & OPD Desk'
          : matchedStaff.name
    }

    // 2. If not matched by static passkeys, attempt CMS user login via Payload
    if (!isAuthenticated) {
      try {
        const payload = await getPayload({ config: configPromise })
        const cmsUser = await payload.login({
          collection: 'admin-users',
          data: {
            email: cleanEmail,
            password: cleanPassword,
          },
        })
        if (cmsUser?.user) {
          isAuthenticated = true
          staffName = (cmsUser.user as any).name || (cmsUser.user as any).email || 'CMS Staff'
          staffRole = (cmsUser.user as any).role || 'reception'
        }
      } catch {
        // Fallback to invalid credentials below
      }
    }

    if (!isAuthenticated) {
      return NextResponse.json(
        { success: false, error: 'Invalid Staff ID or Authorization Password. Access denied.' },
        { status: 401 }
      )
    }

    // 3. Issue cryptographically signed session token
    const tokenPayload = {
      sub: cleanStaffId,
      name: staffName,
      email: cleanEmail,
      role: staffRole,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600, // 7 days
    }

    const payloadB64 = Buffer.from(JSON.stringify(tokenPayload)).toString('base64url')
    const sig = createSignature(payloadB64, secret)
    const token = `${payloadB64}.${sig}`

    const response = NextResponse.json({
      success: true,
      token,
      staff: {
        id: cleanStaffId,
        staffId: cleanStaffId,
        name: staffName,
        email: cleanEmail,
        role: staffRole,
        department: staffRole === 'reception' ? 'Clinical Reception & OPD Desk' : 'Clinical Administration',
      },
    })

    // Set secure HttpOnly cookie
    response.cookies.set('raazi-staff-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 3600,
    })

    // Set authorized staff gate session cookie
    response.cookies.set('raazi_staff_gate_session', 'authorized', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 3600,
    })

    return response
  } catch (err: any) {
    console.error('[Staff Login Error]:', err)
    return NextResponse.json(
      { success: false, error: 'Authentication service encountered an unexpected error.' },
      { status: 500 }
    )
  }
}
