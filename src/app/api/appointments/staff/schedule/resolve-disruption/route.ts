/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Disrupted Appointment Reception Resolution API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { rescheduleBooking, cancelBooking, AppointmentError } from '@/lib/appointments/booking-service'
import { query } from '@/lib/appointments/db'
import { validateRequestOrigin } from '@/lib/appointments/utils'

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

  try {
    const body = await request.json()
    const { appointmentId, resolutionAction, newSlotId, notes } = body

    if (!appointmentId || !resolutionAction) {
      return NextResponse.json(
        { success: false, error: 'appointmentId and resolutionAction are required' },
        { status: 400 }
      )
    }

    if (resolutionAction === 'reschedule') {
      if (!newSlotId) {
        return NextResponse.json(
          { success: false, error: 'newSlotId is required to reschedule appointment' },
          { status: 400 }
        )
      }

      const result = await rescheduleBooking(
        appointmentId,
        newSlotId,
        { type: 'staff', staffUser: staff },
        notes || 'Rescheduled following clinic schedule disruption'
      )

      // Update follow-up status on original disrupted appointment
      await query(
        `
        UPDATE appointments 
        SET followup_status = 'resolved', followup_notes = $1, updated_at = NOW() 
        WHERE id = $2;
        `,
        [notes || 'Patient agreed to rescheduled slot via telephone', appointmentId]
      )

      return NextResponse.json({
        success: true,
        action: 'rescheduled',
        newReference: result.rescheduled.public_reference,
        message: 'Appointment successfully rescheduled and resolved.',
      })
    } else if (resolutionAction === 'cancel') {
      await cancelBooking(
        appointmentId,
        { type: 'staff', staffUser: staff },
        notes || 'Cancelled by patient agreement due to clinic disruption'
      )

      await query(
        `
        UPDATE appointments 
        SET followup_status = 'resolved', followup_notes = $1, updated_at = NOW() 
        WHERE id = $2;
        `,
        [notes || 'Patient requested cancellation upon schedule disruption notice', appointmentId]
      )

      return NextResponse.json({
        success: true,
        action: 'cancelled',
        message: 'Appointment cancelled and follow-up closed.',
      })
    } else if (resolutionAction === 'phone_contacted') {
      await query(
        `
        UPDATE appointments 
        SET 
          followup_status = 'contacted',
          followup_notes = COALESCE(followup_notes || ' | ', '') || $1,
          updated_at = NOW()
        WHERE id = $2;
        `,
        [notes || 'Telephone callback completed. Patient considering alternative dates.', appointmentId]
      )

      return NextResponse.json({
        success: true,
        action: 'phone_contacted',
        message: 'Patient callback recorded.',
      })
    } else {
      return NextResponse.json(
        { success: false, error: `Unsupported resolution action: ${resolutionAction}` },
        { status: 400 }
      )
    }
  } catch (error: any) {
    if (error instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, code: error.code, error: error.message },
        { status: error.statusCode }
      )
    }

    console.error('[API Resolve Disruption Error]: Failed to resolve disruption.')
    return NextResponse.json(
      { success: false, error: 'Failed to resolve disruption' },
      { status: 500 }
    )
  }
}
