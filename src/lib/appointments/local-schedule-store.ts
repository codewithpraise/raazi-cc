import fs from 'fs'
import path from 'path'
import { extractLocationFromScheduleNote, normalizeLocationCode } from '@/lib/business-logic/schedule-status-and-labels'

function getDataDir(): string {
  return path.join(process.cwd(), 'public', 'api', 'data')
}

function readJsonSafe(filePath: string): any {
  try {
    if (!fs.existsSync(filePath)) return null
    const raw = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJsonSafe(primaryPath: string, vaultPath: string | null, data: any): boolean {
  try {
    const encoded = JSON.stringify(data, null, 2)
    fs.mkdirSync(path.dirname(primaryPath), { recursive: true })
    fs.writeFileSync(primaryPath, encoded, 'utf-8')
    if (vaultPath) {
      fs.writeFileSync(vaultPath, encoded, 'utf-8')
    }
    return true
  } catch {
    return false
  }
}

function isImgClearedVal(val: unknown): boolean {
  if (val === null || val === '' || val === '__NONE__') return true
  if (typeof val === 'string' && (val.includes('-demi') || val.includes('avatar'))) return true
  return false
}

export function overlayLocalScheduleStoreDoctors(doctors: any[]): any[] {
  const dataDir = getDataDir()
  const ovr =
    readJsonSafe(path.join(dataDir, 'doctor_overrides.json')) ||
    readJsonSafe(path.join(dataDir, '.permanent_vault_overrides.json')) ||
    null
  if (!ovr || typeof ovr !== 'object' || Object.keys(ovr).length === 0) {
    return doctors
  }

  return doctors.map((doc) => {
    const idKey = String(doc.id ?? '')
    const slugKey = String(doc.slug ?? '').toLowerCase().trim()
    const bareSlug = slugKey.replace(/^dr-/, '')
    const match =
      (idKey && ovr[idKey]) ||
      (slugKey && ovr[slugKey]) ||
      (bareSlug && ovr[bareSlug]) ||
      (bareSlug && ovr[`dr-${bareSlug}`]) ||
      null
    if (!match) return doc

    const docTs = Date.parse(doc.updatedAt || '') || 0
    const matchTs = Date.parse(match.updatedAt || '') || 0
    const useOverrideSchedule = matchTs >= docTs

    // Always preserve per-slot `location` and `department` from local store (Postgres does not have those subcolumns)
    let mergedSchedule = doc.opdSchedule
    if (Array.isArray(match.opdSchedule)) {
      if (useOverrideSchedule || !Array.isArray(doc.opdSchedule) || doc.opdSchedule.length === 0) {
        mergedSchedule = match.opdSchedule
      } else {
        mergedSchedule = doc.opdSchedule.map((row: any, idx: number) => {
          const mRow = match.opdSchedule[idx]
          if (!mRow) return row
          return {
            ...row,
            ...(mRow.location && !row.location ? { location: mRow.location } : {}),
            ...(mRow.department && !row.department ? { department: mRow.department } : {}),
          }
        })
      }
    }

    const nextImg =
      match.imageUrl !== undefined
        ? (isImgClearedVal(match.imageUrl) ? null : match.imageUrl)
        : doc.imageUrl
    const nextCard =
      match.cardImageUrl !== undefined
        ? (match.cardImageUrl === null || match.cardImageUrl === '' || match.cardImageUrl === '__NONE__'
            ? null
            : match.cardImageUrl)
        : doc.cardImageUrl

    return {
      ...doc,
      ...(useOverrideSchedule && match.name ? { name: match.name } : {}),
      ...(useOverrideSchedule && match.nameUrdu !== undefined ? { nameUrdu: match.nameUrdu } : {}),
      ...(useOverrideSchedule && match.designation !== undefined ? { designation: match.designation } : {}),
      ...(useOverrideSchedule && match.qualifications !== undefined ? { qualifications: match.qualifications } : {}),
      ...(useOverrideSchedule && match.bioEn !== undefined ? { bioEn: match.bioEn } : {}),
      ...(useOverrideSchedule && match.pmdc !== undefined ? { pmdc: match.pmdc } : {}),
      ...(useOverrideSchedule && match.appointmentNote !== undefined
        ? {
            appointmentNote: match.appointmentNote,
            displayLocationCode: match.appointmentNote || 'OPD',
          }
        : {}),
      ...(match.imageUrl !== undefined ? { imageUrl: nextImg, portraitUrl: nextImg, hasImage: Boolean(nextImg) } : {}),
      ...(match.cardImageUrl !== undefined ? { cardImageUrl: nextCard } : {}),
      ...(useOverrideSchedule && typeof match.isActive === 'boolean' ? { isActive: match.isActive } : {}),
      ...(useOverrideSchedule && Array.isArray(match.statusTags) ? { statusTags: match.statusTags } : {}),
      opdSchedule: mergedSchedule,
      ...(useOverrideSchedule && match.updatedAt ? { updatedAt: match.updatedAt } : {}),
    }
  })
}

export interface MasterCatalogDepartment {
  id: number
  name: string
  slug: string
  nameUrdu?: string
  rosterBlock?: number
  isCustom?: boolean
  createdAt?: string
}

export interface MasterCatalogSpecialty {
  id: number
  name: string
  slug: string
  nameUrdu?: string
  isCustom?: boolean
  createdAt?: string
}

export interface MasterCatalogLocation {
  value: string
  label: string
  shortCode?: string
  slug?: string
  isCustom?: boolean
  createdAt?: string
}

export interface MasterCatalogData {
  departments: MasterCatalogDepartment[]
  specialties: MasterCatalogSpecialty[]
  locations: MasterCatalogLocation[]
  updatedAt?: string
}

function slugifyCatalogLabel(raw: string): string {
  const s = String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return s || `custom-${Date.now()}`
}

export function loadMasterCatalog(): MasterCatalogData {
  const dataDir = getDataDir()
  const raw =
    readJsonSafe(path.join(dataDir, 'master_catalog.json')) ||
    readJsonSafe(path.join(dataDir, '.permanent_vault_master_catalog.json')) ||
    {}
  return {
    departments: Array.isArray(raw.departments) ? raw.departments : [],
    specialties: Array.isArray(raw.specialties) ? raw.specialties : [],
    locations: Array.isArray(raw.locations) ? raw.locations : [],
    updatedAt: raw.updatedAt,
  }
}

export function saveMasterCatalog(catalog: MasterCatalogData): boolean {
  const dataDir = getDataDir()
  const next: MasterCatalogData = {
    departments: Array.isArray(catalog.departments) ? catalog.departments : [],
    specialties: Array.isArray(catalog.specialties) ? catalog.specialties : [],
    locations: Array.isArray(catalog.locations) ? catalog.locations : [],
    updatedAt: new Date().toISOString(),
  }
  return writeJsonSafe(
    path.join(dataDir, 'master_catalog.json'),
    path.join(dataDir, '.permanent_vault_master_catalog.json'),
    next
  )
}

export function mergeMasterCatalogIntoLists(
  baseDepartments: any[],
  baseSpecialties: any[],
  catalog: MasterCatalogData,
  doctors: any[] = []
): {
  departments: any[]
  specialties: any[]
  locations: MasterCatalogLocation[]
} {
  const deptByKey = new Map<string, any>()
  for (const dp of baseDepartments || []) {
    if (!dp?.name) continue
    deptByKey.set(String(dp.name).toLowerCase().trim(), dp)
  }
  for (const dp of catalog.departments || []) {
    if (!dp?.name) continue
    const k = String(dp.name).toLowerCase().trim()
    deptByKey.set(k, { ...(deptByKey.get(k) || {}), ...dp })
  }
  for (const doc of doctors || []) {
    if (doc?.department && typeof doc.department === 'object' && doc.department.name) {
      const k = String(doc.department.name).toLowerCase().trim()
      if (!deptByKey.has(k)) deptByKey.set(k, doc.department)
    }
  }

  const specByKey = new Map<string, any>()
  for (const sp of baseSpecialties || []) {
    if (!sp?.name) continue
    specByKey.set(String(sp.name).toLowerCase().trim(), sp)
  }
  for (const sp of catalog.specialties || []) {
    if (!sp?.name) continue
    const k = String(sp.name).toLowerCase().trim()
    specByKey.set(k, { ...(specByKey.get(k) || {}), ...sp })
  }
  for (const doc of doctors || []) {
    if (doc?.specialty && typeof doc.specialty === 'object' && doc.specialty.name) {
      const k = String(doc.specialty.name).toLowerCase().trim()
      if (!specByKey.has(k)) specByKey.set(k, doc.specialty)
    }
  }

  return {
    departments: Array.from(deptByKey.values()).sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''))
    ),
    specialties: Array.from(specByKey.values()).sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''))
    ),
    locations: (catalog.locations || []).filter((l) => l && l.value),
  }
}

