import { syncClinicSessionsToDoctorOpdSchedule } from '@/lib/appointments/schedule-sync'
/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Schedule Session Creation API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { createClinicSession } from '@/lib/appointments/schedule-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { AppointmentError } from '@/lib/appointments/booking-service'
import { checkRateLimit } from '@/lib/appointments/rate-limit'
import { clearCmsMemoryCache } from '@/lib/cms'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  // CSRF Defense
  if (!validateRequestOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request blocked for security.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
  }

  if (staff.role === 'viewer') {
    return NextResponse.json(
      { success: false, error: 'Compliance viewers have read-only permissions.' },
      { status: 403 }
    )
  }

  const rateLimit = await checkRateLimit(`staff_sched_create:${staff.id}`, 30, 60)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
    )
  }

  try {
    const body = await request.json()
    const {
      doctorId,
      departmentId,
      roomNumber,
      dayOfWeek,
      startTime,
      endTime,
      slotDurationMinutes,
      capacityPerSlot,
      bookingHorizonDays,
      effectiveFrom,
      effectiveTo,
    } = body

    if (!doctorId || !departmentId || dayOfWeek === undefined || !startTime || !endTime) {
      return NextResponse.json(
        { success: false, error: 'Doctor, department, day of week, start time, and end time are required.' },
        { status: 400 }
      )
    }

    const session = await createClinicSession(
      {
        doctorId: parseInt(doctorId, 10),
        departmentId: parseInt(departmentId, 10),
        roomNumber: roomNumber || 'Consultation Room',
        dayOfWeek: parseInt(dayOfWeek, 10),
        startTime,
        endTime,
        slotDurationMinutes: slotDurationMinutes ? parseInt(slotDurationMinutes, 10) : 15,
        capacityPerSlot: capacityPerSlot ? parseInt(capacityPerSlot, 10) : 1,
        bookingHorizonDays: bookingHorizonDays ? parseInt(bookingHorizonDays, 10) : 14,
        effectiveFrom: effectiveFrom || undefined,
        effectiveTo: effectiveTo || null,
      },
      staff
    )

    clearCmsMemoryCache()
    if (session && session.doctor_id) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(session.doctor_id)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }

    return NextResponse.json(
      {
        success: true,
        session,
        message: `Clinic session for ${session.doctor_name_snapshot} created and slots materialized.`,
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    )
  } catch (error: any) {
    if (error instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, code: error.code, error: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[Create Clinic Session Error]:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create clinic session' },
      { status: 500 }
    )
  }
}
