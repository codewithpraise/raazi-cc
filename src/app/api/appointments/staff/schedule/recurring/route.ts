/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Recurring Schedule Revision Creation API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { createScheduleRevision } from '@/lib/appointments/schedule-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { AppointmentError } from '@/lib/appointments/booking-service'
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

  // Viewers cannot create schedule revisions
  if (staff.role === 'viewer') {
    return NextResponse.json(
      { success: false, error: 'Compliance viewers have read-only permissions.' },
      { status: 403 }
    )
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
      changeReason,
      expectedVersion,
      submitForApproval,
    } = body

    const hasInstances = Array.isArray(instances) && instances.length > 0
    const hasSingle = Boolean(proposedStartTime && proposedEndTime && proposedDayOfWeek !== undefined)

    if (!sessionId || (!hasInstances && !hasSingle) || !effectiveFrom || !changeReason) {
      return NextResponse.json(
        { success: false, error: 'Missing mandatory revision parameters.' },
        { status: 400 }
      )
    }

    const result = await createScheduleRevision(
      {
        sessionId: parseInt(sessionId, 10),
        proposedStartTime,
        proposedEndTime,
        proposedDayOfWeek: proposedDayOfWeek !== undefined ? parseInt(proposedDayOfWeek, 10) : undefined,
        proposedCapacity: proposedCapacity ? parseInt(proposedCapacity, 10) : 1,
        roomNumber,
        instances,
        effectiveFrom,
        effectiveTo: effectiveTo || null,
        changeReason,
        expectedVersion: expectedVersion ? parseInt(expectedVersion, 10) : 1,
        submitForApproval: Boolean(submitForApproval),
      },
      staff
    )
    clearCmsMemoryCache()

    return NextResponse.json(
      {
        success: true,
        revisionId: result.revisionId,
        revisionNumber: result.revisionNumber,
        preview: result.preview,
        message: submitForApproval
          ? `Schedule revision #${result.revisionNumber} submitted for administrative approval.`
          : `Schedule revision #${result.revisionNumber} saved as draft.`,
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

    console.error('[API Recurring Schedule Post Error]: Failed to create schedule revision.')
    return NextResponse.json(
      { success: false, error: 'Failed to create schedule revision' },
      { status: 500 }
    )
  }
}
