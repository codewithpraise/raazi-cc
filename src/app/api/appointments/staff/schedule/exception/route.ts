/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Date-Specific Session Exception API Endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { createDateSpecificException } from '@/lib/appointments/schedule-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'
import { AppointmentError } from '@/lib/appointments/booking-service'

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

  // Rate limiting per staff member
  const rateLimit = await checkRateLimit(`staff_exc:${staff.id}`, 30, 60)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
    )
  }

  try {
    const body = await request.json()
    const {
      sessionId,
      exceptionDate,
      exceptionType,
      overrideStartTime,
      overrideEndTime,
      overrideCapacity,
      roomNumber,
      substituteDoctorId,
      substituteDoctorName,
      policyAuthRef,
      reason,
      isUrgent,
    } = body

    if (!sessionId || !exceptionDate || !exceptionType || !reason) {
      return NextResponse.json(
        { success: false, error: 'sessionId, exceptionDate, exceptionType, and reason are required' },
        { status: 400 }
      )
    }

    // Role-based authorization for doctor substitutions:
    // Only super_admin and appointment_manager can authorize doctor substitutions
    if (exceptionType === 'substitute_doctor') {
      if (staff.role !== 'super_admin' && staff.role !== 'appointment_manager') {
        return NextResponse.json(
          {
            success: false,
            error: 'Unauthorized: Doctor substitutions require Appointment Manager or Super Admin authorization.',
          },
          { status: 403 }
        )
      }

      if (!policyAuthRef || !policyAuthRef.trim()) {
        return NextResponse.json(
          {
            success: false,
            error: 'Documented policy authorization reference (policyAuthRef) is strictly required for doctor substitutions.',
          },
          { status: 400 }
        )
      }
    }

    const result = await createDateSpecificException(
      {
        sessionId: parseInt(sessionId, 10),
        exceptionDate,
        exceptionType,
        overrideStartTime,
        overrideEndTime,
        overrideCapacity: overrideCapacity ? parseInt(overrideCapacity, 10) : undefined,
        roomNumber,
        substituteDoctorId: substituteDoctorId ? parseInt(substituteDoctorId, 10) : undefined,
        substituteDoctorName,
        policyAuthRef,
        reason,
        isUrgent: Boolean(isUrgent),
      },
      staff
    )

    return NextResponse.json(
      {
        success: true,
        exceptionId: result.exceptionId,
        affectedCount: result.affectedCount,
        message: `Date exception applied for ${exceptionDate}. ${result.affectedCount} appointment(s) updated.`,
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

    console.error('[API Session Exception Error]: Failed to create date exception.')
    return NextResponse.json(
      { success: false, error: 'Failed to create date exception' },
      { status: 500 }
    )
  }
}
