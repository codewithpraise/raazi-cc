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
    const hide = Boolean(body.hidden)
    const isBookingEnabled = !hide
    const departmentIdRaw = body.departmentId

    let updateRes
    let scope: 'department' | 'all' = 'all'
    let targetDeptId: number | null = null

    if (departmentIdRaw !== undefined && departmentIdRaw !== null && departmentIdRaw !== 'all') {
      targetDeptId = parseInt(String(departmentIdRaw), 10)
      if (isNaN(targetDeptId)) {
        return NextResponse.json({ success: false, error: 'Invalid department ID' }, { status: 400 })
      }
      scope = 'department'

      updateRes = await query(
        `UPDATE clinic_sessions 
         SET is_booking_enabled = $1, 
             updated_at = NOW() 
         WHERE department_id = $2 
           AND is_active = true 
         RETURNING id`,
        [isBookingEnabled, targetDeptId]
      )
    } else {
      // Global hospital-wide
      updateRes = await query(
        `UPDATE clinic_sessions 
         SET is_booking_enabled = $1, 
             updated_at = NOW() 
         WHERE is_active = true 
         RETURNING id`,
        [isBookingEnabled]
      )
    }

    return NextResponse.json({
      success: true,
      scope,
      departmentId: targetDeptId,
      isHiddenForBooking: hide,
      affectedSessions: updateRes.rowCount,
      message: hide
        ? scope === 'department'
          ? `All consultants in department hidden from public booking.`
          : `All consultants hospital-wide hidden from public online booking.`
        : scope === 'department'
        ? `All consultants in department enabled for public online booking.`
        : `All consultants hospital-wide enabled for public online booking.`,
    })
  } catch (err: any) {
    console.error('[API batch-visibility] Error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

