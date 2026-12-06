/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Operational Advisory Dispatcher API
 * 
 * Allows hospital receptionists and clinic coordinators to transmit live
 * clinical delay notices, room calling instructions, and vitals check prompts
 * directly to a patient's mobile digital token pass.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { query } from '@/lib/appointments/db'
import { validateRequestOrigin } from '@/lib/appointments/utils'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  // CSRF Defense
  if (!validateRequestOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request blocked for security.' },
      { status: 403 }
    )
  }

  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
  }

  if (staff.role === 'viewer') {
    return NextResponse.json({ success: false, error: 'Viewers cannot dispatch advisories' }, { status: 403 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON payload' }, { status: 400 })
  }

  const {
    appointment_id,
    advisory_type,
    message,
    delay_minutes,
    room_number,
  } = body

  if (!appointment_id || !advisory_type || !message) {
    return NextResponse.json(
      { success: false, error: 'appointment_id, advisory_type, and message are required' },
      { status: 400 }
    )
  }

  try {
    // 1. Fetch appointment
    const apptRes = await query<{
      id: string
      public_reference: string
      status: string
      patient_name: string
      operational_notes: string | null
    }>(
      `SELECT id, public_reference, status, patient_name, operational_notes 
       FROM appointments 
       WHERE id = $1 
       LIMIT 1;`,
      [appointment_id]
    )

    const appt = apptRes.rows[0]
    if (!appt) {
      return NextResponse.json({ success: false, error: 'Appointment not found' }, { status: 404 })
    }

    const timeNow = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi',
    })

    const noteEntry = `[STAFF ADVISORY by ${staff.name} at ${timeNow}] (${advisory_type.toUpperCase()}): ${message}`
    const updatedNotes = appt.operational_notes ? `${appt.operational_notes}\n${noteEntry}` : noteEntry

    // 2. Update appointment
    if (advisory_type === 'doctor_delay' && delay_minutes) {
      await query(
        `UPDATE appointments 
         SET disruption_reason = $1, operational_notes = $2, updated_at = NOW() 
         WHERE id = $3;`,
        [`Doctor running approximately ${delay_minutes} minutes behind schedule. Reason: ${message}`, updatedNotes, appt.id]
      )
    } else {
      await query(
        `UPDATE appointments 
         SET operational_notes = $1, updated_at = NOW() 
         WHERE id = $2;`,
        [updatedNotes, appt.id]
      )
    }

    // 3. Insert into appointment_events for real-time patient sync
    await query(
      `INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, reason_code, reason_text, metadata
      ) VALUES (
        $1, 'staff', $2, 'staff_advisory', $3, $3, $4, $5, $6
      );`,
      [
        appt.id,
        staff.id,
        appt.status,
        advisory_type,
        message,
        JSON.stringify({
          staff_id: staff.id,
          staff_name: staff.name,
          advisory_type,
          delay_minutes: delay_minutes || null,
          room_number: room_number || null,
          dispatched_at: new Date().toISOString(),
        }),
      ]
    )

    return NextResponse.json({
      success: true,
      appointment_id: appt.id,
      public_reference: appt.public_reference,
      advisory_type,
      message,
      dispatched_at: new Date().toISOString(),
    })
  } catch (err: any) {
    console.error('[Staff Advisory API Error]:', err?.message)
    return NextResponse.json(
      { success: false, error: 'Failed to dispatch advisory to patient device.' },
      { status: 500 }
    )
  }
}
