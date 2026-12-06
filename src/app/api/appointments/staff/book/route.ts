/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Reception Booking (Phone / Walk-in)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { createBookingRequest, AppointmentError } from '@/lib/appointments/booking-service'
import { broadcastAppointmentEvent } from '@/lib/appointments/event-bus'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
  }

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
    slot_id,
    patient_name,
    patient_phone,
    patient_email,
    preferred_locale,
    preferred_channel,
    is_minor,
    guardian_name,
    booking_source, // 'reception_phone' or 'reception_walkin'
  } = body

  try {
    const idempotencyKey = `staff:${staff.id}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`

    const result = await createBookingRequest(
      {
        slot_id,
        patient_name,
        patient_phone,
        patient_email,
        preferred_locale: preferred_locale || 'en',
        preferred_channel: preferred_channel || 'sms',
        is_minor: Boolean(is_minor),
        guardian_name,
        booking_source:
          booking_source === 'reception_walkin' ? 'reception_walkin' : 'reception_phone',
        idempotency_key: idempotencyKey,
        consent_given: true,
      },
      request.headers.get('x-forwarded-for') || '127.0.0.1'
    )

    try {
      broadcastAppointmentEvent({
        type: 'APPOINTMENT_CREATED',
        publicReference: result?.public_reference,
        patientName: patient_name,
        source: 'reception_desk',
      })
    } catch {}

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, code: error.code, error: error.message, details: error.details },
        { status: error.statusCode }
      )
    }

    console.error('[Staff Book Error]: Booking operation failed.')
    return NextResponse.json(
      { success: false, error: 'Failed to create reception booking' },
      { status: 500 }
    )
  }
}
