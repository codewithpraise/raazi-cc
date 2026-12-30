import type { Doctor } from '@/lib/data/doctors'
import { normalizeClinicalStatus, normalizeLocationCode } from './schedule-status-and-labels'

/**
 * Merges a live /api/public/doctors record over a static baseline Doctor record
 * while enforcing the Schedule Manager as the exclusive source of truth for
 * OPD timings, operating days, and status tags (zero stale fallback leakage).
 */
export function mergeLiveApiDoctor(baseDoc: Doctor | undefined, apiDoc: any): Doctor {
  const doc: any = baseDoc ? { ...baseDoc } : {}
  const hasLiveScheduleArray = Array.isArray(apiDoc?.opdSchedule)
  const isLiveScheduleEmpty = hasLiveScheduleArray && apiDoc.opdSchedule.length === 0
  const hasNullLiveTimings = apiDoc?.displayTimings === null || apiDoc?.timings === null
  const clearScheduleStrings = isLiveScheduleEmpty || hasNullLiveTimings

  // Schedule fields MUST obey live apiDoc when live opdSchedule is present — never leak old DOCTORS_DATA strings
  const pickScheduleStr = (val: unknown, fallbackStr: unknown = ''): string => {
    if (clearScheduleStrings) return ''
    if (val !== undefined && val !== null) return String(val)
    return hasLiveScheduleArray ? '' : String(fallbackStr ?? '')
  }

  const pickScheduleNullableStr = (val: unknown, fallbackStr: unknown = null): string | null => {
    if (clearScheduleStrings) return null
    if (val !== undefined) return val === null ? null : String(val)
    return hasLiveScheduleArray ? null : (fallbackStr ? String(fallbackStr) : null)
  }

  const resolvedName = apiDoc?.name || doc.name || 'Doctor'
  const stripNamePrefixes = (n: string) =>
    n.replace(/^(?:(?:asso\.?|asst\.?)\s+prof\.?\s+|prof\.?\s+|brig\.?\s+|dr\.?\s+|mr\.?\s+|ms\.?\s+|mrs\.?\s+)+/i, '').trim()
  const derivedCleanName =
    apiDoc?.name && (!doc.name || String(apiDoc.name).trim().toLowerCase() !== String(doc.name).trim().toLowerCase())
      ? stripNamePrefixes(String(apiDoc.name))
      : (apiDoc?.cleanName && (!apiDoc?.name || String(apiDoc.name).toLowerCase().includes(String(apiDoc.cleanName).toLowerCase()))
          ? String(apiDoc.cleanName)
          : stripNamePrefixes(String(resolvedName)))

  const isApiImgCleared =
    apiDoc?.imageUrl === null ||
    apiDoc?.imageUrl === '' ||
    apiDoc?.imageUrl === '__NONE__' ||
    apiDoc?.hasImage === false ||
    (typeof apiDoc?.imageUrl === 'string' && (apiDoc.imageUrl.includes('-demi') || apiDoc.imageUrl.includes('avatar')))
  const resolvedImageUrl = isApiImgCleared
    ? null
    : apiDoc?.imageUrl !== undefined
      ? apiDoc.imageUrl
      : doc.imageUrl
  const resolvedPortraitUrl = isApiImgCleared
    ? null
    : apiDoc?.imageUrl !== undefined
      ? apiDoc.imageUrl
      : (apiDoc?.portraitUrl !== undefined ? apiDoc.portraitUrl : doc.portraitUrl)

  const isApiCardCleared =
    apiDoc?.cardImageUrl === null ||
    apiDoc?.cardImageUrl === '' ||
    apiDoc?.cardImageUrl === '__NONE__'
  const resolvedCardImageUrl = isApiCardCleared
    ? null
    : apiDoc?.cardImageUrl !== undefined
      ? apiDoc.cardImageUrl
      : doc.cardImageUrl

  const effectiveHasImage = isApiImgCleared
    ? false
    : apiDoc?.hasImage !== undefined
      ? Boolean(apiDoc.hasImage)
      : Boolean(
          resolvedImageUrl &&
          !String(resolvedImageUrl).includes('-demi') &&
          !String(resolvedImageUrl).includes('avatar')
        )

  const merged: any = {
    ...doc,
    id: apiDoc?.id || doc.id || `doc-${String(apiDoc?.slug || '').toLowerCase().trim()}`,
    numericId: apiDoc?.numericId !== undefined ? apiDoc.numericId : doc.numericId,
    slug: apiDoc?.slug || doc.slug,
    name: resolvedName,
    nameEn: (apiDoc?.name && doc.name && String(apiDoc.name).trim().toLowerCase() !== String(doc.name).trim().toLowerCase())
      ? String(apiDoc.name).trim()
      : (apiDoc?.nameEn || apiDoc?.name || doc.nameEn || 'Doctor'),
    nameUr: apiDoc?.nameUr || doc.nameUr || apiDoc?.name || 'ڈاکٹر',
    displayName: (apiDoc?.name && doc.name && String(apiDoc.name).trim().toLowerCase() !== String(doc.name).trim().toLowerCase())
      ? String(apiDoc.name).trim()
      : (apiDoc?.displayName || apiDoc?.name || doc.displayName || 'Doctor'),
    displayNameEn: (apiDoc?.name && doc.name && String(apiDoc.name).trim().toLowerCase() !== String(doc.name).trim().toLowerCase())
      ? String(apiDoc.name).trim()
      : (apiDoc?.displayNameEn || apiDoc?.nameEn || apiDoc?.name || doc.displayNameEn || 'Doctor'),
    displayNameUr: apiDoc?.displayNameUr || apiDoc?.nameUr || doc.displayNameUr || apiDoc?.name || 'ڈاکٹر',
    cleanName: derivedCleanName,
    designation: apiDoc?.designation !== undefined ? apiDoc.designation : (doc.designation || 'Consultant'),
    designationEn: apiDoc?.designationEn || apiDoc?.designation || doc.designationEn || 'Consultant',
    designationUr: apiDoc?.designationUr || doc.designationUr || 'کنسلٹنٹ',
    qualification: apiDoc?.qualification || apiDoc?.qualifications || doc.qualification || '',
    qualifications: apiDoc?.qualifications || apiDoc?.qualification || apiDoc?.displayQualification || doc.qualifications || '',
    displayQualification: apiDoc?.displayQualification || apiDoc?.qualifications || doc.displayQualification || '',
    bioEn: apiDoc?.bioEn !== undefined ? apiDoc.bioEn : doc.bioEn,
    bioUr: apiDoc?.bioUr !== undefined ? apiDoc.bioUr : doc.bioUr,
    department: typeof apiDoc?.department === 'object' ? (apiDoc.department?.name || doc.department || 'General') : (apiDoc?.department || doc.department || 'General'),
    departmentEn: typeof apiDoc?.department === 'object' ? (apiDoc.department?.name || doc.departmentEn || 'General') : (apiDoc?.departmentEn || apiDoc?.department || doc.departmentEn || 'General'),
    departmentUr: apiDoc?.departmentUr || doc.departmentUr || 'شعبہ',
    departmentSlug: typeof apiDoc?.department === 'object' ? (apiDoc.department?.slug || doc.departmentSlug || 'general') : (apiDoc?.departmentSlug || doc.departmentSlug || 'general'),
    specialty: typeof apiDoc?.specialty === 'object' ? (apiDoc.specialty?.name || doc.specialty || 'General') : (apiDoc?.specialty || doc.specialty || 'General'),
    specialtyEn: typeof apiDoc?.specialty === 'object' ? (apiDoc.specialty?.name || doc.specialtyEn || 'General') : (apiDoc?.specialtyEn || apiDoc?.specialty || doc.specialtyEn || 'General'),
    specialtyUr: apiDoc?.specialtyUr || doc.specialtyUr || 'ماہر امراض',
    displaySpecialty: apiDoc?.displaySpecialty || (typeof apiDoc?.specialty === 'object' ? apiDoc.specialty?.name : apiDoc?.specialty) || doc.displaySpecialty || 'General',
    displaySpecialtyEn: apiDoc?.displaySpecialtyEn || (typeof apiDoc?.specialty === 'object' ? apiDoc.specialty?.name : apiDoc?.specialty) || doc.displaySpecialtyEn || 'General',
    displaySpecialtyUr: apiDoc?.displaySpecialtyUr || doc.displaySpecialtyUr || 'ماہر امراض',
    displayDays: pickScheduleNullableStr(apiDoc?.displayDays, doc.displayDays),
    displayDaysEn: pickScheduleNullableStr(apiDoc?.displayDaysEn, doc.displayDaysEn),
    displayDaysUr: pickScheduleNullableStr(apiDoc?.displayDaysUr, doc.displayDaysUr),
    displayTimings: pickScheduleNullableStr(apiDoc?.displayTimings, doc.displayTimings),
    displayTimingsEn: pickScheduleNullableStr(apiDoc?.displayTimingsEn, doc.displayTimingsEn),
    displayTimingsUr: pickScheduleNullableStr(apiDoc?.displayTimingsUr, doc.displayTimingsUr),
    days: pickScheduleStr(apiDoc?.days, doc.days),
    daysEn: pickScheduleStr(apiDoc?.daysEn, doc.daysEn),
    daysUr: pickScheduleStr(apiDoc?.daysUr, doc.daysUr),
    timings: pickScheduleStr(apiDoc?.timings, doc.timings),
    timingsEn: pickScheduleStr(apiDoc?.timingsEn, doc.timingsEn),
    timingsUr: pickScheduleStr(apiDoc?.timingsUr, doc.timingsUr),
    scheduleEn: pickScheduleStr(apiDoc?.scheduleEn, doc.scheduleEn),
    scheduleUr: pickScheduleStr(apiDoc?.scheduleUr, doc.scheduleUr),
    opdSchedule: (hasLiveScheduleArray ? apiDoc.opdSchedule : (Array.isArray(doc.opdSchedule) ? doc.opdSchedule : [])).map((row: any) => {
      if (!row || typeof row !== 'object') return row
      const st = normalizeClinicalStatus(row.startTime || row.status, row.scheduleNote)
      const loc = normalizeLocationCode(row.location || row.room)
      if (st === 'ot_day' && row.scheduleNote !== 'ot_day') {
        return {
          ...row,
          startTime: 'OT Day',
          endTime: '',
          scheduleNote: 'ot_day',
          ...(loc ? { location: loc } : {}),
        }
      }
      return loc && loc !== row.location ? { ...row, location: loc } : row
    }),
    statusTags: Array.isArray(apiDoc?.statusTags)
      ? apiDoc.statusTags.map((t: any) => normalizeClinicalStatus(String(t || ''), '') || String(t || ''))
      : (hasLiveScheduleArray ? [] : (doc.statusTags || [])),
    statusTagsDate: apiDoc?.statusTagsDate !== undefined ? apiDoc.statusTagsDate : doc.statusTagsDate,
    updatedAt: apiDoc?.updatedAt !== undefined ? apiDoc.updatedAt : doc.updatedAt,
    imageUrl: resolvedImageUrl,
    portraitUrl: resolvedPortraitUrl,
    cardImageUrl: resolvedCardImageUrl,
    hasImage: effectiveHasImage,
    displayLocationName: (() => {
      const code = String(apiDoc?.appointmentNote || apiDoc?.displayLocationCode || doc.displayLocationCode || '').toUpperCase().trim()
      const raw = String(apiDoc?.displayLocationName || doc.displayLocationName || 'Al-Khidmat Raazi Hospital')
      if (code === 'R-11' || /audiology\s*clinic|r-11\s*building|^\s*raa?zi\s*11\s*$|oncology\s*department\s*(?:&|and)\s*general\s*ward/i.test(raw)) {
        return 'Al-Khidmat Raazi Oncology Department and General Ward'
      }
      return raw.replace(/\bAl[\s-]?[Kk]hidmat\s+Raazi\b/g, 'Al-Khidmat Raazi')
    })(),
    displayLocationNameUr: (() => {
      const code = String(apiDoc?.appointmentNote || apiDoc?.displayLocationCode || doc.displayLocationCode || '').toUpperCase().trim()
      const raw = String(apiDoc?.displayLocationNameUr || doc.displayLocationNameUr || 'الخدمت رازی ہسپتال')
      if (code === 'R-11' || /audiology\s*clinic|r-11\s*building|آر\s*۱۱\s*بلڈنگ|^\s*رازی\s*۱۱\s*$|آنکولوجی\s*ڈیپارٹمنٹ/i.test(raw)) {
        return 'الخدمت رازی آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ'
      }
      return raw
    })(),
    displayLocationCode: normalizeLocationCode(apiDoc?.appointmentNote || apiDoc?.displayLocationCode || doc.displayLocationCode || 'OPD') || 'OPD',
    appointmentNote: normalizeLocationCode(apiDoc?.appointmentNote || doc.appointmentNote || '') || doc.appointmentNote || '',
    mapUrl: (() => {
      const code = String(apiDoc?.appointmentNote || apiDoc?.displayLocationCode || doc.displayLocationCode || '').toUpperCase().trim()
      if (code === 'R-11') return 'https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A'
      return apiDoc?.mapUrl || doc.mapUrl || 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw'
    })(),
    facilitySlug: apiDoc?.facilitySlug || doc.facilitySlug || 'main-hospital',
    isActive: apiDoc?.isActive !== undefined ? apiDoc.isActive : true,
    verified: apiDoc?.verified !== undefined ? apiDoc.verified : (doc.verified ?? true),
    scheduleStatus: clearScheduleStrings ? 'withheld_missing' : (doc.scheduleStatus || 'approved'),
  }

  return merged as Doctor
}

