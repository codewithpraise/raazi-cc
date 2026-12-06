import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import { materializeSlotsForSession } from '@/lib/appointments/schedule-service'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    if (!validateRequestOrigin(request)) {
      return NextResponse.json({ success: false, error: 'Origin verification failed' }, { status: 403 })
    }

    const staff = await getAuthenticatedStaff(request)
    if (!staff) {
      return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
    }

    const body = await request.json()
    const sessionId = parseInt(body.sessionId, 10)
    const slotDurationMinutes = parseInt(body.slotDurationMinutes, 10)

    if (!sessionId || isNaN(sessionId)) {
      return NextResponse.json({ success: false, error: 'Invalid session ID provided.' }, { status: 400 })
    }

    if (!slotDurationMinutes || isNaN(slotDurationMinutes) || slotDurationMinutes < 5 || slotDurationMinutes > 180) {
      return NextResponse.json(
        { success: false, error: 'Slot duration must be between 5 and 180 minutes.' },
        { status: 400 }
      )
    }

    // 1. Update clinic_sessions with new slot duration
    const updateRes = await query(
      `UPDATE clinic_sessions 
       SET slot_duration_minutes = $1, 
           updated_at = NOW() 
       WHERE id = $2 
       RETURNING *`,
      [slotDurationMinutes, sessionId]
    )

    if (updateRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Clinic session not found.' }, { status: 404 })
    }

    const updatedSession = updateRes.rows[0]

    // 2. Remove future UNBOOKED available slots for this session (preserving any already-booked appointments)
    await query(
      `DELETE FROM appointment_slots 
       WHERE session_id = $1 
         AND slot_date >= CURRENT_DATE 
         AND booked_count = 0 
         AND status = 'available'`,
      [sessionId]
    )

    // 3. Re-materialize slots for this session using the new duration
    let slotsGenerated = 0
    try {
      slotsGenerated = await materializeSlotsForSession(updatedSession)
    } catch (matErr: any) {
      console.error('[UpdateSlotDuration] Materialize error:', matErr)
    }

    return NextResponse.json({
      success: true,
      sessionId,
      slotDurationMinutes,
      slotsGenerated,
      dayOfWeek: updatedSession.day_of_week,
      doctorName: updatedSession.doctor_name_snapshot,
      message: `Slot duration updated to ${slotDurationMinutes} mins. Generated ${slotsGenerated} new slots.`,
    })
  } catch (err: any) {
    console.error('[API update-slot-duration] Error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

