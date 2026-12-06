import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { revalidatePath, revalidateTag } from 'next/cache'
import { clearCmsMemoryCache } from '@/lib/cms'
import { getAuthenticatedStaff, verifyStaffPasskey } from '@/lib/appointments/staff-auth'
import { query } from '@/lib/appointments/db'
import fs from 'fs'
import path from 'path'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const deleteDoctorSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(v => Number(v)),
  mode: z.enum(['deactivate', 'delete']).default('deactivate'),
})

export async function POST(req: NextRequest) {
  try {
    const headers = await getHeaders()
    const payload = await getPayload({ config })

    // 1. Verify user session via Payload CMS or Appointment System Staff token
    let user: any = null
    try {
      const authResult = await payload.auth({ headers })
      user = authResult?.user
    } catch {}
    let staff = !user ? await getAuthenticatedStaff(req) : null

    // Check direct staff passkey header fallback (matching batch-save)
    if (!user && !staff) {
      const authKey = req.headers.get('x-staff-auth-key') || headers.get('x-staff-auth-key') || req.headers.get('x-staff-test-key') || headers.get('x-staff-test-key')
      const authHeader = req.headers.get('authorization') || headers.get('authorization')
      const bearerKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
      const keyToTest = authKey || bearerKey
      const passkeyStaff = verifyStaffPasskey(keyToTest)
      if (passkeyStaff) {
        staff = passkeyStaff
      }
    }

    if (!user && !staff) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    // 2. Role-based authorization
    const allowedRoles = ['super_admin', 'content_admin', 'editor', 'appointment_manager', 'reception', 'schedule_manager']
    const effectiveRole = user?.role || staff?.role
    if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
      return NextResponse.json({ error: 'Forbidden. You do not have permission to remove doctors.' }, { status: 403 })
    }

    // 3. Parse and validate body
    const body = await req.json()
    const parseResult = deleteDoctorSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json({
        error: 'Validation failed',
        details: parseResult.error.flatten(),
      }, { status: 400 })
    }

    const { id, mode } = parseResult.data

    // Check doctor existence
    const current = await payload.findByID({
      collection: 'doctors',
      id,
      overrideAccess: true,
      depth: 0,
    })

    if (!current) {
      return NextResponse.json({ error: `Doctor with ID ${id} not found.` }, { status: 404 })
    }

    const docSlug = current.slug ? String(current.slug).toLowerCase().trim() : ''

    if (mode === 'delete') {
      // 1. Delete doctor from Payload collection
      await payload.delete({
        collection: 'doctors',
        id,
        overrideAccess: true,
      })

      // 2. Cascade delete associated sessions from clinic_sessions in PostgreSQL
      try {
        await query(`UPDATE clinic_sessions SET parent_session_id = NULL WHERE doctor_id = $1;`, [id])
        await query(`DELETE FROM clinic_sessions WHERE doctor_id = $1;`, [id])
      } catch (csDelErr: any) {
        console.warn('[delete-doctor] clinic_sessions cascade delete warning:', csDelErr?.message)
      }

      // 3. Ensure doctor row and locales are deleted in PostgreSQL
      try {
        await query(`DELETE FROM doctors WHERE id = $1;`, [id])
      } catch (dbDelErr: any) {
        console.warn('[delete-doctor] PostgreSQL delete warning:', dbDelErr?.message)
      }

      // 4. Purge doctor from website_content_studio_data in payload_kv
      try {
        const kvRes = await query<{ data: any }>(
          `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
        )
        const kvData = kvRes?.rows?.[0]?.data
        if (kvData && Array.isArray(kvData.doctorsList)) {
          const targetId = String(id)
          const targetSlug = docSlug
          kvData.doctorsList = kvData.doctorsList.filter((d: any) => {
            const match = (d.id && (String(d.id) === targetId || String(d.id) === `doc-${targetSlug}`)) ||
                          (d.slug && d.slug.toLowerCase() === targetSlug)
            return !match
          })
          await query(
            `UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data';`,
            [JSON.stringify(kvData)]
          )
        }
      } catch (kvErr: any) {
        console.warn('[delete-doctor] payload_kv purge warning:', kvErr?.message)
      }
    } else {
      // Deactivate mode
      // 1. Update doctor in Payload collection
      await payload.update({
        collection: 'doctors',
        id,
        data: {
          isActive: false,
          _status: 'draft',
        },
        overrideAccess: true,
      })

      // 2. Deactivate sessions in clinic_sessions in PostgreSQL
      try {
        await query(
          `UPDATE clinic_sessions SET is_active = false, is_booking_enabled = false WHERE doctor_id = $1;`,
          [id]
        )
      } catch (csDeactErr: any) {
        console.warn('[delete-doctor] clinic_sessions deactivation warning:', csDeactErr?.message)
      }

      // 3. Update doctors table in PostgreSQL
      try {
        await query(
          `UPDATE doctors SET is_active = false, _status = 'draft'::enum_doctors_status, updated_at = NOW() WHERE id = $1 OR (slug != '' AND slug = $2);`,
          [Number(id), docSlug]
        )
      } catch (dbErr: any) {
        console.warn('[delete-doctor] PostgreSQL update warning:', dbErr?.message)
      }

      // 4. Update website_content_studio_data in payload_kv
      try {
        const kvRes = await query<{ data: any }>(
          `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
        )
        const kvData = kvRes?.rows?.[0]?.data
        if (kvData && Array.isArray(kvData.doctorsList)) {
          const targetId = String(id)
          const targetSlug = docSlug
          let modified = false
          kvData.doctorsList = kvData.doctorsList.map((d: any) => {
            const match = (d.id && (String(d.id) === targetId || String(d.id) === `doc-${targetSlug}`)) ||
                          (d.slug && d.slug.toLowerCase() === targetSlug)
            if (match) {
              modified = true
              return { ...d, isActive: false }
            }
            return d
          })
          if (modified) {
            await query(
              `UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data';`,
              [JSON.stringify(kvData)]
            )
          }
        }
      } catch (kvErr: any) {
        console.warn('[delete-doctor] payload_kv deactivation warning:', kvErr?.message)
      }
    }

    clearCmsMemoryCache()

    // Audit log
    try {
      await payload.create({
        collection: 'audit-events',
        data: {
          action: mode === 'delete' ? 'DOCTOR_DELETED' : 'DOCTOR_DEACTIVATED',
          collection: 'doctors',
          documentId: String(id),
          performedBy: user ? (typeof user.id === 'number' ? user.id : Number(user.id)) : 1,
          metadata: {
            doctorName: current.name,
            doctorId: id,
            mode,
            performedByEmail: user?.email || staff?.email || 'staff@alkhidmatraazi.com',
            timestamp: new Date().toISOString(),
          },
        },
        overrideAccess: true,
      })
    } catch (auditErr) {
      console.warn('[Audit Log Warning] Could not record delete/deactivate audit event:', auditErr)
    }

    // Cache revalidation
    try {
      revalidatePath('/doctors')
      revalidatePath('/ur/doctors')
      revalidatePath('/doctor-timings')
      revalidatePath('/ur/doctor-timings')
      revalidatePath('/')
      revalidatePath('/ur')
      revalidateTag('doctors')
    } catch (revErr) {
      console.warn('[Revalidation Warning] Cache revalidation error:', revErr)
    }

    return NextResponse.json({
      success: true,
      mode,
      doctorId: id,
      doctorName: current.name,
      message: mode === 'delete'
        ? `Dr. ${current.name} was removed from the hospital database.`
        : `Dr. ${current.name} was deactivated from public roster.`,
    })
  } catch (err: any) {
    console.error('[API /api/admin/schedule/delete-doctor] Error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
