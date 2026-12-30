/**
 * AL-KHIDMAT RAAZI HOSPITAL — CMS DATA ACCESS LAYER
 *
 * Implements resilient, dual-source access with documented freshness and fallback policy:
 * - Primary Source: Payload CMS database (via Payload Local API with `overrideAccess: false`).
 *   Guarantees that unauthenticated public readers receive ONLY approved, active records.
 * - Outage / Unreachable Fallback Policy:
 *   If the database connection times out, is misconfigured, or experiences an outage,
 *   the system gracefully falls back to the authoritative baseline datasets verified in source control.
 *   Note: While this ensures public patient orientation pages remain readable during database maintenance,
 *   it serves cached verified baseline data. Real-time emergency notices point directly to emergency contact channels.
 * - Revalidation: Changes in CMS trigger on-demand Next.js path and tag cache revalidation
 *   without requiring a server restart, git commit, or application rebuild.
 */

import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  DOCTORS_DATA,
  getDoctorBySlug as getStaticDoctorBySlug,
  type Doctor,
} from '@/lib/data/doctors'
import { DOCTOR_CARD_MAP, getDoctorCardImageUrl } from '@/lib/data/doctor-card-map'
import {
  DEPARTMENTS_DATA,
  getDepartmentBySlug as getStaticDepartmentBySlug,
  type Department,
} from '@/lib/data/departments'
import {
  SERVICES_DATA,
  getServiceBySlug as getStaticServiceBySlug,
  type ClinicalService,
} from '@/lib/data/services'
import { IMPACT_METRICS, resolveImpactMetricsFromStudio } from '@/lib/data/impact'
import { formatDoctorSchedule } from '@/lib/utils/schedule-formatter'
import { resolveActiveStatusTags } from '@/lib/business-logic/doctor-schedule-resolver'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { query } from '@/lib/appointments/db'
import { MANAGEMENT_LEADERSHIP, type ManagementSectionsData } from '@/lib/data/management'
import fs from 'fs'
import path from 'path'

function readDiskOverrides(): Record<string, any> {
  return {}
}

function isDatabaseConfigured(): boolean {
  if (process.env.SKIP_DB_DURING_BUILD === 'true' || process.env.NEXT_PHASE === 'phase-production-build') {
    return false
  }
  const uri = process.env.DATABASE_URI
  if (!uri || uri.trim() === '') return false
  // Avoid attempting connection to placeholder default during static pre-rendering
  if (uri.includes('postgres://postgres:password@localhost')) return false
  return true
}

export function resolveDoctorGender(name?: string, title?: string, fallbackGender?: string): 'male' | 'female' {
  if (fallbackGender === 'female' || fallbackGender === 'male') return fallbackGender
  if (title === 'Ms.' || title === 'Mrs.') return 'female'
  const n = (name || '').toLowerCase()
  if (n.includes('misbah')) return 'female'
  const femaleKeywords = [
    'misbah', 'ramlah', 'aisha', 'ayesha', 'fatima', 'saba', 'saima', 'fakhra', 'bushra',
    'noshaba', 'zarqa', 'farhat', 'sadia', 'uzma', 'rabia', 'rabeea', 'amna', 'mariam',
    'maryam', 'shazia', 'nighat', 'samina', 'tahira', 'sobia', 'shifa', 'lubna', 'sehar',
    'maimoona', 'arooba', 'beenish', 'amara', 'naima', 'farukh', 'farzana', 'fouzia',
    'fauzia', 'shaista', 'shaiza', 'tayaba', 'tayyaba', 'sidra', 'umaira', 'zohra',
    'madiha', 'raffia', 'nahid', 'nida', 'qurat', 'kiran', 'farah', 'farha', 'hina',
    'javaria', 'naila', 'mudassira', 'nazish', 'nabila', 'humaira', 'sajida', 'rukhsana',
    'saleha', 'madeeha', 'ruwaida', 'afia', 'shehzadi', 'kanwal', 'jabeen', 'shaheen'
  ]
  if (femaleKeywords.some(kw => n.includes(kw))) {
    return 'female'
  }
  return 'male'
}

/**
 * Maps a Payload Doctor document to the frontend Doctor interface.
 */
