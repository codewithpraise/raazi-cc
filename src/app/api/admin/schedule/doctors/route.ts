import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { DOCTOR_CARD_MAP } from '@/lib/data/doctor-card-map'
import { resolveActiveStatusTags, parseDaysStringToDayKeys } from '@/lib/business-logic/doctor-schedule-resolver'
import { getAuthenticatedStaff, verifyStaffPasskey } from '@/lib/appointments/staff-auth'
import { loadLocalScheduleStoreDoctors, loadMasterCatalog, mergeMasterCatalogIntoLists, overlayLocalScheduleStoreDoctors } from '@/lib/appointments/local-schedule-store'
import { query } from '@/lib/appointments/db'
import fs from 'fs'
import path from 'path'
import rosterTemplateData from '@/components/admin/dailyRosterTemplate.json'

export const dynamic = 'force-dynamic'

const ROSTER_ORDER_INDEX: Map<string, number> = (() => {
  const map = new Map<string, number>()
  let idx = 0
  for (const block of rosterTemplateData as any[]) {
    for (const dept of block.departments || []) {
      for (const doc of dept.doctors || []) {
        if (doc.id && !map.has(`id:${doc.id}`)) {
          map.set(`id:${doc.id}`, idx)
        }
        if (doc.slug && !map.has(`slug:${String(doc.slug).toLowerCase().trim()}`)) {
          map.set(`slug:${String(doc.slug).toLowerCase().trim()}`, idx)
        }
        const clean = String(doc.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
        if (clean && !map.has(`name:${clean}`)) {
          map.set(`name:${clean}`, idx)
        }
        const fuzzy = String(doc.name || '')
          .toLowerCase()
          .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
          .replace(/\bm\b\.?/gi, 'muhammad')
          .replace(/ud[\s\-_]*din/g, 'uddin')
          .replace(/u[\s\-_]*din/g, 'uddin')
          .replace(/[^a-z0-9]/g, '')
        if (fuzzy && !map.has(`fuzzy:${fuzzy}`)) {
          map.set(`fuzzy:${fuzzy}`, idx)
        }
        idx++
      }
    }
  }
  return map
})()

function getRosterOrder(doc: { id?: string | number; slug?: string; name?: string }): number {
  if (doc.id && ROSTER_ORDER_INDEX.has(`id:${doc.id}`)) {
    return ROSTER_ORDER_INDEX.get(`id:${doc.id}`)!
  }
  if (doc.slug && ROSTER_ORDER_INDEX.has(`slug:${String(doc.slug).toLowerCase().trim()}`)) {
    return ROSTER_ORDER_INDEX.get(`slug:${String(doc.slug).toLowerCase().trim()}`)!
  }
  const clean = String(doc.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  if (clean && ROSTER_ORDER_INDEX.has(`name:${clean}`)) {
    return ROSTER_ORDER_INDEX.get(`name:${clean}`)!
  }
  const fuzzy = String(doc.name || '')
    .toLowerCase()
    .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
    .replace(/\bm\b\.?/gi, 'muhammad')
    .replace(/ud[\s\-_]*din/g, 'uddin')
    .replace(/u[\s\-_]*din/g, 'uddin')
    .replace(/[^a-z0-9]/g, '')
  if (fuzzy && ROSTER_ORDER_INDEX.has(`fuzzy:${fuzzy}`)) {
    return ROSTER_ORDER_INDEX.get(`fuzzy:${fuzzy}`)!
  }
  return 9999
}

function resolveDoctorPhoto(doc: any, staticMatch?: any, studioMatch?: any): string | null {
  // 1. Studio override check: if studio explicitly cleared or set hasImage: false, return null immediately
  if (studioMatch) {
    const sRaw = studioMatch.imageUrl !== undefined ? studioMatch.imageUrl : (studioMatch.photo !== undefined ? studioMatch.photo : studioMatch.portraitUrl)
    if (sRaw === '' || sRaw === null || sRaw === '__NONE__' || studioMatch.hasImage === false) {
      return null
    }
    if (typeof sRaw === 'string' && sRaw.trim()) {
      return sRaw.trim()
    }
  }

  // 2. Database explicit removal check: if doc.imageUrl is empty, null, or hasImage is false, return null
  if (doc.imageUrl === '' || doc.imageUrl === null || doc.imageUrl === '__NONE__' || doc.hasImage === false) {
    return null
  }

  // 3. If admin explicitly saved a valid custom imageUrl, use it (excluding demi/avatar placeholders)
  if (typeof doc.imageUrl === 'string' && doc.imageUrl.trim()) {
    const trimmed = doc.imageUrl.trim()
    const lower = trimmed.toLowerCase()
    if (lower.includes('-demi') || lower.includes('avatar')) {
      return null
    }
    return trimmed
  }

  // 4. If doc.photo has a filename, use normalized portrait path
  if (doc.photo && typeof doc.photo === 'object') {
    const filename = doc.photo.filename
    if (filename) {
      return `/media/doctors/portraits-normalized/${filename}`
    }
    if (typeof doc.photo.url === 'string' && doc.photo.url.trim()) {
      return doc.photo.url.trim()
    }
  }

  // 5. Fallback to static verified roster
  if (staticMatch) {
    if (
      staticMatch.portraitUrl &&
      !staticMatch.portraitUrl.includes('demi') &&
      !staticMatch.portraitUrl.includes('avatar')
    ) {
      return staticMatch.portraitUrl
    }
    if (
      staticMatch.imageUrl &&
      !staticMatch.imageUrl.includes('demi') &&
      !staticMatch.imageUrl.includes('avatar')
    ) {
      return staticMatch.imageUrl
    }
  }

  return null
}

function resolveDoctorCard(doc: any, staticMatch?: any, studioMatch?: any): string | null {
  if (studioMatch) {
    const sCard = studioMatch.cardImageUrl !== undefined ? studioMatch.cardImageUrl : studioMatch.card_image_url
    if (sCard === '' || sCard === null || sCard === '__NONE__') return null
    if (typeof sCard === 'string' && sCard.trim()) return sCard.trim()
  }
  if (doc.cardImageUrl === '' || doc.cardImageUrl === null || doc.cardImageUrl === '__NONE__') {
    return null
  }
  if (typeof doc.cardImageUrl === 'string' && doc.cardImageUrl.trim()) {
    return doc.cardImageUrl.trim()
  }
  if (staticMatch?.cardImageUrl && doc.cardImageUrl === undefined) return staticMatch.cardImageUrl
  if (doc.slug && DOCTOR_CARD_MAP[doc.slug] && doc.cardImageUrl === undefined) return DOCTOR_CARD_MAP[doc.slug] || null
  if (staticMatch?.slug && DOCTOR_CARD_MAP[staticMatch.slug] && doc.cardImageUrl === undefined) return DOCTOR_CARD_MAP[staticMatch.slug] || null
  return null
}

function parseStatusTags(val: any): string[] {
  if (Array.isArray(val)) return val.map(String)
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {}
    return val.split(',').map(s => s.trim()).filter(Boolean)
  }
  return []
}

export async function GET(req: NextRequest) {
  try {
    const headers = await getHeaders()
    let payload: any = null
    let user: any = null

    try {
      payload = await getPayload({ config })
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

    // Role check: super_admin, content_admin, editor, appointment_manager, reception, or schedule_manager
    const allowedRoles = ['super_admin', 'content_admin', 'editor', 'appointment_manager', 'reception', 'schedule_manager']
    const effectiveRole = user?.role || staff?.role
    if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
      return NextResponse.json({ error: 'Forbidden. Insufficient permissions.' }, { status: 403 })
    }

    if (!payload) {
      const localStore = loadLocalScheduleStoreDoctors()
      if (localStore && localStore.doctors.length > 0) {
        return NextResponse.json({
          success: true,
          user: {
            id: user?.id || staff?.id || 'staff',
            email: user?.email || staff?.email || 'staff@alkhidmatraazi.com',
            name: user?.name || staff?.name || 'Hospital Staff',
            role: effectiveRole,
          },
          total: localStore.doctors.length,
          doctors: localStore.doctors,
          departments: localStore.departments,
          specialties: localStore.specialties,
          source: 'local-file-vault',
        })
      }
      return NextResponse.json({ error: 'Database offline and no local roster store found.' }, { status: 503 })
    }

    // Query payload_kv for any studio overrides to guarantee 100% sync
    const studioDoctorMap = new Map<string, any>()
    try {
      const kvRes = await query<{ data: any }>(
        `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
      )
      const kvData = kvRes?.rows?.[0]?.data
      if (kvData && Array.isArray(kvData.doctorsList)) {
        for (const d of kvData.doctorsList) {
          if (d.id) studioDoctorMap.set(String(d.id), d)
          if (d.slug) studioDoctorMap.set(String(d.slug).toLowerCase(), d)
        }
      }
    } catch {}

    // Fetch all real departments and specialties from database for valid FK resolution and dropdowns
    const [departmentsRes, specialtiesRes] = await Promise.all([
      payload.find({ collection: 'departments', overrideAccess: true, limit: 100, sort: 'name' }),
      payload.find({ collection: 'specialties', overrideAccess: true, limit: 100, sort: 'name' }),
    ])

    const realDeptByName = new Map<string, any>()
    const realDeptBySlug = new Map<string, any>()
    departmentsRes.docs.forEach((d: any) => {
      if (d.name) realDeptByName.set(d.name.toLowerCase().trim(), d)
      if (d.slug) realDeptBySlug.set(d.slug.toLowerCase().trim(), d)
    })

    const realSpecByName = new Map<string, any>()
    const realSpecBySlug = new Map<string, any>()
    specialtiesRes.docs.forEach((s: any) => {
      if (s.name) realSpecByName.set(s.name.toLowerCase().trim(), s)
      if (s.slug) realSpecBySlug.set(s.slug.toLowerCase().trim(), s)
    })

    // Fetch all doctors with depth 2 to include department and specialty names
    const result = await payload.find({
      collection: 'doctors',
      overrideAccess: true, // admin access
      limit: 500,
      depth: 2,
      sort: 'name',
    })

    const doctors = result.docs.map((doc: any) => {
      const staticMatch = DOCTORS_DATA.find((d: any) =>
        d.slug === doc.slug ||
        d.name?.toLowerCase() === doc.name?.toLowerCase() ||
        d.displayName?.toLowerCase() === doc.name?.toLowerCase()
      )
      const studioMatch = studioDoctorMap.get(String(doc.id)) ||
                          (doc.slug ? studioDoctorMap.get(doc.slug.toLowerCase()) : null) ||
                          (doc.slug ? studioDoctorMap.get(`doc-${doc.slug.toLowerCase()}`) : null)
      const photoUrl = resolveDoctorPhoto(doc, staticMatch, studioMatch)
      const cardImageUrl = resolveDoctorCard(doc, staticMatch, studioMatch)
      const statusTags = resolveActiveStatusTags(doc.statusTags, doc.updatedAt)

      const isFemale = (doc.gender === 'female' || staticMatch?.gender === 'female') ||
        Boolean(doc.name && /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i.test(doc.name)) ||
        Boolean(doc.slug && /misbah|ramlah|qurat/i.test(doc.slug))

      // Resolve department with valid foreign key ID (never assign doc.id)
      let resolvedDept = null
      if (typeof doc.department === 'object' && doc.department && doc.department.id) {
        resolvedDept = { id: doc.department.id, name: doc.department.name, slug: doc.department.slug }
      } else if (typeof doc.department === 'number') {
        const match = departmentsRes.docs.find((d: any) => d.id === doc.department)
        if (match) resolvedDept = { id: match.id, name: match.name, slug: match.slug }
      } else if (staticMatch?.department) {
        const deptName = staticMatch.department.toLowerCase().trim()
        const deptSlug = (staticMatch.departmentSlug || '').toLowerCase().trim()
        const matchedReal = realDeptByName.get(deptName) || (deptSlug ? realDeptBySlug.get(deptSlug) : null)
        if (matchedReal) {
          resolvedDept = { id: matchedReal.id, name: matchedReal.name, slug: matchedReal.slug }
        } else {
          resolvedDept = { id: null, name: staticMatch.department, slug: staticMatch.departmentSlug || 'general' }
        }
      }

      // Resolve specialty with valid foreign key ID (never assign doc.id)
      let resolvedSpec = null
      if (typeof doc.specialty === 'object' && doc.specialty && doc.specialty.id) {
        resolvedSpec = { id: doc.specialty.id, name: doc.specialty.name, slug: doc.specialty.slug }
      } else if (typeof doc.specialty === 'number') {
        const match = specialtiesRes.docs.find((s: any) => s.id === doc.specialty)
        if (match) resolvedSpec = { id: match.id, name: match.name, slug: match.slug }
      } else if (staticMatch?.specialty) {
        const specName = staticMatch.specialty.toLowerCase().trim()
        const matchedReal = realSpecByName.get(specName)
        if (matchedReal) {
          resolvedSpec = { id: matchedReal.id, name: matchedReal.name, slug: matchedReal.slug }
        } else {
          resolvedSpec = { id: null, name: staticMatch.specialty, slug: 'specialty' }
        }
      }

      return {
        id: doc.id,
        name: doc.name || '',
        nameUrdu: doc.nameUrdu || '',
        title: doc.title || 'Dr.',
        slug: doc.slug || '',
        gender: isFemale ? 'female' : 'male',
        imageUrl: photoUrl,
        cardImageUrl,
        statusTags,
        designation: doc.designation || '',
        pmdc: doc.pmdc || '',
        isActive: typeof studioMatch?.isActive === 'boolean' ? studioMatch.isActive : Boolean(doc.isActive),
        department: resolvedDept,
        specialty: resolvedSpec,
      opdSchedule: (Array.isArray(doc.opdSchedule) && doc.opdSchedule.length > 0)
        ? doc.opdSchedule.map((row: any) => ({
            id: row.id,
            days: Array.isArray(row.days) ? row.days : [],
            startTime: row.startTime || '',
            endTime: row.endTime || '',
            scheduleNote: row.scheduleNote || '',
            scheduleVerified: Boolean(row.scheduleVerified),
            ...(row.location ? { location: row.location } : {}),
            ...(row.department ? { department: row.department } : {}),
          }))
        : (Array.isArray(studioMatch?.opdSchedule) && studioMatch.opdSchedule.length > 0)
          ? studioMatch.opdSchedule.map((row: any) => ({
              id: row.id,
              days: Array.isArray(row.days) ? row.days : [],
              startTime: row.startTime || '',
              endTime: row.endTime || '',
              scheduleNote: row.scheduleNote || '',
              scheduleVerified: Boolean(row.scheduleVerified),
              ...(row.location ? { location: row.location } : {}),
              ...(row.department ? { department: row.department } : {}),
            }))
          : [],
      appointmentNote: doc.appointmentNote || staticMatch?.displayLocationCode || 'OPD',
      displayLocationCode: doc.appointmentNote || staticMatch?.displayLocationCode || 'OPD',
      displayLocationName: staticMatch?.displayLocationName || 'Al-Khidmat Raazi Hospital',
      displayLocationNameUr: staticMatch?.displayLocationNameUr || 'الخدمت راضی ہسپتال',
      mapUrl: staticMatch?.mapUrl || 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw',
      verificationMetadata: {
        verificationStatus: doc.verificationMetadata?.verificationStatus || 'pending_hospital_confirmation',
        verifiedBy: doc.verificationMetadata?.verifiedBy || null,
        lastVerifiedAt: doc.verificationMetadata?.lastVerifiedAt || null,
      },
      updatedAt: doc.updatedAt,
      createdAt: doc.createdAt,
    }
  })

  // Apply local schedule store overlay (timings, locations, statusTags, and explicit photo deletions)
  const overlaidDoctors = overlayLocalScheduleStoreDoctors(doctors)
  doctors.splice(0, doctors.length, ...overlaidDoctors)

  // Sort doctors strictly in the exact same order as the Daily OPD Roster Sheet PDF
  doctors.sort((a: any, b: any) => {
    const oA = getRosterOrder(a)
    const oB = getRosterOrder(b)
    if (oA !== oB) return oA - oB
    return (a.name || '').localeCompare(b.name || '')
  })

    // Populate dropdowns strictly with valid table records (never inject doc.id)
    const deptMap = new Map<string, { id: number | null; name: string; slug: string }>()
    departmentsRes.docs.forEach((d: any) => {
      deptMap.set(d.name, { id: d.id, name: d.name, slug: d.slug })
    })
    const specMap = new Map<string, { id: number | null; name: string; slug: string }>()
    specialtiesRes.docs.forEach((s: any) => {
      specMap.set(s.name, { id: s.id, name: s.name, slug: s.slug })
    })
    const masterCat = loadMasterCatalog()
    const mergedCatalog = mergeMasterCatalogIntoLists(
      Array.from(deptMap.values()),
      Array.from(specMap.values()),
      masterCat,
      doctors
    )

    return NextResponse.json({
      success: true,
      user: {
        id: user?.id || staff?.id || 'staff',
        email: user?.email || staff?.email || 'staff@alkhidmatraazi.com',
        name: user?.name || staff?.name || 'Hospital Staff',
        role: effectiveRole,
      },
      total: doctors.length,
      doctors,
      departments: mergedCatalog.departments,
      specialties: mergedCatalog.specialties,
      locations: mergedCatalog.locations,
    })
  } catch (error: any) {
    console.error('[API /api/admin/schedule/doctors] Error:', error)
    const localStore = loadLocalScheduleStoreDoctors()
    if (localStore && localStore.doctors.length > 0) {
      return NextResponse.json({
        success: true,
        user: {
          id: 'staff',
          email: 'staff@alkhidmatraazi.com',
          name: 'Hospital Staff',
          role: 'schedule_manager',
        },
        total: localStore.doctors.length,
        doctors: localStore.doctors,
        departments: localStore.departments,
        specialties: localStore.specialties,
        locations: localStore.locations || [],
        source: 'local-file-vault',
      })
    }
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
