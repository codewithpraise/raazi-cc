/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Urgent Clinic Disruption & Closure API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { executeUrgentSessionDisruption } from '@/lib/appointments/schedule-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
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

  // Viewers cannot execute urgent closures
  if (staff.role === 'viewer') {
    return NextResponse.json(
      { success: false, error: 'Compliance viewers have read-only permissions.' },
      { status: 403 }
    )
  }

  try {
    const body = await request.json()
    const { sessionId, date, disruptionType, delayMinutes, expectedStartTime, reason } = body

    if (!sessionId || !date || !disruptionType || !reason) {
      return NextResponse.json(
        { success: false, error: 'sessionId, date, disruptionType, and reason are required.' },
        { status: 400 }
      )
    }

    const result = await executeUrgentSessionDisruption(
      {
        sessionId: parseInt(sessionId, 10),
        date,
        disruptionType,
        delayMinutes: delayMinutes ? parseInt(delayMinutes, 10) : undefined,
        expectedStartTime: expectedStartTime || null,
        reason,
      },
      staff
    )

    return NextResponse.json(
      {
        success: true,
        affectedCount: result.affectedCount,
        message: result.message,
      },
      {
        status: 200,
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

    console.error('[API Urgent Disruption Error]: Failed to apply urgent disruption.')
    return NextResponse.json(
      { success: false, error: 'Failed to apply urgent disruption' },
      { status: 500 }
    )
  }
}
