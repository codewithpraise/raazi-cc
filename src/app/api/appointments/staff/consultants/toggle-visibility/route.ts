import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { validateRequestOrigin } from '@/lib/appointments/utils'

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
    const doctorId = parseInt(body.doctorId, 10)
    const hide = Boolean(body.hidden)

    if (!doctorId || isNaN(doctorId)) {
      return NextResponse.json({ success: false, error: 'Invalid doctor ID provided.' }, { status: 400 })
    }

    const isBookingEnabled = !hide

    // Update all active sessions for this doctor
    const updateRes = await query(
      `UPDATE clinic_sessions 
       SET is_booking_enabled = $1, 
           updated_at = NOW() 
       WHERE doctor_id = $2 
         AND is_active = true 
       RETURNING id`,
      [isBookingEnabled, doctorId]
    )

    return NextResponse.json({
      success: true,
      doctorId,
      isHiddenForBooking: hide,
      affectedSessions: updateRes.rowCount,
      message: hide
        ? 'Consultant hidden from public online booking. Patient inquiries are routed to reception.'
        : 'Consultant is now visible for public online booking.',
    })
  } catch (err: any) {
    console.error('[API toggle-visibility] Error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
