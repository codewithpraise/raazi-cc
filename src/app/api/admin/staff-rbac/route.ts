import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { DEFAULT_ROLE_DEFINITIONS, DEFAULT_ROLE_PERMISSIONS, getEffectivePermissions, hasPermission } from '@/lib/auth/rbac'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  const canManageUsers = hasPermission(staff, 'staff.manage_users') || hasPermission(staff, 'staff.manage_permissions')
  return NextResponse.json(
    {
      success: true,
      currentStaff: {
        ...staff,
        permissions: getEffectivePermissions(staff),
      },
      canManageUsers,
      canManagePermissions: hasPermission(staff, 'staff.manage_permissions'),
      canResetPasswords: hasPermission(staff, 'staff.reset_passwords'),
      canViewAudit: hasPermission(staff, 'security.view_audit'),
      accounts: canManageUsers ? [
        {
          id: staff.id,
          username: staff.email.split('@')[0] || staff.role,
          email: staff.email,
          name: staff.name,
          role: staff.role,
          isActive: true,
          tokenVersion: 1,
          customPermissions: { grant: [], revoke: [] },
          effectivePermissions: getEffectivePermissions(staff),
          lastLoginAt: new Date().toISOString(),
        },
      ] : [],
      roles: DEFAULT_ROLE_DEFINITIONS,
      roleMatrix: DEFAULT_ROLE_PERMISSIONS,
      auditLog: [],
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  return NextResponse.json(
    { success: false, error: 'Live RBAC user/password storage runs natively on cPanel PHP proxy (api/proxy.php).' },
    { status: 501, headers: { 'Cache-Control': 'no-store' } }
  )
}