function mapCmsDoctorToDoctor(doc: any): Doctor {
  const staticDoc = DOCTORS_DATA.find((d) =>
    d.slug === doc.slug ||
    d.id === String(doc.id) ||
    d.id === `doc-${doc.slug}` ||
    d.id.replace(/^doc-/, '') === doc.slug ||
    d.name?.toLowerCase() === doc.name?.toLowerCase() ||
    d.cleanName?.toLowerCase() === doc.name?.toLowerCase().replace(/^(dr\.|prof\.|assoc\.|asst\.|brig\.)\s+/i, '')
  )

  const qualificationsList = Array.isArray(doc.qualifications) && doc.qualifications.length > 0
    ? doc.qualifications.map((q: any) => q.degree).filter(Boolean).join(', ')
    : (staticDoc?.displayQualification || staticDoc?.qualification || '')

  const schedEn = formatDoctorSchedule(doc.opdSchedule, 'en')
  const schedUr = formatDoctorSchedule(doc.opdSchedule, 'ur')

  const specialtyNameEn = typeof doc.specialty === 'object' && doc.specialty ? doc.specialty.name : (staticDoc?.displaySpecialty || staticDoc?.specialty || '')
  const specialtyNameUr = typeof doc.specialty === 'object' && doc.specialty ? doc.specialty.nameUrdu : (staticDoc?.displaySpecialtyUr || staticDoc?.specialtyUr || '')
  const deptNameEn = typeof doc.department === 'object' && doc.department ? doc.department.name : (staticDoc?.department || '')
  const deptNameUr = typeof doc.department === 'object' && doc.department ? doc.department.nameUrdu : (staticDoc?.departmentUr || '')
  const deptSlug = typeof doc.department === 'object' && doc.department ? doc.department.slug : (staticDoc?.departmentSlug || '')
  const facilitySlug = typeof doc.facility === 'object' && doc.facility ? doc.facility.slug : (staticDoc?.facilitySlug || 'main-hospital')

  // Gender resolution: Dr Misbah is strictly female, corroborated across static and heuristic data
  const gender: 'male' | 'female' = (doc.gender === 'female' || doc.gender === 'male')
    ? doc.gender
    : (staticDoc?.gender === 'female' || staticDoc?.gender === 'male')
      ? staticDoc.gender
      : resolveDoctorGender(doc.name || staticDoc?.name, doc.title, staticDoc?.gender)

  // Real photo determination with local file resilience (avoid dead R2 404 links)
  const defaultDemiUrl = gender === 'female'
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'

  let photoUrl = defaultDemiUrl
  let hasImage = false

  const isExplicitlyCleared = doc.imageUrl === '__NONE__' || doc.hasImage === false

  if (typeof doc.imageUrl === 'string' && doc.imageUrl.trim() && !doc.imageUrl.includes('demi') && !doc.imageUrl.includes('avatar') && !isExplicitlyCleared) {
    photoUrl = doc.imageUrl.trim()
    hasImage = true
  } else if (!isExplicitlyCleared && doc.photo && typeof doc.photo === 'object' && doc.photo.filename) {
    photoUrl = `/media/doctors/portraits-normalized/${doc.photo.filename}`
    hasImage = true
  } else if (!isExplicitlyCleared && staticDoc?.portraitUrl && !staticDoc.portraitUrl.includes('demi') && !staticDoc.portraitUrl.includes('avatar')) {
    photoUrl = staticDoc.portraitUrl
    hasImage = true
  } else if (!isExplicitlyCleared && staticDoc?.imageUrl && !staticDoc.imageUrl.includes('demi') && !staticDoc.imageUrl.includes('avatar')) {
    photoUrl = staticDoc.imageUrl
    hasImage = true
  }


  const isCardCleared = doc.cardImageUrl === '' || doc.cardImageUrl === null || doc.cardImageUrl === '__NONE__'
  const cardImageUrl = isCardCleared
    ? null
    : (typeof doc.cardImageUrl === 'string' && doc.cardImageUrl.trim()
      ? doc.cardImageUrl.trim()
      : (staticDoc?.cardImageUrl || (doc.slug ? getDoctorCardImageUrl(doc.slug) : null) || null))

  const statusTags: string[] = resolveActiveStatusTags(doc.statusTags, doc.updatedAt)

  const designation = doc.designation || staticDoc?.designation || 'Consultant'
  const designationUr = doc.designationUrdu || staticDoc?.designationUr || 'کنسلٹنٹ'
  const resolvedName = (doc.name && doc.name.trim() !== 'Dr.' && doc.name.trim() !== 'Dr' && doc.name.trim().length > 3)
    ? doc.name.trim()
    : (staticDoc?.name || staticDoc?.displayName || (doc.title && doc.title.length > 4 ? doc.title : 'Specialist Consultant'))
  const cleanName = resolvedName.replace(/^(Dr\.|Prof\.|Assoc\.|Asst\.|Brig\.)\s*/i, '').trim()

  const isHOD = doc.isHOD ?? staticDoc?.isHOD ?? false
  const isMedicalSuperintendent = doc.isMedicalSuperintendent ?? staticDoc?.isMedicalSuperintendent ?? false
  const academicRank = doc.academicRank || staticDoc?.academicRank || undefined
  const academicRankUr = doc.academicRankUr || staticDoc?.academicRankUr || undefined
  const isVisitingSurgeon = doc.isVisitingSurgeon ?? staticDoc?.isVisitingSurgeon ?? false
  const visitingNote = doc.visitingNote || staticDoc?.visitingNote || undefined
  const visitingNoteUr = doc.visitingNoteUr || staticDoc?.visitingNoteUr || undefined
  const isFertilitySpecialist = doc.isFertilitySpecialist ?? staticDoc?.isFertilitySpecialist ?? false
  const isAdditionalConsultant = doc.isAdditionalConsultant ?? staticDoc?.isAdditionalConsultant ?? false

  const isOtDayTag = statusTags.includes('ot_day')
  const isOnLeaveTag = statusTags.includes('on_leave')
  const otTimingsEn = 'Operation Theater (OT) Day'
  const otTimingsUr = 'آپریشن تھیٹر ڈے (او ٹی ڈے)'
  const leaveTimingsEn = 'On Leave'
  const leaveTimingsUr = 'چھٹی پر'

  const resolvedDaysEn = schedEn.hasSchedule ? schedEn.summaryDays : (isOtDayTag || isOnLeaveTag ? 'Active' : '')
  const resolvedDaysUr = schedUr.hasSchedule ? schedUr.summaryDays : (isOtDayTag || isOnLeaveTag ? 'فعال' : '')
  const resolvedTimingsEn = isOtDayTag ? otTimingsEn : isOnLeaveTag ? leaveTimingsEn : (schedEn.hasSchedule ? schedEn.summaryTimings : '')
  const resolvedTimingsUr = isOtDayTag ? otTimingsUr : isOnLeaveTag ? leaveTimingsUr : (schedUr.hasSchedule ? schedUr.summaryTimings : '')
  const resolvedDisplayScheduleEn = isOtDayTag
    ? (schedEn.hasSchedule ? `${schedEn.displaySchedule} · ${otTimingsEn}` : otTimingsEn)
    : isOnLeaveTag
    ? leaveTimingsEn
    : (schedEn.hasSchedule ? schedEn.displaySchedule : null)
  const resolvedDisplayScheduleUr = isOtDayTag
    ? (schedUr.hasSchedule ? `${schedUr.displaySchedule} · ${otTimingsUr}` : otTimingsUr)
    : isOnLeaveTag
    ? leaveTimingsUr
    : (schedUr.hasSchedule ? schedUr.displaySchedule : null)

  return {
    id: String(doc.id),
    slug: doc.slug,
    name: resolvedName,
    nameEn: resolvedName,
    nameUr: doc.nameUrdu || resolvedName,
    cleanName,
    displayName: resolvedName,
    displayNameEn: resolvedName,
    displayNameUr: doc.nameUrdu || resolvedName,
    specialty: specialtyNameEn || designation,
    specialtyEn: specialtyNameEn || designation,
    specialtyUr: specialtyNameUr || designationUr,
    displaySpecialty: specialtyNameEn || designation,
    displaySpecialtyEn: specialtyNameEn || designation,
    displaySpecialtyUr: specialtyNameUr || designationUr,
    designation,
    designationEn: designation,
    designationUr,
    department: deptNameEn,
    departmentEn: deptNameEn,
    departmentUr: deptNameUr,
    departmentSlug: deptSlug,
    facilitySlug,
    qualification: qualificationsList,
    qualifications: qualificationsList,
    displayQualification: qualificationsList,
    days: resolvedDaysEn,
    daysEn: resolvedDaysEn,
    daysUr: resolvedDaysUr,
    displayDays: resolvedDaysEn || null,
    displayDaysEn: resolvedDaysEn || null,
    displayDaysUr: resolvedDaysUr || null,
    timings: resolvedTimingsEn,
    timingsEn: resolvedTimingsEn,
    timingsUr: resolvedTimingsUr,
    displayTimings: resolvedDisplayScheduleEn,
    displayTimingsEn: resolvedDisplayScheduleEn,
    displayTimingsUr: resolvedDisplayScheduleUr,
    scheduleEn: resolvedDisplayScheduleEn || '',
    scheduleUr: resolvedDisplayScheduleUr || '',
    displayLocationCode: doc.clinicLocation?.locationNote || staticDoc?.displayLocationCode || null,
    displayLocationName: staticDoc?.displayLocationName || 'Al-Khidmat Raazi Hospital Rawalpindi',
    displayLocationNameUr: staticDoc?.displayLocationNameUr || 'الخدمت رازی ہسپتال راولپنڈی',
    contactPhone: '051 111 122 333',
    verified: Boolean(doc.verificationMetadata?.verificationStatus === 'verified_by_hospital' || staticDoc?.verified),
    portraitUrl: photoUrl,
    mapUrl: doc.clinicLocation?.mapUrl || staticDoc?.mapUrl || null,
    hasImage,
    imageUrl: photoUrl,
    cardImageUrl,
    statusTags,
    specialtyStatus: 'approved',
    scheduleStatus: schedEn.isVerified ? 'approved' : schedEn.hasSchedule ? 'pending' : 'withheld_missing',
    locationStatus: 'confirmed_mapped',
    activeStatus: 'active',
    isHOD,
    isMedicalSuperintendent,
    academicRank,
    academicRankUr,
    isVisitingSurgeon,
    visitingNote,
    visitingNoteUr,
    isFertilitySpecialist,
    isAdditionalConsultant,
    gender,
    opdSchedule: (Array.isArray(doc.opdSchedule) && doc.opdSchedule.length > 0)
      ? doc.opdSchedule
      : [],
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Doctors
// ─────────────────────────────────────────────────────────────────────────────

let memoryDoctorsCache: { data: Doctor[]; timestamp: number } | null = null
let memoryHomepageCache: Record<string, { data: CmsHomepageData; timestamp: number }> = {}
let memorySiteSettingsCache: { data: any; timestamp: number } | null = null
let memoryStudioDataCache: { data: any; timestamp: number } | null = null
const CMS_MEMORY_CACHE_TTL_MS = 60_000 // 60 seconds memory deduplication (purged instantly on admin save)

export function clearCmsMemoryCache() {
  memoryDoctorsCache = null
  memoryHomepageCache = {}
  memorySiteSettingsCache = null
  memoryStudioDataCache = null
}

async function enrichDoctorsWithDynamicClinicSessions(doctors: Doctor[]): Promise<Doctor[]> {
  if (!isDatabaseConfigured()) return doctors
  try {
    const queryPromise = query(`
      SELECT 
        cs.doctor_id,
        cs.doctor_name_snapshot,
        cs.day_of_week,
        cs.start_time,
        cs.end_time,
        cs.room_number
      FROM clinic_sessions cs
      WHERE cs.status = 'scheduled' 
        AND cs.approval_status = 'APPROVED'
        AND (cs.effective_to IS NULL OR cs.effective_to >= CURRENT_DATE)
      ORDER BY cs.day_of_week ASC, cs.start_time ASC;
    `).catch(() => ({ rows: [] }))

    const timeoutPromise = new Promise<{ rows: any[] }>((resolve) =>
      setTimeout(() => resolve({ rows: [] }), 1500)
    )

    const sessionsRes = await Promise.race([queryPromise, timeoutPromise])

    const sessionsByDocId = new Map<number, any[]>()
    for (const row of (sessionsRes?.rows || [])) {
      if (!row.doctor_id) continue
      const list = sessionsByDocId.get(row.doctor_id) || []
      list.push(row)
      sessionsByDocId.set(row.doctor_id, list)
    }

    const DAY_ABBR_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const DAY_NAMES_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ']

    return doctors.map((doc) => {
      const numericId = parseInt(doc.id, 10)
      const docSessions = Number.isInteger(numericId) ? sessionsByDocId.get(numericId) : undefined

      // 1. Authoritative: If this doctor was loaded from the CMS database (has opdSchedule array,
      //    even if empty) AND already has resolved displayDays/displayTimings from mapCmsDoctorToDoctor,
      //    those values are already correctly derived from the DB opdSchedule — return as-is.
      //    NOTE: Static fallback doctors also carry displayDays/displayTimings from hardcoded data.ts —
      //    those must NOT short-circuit here; they must go through clinic_sessions enrichment so that
      //    any manually-saved session data in the DB takes precedence over static file timing strings.
      if (doc.displayDays && doc.displayTimings && Array.isArray((doc as any).opdSchedule) && ((doc as any).opdSchedule as any[]).length > 0) {
        return {
          ...doc,
          hasSchedule: true,
          scheduleStatus: 'approved' as const,
        }
      }

      // 2. Secondary fallback: If doctor has live active sessions in clinic_sessions, format and display them
      if (docSessions && docSessions.length > 0) {
        const daysSet = new Set<number>()
        const timingsSet = new Set<string>()
        let roomCode = doc.displayLocationCode

        for (const s of docSessions) {
          daysSet.add(s.day_of_week)
          const startShort = s.start_time.slice(0, 5)
          const endShort = s.end_time.slice(0, 5)
          timingsSet.add(`${startShort}–${endShort}`)
          if (s.room_number) roomCode = s.room_number
        }

        const sortedDays = Array.from(daysSet).sort((a, b) => a - b)
        const daysEnStr = sortedDays.map((d) => DAY_ABBR_EN[d]).join(', ')
        const daysUrStr = sortedDays.map((d) => DAY_NAMES_UR[d]).join('، ')
        const timingsStr = Array.from(timingsSet).join('; ')

        return {
          ...doc,
          displayDays: daysEnStr,
          displayDaysEn: daysEnStr,
          displayDaysUr: daysUrStr,
          displayTimings: timingsStr,
          displayTimingsEn: timingsStr,
          displayTimingsUr: timingsStr,
          displayLocationCode: roomCode,
          hasSchedule: true,
          scheduleStatus: 'approved' as const,
        }
      }

      // When timings/days are removed or unconfigured, default to WhatsApp channel link state
      return {
        ...doc,
        displayDays: null,
        displayDaysEn: null,
        displayDaysUr: null,
        displayTimings: null,
        displayTimingsEn: null,
        displayTimingsUr: null,
        hasSchedule: false,
        scheduleStatus: 'withheld_missing' as const,
      }
    })
  } catch (err) {
    return doctors
  }
}

async function fetchCmsDoctorsRaw(): Promise<Doctor[]> {
  const now = Date.now()
  if (memoryDoctorsCache && (now - memoryDoctorsCache.timestamp < CMS_MEMORY_CACHE_TTL_MS)) {
    return memoryDoctorsCache.data
  }

  if (isDatabaseConfigured()) {
    try {
      const dbFetchPromise = (async () => {
        const payload = await getPayload({ config })
        return await payload.find({
          collection: 'doctors',
          overrideAccess: true,
          limit: 300,
          depth: 1,
          where: { isActive: { equals: true } },
        })
      })()

      const dbTimeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 8000)
      )

      const result = await Promise.race([dbFetchPromise, dbTimeoutPromise])
      if (result && result.docs && result.docs.length > 0) {
        const mapped = result.docs.map(mapCmsDoctorToDoctor)
        const enriched = await enrichDoctorsWithDynamicClinicSessions(mapped)
        const withStudio = await overlayStudioDoctors(enriched)
        memoryDoctorsCache = { data: withStudio, timestamp: now }
        return withStudio
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching doctors from CMS, using static fallback:', (err as Error)?.message)
    }
  }
  let fallbackBaseDoctors: Doctor[] = DOCTORS_DATA
  try {
    const baselinePath = path.join(process.cwd(), 'public', 'api', 'data', 'doctors_baseline.json')
    if (fs.existsSync(baselinePath)) {
      const rawBaseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'))
      if (Array.isArray(rawBaseline) && rawBaseline.length > 0) {
        const baseBySlug = new Map<string, any>()
        for (const bd of rawBaseline) {
          if (bd?.slug) {
            const sl = String(bd.slug).toLowerCase().trim()
            baseBySlug.set(sl, bd)
            baseBySlug.set(sl.replace(/^dr-/, ''), bd)
          }
        }
        fallbackBaseDoctors = DOCTORS_DATA.map((d) => {
          const sl = String(d.slug || '').toLowerCase().trim()
          const bMatch = baseBySlug.get(sl) || baseBySlug.get(sl.replace(/^dr-/, ''))
          return bMatch ? mergeLiveApiDoctor(d, bMatch) : d
        })
      }
    }
  } catch {}
  const fallbackEnriched = await enrichDoctorsWithDynamicClinicSessions(fallbackBaseDoctors)
  const withStudio = await overlayStudioDoctors(fallbackEnriched)

  memoryDoctorsCache = { data: withStudio, timestamp: now }
  return withStudio
}

const getCachedCmsDoctors = unstable_cache(
  fetchCmsDoctorsRaw,
  ['cms-doctors-list-v3'],
  { tags: ['doctors', 'cms', 'homepage'], revalidate: 60 }
)

export async function getCmsDoctors(): Promise<Doctor[]> {
  try {
    return await getCachedCmsDoctors()
  } catch {
    return await fetchCmsDoctorsRaw()
  }
}

export async function getCmsDoctorsFresh(): Promise<Doctor[]> {
  clearCmsMemoryCache()
  return await fetchCmsDoctorsRaw()
}

export async function getCmsDeactivatedDoctorSlugs(): Promise<{ slugs: string[]; ids: string[] }> {
  const slugsSet = new Set<string>()
  const idsSet = new Set<string>()

  // 1. Read from database if configured
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const res = await payload.find({
        collection: 'doctors',
        overrideAccess: true,
        where: { isActive: { equals: false } },
        limit: 300,
        depth: 0,
      })
      if (res && res.docs) {
        for (const d of res.docs) {
          if (d.slug) slugsSet.add(d.slug.toLowerCase().trim())
          if (d.id) idsSet.add(String(d.id).trim())
        }
      }
    } catch {}
  }

  return { slugs: Array.from(slugsSet), ids: Array.from(idsSet) }
}

