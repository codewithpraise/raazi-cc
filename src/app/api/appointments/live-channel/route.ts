/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Patient Live Channel & Advisory Sync API Endpoint
 * 
 * Provides polling / real-time synchronization of doctor delays, room calling alerts,
 * and hospital advisories for the digital OPD token pass.
 */

import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'
import { hashManagementToken } from '@/lib/appointments/utils'
import { formatOpdToken } from '@/lib/appointments/booking-service'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const ref = searchParams.get('ref')
  const token = searchParams.get('token')

  if (!ref) {
    return NextResponse.json({ success: false, error: 'Reference code is required' }, { status: 400 })
  }

  try {
    // 1. Fetch appointment details
    const apptRes = await query<{
      id: string
      public_reference: string
      status: string
      doctor_name_snapshot: string
      department_name_snapshot: string
      facility_name_snapshot: string
      appointment_date: string
      start_time: string
      end_time: string
      patient_name: string
      is_minor: boolean
      guardian_name: string | null
      disruption_reason: string | null
      cancellation_reason: string | null
      operational_notes: string | null
      management_token_hash: string
      created_at: string
      room_number?: string
    }>(
      `
      SELECT 
        a.id,
        a.public_reference,
        a.status,
        a.doctor_name_snapshot,
        a.department_name_snapshot,
        a.facility_name_snapshot,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.start_time,
        a.end_time,
        a.patient_name,
        a.is_minor,
        a.guardian_name,
        a.disruption_reason,
        a.cancellation_reason,
        a.operational_notes,
        a.management_token_hash,
        a.created_at,
        COALESCE(cs.room_number, 'OPD Consultation Room') as room_number
      FROM appointments a
      LEFT JOIN clinic_sessions cs ON a.session_id = cs.id
      WHERE a.public_reference = $1
      LIMIT 1;
      `,
      [ref.trim().toUpperCase()]
    )

    const appt = apptRes.rows[0]
    if (!appt) {
      return NextResponse.json({ success: false, error: 'Appointment not found' }, { status: 404 })
    }

    // 2. Fetch live channel event stream (advisories, delays, patient signals)
    const eventsRes = await query<{
      id: string
      action: string
      actor_type: string
      actor_id: string
      reason_code: string | null
      reason_text: string | null
      metadata: any
      created_at: string
    }>(
      `
      SELECT id, action, actor_type, actor_id, reason_code, reason_text, metadata, created_at
      FROM appointment_events
      WHERE appointment_id = $1 AND action IN ('staff_advisory', 'patient_signal', 'delay_alert', 'confirmed', 'checked_in')
      ORDER BY created_at ASC;
      `,
      [appt.id]
    )

    // Parse latest advisories
    const advisories = eventsRes.rows.map((ev) => ({
      id: ev.id,
      action: ev.action,
      sender: ev.actor_type === 'staff' ? 'Hospital Reception' : 'You (Patient)',
      type: ev.reason_code,
      message: ev.reason_text,
      timestamp: ev.created_at,
      metadata: typeof ev.metadata === 'string' ? JSON.parse(ev.metadata) : ev.metadata,
    }))

    const tokenNumber = formatOpdToken(appt.department_name_snapshot, appt.public_reference)
    const endTimeMs = new Date(appt.end_time).getTime()
    const isPast = endTimeMs > 0 && endTimeMs < Date.now() - 30 * 60 * 1000
    const effectiveStatus =
      isPast && (appt.status === 'confirmed' || appt.status === 'checked_in')
        ? 'completed'
        : appt.status

    return NextResponse.json(
      {
        success: true,
        reference: appt.public_reference,
        tokenNumber,
        status: effectiveStatus,
        isExpired: isPast || effectiveStatus === 'completed',
        doctorName: appt.doctor_name_snapshot,
        departmentName: appt.department_name_snapshot,
        roomNumber: appt.room_number,
        appointmentDate: appt.appointment_date,
        startTime: appt.start_time,
        endTime: appt.end_time,
        disruptionReason: appt.disruption_reason,
        cancellationReason: appt.cancellation_reason,
        operationalNotes: appt.operational_notes,
        advisories,
        lastSyncedAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (err: any) {
    console.error('[Live Channel API Error]:', err?.message)
    return NextResponse.json(
      { success: false, error: 'Failed to synchronize live channel.' },
      { status: 500 }
    )
  }
}
