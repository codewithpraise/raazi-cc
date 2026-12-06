/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Schedule Revision Impact Preview API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { previewScheduleChangeImpact } from '@/lib/appointments/schedule-service'
import { AppointmentError } from '@/lib/appointments/booking-service'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      sessionId,
      proposedStartTime,
      proposedEndTime,
      proposedDayOfWeek,
      proposedCapacity,
      roomNumber,
      instances,
      effectiveFrom,
      effectiveTo,
    } = body

    const hasInstances = Array.isArray(instances) && instances.length > 0
    const hasSingle = Boolean(proposedStartTime && proposedEndTime && proposedDayOfWeek !== undefined)

    if (!sessionId || (!hasInstances && !hasSingle) || !effectiveFrom) {
      return NextResponse.json(
        { success: false, error: 'Missing mandatory parameters for schedule impact preview. Please provide session, timings, and effective date.' },
        { status: 400 }
      )
    }

    const preview = await previewScheduleChangeImpact({
      sessionId: parseInt(sessionId, 10),
      proposedStartTime,
      proposedEndTime,
      proposedDayOfWeek: proposedDayOfWeek !== undefined ? parseInt(proposedDayOfWeek, 10) : undefined,
      proposedCapacity: proposedCapacity ? parseInt(proposedCapacity, 10) : 1,
      roomNumber,
      instances,
      effectiveFrom,
      effectiveTo: effectiveTo || null,
    })

    return NextResponse.json(
      {
        success: true,
        preview,
      },
      {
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

    console.error('[API Schedule Preview Error]: Failed to compute schedule preview.')
    return NextResponse.json(
      { success: false, error: 'Failed to compute schedule preview' },
      { status: 500 }
    )
  }
}
