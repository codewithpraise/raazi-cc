/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Runtime Booking Pause Control API
 * 
 * Allows authorized hospital administrators and clinical supervisors to inspect
 * and instantly pause/resume public booking without waiting for cloud redeployments.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { validateRequestOrigin } from '@/lib/appointments/utils'
import {
  getRuntimeBookingControl,
  setRuntimeBookingControl,
  isPublicBookingGloballyAllowed,
  type RuntimeBookingState,
} from '@/lib/appointments/runtime-control'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const staff = await getAuthenticatedStaff(request)
    if (!staff) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const permission = await isPublicBookingGloballyAllowed()
    const runtime = await getRuntimeBookingControl(true)

    return NextResponse.json(
      {
        success: true,
        permission,
        runtime,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
        },
      }
    )
  } catch {
    console.error('[Staff Runtime Control Error]: Failed to retrieve runtime control status.')
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve runtime control status.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // CSRF defense
    if (!validateRequestOrigin(request)) {
      return NextResponse.json(
        { success: false, error: 'Cross-origin mutation request blocked for security.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const staff = await getAuthenticatedStaff(request)
    if (!staff) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    // Role check: Only super_admin or appointment_manager can toggle runtime pause switch
    const allowedRoles = ['super_admin', 'appointment_manager']
    if (!allowedRoles.includes(staff.role)) {
      return NextResponse.json(
        { success: false, error: 'Insufficient privileges. Requires super_admin or appointment_manager.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    let body: any
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request payload' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const { state, reason } = body

    if (state !== 'enabled' && state !== 'paused') {
      return NextResponse.json(
        { success: false, error: "Invalid state. Must be 'enabled' or 'paused'." },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'A meaningful reason (minimum 5 characters) is required for clinical audit compliance.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    const updated = await setRuntimeBookingControl(state as RuntimeBookingState, staff.email || staff.id.toString(), reason.trim())
    const permission = await isPublicBookingGloballyAllowed()

    console.log(
      `[Clinical Audit] Runtime booking switch toggled to '${state}' by ${staff.email} (${staff.role}). Reason: ${reason}`
    )

    return NextResponse.json(
      {
        success: true,
        message: `Runtime booking switch successfully updated to '${state}'.`,
        runtime: updated,
        permission,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
        },
      }
    )
  } catch {
    console.error('[Staff Runtime Control Error]: Failed to update runtime control state.')
    return NextResponse.json(
      { success: false, error: 'Failed to update runtime control state.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