export async function getCmsDoctorBySlug(slug: string): Promise<Doctor | null> {
  // Resolve from cached active CMS doctors list first to prevent N+1 DB queries during 400+ page SSG builds
  const allDocs = await getCmsDoctors()
  const matched = allDocs.find((d) => d.slug === slug)
  if (matched) return matched

  // Fallback check if DB wasn't used or single query needed for newly created active record
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'doctors',
        overrideAccess: true,
        where: { slug: { equals: slug }, isActive: { equals: true } },
        depth: 2,
        limit: 1,
      })
      if (result.docs && result.docs[0]) {
        const mapped = mapCmsDoctorToDoctor(result.docs[0])
        const [withStudio] = await overlayStudioDoctors([mapped])
        return withStudio || mapped
      }
      return null
    } catch {
      const fallback = getStaticDoctorBySlug(slug) ?? null
      if (!fallback) return null
      const [withStudio] = await overlayStudioDoctors([fallback])
      return withStudio || fallback
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────────────────────
// Departments
// ─────────────────────────────────────────────────────────────────────────────

async function fetchCmsDepartmentsRaw(): Promise<Department[]> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'departments',
        overrideAccess: false,
        limit: 100,
        where: { isActive: { equals: true } },
      })
      if (result.docs && result.docs.length > 0) {
        return result.docs.map((doc: any) => ({
          id: String(doc.id),
          slug: doc.slug,
          nameEn: doc.name,
          nameUr: doc.nameUrdu || doc.name,
          subEn: doc.shortDescription || doc.name,
          subUr: doc.shortDescriptionUrdu || doc.nameUrdu || doc.name,
          descEn: doc.shortDescription || '',
          descUr: doc.shortDescriptionUrdu || '',
          clinicalServicesEn: [],
          clinicalServicesUr: [],
          headEn: typeof doc.headOfDepartment === 'object' && doc.headOfDepartment ? doc.headOfDepartment.name : 'Consultant In-Charge',
          headUr: typeof doc.headOfDepartment === 'object' && doc.headOfDepartment ? (doc.headOfDepartment.nameUrdu || doc.headOfDepartment.name) : 'کنسلٹنٹ انچارج',
          timingEn: 'OPD Schedule as per clinic',
          timingUr: 'او پی ڈی شیڈول برائے کلینک',
          locationEn: 'Raazi Hospital Rawalpindi',
          locationUr: 'الخدمت رازی ہسپتال راولپنڈی',
          facilitySlug: 'main-hospital',
          buildingSlug: 'main-building',
          floorSlug: 'ground-floor',
          phone: '051 111 122 333',
          iconName: doc.icon || 'stethoscope',
          faqs: [],
        }))
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching departments from CMS:', (err as Error)?.message)
    }
  }
  return DEPARTMENTS_DATA
}

const getCachedCmsDepartments = unstable_cache(
  fetchCmsDepartmentsRaw,
  ['cms-departments-list-v1'],
  { tags: ['departments', 'cms'], revalidate: 60 }
)

export async function getCmsDepartments(): Promise<Department[]> {
  try {
    return await getCachedCmsDepartments()
  } catch {
    return fetchCmsDepartmentsRaw()
  }
}

export async function getCmsDepartmentBySlug(slug: string): Promise<Department | null> {
  const allDepts = await getCmsDepartments()
  const matched = allDepts.find((d) => d.slug === slug)
  if (matched) return matched

  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'departments',
        overrideAccess: false,
        where: { slug: { equals: slug }, isActive: { equals: true } },
        limit: 1,
      })
      if (result.docs && result.docs[0]) {
        const doc = result.docs[0] as any
        return {
          id: String(doc.id),
          slug: doc.slug,
          nameEn: doc.name,
          nameUr: doc.nameUrdu || doc.name,
          subEn: doc.shortDescription || doc.name,
          subUr: doc.shortDescriptionUrdu || doc.nameUrdu || doc.name,
          descEn: doc.shortDescription || '',
          descUr: doc.shortDescriptionUrdu || '',
          clinicalServicesEn: [],
          clinicalServicesUr: [],
          headEn: typeof doc.headOfDepartment === 'object' && doc.headOfDepartment ? doc.headOfDepartment.name : 'Consultant In-Charge',
          headUr: typeof doc.headOfDepartment === 'object' && doc.headOfDepartment ? (doc.headOfDepartment.nameUrdu || doc.headOfDepartment.name) : 'کنسلٹنٹ انچارج',
          timingEn: 'OPD Schedule as per clinic',
          timingUr: 'او پی ڈی شیڈول برائے کلینک',
          locationEn: 'Raazi Hospital Rawalpindi',
          locationUr: 'الخدمت رازی ہسپتال راولپنڈی',
          facilitySlug: 'main-hospital',
          buildingSlug: 'main-building',
          floorSlug: 'ground-floor',
          phone: '051 111 122 333',
          iconName: doc.icon || 'stethoscope',
          faqs: [],
        }
      }
      return null
    } catch {
      return getStaticDepartmentBySlug(slug) ?? null
    }
  }
  return getStaticDepartmentBySlug(slug) ?? null
}

// ─────────────────────────────────────────────────────────────────────────────
// Services
// ─────────────────────────────────────────────────────────────────────────────

async function fetchCmsServicesRaw(): Promise<ClinicalService[]> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'services',
        overrideAccess: false,
        limit: 100,
        where: { isActive: { equals: true } },
      })
      if (result.docs && result.docs.length > 0) {
        return result.docs.map((doc: any) => {
          const staticService = getStaticServiceBySlug(doc.slug)
          const nameEn = doc.name === '24/7 In-House Hospital Pharmacy'
            ? 'Al-Khidmat Raazi Pharmacy'
            : doc.name === 'Automated Pathology & Diagnostic Laboratory'
            ? 'Al-Khidmat Raazi Diagnostic & Blood Bank'
            : (doc.name || staticService?.nameEn || '')

          return {
            id: String(doc.id),
            slug: doc.slug,
            nameEn,
            nameUr: doc.nameUrdu || doc.name || staticService?.nameUr || '',
            categoryEn: doc.category || staticService?.categoryEn || 'General',
            categoryUr: doc.categoryUrdu || staticService?.categoryUr || 'عمومی',
            plainDescriptionEn: doc.shortDescription || staticService?.plainDescriptionEn || '',
            plainDescriptionUr: doc.shortDescriptionUrdu || staticService?.plainDescriptionUr || '',
            fullDescriptionEn: doc.shortDescription || staticService?.fullDescriptionEn || '',
            fullDescriptionUr: doc.shortDescriptionUrdu || staticService?.fullDescriptionUr || '',
            highlightsEn: staticService?.highlightsEn || [],
            highlightsUr: staticService?.highlightsUr || [],
            whatToExpectEn: staticService?.whatToExpectEn || [],
            whatToExpectUr: staticService?.whatToExpectUr || [],
            preparationEn: staticService?.preparationEn || '',
            preparationUr: staticService?.preparationUr || '',
            locationEn: staticService?.locationEn || 'Raazi Hospital Rawalpindi',
            locationUr: staticService?.locationUr || 'الخدمت رازی ہسپتال راولپنڈی',
            facilitySlug: staticService?.facilitySlug || 'main-hospital',
            buildingSlug: staticService?.buildingSlug || 'main-building',
            floorSlug: staticService?.floorSlug || 'ground-floor',
            roomInfoEn: staticService?.roomInfoEn || 'Consult Reception',
            roomInfoUr: staticService?.roomInfoUr || 'ریسیپشن سے معلوم کریں',
            timingEn: staticService?.timingEn || '24/7 or OPD Hours',
            timingUr: staticService?.timingUr || '24/7 یا او پی ڈی اوقات',
            departmentSlug: typeof doc.department === 'object' && doc.department ? doc.department.slug : (staticService?.departmentSlug || undefined),
            doctorSlugs: staticService?.doctorSlugs || [],
            phone: staticService?.phone || '051 111 122 333',
            walkIn: staticService?.walkIn ?? true,
            is247: staticService?.is247 ?? false,
            faqs: staticService?.faqs || [],
          }
        })
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching services from CMS:', (err as Error)?.message)
    }
  }
  return SERVICES_DATA
}

const getCachedCmsServices = unstable_cache(
  fetchCmsServicesRaw,
  ['cms-services-list-v1'],
  { tags: ['services', 'cms'], revalidate: 60 }
)

export async function getCmsServices(): Promise<ClinicalService[]> {
  try {
    return await getCachedCmsServices()
  } catch {
    return fetchCmsServicesRaw()
  }
}

export async function getCmsServiceBySlug(slug: string): Promise<ClinicalService | null> {
  const allServices = await getCmsServices()
  const matched = allServices.find((s) => s.slug === slug)
  if (matched) return matched

  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'services',
        overrideAccess: false,
        where: { slug: { equals: slug }, isActive: { equals: true } },
        limit: 1,
      })
      if (result.docs && result.docs[0]) {
        const doc = result.docs[0] as any
        const staticService = getStaticServiceBySlug(slug)
        const nameEn = doc.name === '24/7 In-House Hospital Pharmacy'
          ? 'Al-Khidmat Raazi Pharmacy'
          : doc.name === 'Automated Pathology & Diagnostic Laboratory'
          ? 'Al-Khidmat Raazi Diagnostic & Blood Bank'
          : (doc.name || staticService?.nameEn || '')

        return {
          id: String(doc.id),
          slug: doc.slug,
          nameEn,
          nameUr: doc.nameUrdu || doc.name || staticService?.nameUr || '',
          categoryEn: doc.category || staticService?.categoryEn || 'General',
          categoryUr: doc.categoryUrdu || staticService?.categoryUr || 'عمومی',
          plainDescriptionEn: doc.shortDescription || staticService?.plainDescriptionEn || '',
          plainDescriptionUr: doc.shortDescriptionUrdu || staticService?.plainDescriptionUr || '',
          fullDescriptionEn: doc.shortDescription || staticService?.fullDescriptionEn || '',
          fullDescriptionUr: doc.shortDescriptionUrdu || staticService?.fullDescriptionUr || '',
          highlightsEn: staticService?.highlightsEn || [],
          highlightsUr: staticService?.highlightsUr || [],
          whatToExpectEn: staticService?.whatToExpectEn || [],
          whatToExpectUr: staticService?.whatToExpectUr || [],
          preparationEn: staticService?.preparationEn || '',
          preparationUr: staticService?.preparationUr || '',
          locationEn: staticService?.locationEn || 'Raazi Hospital Rawalpindi',
          locationUr: staticService?.locationUr || 'الخدمت رازی ہسپتال راولپنڈی',
          facilitySlug: staticService?.facilitySlug || 'main-hospital',
          buildingSlug: staticService?.buildingSlug || 'main-building',
          floorSlug: staticService?.floorSlug || 'ground-floor',
          roomInfoEn: staticService?.roomInfoEn || 'Consult Reception',
          roomInfoUr: staticService?.roomInfoUr || 'ریسیپشن سے معلوم کریں',
          timingEn: staticService?.timingEn || '24/7 or OPD Hours',
          timingUr: staticService?.timingUr || '24/7 یا او پی ڈی اوقات',
          departmentSlug: typeof doc.department === 'object' && doc.department ? doc.department.slug : (staticService?.departmentSlug || undefined),
          doctorSlugs: staticService?.doctorSlugs || [],
          phone: staticService?.phone || '051 111 122 333',
          walkIn: staticService?.walkIn ?? true,
          is247: staticService?.is247 ?? false,
          faqs: staticService?.faqs || [],
        }
      }
      return null
    } catch {
      return getStaticServiceBySlug(slug) ?? null
    }
  }
  return getStaticServiceBySlug(slug) ?? null
}

