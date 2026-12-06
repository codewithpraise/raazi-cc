import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  if (!staff) {
    return NextResponse.json({ success: false, authenticated: false, staff: null }, { status: 401 })
  }
  return NextResponse.json({ success: true, authenticated: true, staff }, { status: 200 })
}

export async function POST(request: NextRequest) {
  // Logout endpoint clearing the staff cookie
  const response = NextResponse.json({ success: true, authenticated: false, staff: null })
  response.cookies.delete('raazi-staff-token')
  return response
}
