import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'
import { timeTo12h } from '@/lib/appointments/schedule-sync'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const staff = await getAuthenticatedStaff(request)
    if (!staff) {
      return NextResponse.json({ success: false, error: 'Unauthorized staff access' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const departmentFilter = searchParams.get('departmentId')
    const searchQuery = searchParams.get('search')?.trim().toLowerCase()

    let docSql = `
      SELECT 
        d.id,
        d.slug,
        dl.name,
        d.designation,
        d.pmdc,
        d.clinic_location_location_note as room_number,
        d.image_url,
        dept.id as department_id,
        COALESCE(depl.name, dept.slug) as department_name,
        EXISTS(
          SELECT 1 FROM clinic_sessions cs 
          WHERE cs.doctor_id = d.id 
            AND cs.is_active = true 
            AND cs.is_booking_enabled = false
        ) as is_hidden_for_booking
      FROM doctors d
      LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
      LEFT JOIN departments dept ON dept.id = d.department_id
      LEFT JOIN departments_locales depl ON depl._parent_id = dept.id AND depl._locale = 'en'
      WHERE d.is_active = true
    `
    const docParams: any[] = []

    if (departmentFilter && departmentFilter !== 'all') {
      docParams.push(parseInt(departmentFilter, 10))
      docSql += ` AND d.department_id = $${docParams.length}`
    }

    if (searchQuery) {
      docParams.push(`%${searchQuery}%`)
      docSql += ` AND (LOWER(dl.name) LIKE $${docParams.length} OR LOWER(COALESCE(d.pmdc, '')) LIKE $${docParams.length} OR LOWER(COALESCE(d.designation, '')) LIKE $${docParams.length})`
    }

    docSql += ` ORDER BY dl.name ASC`

    const docRes = await query(docSql, docParams)

    // Fetch all active sessions for these doctors
    const sessionRes = await query(`
      SELECT 
        cs.id as session_id,
        cs.doctor_id,
        cs.day_of_week,
        cs.start_time,
        cs.end_time,
        cs.room_number,
        cs.slot_duration_minutes,
        cs.capacity_per_slot,
        cs.booking_mode,
        COALESCE((
          SELECT COUNT(*)::int 
          FROM appointment_slots s 
          WHERE s.session_id = cs.id 
            AND s.slot_date >= CURRENT_DATE 
            AND s.status = 'available'
        ), 0) as available_slots_count
      FROM clinic_sessions cs
      WHERE cs.is_active = true
        AND cs.schedule_status = 'approved'
      ORDER BY cs.doctor_id ASC, cs.day_of_week ASC, cs.start_time ASC
    `)

    // Group sessions by doctor_id
    const sessionsByDoc = new Map<number, any[]>()
    for (const sess of sessionRes.rows) {
      const docId = sess.doctor_id
      if (!sessionsByDoc.has(docId)) {
        sessionsByDoc.set(docId, [])
      }
      sessionsByDoc.get(docId)!.push({
        id: sess.session_id,
        dayOfWeek: sess.day_of_week,
        startTime: sess.start_time,
        startTime12h: timeTo12h(sess.start_time),
        endTime: sess.end_time,
        endTime12h: timeTo12h(sess.end_time),
        roomNumber: sess.room_number,
        slotDurationMinutes: sess.slot_duration_minutes,
        capacityPerSlot: sess.capacity_per_slot,
        bookingMode: sess.booking_mode,
        availableSlotsCount: sess.available_slots_count,
      })
    }

    const doctors = docRes.rows.map((doc: any) => ({
      id: doc.id,
      name: doc.name || `Doctor #${doc.id}`,
      slug: doc.slug,
      designation: doc.designation || 'Specialist Consultant',
      pmdc: doc.pmdc || 'PM&DC Verified',
      roomNumber: doc.room_number || 'OPD Room',
      imageUrl: doc.image_url,
      departmentId: doc.department_id,
      departmentName: doc.department_name,
      isHiddenForBooking: doc.is_hidden_for_booking,
      sessions: sessionsByDoc.get(doc.id) || [],
    }))

    // Department listing for filters
    const deptRes = await query(`
      SELECT d.id, COALESCE(dl.name, d.slug) as name
      FROM departments d
      LEFT JOIN departments_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
      WHERE d.is_active = true
      ORDER BY dl.name ASC
    `)

    return NextResponse.json({
      success: true,
      count: doctors.length,
      doctors,
      departments: deptRes.rows,
    })
  } catch (err: any) {
    console.error('[API staff/consultants] Error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
