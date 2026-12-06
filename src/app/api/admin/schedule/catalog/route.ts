import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { getAuthenticatedStaff, verifyStaffPasskey } from '@/lib/appointments/staff-auth'
import { query } from '@/lib/appointments/db'
import {
  loadLocalScheduleStoreDoctors,
  loadMasterCatalog,
  mergeMasterCatalogIntoLists,
  saveMasterCatalog,
  upsertMasterCatalogEntry,
} from '@/lib/appointments/local-schedule-store'

export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = new Set([
  'super_admin',
  'content_admin',
  'editor',
  'appointment_manager',
  'reception',
  'schedule_manager',
])

async function resolveStaffActor(req: NextRequest) {
  const headers = await getHeaders()
  let user: any = null
  try {
    const payload = await getPayload({ config })
    const authResult = await payload.auth({ headers })
    user = authResult?.user
  } catch {}
  let staff = !user ? await getAuthenticatedStaff(req) : null
  if (!user && !staff) {
    const authKey =
      req.headers.get('x-staff-auth-key') ||
      headers.get('x-staff-auth-key') ||
      req.headers.get('x-staff-test-key') ||
      headers.get('x-staff-test-key')
    const authHeader = req.headers.get('authorization') || headers.get('authorization')
    const bearerKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
    const keyToTest = authKey || bearerKey
    const passkeyStaff = verifyStaffPasskey(keyToTest)
    if (passkeyStaff) {
      staff = passkeyStaff
    }
  }
  const role = user?.role || staff?.role || null
  return { authorized: Boolean(role && ALLOWED_ROLES.has(role)), role }
}

async function getCombinedCatalog() {
  const local = loadLocalScheduleStoreDoctors()
  const diskCat = loadMasterCatalog()

  let dbDepartments: any[] = []
  let dbSpecialties: any[] = []
  try {
    const dRes = await query<{ id: number; slug: string; name: string }>(
      `SELECT d.id, d.slug, COALESCE(dl.name, d.slug) AS name
       FROM departments d
       LEFT JOIN departments_locales dl ON dl._parent_id = d.id AND dl._locale = 'en';`
    )
    dbDepartments = dRes.rows || []
  } catch {}
  try {
    const sRes = await query<{ id: number; slug: string; name: string }>(
      `SELECT s.id, s.slug, COALESCE(sl.name, s.slug) AS name
       FROM specialties s
       LEFT JOIN specialties_locales sl ON sl._parent_id = s.id AND sl._locale = 'en';`
    )
    dbSpecialties = sRes.rows || []
  } catch {}

  const merged = mergeMasterCatalogIntoLists(
    [...(local?.departments || []), ...dbDepartments],
    [...(local?.specialties || []), ...dbSpecialties],
    diskCat,
    local?.doctors || []
  )
  return { ...merged, dbDepartments, dbSpecialties }
}

export async function GET(req: NextRequest) {
  const auth = await resolveStaffActor(req)
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  const merged = await getCombinedCatalog()
  return NextResponse.json({
    success: true,
    departments: merged.departments,
    specialties: merged.specialties,
    locations: merged.locations,
  })
}

export async function POST(req: NextRequest) {
  const auth = await resolveStaffActor(req)
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const type = String(body?.type || 'department').toLowerCase().trim()
    const action = String(body?.action || 'add').toLowerCase().trim()
    if (type !== 'department' && type !== 'specialty' && type !== 'location') {
      return NextResponse.json({ success: false, error: 'Invalid catalog type' }, { status: 400 })
    }

    const combined = await getCombinedCatalog()

    if (action === 'delete') {
      const cat = loadMasterCatalog()
      const targetId = String(body?.id ?? '')
      const targetSlug = String(body?.slug || body?.value || '').toLowerCase().trim()
      if (type === 'department') {
        cat.departments = cat.departments.filter(
          (d) => (targetId ? String(d.id) !== targetId : true) && (targetSlug ? d.slug.toLowerCase() !== targetSlug : true)
        )
      } else if (type === 'specialty') {
        cat.specialties = cat.specialties.filter(
          (s) => (targetId ? String(s.id) !== targetId : true) && (targetSlug ? s.slug.toLowerCase() !== targetSlug : true)
        )
      } else {
        cat.locations = cat.locations.filter(
          (l) => !targetSlug || l.value.toLowerCase() !== targetSlug
        )
      }
      saveMasterCatalog(cat)
      const after = await getCombinedCatalog()
      return NextResponse.json({
        success: true,
        departments: after.departments,
        specialties: after.specialties,
        locations: after.locations,
      })
    }

    const item = upsertMasterCatalogEntry(type, body, combined.dbDepartments, combined.dbSpecialties)
    if (!item) {
      return NextResponse.json({ success: false, error: 'Name or value is required' }, { status: 400 })
    }

    // Sync to Neon DB when reachable (non-blocking)
    try {
      if (type === 'department') {
        await query(
          `INSERT INTO departments (id, slug, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) ON CONFLICT (slug) DO NOTHING;`,
          [item.id, item.slug]
        )
        await query(
          `INSERT INTO departments_locales (_parent_id, _locale, name) VALUES ($1, 'en', $2) ON CONFLICT (_locale, _parent_id) DO NOTHING;`,
          [item.id, item.name]
        )
        if (item.nameUrdu) {
          await query(
            `INSERT INTO departments_locales (_parent_id, _locale, name) VALUES ($1, 'ur', $2) ON CONFLICT (_locale, _parent_id) DO NOTHING;`,
            [item.id, item.nameUrdu]
          )
        }
      } else if (type === 'specialty') {
        await query(
          `INSERT INTO specialties (id, slug, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) ON CONFLICT (slug) DO NOTHING;`,
          [item.id, item.slug]
        )
        await query(
          `INSERT INTO specialties_locales (_parent_id, _locale, name) VALUES ($1, 'en', $2) ON CONFLICT (_locale, _parent_id) DO NOTHING;`,
          [item.id, item.name]
        )
      }
      const nextCat = loadMasterCatalog()
      await query(
        `INSERT INTO payload_kv (key, data) VALUES ('raazi_master_catalog_v1', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data;`,
        [JSON.stringify(nextCat)]
      )
    } catch {}

    const after = await getCombinedCatalog()
    return NextResponse.json({
      success: true,
      item,
      departments: after.departments,
      specialties: after.specialties,
      locations: after.locations,
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Catalog update failed' }, { status: 500 })
  }
}