export function upsertMasterCatalogEntry(
  type: 'department' | 'specialty' | 'location',
  payload: Record<string, any>,
  extraSeedDepartments: any[] = [],
  extraSeedSpecialties: any[] = []
): any | null {
  const dataDir = getDataDir()
  const seed =
    readJsonSafe(path.join(dataDir, 'admin_doctors_baseline.json')) ||
    readJsonSafe(path.join(dataDir, 'default_doctors_seed.json')) ||
    {}
  const cat = loadMasterCatalog()

  if (type === 'location') {
    const val = String(payload.value || payload.name || '').trim()
    if (!val) return null
    const label = String(payload.label || val).trim()
    const shortCode = normalizeLocationCode(String(payload.shortCode || val)) || val
    const slug = slugifyCatalogLabel(val)
    const existingIdx = cat.locations.findIndex((l) => l.value.toLowerCase() === val.toLowerCase())
    const entry: MasterCatalogLocation = {
      value: val,
      label,
      shortCode,
      slug,
      isCustom: true,
      createdAt: new Date().toISOString(),
    }
    if (existingIdx >= 0) cat.locations[existingIdx] = entry
    else cat.locations.push(entry)
    saveMasterCatalog(cat)
    return entry
  }

  const name = String(payload.name || '').trim()
  if (!name) return null
  const nameUrdu = String(payload.nameUrdu || payload.nameUr || '').trim()
  const slug = slugifyCatalogLabel(String(payload.slug || name))
  const rosterBlock =
    payload.rosterBlock !== undefined && payload.rosterBlock !== null && !Number.isNaN(Number(payload.rosterBlock))
      ? Math.max(1, Math.min(7, Number(payload.rosterBlock)))
      : undefined

  if (type === 'department') {
    const allDepts = [...(seed.departments || []), ...extraSeedDepartments, ...cat.departments]
    const match = allDepts.find(
      (d) =>
        d &&
        (String(d.name || '').toLowerCase().trim() === name.toLowerCase() ||
          String(d.slug || '').toLowerCase().trim() === slug)
    )
    if (match) {
      const catIdx = cat.departments.findIndex(
        (d) => Number(d.id) === Number(match.id) || String(d.slug || '').toLowerCase() === String(match.slug || '').toLowerCase()
      )
      if (catIdx >= 0 && cat.departments[catIdx]) {
        const curDept = cat.departments[catIdx]
        const updatedDept: MasterCatalogDepartment = {
          ...curDept,
          id: curDept.id,
          name: curDept.name,
          slug: curDept.slug,
          ...(nameUrdu ? { nameUrdu } : {}),
          ...(rosterBlock ? { rosterBlock } : {}),
        }
        cat.departments[catIdx] = updatedDept
        saveMasterCatalog(cat)
        return updatedDept
      }
      return match
    }
    let maxId = 99
    for (const d of allDepts) {
      if (Number(d?.id) > maxId) maxId = Number(d.id)
    }
    const entry: MasterCatalogDepartment = {
      id: maxId + 1,
      name,
      slug,
      ...(nameUrdu ? { nameUrdu } : {}),
      ...(rosterBlock ? { rosterBlock } : {}),
      isCustom: true,
      createdAt: new Date().toISOString(),
    }
    cat.departments.push(entry)
    saveMasterCatalog(cat)
    return entry
  }

  const allSpecs = [...(seed.specialties || []), ...extraSeedSpecialties, ...cat.specialties]
  const specMatch = allSpecs.find(
    (s) =>
      s &&
      (String(s.name || '').toLowerCase().trim() === name.toLowerCase() ||
        String(s.slug || '').toLowerCase().trim() === slug)
  )
  if (specMatch) return specMatch
  let maxSpecId = 199
  for (const s of allSpecs) {
    if (Number(s?.id) > maxSpecId) maxSpecId = Number(s.id)
  }
  const specEntry: MasterCatalogSpecialty = {
    id: maxSpecId + 1,
    name,
    slug,
    ...(nameUrdu ? { nameUrdu } : {}),
    isCustom: true,
    createdAt: new Date().toISOString(),
  }
  cat.specialties.push(specEntry)
  saveMasterCatalog(cat)
  return specEntry
}

