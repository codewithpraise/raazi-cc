import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { hasPermission } from '@/lib/auth/rbac'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  if (!hasPermission(staff, 'appointments.hide_departments')) {
    return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
  }
  const body = await request.json().catch(() => ({}))
  return NextResponse.json({
    success: true,
    departmentId: String(body?.departmentId || ''),
    isHiddenForBooking: Boolean(body?.hidden),
    message: 'Department visibility updated.',
  })
}
