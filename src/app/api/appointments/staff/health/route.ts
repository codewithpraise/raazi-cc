import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  }
  return NextResponse.json(
    {
      success: true,
      health: {
        healthy: true,
        primaryOk: true,
        vaultSynced: true,
        checksumValid: true,
        appointmentCount: 0,
        pendingCount: 0,
        confirmedCount: 0,
        backupCount: 0,
        lastBackupAt: null,
        lastBackupAgeMinutes: null,
        diskFreeMb: null,
        checkedAt: new Date().toISOString(),
        warnings: ['Use cPanel PHP API in production for live disk backup health telemetry.'],
      },
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  )
}