export function loadLocalScheduleStoreDoctors(): {
  doctors: any[]
  departments: any[]
  specialties: any[]
  locations: MasterCatalogLocation[]
} | null {
  const dataDir = getDataDir()
  const snap =
    readJsonSafe(path.join(dataDir, 'authoritative_schedule_snapshot.json')) ||
    readJsonSafe(path.join(dataDir, '.permanent_vault_schedule_snapshot.json')) ||
    readJsonSafe(path.join(dataDir, 'admin_doctors_baseline.json')) ||
    readJsonSafe(path.join(dataDir, 'default_doctors_seed.json'))

  if (!snap || !Array.isArray(snap.doctors) || snap.doctors.length === 0) {
    return null
  }

  const ovr =
    readJsonSafe(path.join(dataDir, 'doctor_overrides.json')) ||
    readJsonSafe(path.join(dataDir, '.permanent_vault_overrides.json')) ||
    {}

  const doctors = snap.doctors.map((doc: any) => {
    const idKey = String(doc.id ?? '')
    const slugKey = String(doc.slug ?? '').toLowerCase().trim()
    const bareSlug = slugKey.replace(/^dr-/, '')
    const match =
      (idKey && ovr[idKey]) ||
      (slugKey && ovr[slugKey]) ||
      (bareSlug && ovr[bareSlug]) ||
      (bareSlug && ovr[`dr-${bareSlug}`]) ||
      null

    if (!match) return doc
    return {
      ...doc,
      ...(match.name ? { name: match.name } : {}),
      ...(match.nameUrdu !== undefined ? { nameUrdu: match.nameUrdu } : {}),
      ...(match.designation !== undefined ? { designation: match.designation } : {}),
      ...(match.qualifications !== undefined ? { qualifications: match.qualifications } : {}),
      ...(match.bioEn !== undefined ? { bioEn: match.bioEn } : {}),
      ...(match.pmdc !== undefined ? { pmdc: match.pmdc } : {}),
      ...(match.appointmentNote !== undefined ? { appointmentNote: match.appointmentNote } : {}),
      ...(match.department !== undefined ? { department: match.department } : {}),
      ...(match.specialty !== undefined ? { specialty: match.specialty } : {}),
      ...(match.imageUrl !== undefined ? { imageUrl: match.imageUrl } : {}),
      ...(match.cardImageUrl !== undefined ? { cardImageUrl: match.cardImageUrl } : {}),
      ...(match.isActive !== undefined ? { isActive: Boolean(match.isActive) } : {}),
      ...(Array.isArray(match.opdSchedule) ? { opdSchedule: match.opdSchedule } : {}),
      ...(Array.isArray(match.statusTags) ? { statusTags: match.statusTags } : {}),
      ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
    }
  })

  const masterCatalog = loadMasterCatalog()
  const mergedLists = mergeMasterCatalogIntoLists(
    Array.isArray(snap.departments) ? snap.departments : [],
    Array.isArray(snap.specialties) ? snap.specialties : [],
    masterCatalog,
    doctors
  )

  return {
    doctors,
    departments: mergedLists.departments,
    specialties: mergedLists.specialties,
    locations: mergedLists.locations,
  }
}

