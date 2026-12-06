/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Token-Verified Patient Self-Service Management API
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  getBookingByToken,
  cancelBooking,
  rescheduleBooking,
  AppointmentError,
} from '@/lib/appointments/booking-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    const rateLimit = await checkRateLimit(`mgmt_get:${clientIp}`, 60, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many lookup requests. Please retry in a moment.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      )
    }

    const { searchParams } = new URL(request.url)
    const ref = searchParams.get('ref')?.trim().toUpperCase()
    
    // Extract token from cookie, Authorization header, or query param
    const cookieToken =
      (ref ? request.cookies.get(`rz_mgmt_${encodeURIComponent(ref)}`)?.value : null) ||
      request.cookies.get('rz_mgmt_token')?.value
    const headerToken = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '').trim()
    const queryToken = searchParams.get('token')?.trim()

    const token = cookieToken || headerToken || queryToken

    if (!ref || !token) {
      return NextResponse.json(
        { success: false, error: 'Appointment reference and management authorization are required.' },
        {
          status: 401,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )
    }

    const appt = await getBookingByToken(ref, token)
    if (!appt) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found or management authorization is invalid or expired.' },
        {
          status: 404,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )
    }

    const response = NextResponse.json(
      { success: true, appointment: appt },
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

    // If accessed via query token, seamlessly establish HttpOnly cookie so token can be removed from client URL
    if (queryToken && !cookieToken) {
      const isProduction = process.env.NODE_ENV === 'production'
      response.cookies.set(`rz_mgmt_${encodeURIComponent(ref)}`, queryToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'strict',
        maxAge: 7200,
        path: '/',
      })
      response.cookies.set('rz_mgmt_token', queryToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'strict',
        maxAge: 7200,
        path: '/',
      })
    }

    return response
  } catch {
    console.error('[API Manage GET Error]: Failed to retrieve appointment record.')
    return NextResponse.json(
      { success: false, error: 'Unable to retrieve appointment record' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Referrer-Policy': 'no-referrer',
        },
      }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // CSRF Defense: Validate Origin & Host on state-changing operations
    if (!validateRequestOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Cross-origin request blocked for security.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    const rateLimit = await checkRateLimit(`mgmt_post:${clientIp}`, 30, 300)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many modification requests. Please retry in a few minutes.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      )
    }

    let body
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request' }, { status: 400 })
    }

    const { action, appointment_id, reason, new_slot_id, ref } = body

    // Support token from body, cookie, or Authorization header
    const cookieToken =
      (ref ? request.cookies.get(`rz_mgmt_${encodeURIComponent(ref)}`)?.value : null) ||
      request.cookies.get('rz_mgmt_token')?.value
    const headerToken = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '').trim()
    const token = body.token?.trim() || cookieToken || headerToken

    if (!appointment_id || !token) {
      return NextResponse.json(
        { success: false, error: 'appointment_id and management token are required' },
        {
          status: 401,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )
    }

    if (action === 'cancel') {
      const updated = await cancelBooking(
        appointment_id,
        { type: 'token', plaintextToken: token },
        reason || 'Cancelled by patient self-service'
      )
      return NextResponse.json(
        {
          success: true,
          message: 'Appointment has been cancelled successfully.',
          appointment: {
            id: updated.id,
            status: updated.status,
            cancellation_reason: updated.cancellation_reason,
          },
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )
    } else if (action === 'reschedule') {
      if (!new_slot_id) {
        return NextResponse.json(
          { success: false, error: 'new_slot_id is required for rescheduling' },
          { status: 400 }
        )
      }

      const result = await rescheduleBooking(
        appointment_id,
        new_slot_id,
        { type: 'token', plaintextToken: token },
        reason || 'Rescheduled by patient'
      )

      const response = NextResponse.json(
        {
          success: true,
          message: 'Appointment has been rescheduled successfully.',
          new_reference: result.rescheduled.public_reference,
          new_status: result.rescheduled.status,
          new_date: result.rescheduled.appointment_date,
          new_start_time: result.rescheduled.start_time,
          new_management_token: result.newManagementToken,
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )

      // Set cookie for new rescheduled appointment reference
      const isProduction = process.env.NODE_ENV === 'production'
      if (result.newManagementToken) {
        response.cookies.set(
          `rz_mgmt_${encodeURIComponent(result.rescheduled.public_reference)}`,
          result.newManagementToken,
          {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'strict',
            maxAge: 7200,
            path: '/',
          }
        )
        response.cookies.set('rz_mgmt_token', result.newManagementToken, {
          httpOnly: true,
          secure: isProduction,
          sameSite: 'strict',
          maxAge: 7200,
          path: '/',
        })
      }

      return response
    } else {
      return NextResponse.json(
        { success: false, error: "Invalid action. Supported actions: 'cancel', 'reschedule'" },
        { status: 400 }
      )
    }
  } catch (error: any) {
    if (error instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, code: error.code, error: error.message, details: error.details },
        {
          status: error.statusCode,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'Referrer-Policy': 'no-referrer',
          },
        }
      )
    }

    console.error('[API Manage POST Error]: Unexpected error during appointment modification.')
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred during appointment modification' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Referrer-Policy': 'no-referrer',
        },
      }
    )
  }
}