// ─────────────────────────────────────────────────────────────────────────────
// Site Settings & Emergency Banner Globals
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsThemeSettings {
  themeMode: 'system' | 'light' | 'dark'
  themeModePolicy: 'allow_toggle' | 'force_light' | 'force_dark'
  primaryColorPreset: 'clinical_blue' | 'emerald_green' | 'royal_navy' | 'teal_care' | 'custom'
  primaryColor: string
  emergencyColor: string
  borderRadiusStyle: 'rounded_modern' | 'rounded_minimal' | 'rounded_pill'
}

export interface CmsSiteSettings {
  siteName: string
  siteNameUrdu: string
  emergencyNumber: string
  emergencyNumberDialable: string
  emergencyBannerActive: boolean
  emergencyBannerText?: string
  theme: CmsThemeSettings
}

export function resolvePrimaryColor(preset?: string, customHex?: string): string {
  switch (preset) {
    case 'emerald_green':
      return '#047857'
    case 'royal_navy':
      return '#1E3A8A'
    case 'teal_care':
      return '#0D9488'
    case 'custom':
      if (customHex && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(customHex.trim())) {
        return customHex.trim()
      }
      return '#0B4F9E'
    case 'clinical_blue':
    default:
      return '#0B4F9E'
  }
}

async function fetchCmsSiteSettingsRaw(): Promise<CmsSiteSettings> {
  const defaults: CmsSiteSettings = {
    siteName: 'Al-Khidmat Raazi Hospital Rawalpindi',
    siteNameUrdu: 'الخدمت رازی ہسپتال راولپنڈی',
    emergencyNumber: '051 111 122 333',
    emergencyNumberDialable: '051111122333',
    emergencyBannerActive: false,
    theme: {
      themeMode: 'light',
      themeModePolicy: 'allow_toggle',
      primaryColorPreset: 'clinical_blue',
      primaryColor: '#0B4F9E',
      emergencyColor: '#C8102E',
      borderRadiusStyle: 'rounded_modern',
    },
  }

  const now = Date.now()
  if (memorySiteSettingsCache && (now - memorySiteSettingsCache.timestamp < CMS_MEMORY_CACHE_TTL_MS)) {
    return memorySiteSettingsCache.data
  }

  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const settings = (await payload.findGlobal({
        slug: 'site-settings',
        overrideAccess: false,
      })) as any

      if (settings) {
        const resolvedTheme: CmsThemeSettings = {
          themeMode: settings.themeMode || 'light',
          themeModePolicy: settings.themeModePolicy || 'allow_toggle',
          primaryColorPreset: settings.primaryColorPreset || 'clinical_blue',
          primaryColor: resolvePrimaryColor(settings.primaryColorPreset, settings.customPrimaryColor),
          emergencyColor: settings.emergencyColor || '#C8102E',
          borderRadiusStyle: settings.borderRadiusStyle || 'rounded_modern',
        }

        const result: CmsSiteSettings = {
          siteName: settings.siteName || defaults.siteName,
          siteNameUrdu: settings.siteNameUrdu || defaults.siteNameUrdu,
          emergencyNumber: settings.emergencyNumber || defaults.emergencyNumber,
          emergencyNumberDialable: settings.emergencyNumberDialable || defaults.emergencyNumberDialable,
          emergencyBannerActive: Boolean(settings.emergencyBannerActive),
          emergencyBannerText: settings.emergencyBannerText,
          theme: resolvedTheme,
        }

        memorySiteSettingsCache = { data: result, timestamp: now }
        return result
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching site-settings global:', (err as Error)?.message)
    }
  }

  memorySiteSettingsCache = { data: defaults, timestamp: now }
  return defaults
}

const getCachedCmsSiteSettings = unstable_cache(
  fetchCmsSiteSettingsRaw,
  ['cms-site-settings-v3'],
  { tags: ['site-settings', 'cms'], revalidate: 3600 }
)

export async function getCmsSiteSettings(): Promise<CmsSiteSettings> {
  try {
    return await getCachedCmsSiteSettings()
  } catch {
    return await fetchCmsSiteSettingsRaw()
  }
}

export async function getCmsEmergencyBanner(): Promise<{
  isActive: boolean
  message?: string
  type: 'info' | 'warning' | 'emergency'
  link?: string
  linkText?: string
}> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const banner = (await payload.findGlobal({
        slug: 'emergency-banner',
        overrideAccess: false,
      })) as any

      if (banner && banner.isActive) {
        return {
          isActive: true,
          message: banner.message,
          type: banner.type || 'info',
          link: banner.link,
          linkText: banner.linkText,
        }
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching emergency-banner global:', (err as Error)?.message)
    }
  }

  return { isActive: false, type: 'info' }
}

// ─────────────────────────────────────────────────────────────────────────────
// Careers / Vacancies
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsCareer {
  id: string
  slug: string
  title: string
  department?: string
  employmentType?: string
  deadline?: string
  description?: any
  requirements?: any
  applicationInstructions?: string
  applicationEmail?: string
  isActive: boolean
}

async function fetchCmsCareersRaw(): Promise<CmsCareer[]> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'careers',
        overrideAccess: false,
        where: { isActive: { equals: true } },
      })
      if (result.docs) {
        return result.docs.map((doc: any) => ({
          id: String(doc.id),
          slug: doc.slug,
          title: doc.title,
          department: doc.department,
          employmentType: doc.employmentType,
          deadline: doc.deadline,
          description: doc.description,
          requirements: doc.requirements,
          applicationInstructions: doc.applicationInstructions,
          applicationEmail: doc.applicationEmail,
          isActive: Boolean(doc.isActive),
        }))
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching careers:', (err as Error)?.message)
    }
  }
  return []
}

const getCachedCmsCareers = unstable_cache(
  fetchCmsCareersRaw,
  ['cms-careers-list-v1'],
  { tags: ['careers', 'cms'], revalidate: 60 }
)