export function saveLocalScheduleStoreDoctors(items: any[]): {
  updatedIds: number[]
  updatedDoctors: Array<{ id: number; updatedAt: string }>
} {
  const dataDir = getDataDir()
  const overridesPath = path.join(dataDir, 'doctor_overrides.json')
  const overridesVaultPath = path.join(dataDir, '.permanent_vault_overrides.json')
  const snapPath = path.join(dataDir, 'authoritative_schedule_snapshot.json')
  const snapVaultPath = path.join(dataDir, '.permanent_vault_schedule_snapshot.json')
  const adminBasePath = path.join(dataDir, 'admin_doctors_baseline.json')
  const seedPath = path.join(dataDir, 'default_doctors_seed.json')

  const overrides: Record<string, any> =
    readJsonSafe(overridesPath) || readJsonSafe(overridesVaultPath) || {}
  const snap =
    readJsonSafe(snapPath) ||
    readJsonSafe(snapVaultPath) ||
    readJsonSafe(adminBasePath) ||
    readJsonSafe(seedPath)

  const nowIso = new Date().toISOString()
  const updatedIds: number[] = []
  const updatedDoctors: Array<{ id: number; updatedAt: string }> = []

  const deptMap = new Map<number, any>()
  const deptSlugMap = new Map<string, any>()
  const specMap = new Map<number, any>()
  const specSlugMap = new Map<string, any>()
  const masterCatalog = loadMasterCatalog()
  for (const d of [...(snap?.departments || []), ...(masterCatalog.departments || [])]) {
    if (d?.id) deptMap.set(Number(d.id), d)
    if (d?.name) deptSlugMap.set(String(d.name).toLowerCase().trim(), d)
    if (d?.slug) deptSlugMap.set(String(d.slug).toLowerCase().trim(), d)
  }
  for (const s of [...(snap?.specialties || []), ...(masterCatalog.specialties || [])]) {
    if (s?.id) specMap.set(Number(s.id), s)
    if (s?.name) specSlugMap.set(String(s.name).toLowerCase().trim(), s)
    if (s?.slug) specSlugMap.set(String(s.slug).toLowerCase().trim(), s)
  }

  for (const item of items) {
    const id = Number(item.id)
    if (!id) continue
    const idStr = String(id)
    const snapMatch = Array.isArray(snap?.doctors)
      ? snap.doctors.find((d: any) => Number(d.id) === id)
      : null
    const slug = String(item.slug || snapMatch?.slug || '').toLowerCase().trim()
    const existing = overrides[idStr] || {}

    const normalizedSchedule = Array.isArray(item.opdSchedule)
      ? item.opdSchedule.map((row: any) => {
          const cleanLoc = normalizeLocationCode(row.location) || extractLocationFromScheduleNote(row.scheduleNote)
          return {
            days: Array.isArray(row.days) ? row.days : [],
            startTime: String(row.startTime || '').trim(),
            endTime: String(row.endTime || '').trim(),
            scheduleNote: String(row.scheduleNote || '').trim(),
            scheduleVerified: Boolean(row.scheduleVerified),
            ...(cleanLoc ? { location: cleanLoc } : {}),
            ...(row.department ? { department: String(row.department).trim() } : {}),
          }
        })
      : existing.opdSchedule || []

    const resolvedDept =
      item.department && typeof item.department === 'object'
        ? (item.department.name
            ? upsertMasterCatalogEntry('department', item.department) || item.department
            : item.department)
        : typeof item.department === 'number'
          ? deptMap.get(item.department) || existing.department || item.department
          : typeof item.department === 'string' && item.department.trim()
            ? deptSlugMap.get(item.department.toLowerCase().trim()) ||
              upsertMasterCatalogEntry('department', { name: item.department.trim() })
            : existing.department
    const resolvedSpec =
      item.specialty && typeof item.specialty === 'object'
        ? (item.specialty.name
            ? upsertMasterCatalogEntry('specialty', item.specialty) || item.specialty
            : item.specialty)
        : typeof item.specialty === 'number'
          ? specMap.get(item.specialty) || existing.specialty || item.specialty
          : typeof item.specialty === 'string' && item.specialty.trim()
            ? specSlugMap.get(item.specialty.toLowerCase().trim()) ||
              upsertMasterCatalogEntry('specialty', { name: item.specialty.trim() })
            : existing.specialty

    const explicitImgCleared = item.imageUrl !== undefined && isImgClearedVal(item.imageUrl)
    const cleanImg = explicitImgCleared
      ? null
      : (item.imageUrl !== undefined ? item.imageUrl : existing.imageUrl)
    const explicitCardCleared =
      item.cardImageUrl === null || item.cardImageUrl === '' || item.cardImageUrl === '__NONE__'
    const cleanCard = explicitCardCleared
      ? null
      : (item.cardImageUrl !== undefined ? item.cardImageUrl : existing.cardImageUrl)

    const record = {
      ...existing,
      id,
      slug,
      opdSchedule: normalizedSchedule,
      statusTags: Array.isArray(item.statusTags) ? item.statusTags : existing.statusTags || [],
      updatedAt: nowIso,
      ...(item.name ? { name: String(item.name).trim() } : {}),
      ...(item.nameUrdu !== undefined ? { nameUrdu: String(item.nameUrdu || '').trim() } : {}),
      ...(item.designation !== undefined && item.designation !== null
        ? { designation: String(item.designation).trim() }
        : {}),
      ...(item.qualifications !== undefined ? { qualifications: String(item.qualifications || '').trim() } : {}),
      ...(item.bioEn !== undefined ? { bioEn: String(item.bioEn || '') } : {}),
      ...(item.pmdc !== undefined && item.pmdc !== null ? { pmdc: String(item.pmdc).trim() } : {}),
      ...(item.appointmentNote !== undefined ? { appointmentNote: String(item.appointmentNote || '').trim() } : {}),
      ...(item.imageUrl !== undefined
        ? { imageUrl: cleanImg, portraitUrl: cleanImg, hasImage: Boolean(cleanImg) }
        : {}),
      ...(item.cardImageUrl !== undefined ? { cardImageUrl: cleanCard } : {}),
      ...(typeof item.isActive === 'boolean' ? { isActive: item.isActive } : {}),
      ...(resolvedDept !== undefined ? { department: resolvedDept } : {}),
      ...(resolvedSpec !== undefined ? { specialty: resolvedSpec } : {}),
    }

    overrides[idStr] = record
    if (slug) {
      const bare = slug.replace(/^dr-/, '')
      overrides[slug] = record
      if (bare) {
        overrides[bare] = record
        overrides[`dr-${bare}`] = record
      }
    }

    if (snap && Array.isArray(snap.doctors)) {
      snap.doctors = snap.doctors.map((d: any) => {
        if (Number(d.id) !== id && (!slug || String(d.slug || '').toLowerCase() !== slug)) return d
        return {
          ...d,
          ...record,
        }
      })
    }

    updatedIds.push(id)
    updatedDoctors.push({ id, updatedAt: nowIso })
  }

  writeJsonSafe(overridesPath, overridesVaultPath, overrides)
  if (snap) {
    writeJsonSafe(snapPath, snapVaultPath, snap)
    writeJsonSafe(adminBasePath, null, snap)
  }

  // Keep public baseline in sync cleanly (especially photo deletions & active state)
  const pubBasePath = path.join(dataDir, 'doctors_baseline.json')
  const pubVaultPath = path.join(dataDir, '.permanent_vault_public_baseline.json')
  const pubList = readJsonSafe(pubBasePath) || readJsonSafe(pubVaultPath)
  if (Array.isArray(pubList) && pubList.length > 0) {
    const nextPub = pubList.map((pd: any) => {
      if (!pd || typeof pd !== 'object') return pd
      const pId = String(pd.numericId ?? pd.id ?? '')
      const pSlug = String(pd.slug ?? '').toLowerCase().trim()
      const bare = pSlug.replace(/^dr-/, '')
      const match =
        (pId && overrides[pId]) ||
        (pSlug && overrides[pSlug]) ||
        (bare && overrides[bare]) ||
        (bare && overrides[`dr-${bare}`]) ||
        null
      if (!match) return pd
      return {
        ...pd,
        ...(match.name ? { name: match.name, nameEn: match.name, displayName: match.name, displayNameEn: match.name } : {}),
        ...(match.opdSchedule ? { opdSchedule: match.opdSchedule } : {}),
        ...(match.statusTags ? { statusTags: match.statusTags } : {}),
        ...(typeof match.isActive === 'boolean' ? { isActive: match.isActive } : {}),
        ...(match.appointmentNote !== undefined ? { appointmentNote: match.appointmentNote, displayLocationCode: match.appointmentNote || 'OPD' } : {}),
        ...(match.imageUrl !== undefined
          ? { imageUrl: match.imageUrl, portraitUrl: match.imageUrl, hasImage: Boolean(match.imageUrl) }
          : {}),
        ...(match.cardImageUrl !== undefined ? { cardImageUrl: match.cardImageUrl } : {}),
        ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
      }
    })
    writeJsonSafe(pubBasePath, pubVaultPath, nextPub)
  }

  return { updatedIds, updatedDoctors }
}
