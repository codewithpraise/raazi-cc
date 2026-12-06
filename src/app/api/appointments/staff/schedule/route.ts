/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Staff Schedule Discovery API Endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { getClinicSessions } from '@/lib/appointments/schedule-service'
import { query } from '@/lib/appointments/db'
import { maskPhoneNumber } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff(request)
  const isAuth = Boolean(staff)

  const rateLimitKey = staff ? `staff_sched_get:${staff.id}` : `public_sched_get:${request.headers.get('x-forwarded-for') || 'anon'}`
  const rateLimit = await checkRateLimit(rateLimitKey, 60, 60)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
    )
  }

  try {
    const { searchParams } = new URL(request.url)
    const departmentId = searchParams.get('departmentId')
      ? parseInt(searchParams.get('departmentId')!, 10)
      : undefined
    const doctorId = searchParams.get('doctorId')
      ? parseInt(searchParams.get('doctorId')!, 10)
      : undefined
    const includeSuperseded = searchParams.get('includeSuperseded') === 'true'

    const sessions = await getClinicSessions({
      departmentId,
      doctorId,
      includeSuperseded,
      includeUnapproved: true, // Staff and management can view pending and draft revisions
    })

    // Also fetch recent date exceptions
    const exceptionsRes = await query(
      `
      SELECT 
        se.*,
        cs.doctor_name_snapshot,
        cs.department_name_snapshot
      FROM session_exceptions se
      JOIN clinic_sessions cs ON se.session_id = cs.id
      WHERE se.exception_date >= CURRENT_DATE - interval '7 days'
      ORDER BY se.exception_date ASC;
      `
    )

    // Fetch disrupted appointments needing staff resolution (Protected: only when authenticated)
    let sanitizedDisruptedAppts: any[] = []
    if (staff) {
      const disruptedApptsRes = await query(
        `
        SELECT 
          a.id,
          a.public_reference,
          a.patient_name,
          a.patient_phone_e164,
          a.appointment_date,
          a.start_time,
          a.status,
          a.disruption_reason,
          a.followup_status,
          a.followup_due_at,
          a.doctor_name_snapshot,
          a.department_name_snapshot
        FROM appointments a
        WHERE a.status = 'needs_rescheduling' OR a.followup_status = 'callback_pending'
        ORDER BY a.appointment_date ASC, a.start_time ASC;
        `
      )

      sanitizedDisruptedAppts = disruptedApptsRes.rows.map((a: any) => ({
        ...a,
        patient_phone_e164: staff.role === 'viewer' ? maskPhoneNumber(a.patient_phone_e164) : a.patient_phone_e164,
        masked_phone: maskPhoneNumber(a.patient_phone_e164),
      }))
    }

    return NextResponse.json(
      {
        success: true,
        authenticated: isAuth,
        staff: staff ? { id: staff.id, name: staff.name, role: staff.role } : null,
        sessions,
        exceptions: exceptionsRes.rows,
        disruptedAppointments: sanitizedDisruptedAppts,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    )
  } catch {
    console.error('[API Staff Schedule GET Error]: Failed to retrieve staff schedule.')
    return NextResponse.json(
      { success: false, error: 'Unable to retrieve staff schedule' },
      { status: 500 }
    )
  }
}
