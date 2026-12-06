/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Public Atomic Booking API Endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { createBookingRequest, AppointmentError } from '@/lib/appointments/booking-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { isPublicBookingGloballyAllowed } from '@/lib/appointments/runtime-control'
import { broadcastAppointmentEvent } from '@/lib/appointments/event-bus'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // CSRF Defense: Validate Origin
    if (!validateRequestOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Cross-origin booking request blocked for security.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    // Dual-Key Master Release Lock:
    // Key 1: Hard Environment Gate (PUBLIC_APPOINTMENT_BOOKING_ENABLED=true)
    // Key 2: Dynamic Runtime Switch (app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH=enabled)
    const globalBooking = await isPublicBookingGloballyAllowed()
    const staff = await getAuthenticatedStaff(request)
    const isStaff = Boolean(staff)

    if (!globalBooking.allowed && !isStaff) {
      return NextResponse.json(
        {
          success: false,
          code: 'PUBLIC_BOOKING_DISABLED',
          reason: globalBooking.reason,
          error:
            'Online appointment booking is currently in pre-launch clinical validation. Please contact Raazi Hospital reception at 051-111-122-333 for immediate appointment scheduling.',
          gateStatus: {
            envEnabled: globalBooking.envEnabled,
            runtimeStatus: globalBooking.runtimeStatus,
          },
        },
        {
          status: 503,
          headers: {
            'Cache-Control': 'no-store, max-age=0',
            'Retry-After': '3600',
          },
        }
      )
    }

    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    let body
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request payload' },
        { status: 400 }
      )
    }

    const result = await createBookingRequest(body, clientIp)

    try {
      broadcastAppointmentEvent({
        type: 'APPOINTMENT_CREATED',
        publicReference: result?.public_reference,
        patientName: body?.patientName,
        appointmentDate: result?.appointment_date || body?.appointmentDate,
        status: result?.status || 'pending_confirmation',
        source: 'public_portal',
      })
    } catch {}

    return NextResponse.json(result, {
      status: result.is_replay ? 200 : 201,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    })
  } catch (error: any) {
    console.error('[API Booking Error]: Booking creation failed.', error?.message, error?.stack)

    const isApptError =
      error instanceof AppointmentError ||
      error?.name === 'AppointmentError' ||
      Boolean(error?.statusCode)

    if (isApptError) {
      return NextResponse.json(
        {
          success: false,
          code: error.code || 'BOOKING_REJECTED',
          error: error.message || 'Consultation scheduling request could not be completed.',
          details: error.details,
        },
        { status: error.statusCode || 400 }
      )
    }

    return NextResponse.json(
      {
        success: false,
        code: 'INTERNAL_ERROR',
        error: error?.message && error.message.length < 120 && !error.message.includes('SELECT')
          ? error.message
          : 'An unexpected error occurred while scheduling your consultation. Please try again or contact hospital reception at 051-111-122-333.',
      },
      { status: 500 }
    )
  }
}