/**
 * Merges a /api/public/doctors API response payload onto a static baseline Doctor array.
 * Filters out deactivated doctors, updates renamed/edited doctors, and appends newly created doctors.
 */
export function mergeLiveApiDoctorsResponse(
  baseDocs: Doctor[],
  payload: {
    doctors?: any[]
    deactivatedSlugs?: string[]
    deactivatedIds?: Array<string | number>
  } | null | undefined
): Doctor[] {
  const apiDocs = Array.isArray(payload?.doctors) ? payload.doctors : []
  const deactivatedSlugs = new Set((payload?.deactivatedSlugs || []).map((s) => String(s).toLowerCase()))
  const deactivatedIds = new Set((payload?.deactivatedIds || []).map((id) => String(id)))

  const bySlug = new Map<string, any>()
  const byId = new Map<string, any>()
  for (const apiDoc of apiDocs) {
    if (!apiDoc) continue
    if (apiDoc.slug) bySlug.set(String(apiDoc.slug).toLowerCase(), apiDoc)
    if (apiDoc.id !== undefined && apiDoc.id !== null) byId.set(String(apiDoc.id), apiDoc)
    if (apiDoc.numericId !== undefined && apiDoc.numericId !== null) byId.set(String(apiDoc.numericId), apiDoc)
  }

  const seenApiIds = new Set<string>()
  const seenApiSlugs = new Set<string>()

  const isDeactivated = (doc: { slug?: string; id?: string | number; numericId?: string | number; isActive?: boolean }) => {
    const slug = String(doc.slug || '').toLowerCase()
    const idStr = doc.id !== undefined ? String(doc.id) : ''
    const numIdStr = doc.numericId !== undefined ? String(doc.numericId) : ''
    return (
      doc.isActive === false ||
      (slug && deactivatedSlugs.has(slug)) ||
      (idStr && deactivatedIds.has(idStr)) ||
      (numIdStr && deactivatedIds.has(numIdStr))
    )
  }

  const merged = baseDocs
    .filter((d) => !isDeactivated(d))
    .map((d) => {
      const slug = String(d.slug || '').toLowerCase()
      const apiDoc =
        (slug ? bySlug.get(slug) : undefined) ||
        byId.get(String(d.id)) ||
        (d.numericId !== undefined ? byId.get(String(d.numericId)) : undefined)
      if (apiDoc) {
        if (apiDoc.id !== undefined) seenApiIds.add(String(apiDoc.id))
        if (apiDoc.numericId !== undefined) seenApiIds.add(String(apiDoc.numericId))
        if (apiDoc.slug) seenApiSlugs.add(String(apiDoc.slug).toLowerCase())
        return mergeLiveApiDoctor(d, apiDoc)
      }
      return d
    })
    .filter((d) => !isDeactivated(d))

  for (const apiDoc of apiDocs) {
    if (!apiDoc || isDeactivated(apiDoc)) continue
    const slug = String(apiDoc.slug || '').toLowerCase()
    const idStr = apiDoc.id !== undefined ? String(apiDoc.id) : ''
    const numIdStr = apiDoc.numericId !== undefined ? String(apiDoc.numericId) : ''
    if ((slug && seenApiSlugs.has(slug)) || (idStr && seenApiIds.has(idStr)) || (numIdStr && seenApiIds.has(numIdStr))) {
      continue
    }
    merged.push(mergeLiveApiDoctor(undefined, apiDoc))
  }

  return merged
}