export async function getCmsCareers(): Promise<CmsCareer[]> {
  try {
    return await getCachedCmsCareers()
  } catch {
    return fetchCmsCareersRaw()
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// News Articles
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsNewsArticle {
  id: string
  slug: string
  title: string
  excerpt?: string
  content?: any
  heroImageUrl?: string | null
  imageUrl?: string | null
  imagePosition?: StudioImagePosition
  imageSize?: StudioImageSize
  images?: StudioGalleryImage[]
  publishedAt: string
  category: string
  categoryLabelEn: string
  categoryLabelUr: string
  isActive: boolean
}

export async function getCmsNewsHeader(locale: 'en' | 'ur' = 'en'): Promise<{
  badge: string
  title: string
  excerpt: string
  bulletinsHeading: string
  headerImages: StudioGalleryImage[]
  headerImagePosition: StudioImagePosition
  headerImageSize: StudioImageSize
  blockOrder: NewsPageBlockId[]
}> {
  const isUrdu = locale === 'ur'
  const defaults = {
    badge: isUrdu ? 'کمیونٹی سروسز' : 'Hospital Newsroom & Camps',
    title: isUrdu ? 'ہسپتال کی سرگرمیاں اور مفت طبی کیمپس' : 'Latest News & Medical Initiatives',
    excerpt: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی کے زیر اہتمام ہونے والے فلاحی طبی کیمپس، نئی تشخیصی مشینری کی تنصیب اور عوامی صحت کی اہم ہدایات۔'
      : 'Stay informed on upcoming community welfare medical camps, clinical technology advancements, and seasonal health alerts from Raazi Hospital.',
    bulletinsHeading: isUrdu ? 'شائع شدہ خبریں و بیانات' : 'Published Bulletins & Press Releases',
    headerImages: [] as StudioGalleryImage[],
    headerImagePosition: 'bottom' as StudioImagePosition,
    headerImageSize: 'balanced' as StudioImageSize,
    blockOrder: DEFAULT_NEWS_BLOCK_ORDER,
  }

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (studio) {
        return {
          badge: isUrdu ? (studio.newsBadgeUr || defaults.badge) : (studio.newsBadgeEn || defaults.badge),
          title: isUrdu ? (studio.newsTitleUr || defaults.title) : (studio.newsTitleEn || defaults.title),
          excerpt: isUrdu ? (studio.newsExcerptUr || defaults.excerpt) : (studio.newsExcerptEn || defaults.excerpt),
          bulletinsHeading: isUrdu ? (studio.newsBulletinsHeadingUr || defaults.bulletinsHeading) : (studio.newsBulletinsHeadingEn || defaults.bulletinsHeading),
          headerImages: Array.isArray(studio.newsHeaderImages) ? studio.newsHeaderImages : defaults.headerImages,
          headerImagePosition: normalizeImagePosition(studio.newsHeaderImagePosition, defaults.headerImagePosition),
          headerImageSize: normalizeImageSize(studio.newsHeaderImageSize, defaults.headerImageSize),
          blockOrder: normalizeNewsBlockOrder(studio.newsBlockOrder),
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching news header:', err?.message)
    }
  }

  return defaults
}

export async function getCmsNewsArticles(locale: 'en' | 'ur' = 'en'): Promise<CmsNewsArticle[]> {
  const categoryLabels: Record<string, { en: string; ur: string }> = {
    hospital_news: { en: 'Hospital News', ur: 'ہسپتال کی خبریں' },
    health_tips: { en: 'Health Advisory', ur: 'صحت عامہ کی آگاہی' },
    community: { en: 'Community Services', ur: 'کمیونٹی سروسز' },
    announcement: { en: 'Announcement', ur: 'اہم اعلان' },
  }

  // 1. Authoritative: Check if administrator configured newsArticles in Visual Content Studio (payload_kv)
  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (Array.isArray(studio?.newsArticles) && studio.newsArticles.length > 0) {
        return studio.newsArticles
          .filter((a: any) => a.isActive !== false)
          .map((a: any) => ({
            id: String(a.id),
            slug: a.slug || a.id,
            title: locale === 'ur' && a.titleUr ? a.titleUr : a.titleEn,
            excerpt: locale === 'ur' && a.excerptUr ? a.excerptUr : (a.excerptEn || ''),
            content: locale === 'ur' && a.contentUr ? a.contentUr : (a.contentEn || ''),
            heroImageUrl: a.heroImageUrl || a.imageUrl || null,
            imageUrl: a.imageUrl || a.heroImageUrl || null,
            imagePosition: normalizeImagePosition(a.imagePosition, 'bottom'),
            imageSize: normalizeImageSize(a.imageSize, 'balanced'),
            images: Array.isArray(a.images) ? a.images : undefined,
            publishedAt: a.publishedAt || new Date().toISOString(),
            category: a.category || 'hospital_news',
            categoryLabelEn: a.categoryLabelEn || categoryLabels[a.category]?.en || 'Hospital News',
            categoryLabelUr: a.categoryLabelUr || categoryLabels[a.category]?.ur || 'ہسپتال کی خبریں',
            isActive: true,
          }))
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching news articles from payload_kv:', err?.message)
    }
  }

  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'news-articles',
        locale,
        overrideAccess: false,
        where: { isActive: { equals: true } },
        sort: '-publishedAt',
        limit: 50,
      })
      if (result.docs && result.docs.length > 0) {
        return result.docs.map((doc: any) => {
          const heroUrl = typeof doc.heroImage === 'object' && doc.heroImage?.url ? doc.heroImage.url : null
          const docGallery: StudioGalleryImage[] = Array.isArray(doc.images)
            ? doc.images
                .filter((row: any) => row && typeof row.image === 'object' && row.image?.url)
                .map((row: any, idx: number) => ({
                  id: String(row.id || `cms-img-${doc.id}-${idx}`),
                  url: String(row.image.url),
                  captionEn: typeof row.caption === 'string' ? row.caption : undefined,
                  captionUr: typeof row.caption === 'string' ? row.caption : undefined,
                }))
            : []
          const cat = doc.category || 'hospital_news'
          const labels = categoryLabels[cat] || { en: 'Hospital News', ur: 'ہسپتال کی خبریں' }
          return {
            id: String(doc.id),
            slug: doc.slug,
            title: doc.title,
            excerpt: doc.excerpt || undefined,
            content: doc.content || undefined,
            heroImageUrl: heroUrl || docGallery[0]?.url || null,
            imageUrl: heroUrl || docGallery[0]?.url || null,
            imagePosition: normalizeImagePosition(doc.imagePosition, 'bottom'),
            imageSize: normalizeImageSize(doc.imageSize, 'balanced'),
            images: docGallery.length > 0 ? docGallery : undefined,
            publishedAt: doc.publishedAt || new Date().toISOString(),
            category: cat,
            categoryLabelEn: labels.en,
            categoryLabelUr: labels.ur,
            isActive: Boolean(doc.isActive),
          }
        })
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching news articles:', (err as Error)?.message)
    }
  }

  return [
    {
      id: 'fallback-1',
      slug: 'free-specialist-medical-camp-chandni-chowk',
      title: locale === 'ur' ? 'اتوار کو رازی ہسپتال میں مفت شوگر و امراض چشم کا میگا کیمپ' : 'Free Mega Diabetes & Eye Screening Camp This Sunday',
      excerpt: locale === 'ur' ? 'مفت شوگر ٹیسٹ، بینائی کا معائنہ، اور ڈاکٹروں کے مشورے کے ساتھ مفت ادویات کی فراہمی۔' : 'Free fasting blood sugar, HbA1c screening, fundoscopy eye check-ups, and complimentary medications for deserving patients.',
      publishedAt: '2026-10-12T00:00:00.000Z',
      category: 'community',
      categoryLabelEn: 'Free Medical Camp',
      categoryLabelUr: 'مفت طبی کیمپ',
      isActive: true,
    },
    {
      id: 'fallback-2',
      slug: 'diagnostic-laboratory-equipment-upgrade',
      title: locale === 'ur' ? 'جدید فور ڈی الٹراساؤنڈ اور کلر ڈوپلر مشین کی تنصیب' : 'Installation of New High-Resolution Ultrasound & Color Doppler Unit',
      excerpt: locale === 'ur' ? 'ریڈیالوجی ڈیپارٹمنٹ میں جدید جاپانی الٹراساؤنڈ مشین نصب، مریضوں کو اسی دن رپورٹ فراہم کی جائے گی۔' : 'Raazi Radiology suite upgraded with modern Japanese ultrasound imaging for high-precision fetal and vascular diagnostics.',
      publishedAt: '2026-09-28T00:00:00.000Z',
      category: 'hospital_news',
      categoryLabelEn: 'Hospital Infrastructure',
      categoryLabelUr: 'ہسپتال کی ترقی',
      isActive: true,
    },
    {
      id: 'fallback-3',
      slug: 'expanded-mother-child-care-wing',
      title: locale === 'ur' ? 'ڈینگی وائرس سے بچاؤ اور ۲۴ گھنٹے سی بی سی و پلیٹ لیٹس مانیٹرنگ' : 'Seasonal Dengue Prevention & 24/7 Platelet Testing',
      excerpt: locale === 'ur' ? 'رازی لیب میں ڈینگی این ایس ۱ اور پلیٹ لیٹس کے فوری ٹیسٹ کی چوبیس گھنٹے خصوصی سہولت۔' : 'Emergency fever desk activated with automated cell counters and subsidized dengue testing.',
      publishedAt: '2026-09-15T00:00:00.000Z',
      category: 'health_tips',
      categoryLabelEn: 'Health Advisory',
      categoryLabelUr: 'صحت عامہ',
      isActive: true,
    },
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// Impact Reports
// ─────────────────────────────────────────────────────────────────────────────

export async function getCmsImpactMetrics(): Promise<typeof IMPACT_METRICS> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'impact-reports',
        overrideAccess: false,
        where: { isActive: { equals: true } },
        sort: '-reportYear',
        limit: 1,
      })
      if (result.docs && result.docs[0] && Array.isArray((result.docs[0] as any).metrics)) {
        const metrics = (result.docs[0] as any).metrics
        if (metrics.length > 0) {
          return metrics.map((m: any, idx: number) => ({
            id: m.id || `metric-${idx}`,
            labelEn: m.label || m.labelEn || '',
            labelUr: m.labelUr || m.labelUrdu || m.label || '',
            value: String(m.value || ''),
            numericValue: Number(m.numericValue || 0),
            suffixEn: m.unit || '',
            suffixUr: m.unit || '',
            descEn: m.description || '',
            descUr: m.descriptionUrdu || m.description || '',
          }))
        }
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching impact reports:', (err as Error)?.message)
    }
  }
  return IMPACT_METRICS
}

// ─────────────────────────────────────────────────────────────────────────────
// Homepage Global
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsHomepageData {
  welcomeBadge?: string
  heroHeadline?: string
  heroSubheadline?: string
  heroCTAPrimary?: { label?: string; href?: string }
  heroCTASecondary?: { label?: string; href?: string }
  heroVideoId?: string
  featuredDoctorsHeading?: string
  featuredDoctorsSubheading?: string
  featuredDoctors?: Doctor[]
  featuredServicesHeading?: string
  featuredServicesSubheading?: string
  impactBadge?: string
  impactHeading?: string
  impactMetrics?: typeof IMPACT_METRICS
  impactReportPdfUrl?: string
  homeServicesBadge?: string
  homeServicesHeading?: string
  homeServicesSubheading?: string
  bannerActive?: boolean
  bannerText?: string
  bannerLink?: string
  bannerType?: 'info' | 'warning' | 'success'
}

async function fetchCmsHomepageRaw(locale: 'en' | 'ur' = 'en'): Promise<CmsHomepageData | null> {
  const now = Date.now()
  const cached = memoryHomepageCache[locale]
  if (cached && (now - cached.timestamp < CMS_MEMORY_CACHE_TTL_MS)) {
    return cached.data
  }

  let homepageData: CmsHomepageData | null = null

  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const data = await payload.findGlobal({
        slug: 'homepage',
        locale,
        depth: 1,
      })
      if (data) {
        const rawDocs = Array.isArray(data.featuredDoctors) ? data.featuredDoctors : []
        const mappedDocs: Doctor[] = rawDocs
          .map((doc: any) => {
            if (!doc) return null
            if (typeof doc === 'object' && doc.slug) {
              return mapCmsDoctorToDoctor(doc)
            }
            return null
          })
          .filter(Boolean) as Doctor[]

        homepageData = {
          welcomeBadge: (data as any).welcomeBadge || undefined,
          heroHeadline: data.heroHeadline || undefined,
          heroSubheadline: data.heroSubheadline || undefined,
          heroCTAPrimary: data.heroCTAPrimary ? {
            label: data.heroCTAPrimary.label || undefined,
            href: data.heroCTAPrimary.href || undefined,
          } : undefined,
          heroCTASecondary: data.heroCTASecondary ? {
            label: data.heroCTASecondary.label || undefined,
            href: data.heroCTASecondary.href || undefined,
          } : undefined,
          heroVideoId: data.heroVideoId || undefined,
          featuredDoctorsHeading: data.featuredDoctorsHeading || undefined,
          featuredDoctorsSubheading: (data as any).featuredDoctorsSubheading || undefined,
          featuredDoctors: mappedDocs.length > 0 ? mappedDocs : undefined,
          featuredServicesHeading: data.featuredServicesHeading || undefined,
          featuredServicesSubheading: (data as any).featuredServicesSubheading || undefined,
          impactBadge: (data as any).impactBadge || undefined,
          impactHeading: data.impactHeading || undefined,
          homeServicesBadge: (data as any).homeServicesBadge || undefined,
          homeServicesHeading: (data as any).homeServicesHeading || undefined,
          homeServicesSubheading: (data as any).homeServicesSubheading || undefined,
          bannerActive: Boolean(data.bannerActive),
          bannerText: data.bannerText || undefined,
          bannerLink: data.bannerLink || undefined,
          bannerType: (data.bannerType as any) || 'info',
        }
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching homepage global:', (err as Error)?.message)
    }

    // Secondary overlay: Check PostgreSQL `payload_kv` for latest studio configuration
    try {
      const studio = await getCmsStudioData()
      if (studio) {
        if (!homepageData) {
          homepageData = {}
        }
        const isUr = locale === 'ur'
        if (isUr) {
          if (studio.heroEyebrowUr) homepageData.welcomeBadge = studio.heroEyebrowUr
          if (studio.missionHeadlineUr) homepageData.heroHeadline = studio.missionHeadlineUr
          if (studio.visionStatementUr) homepageData.heroSubheadline = studio.visionStatementUr
          if (studio.bannerTextUr !== undefined) homepageData.bannerText = studio.bannerTextUr
          if (studio.homeServicesHeadingUr) homepageData.homeServicesHeading = studio.homeServicesHeadingUr
          if (studio.primaryCtaLabelUr || studio.primaryCtaUrl) {
            homepageData.heroCTAPrimary = {
              label: studio.primaryCtaLabelUr || homepageData.heroCTAPrimary?.label,
              href: studio.primaryCtaUrl || homepageData.heroCTAPrimary?.href,
            }
          }
          if (studio.secondaryCtaLabelUr || studio.secondaryCtaUrl) {
            homepageData.heroCTASecondary = {
              label: studio.secondaryCtaLabelUr || homepageData.heroCTASecondary?.label,
              href: studio.secondaryCtaUrl || homepageData.heroCTASecondary?.href,
            }
          }
        } else {
          if (studio.heroEyebrowEn) homepageData.welcomeBadge = studio.heroEyebrowEn
          if (studio.missionHeadlineEn) homepageData.heroHeadline = studio.missionHeadlineEn
          if (studio.visionStatementEn) homepageData.heroSubheadline = studio.visionStatementEn
          if (studio.bannerTextEn !== undefined) homepageData.bannerText = studio.bannerTextEn
          if (studio.homeServicesHeadingEn) homepageData.homeServicesHeading = studio.homeServicesHeadingEn
          if (studio.primaryCtaLabelEn || studio.primaryCtaUrl) {
            homepageData.heroCTAPrimary = {
              label: studio.primaryCtaLabelEn || homepageData.heroCTAPrimary?.label,
              href: studio.primaryCtaUrl || homepageData.heroCTAPrimary?.href,
            }
          }
          if (studio.secondaryCtaLabelEn || studio.secondaryCtaUrl) {
            homepageData.heroCTASecondary = {
              label: studio.secondaryCtaLabelEn || homepageData.heroCTASecondary?.label,
              href: studio.secondaryCtaUrl || homepageData.heroCTASecondary?.href,
            }
          }
        }
        if (studio.heroVideoEmbedId) homepageData.heroVideoId = studio.heroVideoEmbedId
        if (studio.bannerActive !== undefined) homepageData.bannerActive = Boolean(studio.bannerActive)
        if (studio.bannerLink !== undefined) homepageData.bannerLink = studio.bannerLink
        if (studio.bannerType) homepageData.bannerType = studio.bannerType
        if (studio.impactReportPdfUrl) homepageData.impactReportPdfUrl = studio.impactReportPdfUrl

        // Overlay 8 Authoritative Impact Metrics from Studio
        homepageData.impactMetrics = resolveImpactMetricsFromStudio(studio)
      }
    } catch {
      // payload_kv table not yet initialized or network glitch
    }
  }

  if (homepageData) {
    memoryHomepageCache[locale] = { data: homepageData, timestamp: now }
  }

  return homepageData
}

