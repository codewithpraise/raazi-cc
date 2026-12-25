import { NextResponse } from 'next/server'
import { DEFAULT_APPOINTMENT_CONTROLS, normalizeAppointmentControls } from '@/lib/appointments/controls-types'
import { getRuntimeBookingControl } from '@/lib/appointments/runtime-control'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const runtime = await getRuntimeBookingControl(true)
    const controls = normalizeAppointmentControls({
      ...DEFAULT_APPOINTMENT_CONTROLS,
      publicBookingState: runtime.status === 'paused' ? 'paused' : 'enabled',
      reason: runtime.reason || DEFAULT_APPOINTMENT_CONTROLS.reason,
      updatedAt: runtime.updatedAt,
      updatedBy: runtime.updatedBy,
    })
    return NextResponse.json(
      { success: true, controls, hiddenDepartments: [] },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch {
    return NextResponse.json(
      { success: true, controls: DEFAULT_APPOINTMENT_CONTROLS, hiddenDepartments: [] },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  }
}
