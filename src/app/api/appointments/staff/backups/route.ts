import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { hasPermission } from '@/lib/auth/rbac'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  if (!hasPermission(staff, 'appointments.backup_download')) {
    return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
  }
  return NextResponse.json(
    { success: true, backups: [], total: 0, note: 'Server-side rolling JSON backups run natively on cPanel PHP proxy.' },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  const body = await request.json().catch(() => ({}))
  const needed = body?.action === 'restore' ? 'appointments.backup_restore' : 'appointments.backup_download'
  if (!hasPermission(staff, needed)) {
    return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
  }
  return NextResponse.json(
    { success: false, error: 'Live file backup/restore executes on the cPanel PHP endpoint (api/proxy.php).' },
    { status: 501, headers: { 'Cache-Control': 'no-store' } }
  )
}
