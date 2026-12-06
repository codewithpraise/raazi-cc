/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Secure Management Token Exchange API Endpoint
 * 
 * Exchanges a one-time/query-string management token for an expiring, 
 * scoped, HTTP-only cookie, preventing token leakage in URL history,
 * browser referrers, screenshots, and logs.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getBookingByToken } from '@/lib/appointments/booking-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // CSRF Defense: Validate Origin
    if (!validateRequestOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Cross-origin request blocked for security.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    // Rate limit token exchange attempts to prevent token brute-forcing (20 per 5 mins)
    const rateLimit = await checkRateLimit(`auth_exch:${clientIp}`, 20, 300)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many authorization exchange requests. Please retry in a few minutes.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'Cache-Control': 'no-store',
          },
        }
      )
    }

    let body
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request payload' }, { status: 400 })
    }

    const { ref, token } = body

    if (!ref || !token) {
      return NextResponse.json(
        { success: false, error: 'Reference code and management token are required' },
        { status: 400 }
      )
    }

    // Verify token against database SHA-256 hash
    const appt = await getBookingByToken(ref, token)
    if (!appt) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found or management security token is invalid or expired.' },
        { status: 404 }
      )
    }

    // Prepare response with strict security headers
    const response = NextResponse.json(
      {
        success: true,
        reference: appt.public_reference,
        appointment: appt,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
          'Referrer-Policy': 'no-referrer',
        },
      }
    )

    // Set scoped, expiring HttpOnly cookie (2 hours)
    const isProduction = process.env.NODE_ENV === 'production'
    const cookieName = `rz_mgmt_${encodeURIComponent(appt.public_reference)}`

    response.cookies.set(cookieName, token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7200, // 2 hours
      path: '/',
    })

    // Also set generic management cookie for active session
    response.cookies.set('rz_mgmt_token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7200,
      path: '/',
    })

    return response
  } catch {
    console.error('[API Auth Exchange Error]: Failed to process management authorization.')
    return NextResponse.json(
      { success: false, error: 'Unable to process management authorization' },
      { status: 500 }
    )
  }
}
