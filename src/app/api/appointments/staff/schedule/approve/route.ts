import { query } from '@/lib/appointments/db'
import { syncClinicSessionsToDoctorOpdSchedule } from '@/lib/appointments/schedule-sync'
/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Schedule Revision Administrative Approval API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { approveScheduleRevision } from '@/lib/appointments/schedule-service'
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

  // Strict role check: Only super_admin or appointment_manager can approve revisions
  if (staff.role !== 'super_admin' && staff.role !== 'appointment_manager') {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: Only Super Administrators and Appointment Managers can approve revisions.' },
      { status: 403 }
    )
  }

  try {
    const body = await request.json()
    const { revisionId, notes } = body

    if (!revisionId) {
      return NextResponse.json(
        { success: false, error: 'revisionId is required' },
        { status: 400 }
      )
    }

    const revIdNum = parseInt(revisionId, 10)
    const sessionRes = await query('SELECT doctor_id FROM clinic_sessions WHERE id = $1', [revIdNum])
    const doctorId = sessionRes.rows[0]?.doctor_id

    const result = await approveScheduleRevision(revIdNum, staff, notes)
    clearCmsMemoryCache()
    if (doctorId) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(doctorId)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }

    return NextResponse.json(
      {
        success: true,
        affectedAppointmentsCount: result.affectedAppointmentsCount,
        slotsGenerated: result.slotsGenerated,
        message: `Schedule revision approved. Generated ${result.slotsGenerated} slot(s). ${result.affectedAppointmentsCount} appointment(s) transitioned to 'needs_rescheduling'.`,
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

    console.error('[API Schedule Approval Error]: Failed to approve schedule revision.')
    return NextResponse.json(
      { success: false, error: 'Failed to approve schedule revision' },
      { status: 500 }
    )
  }
}
