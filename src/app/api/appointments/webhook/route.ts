/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Appointment Webhook Ingestion & Dispatch API
 * 
 * Ingests external webhook payloads (e.g. HMIS, LIS, IVR telephone call desk)
 * and dispatches real-time broadcast events to all active reception dashboards.
 */

import { NextRequest, NextResponse } from 'next/server'
import { broadcastAppointmentEvent, AppointmentEventType } from '@/lib/appointments/event-bus'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const webhookSecret = process.env.APPOINTMENTS_WEBHOOK_SECRET
    const authHeader = request.headers.get('x-webhook-secret') || request.headers.get('authorization')
    const staff = await getAuthenticatedStaff(request)

    // Verify secret or staff token if configured
    if (webhookSecret && authHeader !== webhookSecret && !staff) {
      return NextResponse.json({ success: false, error: 'Unauthorized webhook call' }, { status: 401 })
    }

    let body: any
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON payload' }, { status: 400 })
    }

    const {
      event,
      publicReference,
      patientName,
      doctorName,
      departmentName,
      appointmentDate,
      status,
      metadata,
    } = body

    const validTypes: AppointmentEventType[] = [
      'APPOINTMENT_CREATED',
      'APPOINTMENT_UPDATED',
      'APPOINTMENT_CANCELLED',
      'APPOINTMENT_CALLED',
      'ROSTER_INVALIDATED',
    ]

    const eventType: AppointmentEventType = validTypes.includes(event) ? event : 'APPOINTMENT_UPDATED'

    const dispatched = broadcastAppointmentEvent({
      type: eventType,
      publicReference: publicReference || undefined,
      patientName: patientName || undefined,
      doctorName: doctorName || undefined,
      departmentName: departmentName || undefined,
      appointmentDate: appointmentDate || undefined,
      status: status || undefined,
      source: 'webhook',
      metadata: metadata || {},
    })

    return NextResponse.json({
      success: true,
      message: 'Webhook event processed and broadcasted to staff dashboard.',
      event: dispatched,
    })
  } catch (error: any) {
    console.error('[API Appointment Webhook Error]:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
