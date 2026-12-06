/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Operational Action Handler (Check-in, No-show, Confirm, Cancel)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import {
  checkInPatient,
  recordNoShow,
  confirmBooking,
  declineBooking,
  cancelBooking,
  completeAppointment,
  reportDoctorDelay,
  recordConsultationOverrun,
  doctorEmergencyDeparture,
  resumeNormalSchedule,
  AppointmentError,
} from '@/lib/appointments/booking-service'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'
import { broadcastAppointmentEvent } from '@/lib/appointments/event-bus'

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

  // Rate limiting per staff member
  const rateLimit = await checkRateLimit(`staff_act:${staff.id}`, 60, 60)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Operational rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
    )
  }

  // Viewers cannot execute operational mutations
  if (staff.role === 'viewer') {
    return NextResponse.json(
      { success: false, error: 'Compliance viewers have read-only access' },
      { status: 403 }
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON request' }, { status: 400 })
  }

  const {
    action,
    appointment_id,
    session_id,
    delay_minutes,
    overrun_minutes,
    reason,
    notes,
  } = body

  if (!action) {
    return NextResponse.json(
      { success: false, error: 'action is required' },
      { status: 400 }
    )
  }

  try {
    let result

    switch (action) {
      case 'check_in':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await checkInPatient(appointment_id, staff)
        break

      case 'no_show':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await recordNoShow(appointment_id, staff, reason)
        break

      case 'confirm':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await confirmBooking(appointment_id, staff, notes)
        break

      case 'decline':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await declineBooking(
          appointment_id,
          staff,
          reason || 'Declined by hospital reception',
          notes
        )
        break

      case 'cancel':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await cancelBooking(
          appointment_id,
          { type: 'staff', staffUser: staff },
          reason || 'Cancelled by hospital staff'
        )
        break

      case 'complete':
        if (!appointment_id) throw new AppointmentError('appointment_id is required', 'MISSING_PARAM', 400)
        result = await completeAppointment(appointment_id, staff, notes)
        break

      case 'report_doctor_delay': {
        const targetSessionId = Number(session_id)
        if (!targetSessionId) {
          throw new AppointmentError('session_id is required for report_doctor_delay', 'MISSING_SESSION_ID', 400)
        }
        result = await reportDoctorDelay(targetSessionId, Number(delay_minutes) || 15, reason, staff)
        return NextResponse.json({
          success: true,
          message: `Doctor delay of ${result.delay_minutes} minutes recorded successfully.`,
          session: result,
        })
      }

      case 'record_consultation_overrun': {
        const targetSessionId = Number(session_id)
        if (!targetSessionId) {
          throw new AppointmentError('session_id is required for record_consultation_overrun', 'MISSING_SESSION_ID', 400)
        }
        result = await recordConsultationOverrun(targetSessionId, Number(overrun_minutes) || 15, reason, staff)
        return NextResponse.json({
          success: true,
          message: `Consultation overrun recorded (+${overrun_minutes || 15}m). Clinic delay updated to ${result.delay_minutes}m.`,
          session: result,
        })
      }

      case 'doctor_emergency_departure': {
        const targetSessionId = Number(session_id)
        if (!targetSessionId) {
          throw new AppointmentError('session_id is required for doctor_emergency_departure', 'MISSING_SESSION_ID', 400)
        }
        result = await doctorEmergencyDeparture(targetSessionId, reason, staff)
        return NextResponse.json({
          success: true,
          message: `Doctor emergency departure logged. ${result.affectedCount} patient appointment(s) transitioned to 'needs_rescheduling' with high priority.`,
          session: result.session,
          affected_count: result.affectedCount,
          affected_appointments: result.affectedAppointments,
        })
      }

      case 'resume_normal_schedule': {
        const targetSessionId = Number(session_id)
        if (!targetSessionId) {
          throw new AppointmentError('session_id is required for resume_normal_schedule', 'MISSING_SESSION_ID', 400)
        }
        result = await resumeNormalSchedule(targetSessionId, staff)
        return NextResponse.json({
          success: true,
          message: `Normal clinic schedule resumed. Delay reset to 0.`,
          session: result,
        })
      }

      default:
        return NextResponse.json(
          { success: false, error: `Unsupported staff action: '${action}'` },
          { status: 400 }
        )
    }

    try {
      broadcastAppointmentEvent({
        type: 'APPOINTMENT_UPDATED',
        publicReference: result?.public_reference || String(appointment_id || ''),
        status: result?.status,
        source: 'reception_desk',
        metadata: { action, staffId: staff.id },
      })
    } catch {}

    return NextResponse.json(
      {
        success: true,
        message: `Action '${action}' completed successfully.`,
        appointment: {
          id: result.id,
          status: result.status,
          updated_at: result.updated_at,
        },
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('[Staff Action Error]:', error)
    if (error instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, code: error.code, error: error.message },
        { status: error.statusCode }
      )
    }

    return NextResponse.json(
      { success: false, error: error?.message || 'An unexpected error occurred while executing staff action' },
      { status: 500 }
    )
  }
}
