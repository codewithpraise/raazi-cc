/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Public Availability Discovery API Endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAvailableSlots } from '@/lib/appointments/booking-service'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { checkRateLimit } from '@/lib/appointments/rate-limit'
import { isPublicBookingGloballyAllowed } from '@/lib/appointments/runtime-control'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    // Multi-instance distributed rate limit: 60 availability queries per minute per IP
    const rateLimit = await checkRateLimit(`avail:${clientIp}`, 60, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many availability requests. Please retry in a moment.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.resetInSeconds),
            'Cache-Control': 'no-store',
          },
        }
      )
    }

    const { searchParams } = new URL(request.url)
    const departmentId = searchParams.get('departmentId')
      ? parseInt(searchParams.get('departmentId')!, 10)
      : undefined
    const doctorId = searchParams.get('doctorId')
      ? parseInt(searchParams.get('doctorId')!, 10)
      : undefined
    const fromDate = searchParams.get('fromDate') || undefined
    const toDate = searchParams.get('toDate') || undefined

    // Clinical Approval Gate: Staff always have access to availability for reception bookings
    const staff = await getAuthenticatedStaff(request)
    const isStaffAuthorized = Boolean(staff)
    const requestedIncludePending = searchParams.get('includePending') === 'true'
    const includePending = isStaffAuthorized || requestedIncludePending

    // Dual-Key Master Release Lock:
    // Key 1: Hard Environment Gate (PUBLIC_APPOINTMENT_BOOKING_ENABLED=true)
    // Key 2: Dynamic Runtime Switch (app_runtime_controls.PUBLIC_BOOKING_RUNTIME_SWITCH=enabled)
    // Passing forceFresh: true guarantees zero cross-instance cache lag when emergency pause is toggled.
    const globalBooking = await isPublicBookingGloballyAllowed(true)

    // If public booking is disabled or paused, public callers receive an empty array with pilot notice.
    // Authenticated staff querying with includePending=true can still discover staged pilot slots for testing.
    if (!globalBooking.allowed && !includePending) {
      return NextResponse.json(
        {
          success: true,
          bookingEnabled: false,
          count: 0,
          slots: [],
          notice:
            'Online appointment booking is currently undergoing internal clinical validation and will open soon. Please contact Raazi Hospital reception at 051-111-122-333 for immediate appointment scheduling.',
          gateStatus: {
            envEnabled: globalBooking.envEnabled,
            runtimeStatus: globalBooking.runtimeStatus,
          },
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      )
    }

    const slots = await getAvailableSlots({
      departmentId,
      doctorId,
      fromDate,
      toDate,
      includePendingApproval: includePending,
    })

    return NextResponse.json(
      {
        success: true,
        bookingEnabled: globalBooking.allowed || includePending,
        count: slots.length,
        slots,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    )
  } catch {
    console.error('[API Availability Error]: Failed to retrieve clinic availability.')
    return NextResponse.json(
      {
        success: false,
        error: 'Unable to retrieve clinic availability. Please try again or contact hospital reception.',
      },
      { status: 500 }
    )
  }
}