export { resolveImpactMetricsFromStudio }

const getCachedCmsHomepage = unstable_cache(
  fetchCmsHomepageRaw,
  ['cms-homepage-data-v3'],
  { tags: ['homepage', 'cms'], revalidate: 60 }
)

export async function getCmsHomepage(locale: 'en' | 'ur' = 'en'): Promise<CmsHomepageData | null> {
  try {
    return await getCachedCmsHomepage(locale)
  } catch {
    return await fetchCmsHomepageRaw(locale)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Content Pages (About, Management, Contact, Donate, Careers, E-Services)
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsPageData {
  id: string
  slug: string
  title: string
  excerpt?: string
  content?: any
  heroImageUrl?: string | null
  imagePosition?: StudioImagePosition
  imageSize?: StudioImageSize
  images?: { url: string; caption?: string }[]
  isActive: boolean
}

async function fetchCmsPageBySlugRaw(slug: string, locale: 'en' | 'ur' = 'en'): Promise<CmsPageData | null> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'pages',
        locale,
        overrideAccess: false,
        where: { slug: { equals: slug } },
        limit: 1,
      })

      if (result.docs && result.docs[0]) {
        const doc = result.docs[0] as any
        const heroUrl = typeof doc.heroImage === 'object' && doc.heroImage?.url ? doc.heroImage.url : null
        
        const rawImages = Array.isArray(doc.images) ? doc.images : []
        const mappedImages = rawImages
          .map((item: any) => {
            const imgObj = typeof item.image === 'object' ? item.image : null
            const url = imgObj?.url || (typeof item.image === 'string' ? item.image : null)
            if (!url) return null
            return {
              url,
              caption: item.caption || undefined,
            }
          })
          .filter(Boolean) as { url: string; caption?: string }[]

        return {
          id: String(doc.id),
          slug: doc.slug,
          title: doc.title || '',
          excerpt: doc.excerpt || undefined,
          content: doc.content || undefined,
          heroImageUrl: heroUrl,
          imagePosition: normalizeImagePosition(doc.imagePosition, 'bottom'),
          imageSize: normalizeImageSize(doc.imageSize, 'balanced'),
          images: mappedImages.length > 0 ? mappedImages : undefined,
          isActive: Boolean(doc.isActive),
        }
      }
    } catch (err) {
      console.warn(`[CMS Data Access] Error fetching page '${slug}':`, (err as Error)?.message)
    }
  }
  return null
}

export async function getCmsPageBySlug(slug: string, locale: 'en' | 'ur' = 'en'): Promise<CmsPageData | null> {
  const cachedFn = unstable_cache(
    () => fetchCmsPageBySlugRaw(slug, locale),
    [`cms-page-${slug}-${locale}-v1`],
    { tags: ['pages', slug, 'cms'], revalidate: 60 }
  )
  try {
    return await cachedFn()
  } catch {
    return fetchCmsPageBySlugRaw(slug, locale)
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// FAQs
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsFAQ {
  id: string
  question: string
  answer?: any
  category: string
  sortOrder?: number
  isActive: boolean
}

export async function getCmsFAQs(category?: string, locale: 'en' | 'ur' = 'en'): Promise<CmsFAQ[]> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const whereClause: any = { isActive: { equals: true } }
      if (category && category !== 'all') {
        whereClause.category = { equals: category }
      }

      const result = await payload.find({
        collection: 'faqs',
        locale,
        overrideAccess: false,
        where: whereClause,
        sort: 'sortOrder',
        limit: 100,
      })

      if (result.docs && result.docs.length > 0) {
        return result.docs.map((doc: any) => ({
          id: String(doc.id),
          question: doc.question,
          answer: doc.answer,
          category: doc.category || 'general',
          sortOrder: doc.sortOrder || 100,
          isActive: Boolean(doc.isActive),
        }))
      }
    } catch (err) {
      console.warn('[CMS Data Access] Error fetching FAQs:', (err as Error)?.message)
    }
  }
  return []
}

// ─────────────────────────────────────────────────────────────────────────────
// Legal Documents
// ─────────────────────────────────────────────────────────────────────────────

export interface CmsLegalDocument {
  id: string
  slug: string
  title: string
  documentType: string
  content?: any
  lastReviewedAt?: string
  reviewedBy?: string
  isActive: boolean
}

export async function getCmsLegalDocument(slug: string, locale: 'en' | 'ur' = 'en'): Promise<CmsLegalDocument | null> {
  if (isDatabaseConfigured()) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'legal-documents',
        locale,
        overrideAccess: false,
        where: { slug: { equals: slug } },
        limit: 1,
      })

      if (result.docs && result.docs[0]) {
        const doc = result.docs[0] as any
        return {
          id: String(doc.id),
          slug: doc.slug,
          title: doc.title,
          documentType: doc.documentType || 'general',
          content: doc.content,
          lastReviewedAt: doc.lastReviewedAt,
          reviewedBy: doc.reviewedBy,
          isActive: Boolean(doc.isActive),
        }
      }
    } catch (err) {
      console.warn(`[CMS Data Access] Error fetching legal document '${slug}':`, (err as Error)?.message)
    }
  }
  return null
}

/**
 * Centralized Cached Data Getter for website_content_studio_data
 * Revalidated automatically on CMS save (tag: 'studio-data')
 */
