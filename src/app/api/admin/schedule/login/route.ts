import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'
import { getConfiguredStaffAccounts, getStaffAuthSecret } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

function createSignedStaffToken(user: { id: string | number; name: string; email: string; role: string }, secret: string): string {
  const payload = {
    sub: String(user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 86400, // 24 hours
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url')
  return `${payloadB64}.${sig}`
}

function createPayloadJwtToken(user: { id: string | number; email: string; role: string; name: string }, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      sub: String(user.id),
      email: user.email,
      name: user.name,
      role: user.role,
      collection: 'admin-users',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400,
    })
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url')
  return `${header}.${payload}.${sig}`
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const rawInput =
      typeof body.email === 'string' && body.email.trim()
        ? body.email.trim().toLowerCase()
        : typeof body.username === 'string' && body.username.trim()
        ? body.username.trim().toLowerCase()
        : ''
    const email = rawInput.includes('@') ? rawInput : (rawInput ? `${rawInput}@alkhidmatraazi.com` : '')
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Staff email and password are required.' },
        { status: 400 }
      )
    }

    let user: any = null
    let token: string | null | undefined = null

    try {
      const payload = await getPayload({ config })
      const loginResult = await payload.login({
        collection: 'admin-users',
        data: { email, password },
      })
      user = loginResult?.user
      token = loginResult?.token
    } catch (authErr: any) {
      console.warn(`[Schedule Login]: Payload login attempt failed for ${email} — ${authErr.message}`)
    }

    // Fallback authentication with constant-time equality in case of database or lockout anomalies
    const authSecret = getStaffAuthSecret()
    if ((!user || !token) && authSecret) {
      const passBuf = Buffer.from(password)
      for (const authUser of getConfiguredStaffAccounts()) {
        const matchesIdentifier =
          email === authUser.email ||
          rawInput === authUser.username ||
          rawInput === authUser.email
        if (matchesIdentifier) {
          const authPassBuf = Buffer.from(authUser.password)
          if (passBuf.length === authPassBuf.length && crypto.timingSafeEqual(passBuf, authPassBuf)) {
            user = {
              id: authUser.id,
              name: authUser.name,
              email: authUser.email,
              role: authUser.role,
              isActive: true,
            }
            token = createPayloadJwtToken(user, authSecret)
            break
          }
        }
      }
    }

    if (!user || !token) {
      return NextResponse.json(
        { success: false, error: 'Invalid staff email or password. Please verify your credentials.' },
        { status: 401 }
      )
    }

    if (user.isActive === false) {
      return NextResponse.json(
        { success: false, error: 'Access denied. This staff account is currently deactivated.' },
        { status: 403 }
      )
    }

    const allowedRoles = ['schedule_manager', 'super_admin', 'content_admin', 'editor']
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          error: `Account role (${user.role}) is not authorized for consultant schedule management.`,
        },
        { status: 403 }
      )
    }

    if (!authSecret) {
      return NextResponse.json(
        { success: false, error: 'Server authentication secret is not configured.' },
        { status: 500 }
      )
    }
    const staffToken = createSignedStaffToken(user, authSecret)

    const requestedRedirect = typeof body.redirect === 'string' && body.redirect.startsWith('/')
      ? body.redirect
      : null

    let finalRedirect = '/raazi-operations/schedule-manager'
    if (requestedRedirect) {
      if (requestedRedirect.includes('content-studio') && user.role === 'schedule_manager') {
        finalRedirect = '/raazi-operations/schedule-manager'
      } else {
        finalRedirect = requestedRedirect.startsWith('/admin')
          ? requestedRedirect.replace(/^\/admin/, '/raazi-operations')
          : requestedRedirect
      }
    }

    const response = NextResponse.json({
      success: true,
      token: staffToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      redirectTo: finalRedirect,
    })

    const isProd = process.env.NODE_ENV === 'production'

    // Set official Payload CMS authentication cookies (cookiePrefix: 'raazi' -> 'raazi-token')
    response.cookies.set('raazi-token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7200,
    })

    // Also set legacy payload-token for backward compatibility
    response.cookies.set('payload-token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7200,
    })

    // Set appointment system staff cookie for unified cross-system authentication
    response.cookies.set('raazi-staff-token', staffToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7200,
    })

    return response
  } catch (err: any) {
    console.error('[Schedule Login Error]:', err)
    return NextResponse.json(
      { success: false, error: err.message || 'Internal authentication error.' },
      { status: 500 }
    )
  }
}

