/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Operational Roster API Endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { getDailyClinicRoster, getPendingAppointmentsCount, getPakistanToday } from '@/lib/appointments/booking-service'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const dateParam = searchParams.get('date')
  const doctorId = searchParams.get('doctorId') ? parseInt(searchParams.get('doctorId')!, 10) : undefined
  const pendingOnly = searchParams.get('pendingOnly') === 'true'
  const search = searchParams.get('search') || undefined

  // Strict Pakistan Standard Date for daily clinical roster
  const todayPkt = getPakistanToday()
  const date = dateParam || (pendingOnly ? 'all' : todayPkt)

  try {
    const [roster, pendingTotal, upcomingPending, dayRoster] = await Promise.all([
      getDailyClinicRoster({ date, doctorId, pendingOnly, search }),
      getPendingAppointmentsCount(),
      getDailyClinicRoster({ pendingOnly: true }),
      getDailyClinicRoster({ date, doctorId }),
    ])

    const dayStats = {
      total: dayRoster.length,
      checkedIn: dayRoster.filter(a => a.status === 'checked_in').length,
      confirmed: dayRoster.filter(a => a.status === 'confirmed').length,
      pending: dayRoster.filter(a => a.status === 'pending_confirmation').length,
      needsReschedule: dayRoster.filter(a => a.status === 'needs_rescheduling').length,
      declined: dayRoster.filter(a => a.status === 'rejected').length,
      noShow: dayRoster.filter(a => a.status === 'no_show').length,
      completed: dayRoster.filter(a => a.status === 'completed').length,
    }

    return NextResponse.json(
      { success: true, date, count: roster.length, pendingTotal, roster, upcomingPending, dayStats },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (err: any) {
    console.error('[Staff Roster Error]: Failed to fetch clinic roster.', err?.message)
    return NextResponse.json({ success: false, error: 'Failed to fetch clinic roster' }, { status: 500 })
  }
}
