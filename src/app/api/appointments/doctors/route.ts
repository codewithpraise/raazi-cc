import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const departmentSlug = searchParams.get('departmentSlug')?.toLowerCase()
    const includeHidden = searchParams.get('includeHidden') === 'true'

    let sql = `
      SELECT 
        d.id, 
        d.slug, 
        dl.name, 
        d.designation,
        d.pmdc,
        d.image_url,
        dept.id as department_id, 
        dept.slug as department_slug,
        (SELECT name FROM departments_locales WHERE _parent_id = dept.id AND _locale = 'en' LIMIT 1) as department_name,
        COALESCE((
          SELECT count(*)::int 
          FROM appointment_slots s 
          JOIN clinic_sessions cs ON s.session_id = cs.id 
          WHERE cs.doctor_id = d.id 
            AND cs.is_booking_enabled = true
            AND s.status = 'available' 
            AND s.start_time > (NOW() + interval '2 hours')
        ), 0) as active_slots,
        EXISTS(
          SELECT 1 FROM clinic_sessions cs 
          WHERE cs.doctor_id = d.id 
            AND cs.is_active = true 
            AND cs.is_booking_enabled = false
        ) as is_hidden_for_booking,
        EXISTS(
          SELECT 1 FROM clinic_sessions cs 
          WHERE cs.doctor_id = d.id 
            AND cs.is_active = true
        ) as has_configured_schedule
      FROM doctors d
      JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
      JOIN departments dept ON dept.id = d.department_id
      WHERE d.is_active = true
        AND dl.name IS NOT NULL
        AND TRIM(dl.name) != ''
        AND TRIM(dl.name) != 'Dr.'
        AND TRIM(dl.name) != 'Dr'
    `
    const params: any[] = []

    if (!includeHidden) {
      sql += ` AND NOT EXISTS (
        SELECT 1 FROM clinic_sessions cs 
        WHERE cs.doctor_id = d.id 
          AND cs.is_active = true 
          AND cs.is_booking_enabled = false
      )`
    }

    if (departmentSlug) {
      // Handle orthopaedics/orthopedics and gynaecology/gynecology aliases
      if (departmentSlug.includes('ortho')) {
        sql += ` AND dept.slug IN ('orthopedics', 'orthopaedics')`
      } else if (departmentSlug.includes('gyn')) {
        sql += ` AND dept.slug IN ('gynecology', 'gynaecology')`
      } else if (departmentSlug.includes('pedia')) {
        sql += ` AND dept.slug IN ('pediatrics', 'paediatrics')`
      } else {
        params.push(departmentSlug)
        sql += ` AND dept.slug = $${params.length}`
      }
    }

    sql += ` ORDER BY active_slots DESC, dl.name ASC`

    const deptSql = `
      SELECT d.id, d.slug, dl.name as name_en, d.name_urdu,
             (SELECT count(*)::int FROM doctors doc WHERE doc.department_id = d.id AND doc.is_active = true) as doctor_count
      FROM departments d
      LEFT JOIN departments_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
      WHERE d.is_active = true
      ORDER BY doctor_count DESC, dl.name ASC
    `

    const [docRes, deptRes] = await Promise.all([
      query(sql, params),
      query(deptSql, [])
    ])

    return NextResponse.json(
      {
        success: true,
        count: docRes.rows.length,
        doctors: docRes.rows,
        departments: deptRes.rows,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    )
  } catch (err: any) {
    console.error('[API appointments/doctors] Error fetching doctors:', err)
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