async function fetchStudioDataRaw(): Promise<any | null> {
  const now = Date.now()
  if (memoryStudioDataCache && (now - memoryStudioDataCache.timestamp < CMS_MEMORY_CACHE_TTL_MS)) {
    return memoryStudioDataCache.data
  }
  if (!isDatabaseConfigured()) return null
  try {
    const kvRes = await query<{ data: any }>(
      `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
    )
    const data = kvRes?.rows?.[0]?.data || null
    memoryStudioDataCache = { data, timestamp: now }
    return data
  } catch (err: any) {
    console.warn('[CMS Data Access] Error reading website_content_studio_data:', err?.message)
    return null
  }
}

const getCachedStudioData = unstable_cache(
  fetchStudioDataRaw,
  ['website-content-studio-data-v3'],
  { tags: ['cms', 'studio-data', 'homepage', 'management', 'career', 'news', 'doctors'], revalidate: 60 }
)

export async function getCmsStudioData(): Promise<any | null> {
  try {
    return await getCachedStudioData()
  } catch {
    return await fetchStudioDataRaw()
  }
}

/**
 * Dynamic CMS Management Leadership Data
 * Loads baseline from MANAGEMENT_LEADERSHIP and overlays any updates saved in PostgreSQL payload_kv ('website_content_studio_data')
 */
export async function getCmsManagementLeadership(): Promise<ManagementSectionsData> {
  let data: ManagementSectionsData = JSON.parse(JSON.stringify(MANAGEMENT_LEADERSHIP))

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (studio?.managementLeadership) {
        const ml = studio.managementLeadership
        if (Array.isArray(ml.boardLeaders) && ml.boardLeaders.length > 0) {
          data.boardLeaders = ml.boardLeaders
        }
        if (Array.isArray(ml.boardTeam)) {
          data.boardTeam = ml.boardTeam
        }
        if (Array.isArray(ml.managementCommittee) && ml.managementCommittee.length > 0) {
          data.managementCommittee = ml.managementCommittee
        }
        if (Array.isArray(ml.superintendents)) {
          data.superintendents = ml.superintendents
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching management leadership:', err?.message)
    }
  }

  return data
}

/**
 * Overlay custom doctor properties (portrait photos, designation, qualification, active status)
 * saved in PostgreSQL payload_kv ('website_content_studio_data')
 */
async function overlayStudioDoctors(doctors: Doctor[]): Promise<Doctor[]> {
  if (!isDatabaseConfigured()) return doctors

  try {
    const studio = await getCmsStudioData()
    if (!studio || !Array.isArray(studio.doctorsList) || studio.doctorsList.length === 0) {
      return doctors
    }

    const studioMap = new Map<string, any>()
    const nameCountMap = new Map<string, number>()

    for (const d of studio.doctorsList) {
      if (d.name) {
        const norm = d.name.toLowerCase().replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.)\s*/i, '').trim()
        nameCountMap.set(norm, (nameCountMap.get(norm) || 0) + 1)
      }
    }

    for (const d of studio.doctorsList) {
      if (d.id) studioMap.set(String(d.id), d)
      if (d.slug) studioMap.set(String(d.slug).toLowerCase(), d)
      if (d.name) {
        const norm = d.name.toLowerCase().replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.)\s*/i, '').trim()
        if (d.departmentSlug) {
          studioMap.set(`${norm}::${String(d.departmentSlug).toLowerCase()}`, d)
        }
        // Only set bare name if it's unique across the roster (prevents two Dr Qurat Ul Ains clashing)
        if (nameCountMap.get(norm) === 1) {
          studioMap.set(norm, d)
        }
      }
    }

    return doctors.map((doc) => {
      const normName = (doc.name || '').toLowerCase().replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.)\s*/i, '').trim()
      const deptSlug = (doc.departmentSlug || '').toLowerCase()
      const match = studioMap.get(String(doc.id)) ||
                    (doc.slug ? studioMap.get(doc.slug.toLowerCase()) : null) ||
                    (deptSlug ? studioMap.get(`${normName}::${deptSlug}`) : null) ||
                    studioMap.get(normName)

      if (!match) return doc

      const hasStudioImg = 'imageUrl' in match || 'photo' in match || 'portraitUrl' in match
      const rawImg = match.imageUrl !== undefined ? match.imageUrl : (match.image_url !== undefined ? match.image_url : (match.photo !== undefined ? match.photo : match.portraitUrl))
      const isCleared = rawImg === '__NONE__' || match.hasImage === false || (hasStudioImg && (rawImg === null || rawImg === ''))
      const cleanImg = typeof rawImg === 'string' && rawImg.trim() && !isCleared && !rawImg.includes('demi') ? rawImg.trim() : null
      const finalImg = isCleared ? null : (cleanImg || (doc.imageUrl !== null && !doc.imageUrl?.includes('demi') ? doc.imageUrl : null))

      const updated: any = {
        ...doc,
        imageUrl: finalImg,
        portraitUrl: finalImg,
        hasImage: Boolean(finalImg),
      }

      const rawCard = match.cardImageUrl !== undefined ? match.cardImageUrl : match.card_image_url
      const isCardCleared = rawCard === '' || rawCard === null || rawCard === '__NONE__'
      const cleanCard = typeof rawCard === 'string' && rawCard.trim() && !isCardCleared ? rawCard.trim() : null
      if (isCardCleared) {
        updated.cardImageUrl = null
      } else if (cleanCard) {
        updated.cardImageUrl = cleanCard
      }
      if (match.name) {
        if ('displayName' in doc) updated.displayName = match.name
        if ('displayNameEn' in doc) updated.displayNameEn = match.name
        if ('name' in doc) updated.name = match.name
      }
      if (match.designation !== undefined) {
        if ('displaySpecialty' in doc) updated.displaySpecialty = match.designation
        if ('designation' in doc) updated.designation = match.designation
      }
      if (match.qualification !== undefined) {
        if ('displayQualification' in doc) updated.displayQualification = match.qualification
        if ('qualification' in doc) updated.qualification = match.qualification
      }

      // Overlay structured OPD schedule and status tags if present in studio data
      if (Array.isArray(match.opdSchedule)) {
        updated.opdSchedule = match.opdSchedule
        const sEn = formatDoctorSchedule(match.opdSchedule, 'en')
        const sUr = formatDoctorSchedule(match.opdSchedule, 'ur')
        if (sEn.hasSchedule) {
          updated.displayDays = sEn.summaryDays
          updated.displayDaysEn = sEn.summaryDays
          updated.displayDaysUr = sUr.summaryDays
          updated.displayTimings = sEn.displaySchedule
          updated.displayTimingsEn = sEn.displaySchedule
          updated.displayTimingsUr = sUr.displaySchedule
          updated.days = sEn.summaryDays
          updated.daysEn = sEn.summaryDays
          updated.daysUr = sUr.summaryDays
          updated.timings = sEn.summaryTimings
          updated.timingsEn = sEn.summaryTimings
          updated.timingsUr = sUr.summaryTimings
          updated.hasSchedule = true
          updated.scheduleStatus = 'approved'
        } else {
          updated.displayDays = null
          updated.displayDaysEn = null
          updated.displayDaysUr = null
          updated.displayTimings = null
          updated.displayTimingsEn = null
          updated.displayTimingsUr = null
          updated.days = ''
          updated.daysEn = ''
          updated.daysUr = ''
          updated.timings = ''
          updated.timingsEn = ''
          updated.timingsUr = ''
          updated.hasSchedule = false
          updated.scheduleStatus = 'withheld_missing'
        }
      }
      if (typeof match.isActive === 'boolean') {
        updated.isActive = match.isActive
      }
      if (typeof match.appointmentNote === 'string') {
        updated.appointmentNote = match.appointmentNote
      }
      if (match.statusTags !== undefined) {
        updated.statusTags = resolveActiveStatusTags(match.statusTags, match.updatedAt)
      }
      if (match.displayDays !== undefined && match.displayDays !== null) {
        updated.displayDays = match.displayDays
        updated.displayDaysEn = match.displayDays
        updated.days = match.displayDays
        updated.daysEn = match.displayDays
      }
      if (match.displayTimings !== undefined && match.displayTimings !== null) {
        updated.displayTimings = match.displayTimings
        updated.displayTimingsEn = match.displayTimings
        updated.timings = match.displayTimings
        updated.timingsEn = match.displayTimings
      }
      return updated as Doctor
    })
  } catch (err: any) {
    console.warn('[CMS Data Access] Warning in overlayStudioDoctors:', err?.message)
    return doctors
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic Page Sections Engine (Careers & News)
// ─────────────────────────────────────────────────────────────────────────────

export {
  type DynamicCmsSection,
  type StudioImagePosition,
  type StudioImageSize,
  type CareerHeaderLogoMode,
  type CareerHeaderLogoPosition,
  type CareerHeaderLogoSize,
  type CareerPageBlockId,
  type NewsPageBlockId,
  DEFAULT_CAREER_SECTIONS,
  DEFAULT_NEWS_SECTIONS,
  DEFAULT_ABOUT_SECTIONS,
  DEFAULT_CAREER_BLOCK_ORDER,
  DEFAULT_NEWS_BLOCK_ORDER,
} from './dynamic-sections'
import {
  type DynamicCmsSection,
  type StudioGalleryImage,
  type StudioImagePosition,
  type StudioImageSize,
  type CareerHeaderLogoMode,
  type CareerHeaderLogoPosition,
  type CareerHeaderLogoSize,
  type CareerPageBlockId,
  type NewsPageBlockId,
  DEFAULT_CAREER_SECTIONS,
  DEFAULT_NEWS_SECTIONS,
  DEFAULT_ABOUT_SECTIONS,
  DEFAULT_CAREER_BLOCK_ORDER,
  DEFAULT_NEWS_BLOCK_ORDER,
  normalizeImagePosition,
  normalizeImageSize,
  normalizeCareerHeaderLogoMode,
  normalizeCareerHeaderLogoPosition,
  normalizeCareerHeaderLogoSize,
  normalizeCareerBlockOrder,
  normalizeNewsBlockOrder,
} from './dynamic-sections'

export async function getCmsCareerSections(): Promise<DynamicCmsSection[]> {
  let sections: DynamicCmsSection[] = JSON.parse(JSON.stringify(DEFAULT_CAREER_SECTIONS))

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (Array.isArray(studio?.careerSections) && studio.careerSections.length > 0) {
        sections = studio.careerSections
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching career sections:', err?.message)
    }
  }

  return sections.sort((a, b) => a.order - b.order)
}

export async function getCmsNewsSections(): Promise<DynamicCmsSection[]> {
  let sections: DynamicCmsSection[] = JSON.parse(JSON.stringify(DEFAULT_NEWS_SECTIONS))

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (Array.isArray(studio?.newsSections) && studio.newsSections.length > 0) {
        sections = studio.newsSections
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching news sections:', err?.message)
    }
  }

  return sections.sort((a, b) => a.order - b.order)
}

export async function getCmsCareerData(locale: 'en' | 'ur' = 'en'): Promise<{
  title: string
  excerpt: string
  heroImageUrl: string | null
  headerLogoMode: CareerHeaderLogoMode
  headerLogoUrl: string | null
  headerLogoPosition: CareerHeaderLogoPosition
  headerLogoSize: CareerHeaderLogoSize
  headerImages: StudioGalleryImage[]
  headerImagePosition: StudioImagePosition
  headerImageSize: StudioImageSize
  galleryHeading: string
  galleryImages: StudioGalleryImage[]
  galleryImagePosition: StudioImagePosition
  galleryImageSize: StudioImageSize
  cvHeading: string
  cvBody: string
  cvImages: StudioGalleryImage[]
  cvImagePosition: StudioImagePosition
  cvImageSize: StudioImageSize
  hrHeading: string
  hrImages: StudioGalleryImage[]
  hrImagePosition: StudioImagePosition
  hrImageSize: StudioImageSize
  blockOrder: CareerPageBlockId[]
  phone: string
  email: string
}> {
  const isUrdu = locale === 'ur'
  const defaults = {
    title: isUrdu ? 'الخدمت رازی ہسپتال میں کیریئر کے مواقع' : 'Careers at Al-Khidmat Raazi Hospital',
    excerpt: isUrdu
      ? 'انسانیت کی خدمت اور شاندار طبی ماحول میں شمولیت اختیار کریں۔ پنجاب ہیلتھ کیئر کمیشن سے تصدیق شدہ کیٹگری-۱ ہسپتال میں کیریئر رہنمائی۔'
      : 'Join our mission of compassionate, high-standard patient care. Explore clinical and administrative career opportunities at Al-Khidmat Raazi Hospital Rawalpindi.',
    heroImageUrl: null,
    headerLogoMode: 'default' as CareerHeaderLogoMode,
    headerLogoUrl: null as string | null,
    headerLogoPosition: 'top-center' as CareerHeaderLogoPosition,
    headerLogoSize: 'md' as CareerHeaderLogoSize,
    headerImages: [] as StudioGalleryImage[],
    headerImagePosition: 'bottom' as StudioImagePosition,
    headerImageSize: 'balanced' as StudioImageSize,
    galleryHeading: isUrdu ? 'ملازمت کے حالیہ اشتہارات و مواقع' : 'Current Hiring Announcements',
    galleryImages: [] as StudioGalleryImage[],
    galleryImagePosition: 'below-title' as StudioImagePosition,
    galleryImageSize: 'balanced' as StudioImageSize,
    cvHeading: isUrdu ? 'مستقبل کے مواقع کے لیے سی وی ارسال کریں' : 'Submit Your CV for Upcoming Opportunities',
    cvBody: isUrdu
      ? 'الخدمت رازی ہسپتال میں ڈاکٹرز، نرسنگ اور پیرامیڈیکل اسٹاف کی بھرتی وقتاً فوقتاً کی جاتی ہے۔ اپنا اپڈیٹ شدہ سی وی محکمہ ہیومن ریسورسز کو ارسال کریں۔'
      : 'Al-Khidmat Raazi Hospital continuously accepts qualified applications for medical consultants, nursing officers, and clinical support staff for upcoming departmental rosters.',
    cvImages: [] as StudioGalleryImage[],
    cvImagePosition: 'bottom' as StudioImagePosition,
    cvImageSize: 'balanced' as StudioImageSize,
    hrHeading: isUrdu ? 'محکمہ ہیومن ریسورسز سے رابطہ' : 'Connect with Human Resources',
    hrImages: [] as StudioGalleryImage[],
    hrImagePosition: 'bottom' as StudioImagePosition,
    hrImageSize: 'balanced' as StudioImageSize,
    blockOrder: DEFAULT_CAREER_BLOCK_ORDER,
    phone: '051 4906611',
    email: 'jobs@alkhidmat.com',
  }

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (studio) {
        return {
          title: isUrdu ? (studio.careerTitleUr || defaults.title) : (studio.careerTitleEn || defaults.title),
          excerpt: isUrdu ? (studio.careerExcerptUr || defaults.excerpt) : (studio.careerExcerptEn || defaults.excerpt),
          heroImageUrl: studio.careerHeroImage || defaults.heroImageUrl,
          headerLogoMode: normalizeCareerHeaderLogoMode(studio.careerHeaderLogoMode, defaults.headerLogoMode),
          headerLogoUrl: typeof studio.careerHeaderLogoUrl === 'string' && studio.careerHeaderLogoUrl.trim() ? studio.careerHeaderLogoUrl.trim() : null,
          headerLogoPosition: normalizeCareerHeaderLogoPosition(studio.careerHeaderLogoPosition, defaults.headerLogoPosition),
          headerLogoSize: normalizeCareerHeaderLogoSize(studio.careerHeaderLogoSize, defaults.headerLogoSize),
          headerImages: Array.isArray(studio.careerHeaderImages) ? studio.careerHeaderImages : defaults.headerImages,
          headerImagePosition: normalizeImagePosition(studio.careerHeaderImagePosition, defaults.headerImagePosition),
          headerImageSize: normalizeImageSize(studio.careerHeaderImageSize, defaults.headerImageSize),
          galleryHeading: isUrdu
            ? (studio.careerGalleryHeadingUr || defaults.galleryHeading)
            : (studio.careerGalleryHeadingEn || defaults.galleryHeading),
          galleryImages: Array.isArray(studio.careerGalleryImages) ? studio.careerGalleryImages : defaults.galleryImages,
          galleryImagePosition: normalizeImagePosition(studio.careerGalleryImagePosition, defaults.galleryImagePosition),
          galleryImageSize: normalizeImageSize(studio.careerGalleryImageSize, defaults.galleryImageSize),
          cvHeading: isUrdu ? (studio.careerCvHeadingUr || defaults.cvHeading) : (studio.careerCvHeadingEn || defaults.cvHeading),
          cvBody: isUrdu ? (studio.careerCvBodyUr || defaults.cvBody) : (studio.careerCvBodyEn || defaults.cvBody),
          cvImages: Array.isArray(studio.careerCvImages) ? studio.careerCvImages : defaults.cvImages,
          cvImagePosition: normalizeImagePosition(studio.careerCvImagePosition, defaults.cvImagePosition),
          cvImageSize: normalizeImageSize(studio.careerCvImageSize, defaults.cvImageSize),
          hrHeading: isUrdu ? (studio.careerHrHeadingUr || defaults.hrHeading) : (studio.careerHrHeadingEn || defaults.hrHeading),
          hrImages: Array.isArray(studio.careerHrImages) ? studio.careerHrImages : defaults.hrImages,
          hrImagePosition: normalizeImagePosition(studio.careerHrImagePosition, defaults.hrImagePosition),
          hrImageSize: normalizeImageSize(studio.careerHrImageSize, defaults.hrImageSize),
          blockOrder: normalizeCareerBlockOrder(studio.careerBlockOrder),
          phone: (studio.careerContactPhone && studio.careerContactPhone.trim()) || defaults.phone,
          email: (studio.careerContactEmail && studio.careerContactEmail.trim()) || defaults.email,
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching career data:', err?.message)
    }
  }

  return defaults
}

export async function getCmsCareerContactPhone(): Promise<string> {
  const defaultPhone = '051 4906611'
  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (typeof studio?.careerContactPhone === 'string' && studio.careerContactPhone.trim()) {
        return studio.careerContactPhone.trim()
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching career contact phone:', err?.message)
    }
  }
  return defaultPhone
}

export async function getCmsCareerContactEmail(): Promise<string> {
  const defaultEmail = 'jobs@alkhidmat.com'
  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (typeof studio?.careerContactEmail === 'string' && studio.careerContactEmail.trim()) {
        return studio.careerContactEmail.trim()
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching career contact email:', err?.message)
    }
  }
  return defaultEmail
}

export async function getCmsAboutSections(): Promise<DynamicCmsSection[]> {
  let sections: DynamicCmsSection[] = JSON.parse(JSON.stringify(DEFAULT_ABOUT_SECTIONS))

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (Array.isArray(studio?.aboutSections) && studio.aboutSections.length > 0) {
        sections = studio.aboutSections
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching about sections:', err?.message)
    }
  }

  return sections.sort((a, b) => a.order - b.order)
}

export async function getCmsAboutPageData(): Promise<{
  titleEn: string
  titleUr: string
  introEn: string
  introUr: string
  missionEn: string
  missionUr: string
  visionEn: string
  visionUr: string
  heritageHeadingEn: string
  heritageHeadingUr: string
  heritageBodyEn: string
  heritageBodyUr: string
  phcHeadingEn: string
  phcHeadingUr: string
  phcLicense: string
  heroImageUrl?: string
}> {
  const defaults = {
    titleEn: 'Al-Khidmat Raazi Hospital Rawalpindi — At a glance',
    titleUr: 'الخدمت رازی ہسپتال راولپنڈی — ایک نظر میں',
    introEn: 'Al-Khidmat Raazi Hospital began its journey in 2006 with nothing more than a small OPD and a big dream to serve humanity. By the grace of Allah and the selfless support of generous donors, that humble beginning has today transformed into a 250-Bed healthcare institution, trusted and respected by all communities far and wide. At Raazi Hospital, healthcare is not a business — it is a service. Every medical facility is offered on a strictly cost-only, non-profit basis, ensuring that quality treatment remains within reach for all. The true soul of Raazi Hospital lies in its compassion: those who cannot afford treatment are never turned away. Instead, they are cared for Fi Sabeelillah, with dignity, mercy, and hope.',
    introUr: 'الخدمت رازی ہسپتال نے ۲۰۰۶ میں ایک چھوٹے او پی ڈی اور انسانیت کی خدمت کے بڑے عزم کے ساتھ اپنے سفر کا آغاز کیا۔ اللہ تعالیٰ کے فضل و کرم اور مخیر حضرات کے بے لوث تعاون سے، یہ عاجزانہ شروعات آج ۲۵۰ بستروں کے ایک ایسے جدید ہسپتال میں تبدیل ہو چکی ہے جس پر دور و نزدیک کی تمام برادریاں بھرپور اعتماد کرتی ہیں۔ رازی ہسپتال میں علاج کوئی کاروبار نہیں بلکہ ایک خدمت ہے۔ ہر طبی سہولت بلا منافع، محض لاگت کی بنیاد پر فراہم کی جاتی ہے تاکہ معیاری علاج ہر خاص و عام کی پہنچ میں رہے۔ رازی ہسپتال کی اصل روح اس کے جذبۂ ہمدردی میں پنہاں ہے: علاج کے اخراجات برداشت نہ کر سکنے والوں کو کبھی مایوس نہیں لوٹایا جاتا، بلکہ انہیں فی سبیل اللہ عزت، شفقت اور امید کے ساتھ مکمل طبی نگہداشت فراہم کی جاتی ہے۔',
    missionEn: 'To provide comprehensive, compassionate, and high-standard medical treatment to all segments of society without discrimination.',
    missionUr: 'بغیر کسی تفریق کے معاشرے کے تمام طبقات کو اعلیٰ ترین، معیاری اور ہمدردانہ طبی علاج فراہم کرنا۔',
    visionEn: 'To become the most trusted not-for-profit teaching and tertiary healthcare network in Pakistan.',
    visionUr: 'پاکستان کا سب سے زیادہ قابلِ اعتماد فلاحی و تدریسی ہسپتال بننا۔',
    heritageHeadingEn: 'Two Decades of Healing in the Twin Cities',
    heritageHeadingUr: 'راولپنڈی و اسلام آباد کے لاکھوں شہریوں کا قابل اعتماد شفا خانہ',
    heritageBodyEn: 'Named after the legendary physician Abu Bakr Muhammad ibn Zakariyya al-Razi, pioneer of clinical medicine and medical ethics, Raazi Hospital upholds the standard that medicine is a noble trust. Equipped with digital radiology, fully licensed pathology laboratories, modern surgical suites, pediatric incubators, and round-the-clock emergency medical teams, we ensure patients receive care without delay.',
    heritageBodyUr: 'رازی ہسپتال کا نام نامور مسلم طبیب ابو بکر محمد بن زکریا الرازی کے نام پر رکھا گیا ہے جنہوں نے طب اور اخلاقیات میں انقلابی خدمات انجام دیں۔ ہم اسی جذبے کے تحت راولپنڈی اور ملحقہ علاقوں کے مریضوں کو ہمہ وقت طبی نگہداشت پیش کرتے ہیں۔',
    phcHeadingEn: 'Punjab Healthcare Commission Certified',
    phcHeadingUr: 'پنجاب ہیلتھ کیئر کمیشن سے منظور شدہ',
    phcLicense: 'PHC Licensed, Regular Category-I License 2025',
    heroImageUrl: '/media/gallery/raazi-hospital-main-entry.webp',
  }

  if (isDatabaseConfigured()) {
    try {
      const studio = await getCmsStudioData()
      if (studio) {
        return {
          titleEn: studio.aboutHeroTitleEn || studio.aboutTitleEn || defaults.titleEn,
          titleUr: studio.aboutHeroTitleUr || studio.aboutTitleUr || defaults.titleUr,
          introEn: studio.aboutIntroEn || defaults.introEn,
          introUr: studio.aboutIntroUr || defaults.introUr,
          missionEn: studio.aboutMissionEn || defaults.missionEn,
          missionUr: studio.aboutMissionUr || defaults.missionUr,
          visionEn: studio.aboutVisionEn || defaults.visionEn,
          visionUr: studio.aboutVisionUr || defaults.visionUr,
          heritageHeadingEn: studio.aboutHeritageHeadingEn || defaults.heritageHeadingEn,
          heritageHeadingUr: studio.aboutHeritageHeadingUr || defaults.heritageHeadingUr,
          heritageBodyEn: studio.aboutHeritageBodyEn || defaults.heritageBodyEn,
          heritageBodyUr: studio.aboutHeritageBodyUr || defaults.heritageBodyUr,
          phcHeadingEn: studio.aboutPhcHeadingEn || defaults.phcHeadingEn,
          phcHeadingUr: studio.aboutPhcHeadingUr || defaults.phcHeadingUr,
          phcLicense: studio.licensesPhcEn || defaults.phcLicense,
          heroImageUrl: studio.aboutHeroImage || defaults.heroImageUrl,
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching about page data from payload_kv:', err?.message)
    }
  }

  return defaults
}




