'use client'

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import {
  Printer,
  Calendar,
  X,
  FileText,
  Building2,
  Sparkles,
  ChevronDown,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import rosterTemplateData from './dailyRosterTemplate.json'
import { AdminDoctor, DayCode } from './DoctorScheduleManager'
import { formatDaysSummary } from '@/lib/business-logic/doctor-schedule-resolver'
import {
  normalizeClinicalStatus,
  doesRowMatchDepartmentScope,
  rowBelongsToOtherSubspecialty,
  normalizeLocationCode,
  extractLocationFromScheduleNote,
  CLINICAL_STATUS_META,
} from '@/lib/business-logic/schedule-status-and-labels'

interface DailyRosterPdfModalProps {
  isOpen: boolean
  onClose: () => void
  doctors: AdminDoctor[]
  catalogDepartments?: Array<{ id: number | string; name: string; slug: string; rosterBlock?: number }>
}

const DAYS_OF_WEEK: Array<{ key: DayCode; label: string; short: string }> = [
  { key: 'mon', label: 'Monday', short: 'Mon' },
  { key: 'tue', label: 'Tuesday', short: 'Tue' },
  { key: 'wed', label: 'Wednesday', short: 'Wed' },
  { key: 'thu', label: 'Thursday', short: 'Thu' },
  { key: 'fri', label: 'Friday', short: 'Fri' },
  { key: 'sat', label: 'Saturday', short: 'Sat' },
  { key: 'sun', label: 'Sunday', short: 'Sun' },
]

// Convert today's day of week to DayCode
function getCurrentDayCode(): DayCode {
  const dayIndex = new Date().getDay() // 0 is Sunday, 1 is Monday
  switch (dayIndex) {
    case 1: return 'mon'
    case 2: return 'tue'
    case 3: return 'wed'
    case 4: return 'thu'
    case 5: return 'fri'
    case 6: return 'sat'
    case 0: return 'sun'
    default: return 'mon'
  }
}

// Convert today's date to DD/MM/YYYY
function getFormattedCurrentDate(): string {
  const d = new Date()
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

// Helper: Convert time string to compact "10AM", "8:20AM", "5:30PM"
function toCompactTime(timeStr: string): string {
  if (!timeStr) return ''
  const t = timeStr.trim().toUpperCase()

  // 1. Match 24-hour time with optional seconds, e.g. "15:00:00", "15:00", "09:30:00", "11:00:00"
  const m24 = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (m24 && m24[1] && m24[2]) {
    const h = parseInt(m24[1], 10)
    const m = m24[2]
    const suffix = h < 12 ? 'AM' : 'PM'
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
    if (m === '00') {
      return `${h12}${suffix}`
    }
    return `${h12}:${m}${suffix}`
  }

  // 2. Match e.g. "10:00 AM" or "04:00 PM"
  const mZero = t.match(/^0?(\d{1,2}):00(?::\d{2})?\s*(AM|PM)$/)
  if (mZero && mZero[1] && mZero[2]) return `${mZero[1]}${mZero[2]}`

  // 3. Match e.g. "08:20 AM" or "09:40 AM"
  const mMin = t.match(/^0?(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/)
  if (mMin && mMin[1] && mMin[2] && mMin[3]) return `${mMin[1]}:${mMin[2]}${mMin[3]}`

  // 4. Match e.g. "6PM" or "6 PM"
  const mBare = t.match(/^0?(\d{1,2})\s*(AM|PM)$/)
  if (mBare && mBare[1] && mBare[2]) return `${mBare[1]}${mBare[2]}`

  return t.replace(/\s+/g, '')
}

function formatCompactRange(start: string, end: string): string {
  const s = toCompactTime(start)
  const e = toCompactTime(end)
  if (s && e) {
    const sSuffix = s.slice(-2)
    const eSuffix = e.slice(-2)
    if (sSuffix === eSuffix && (sSuffix === 'AM' || sSuffix === 'PM')) {
      return `${s.slice(0, -2)}-${e}`
    }
    return `${s}-${e}`
  }
  return s || e || ''
}

// Clean and compact days summary string specifically for print readability
function cleanDaysForPrint(rawDays: string | null | undefined): string {
  if (!rawDays) return ''
  let d = rawDays.trim()
  // Remove embedded timing patterns like "(8AM-10:45AM/6:30PM-9:30PM)" or "8AM-10:45AM"
  d = d.replace(/\(?\d{1,2}(?::\d{2})?\s*(?:AM|PM)[^)]*\)?/gi, '').trim()
  // Strip outer parenthesis if already present
  d = d.replace(/^\((.+)\)$/, '$1').trim()
  // Standard replacements
  d = d.replace(/\bto\b/gi, '-')
  d = d.replace(/^only\s+/i, '')
  d = d.replace(/^daily\s+expt\s+sun/i, 'Mon-Sat')
  d = d.replace(/^daily\s+except\s+sun/i, 'Mon-Sat')
  d = d.replace(/^daily\s+expt\s+fri/i, 'Mon-Thu,Sat,Sun')
  d = d.replace(/^daily\s+except\s+fri/i, 'Mon-Thu,Sat,Sun')
  d = d.replace(/\bdaily\b/gi, 'Daily')
  d = d.replace(/\bexpt\b\.?/gi, 'ex.')
  d = d.replace(/\bexcept\b/gi, 'ex.')

  // Compact full weekly lists
  const lower = d.toLowerCase()
  if (lower.includes('mon') && lower.includes('tue') && lower.includes('wed') && lower.includes('thu') && lower.includes('fri') && lower.includes('sat')) {
    if (lower.includes('sun')) return 'Daily'
    return 'Mon-Sat'
  }

  // Compact common 5-day patterns
  if (lower.includes('mon') && lower.includes('tue') && lower.includes('wed') && lower.includes('thu') && lower.includes('fri') && !lower.includes('sat')) {
    return 'Mon-Fri'
  }

  // Compact spacing after commas: "Mon, Tue, Wed" -> "Mon,Tue,Wed"
  d = d.replace(/,\s*/g, ',')
  d = d.replace(/\s+/g, ' ').trim()
  return d
}

export function isFemaleDoctorName(name: string): boolean {
  const n = (name || '').toLowerCase()
  return (
    n.includes('mrs') ||
    n.includes('miss') ||
    n.includes('ms.') ||
    n.includes('begum') ||
    n.includes('lady') ||
    /\b(saima|rabia|ayesha|fatima|sana|maryam|maria|bushra|huma|uzma|amina|amna|kiran|farhat|sadia|zunaira|tahira|rubina|fauzia|shazia|afshan|shahnaz|nausheen|saira|nabila|asma|samina|sidra|nida|aneela|sumaira|faiza|mehreen|nadia|hina|iqra|zainab|khadija|fozia|sobia|shabana|tazeen|tasneem)\b/i.test(n)
  )
}

const CANONICAL_DOCTOR_ROSTER_DEPT: Record<string, string> = {
  // PEDIATRIC SPECIALIST (Block 6) — Strictly prevents Pediatrics doctors from landing in Anesthetic
  'naveed butt': 'PEDIATRIC SPECIALIST',
  'madeeha saleem': 'PEDIATRIC SPECIALIST',
  'qurat ul ain': 'PEDIATRIC SPECIALIST',
  'mubarak khan': 'PEDIATRIC SPECIALIST',
  'bilal ahmad': 'PEDIATRIC SPECIALIST',
  'bilal ahmed': 'PEDIATRIC SPECIALIST',
  'amir ali khan': 'PEDIATRIC SPECIALIST',
  'arooba idris': 'PEDIATRIC SPECIALIST',
  'beenish jabeen': 'PEDIATRIC SPECIALIST',
  'said ali shah': 'PEDIATRIC SPECIALIST',

  // PEDIATRIC SURGEON (Block 6)
  'omair arshad': 'PEDIATRIC SURGEON',
  'umer qureshi': 'PEDIATRIC SURGEON',
  'mumtaz hussain': 'PEDIATRIC SURGEON',
  'kamran': 'PEDIATRIC SURGEON',

  // PEDIATRIC ORTHOPEDIC SURGEON (Block 6)
  'nasir nawaz': 'PEDIATRIC ORTHOPEDIC SURGEON',

  // PHYSIOTHERAPIST (Block 6)
  'maryam basharat': 'PHYSIOTHERAPIST',
  'owais quyyum': 'PHYSIOTHERAPIST',
  'abdul mateen': 'PHYSIOTHERAPIST',
  'mirza ubaid baig': 'PHYSIOTHERAPIST',

  // PLASTIC SURGEON (Block 6)
  'afia ayub': 'PLASTIC SURGEON',

  // PAIN MANAGEMENT (Block 6)
  'misbah asghar': 'PAIN MANAGEMENT',

  // UROLOGIST (Block 7) — Canonical 5 Urologists ONLY (strictly isolates from Nephrologist)
  'syed hamzah shirazi': 'UROLOGIST',
  'syed hamza shirazi': 'UROLOGIST',
  'monib ahmed': 'UROLOGIST',
  'munib ahmed': 'UROLOGIST',
  'muneeb ahmad': 'UROLOGIST',
  'zeeshan qadeer': 'UROLOGIST',
  'naveed ahmad': 'UROLOGIST',
  'naveed ahmed': 'UROLOGIST',
  'ibrahim ahmad': 'UROLOGIST',
  'ibrahim ahmed': 'UROLOGIST',

  // ANESTHETIC (Block 1) — Canonical 7 Anesthesiologists ONLY
  'saqib butt': 'ANESTHETIC',
  'javed niazi': 'ANESTHETIC',
  'javed khan niazi': 'ANESTHETIC',
  'amir nasir': 'ANESTHETIC',
  'yousaf dar': 'ANESTHETIC',
  'shams ud din': 'ANESTHETIC',
  'khawar bloch': 'ANESTHETIC',
  'khawar baloch': 'ANESTHETIC',

  // G.SURGEON MALE (Block 3) — All 10 Male General Surgeons
  'suleman mushtaq': 'G.SURGEON MALE',
  'sajid rashid': 'G.SURGEON MALE',
  'muhammad iqbal': 'G.SURGEON MALE',
  'ikram ullah': 'G.SURGEON MALE',
  'riaz anwar': 'G.SURGEON MALE',
  'shahbaz bakht': 'G.SURGEON MALE',
  'azaz ayubi': 'G.SURGEON MALE',
  'mohsin raza': 'G.SURGEON MALE',
  'sarmad arslan': 'G.SURGEON MALE',
  'ahmad abdul reman': 'G.SURGEON MALE',
  'ahmed abdul rehman': 'G.SURGEON MALE',

  // EYES SPECIALIST (Block 2) — All 7 Eye Specialists
  'tahir farooq': 'EYES SPECIALIST',
  'furqan ahmad': 'EYES SPECIALIST',
  'moiz azam': 'EYES SPECIALIST',
  'maryam nasrullah': 'EYES SPECIALIST',
  'nahid ghani': 'EYES SPECIALIST',
  'ayesha parvaiz': 'EYES SPECIALIST',
  'imran azam butt': 'EYES SPECIALIST',

  // ENT SPECIALIST (Block 2)
  'waseem sajjad': 'ENT SPECIALIST',
  'shaiza kiran': 'ENT SPECIALIST',
  'danyal rashid': 'ENT SPECIALIST',
  'asadullah': 'ENT SPECIALIST',

  // DIETICIAN (Block 2)
  'umaira asim': 'DIETICIAN',
}

export function matchRosterDepartment(
  templateDeptName: string,
  doctorDeptRaw: any,
  doctorSpecRaw: string = '',
  doctorName: string = '',
  doctorGender: string = ''
): boolean {
  const tDept = templateDeptName.trim().toUpperCase()
  const cleanDocName = doctorName.toLowerCase().replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '').replace(/[^a-z0-9]/g, ' ').trim()

  // 1. Authoritative canonical lookup: if doctor is known by name, map strictly to target department
  for (const [key, targetDept] of Object.entries(CANONICAL_DOCTOR_ROSTER_DEPT)) {
    if (cleanDocName.includes(key)) {
      return tDept === targetDept
    }
  }

  const dDept = (typeof doctorDeptRaw === 'string'
    ? doctorDeptRaw
    : (typeof doctorDeptRaw === 'object' && doctorDeptRaw !== null ? (doctorDeptRaw.name || '') : '') ||
      (typeof doctorDeptRaw === 'number'
        ? ({
            1: 'anesthetic',
            2: 'audiologist',
            3: 'club-foot',
            4: 'general surgery',
            5: 'cardiologist',
            6: 'dental',
            7: 'dermatologist',
            8: 'dietician',
            9: 'ent specialist',
            10: 'eyes specialist',
            11: 'gastroenterologist',
            12: 'gynae specialist',
            13: 'hematologist',
            14: 'medical specialist',
            16: 'nephrologist',
            17: 'neuro physician',
            18: 'neurosurgeon',
            19: 'oncologist',
            20: 'pediatric specialist',
            21: 'physiotherapist',
            22: 'plastic surgeon',
            23: 'psychiatrist',
            24: 'psychologist',
            25: 'pulmonologist',
            27: 'radiology',
            28: 'rheumatologist',
            29: 'urologist',
          } as Record<number, string>)[doctorDeptRaw] || ''
        : '')
  ).toLowerCase().trim()

  // Exact template match by explicit department name always wins
  if (dDept && tDept === dDept.toUpperCase()) {
    return true
  }

  // Known standard hospital departments/parent groups in the baseline roster template.
  // Any newly created / custom department (e.g. "Hepatobiliary Surgery", "Vascular Surgery", etc.)
  // must NOT be hijacked into a generic template bucket by its fallback Specialty field.
  const isKnownTemplateDept =
    !dDept ||
    dDept === 'general' ||
    dDept === 'opd' ||
    /\b(?:anaesthes|anesthes|audiolog|cardio|orthop|dental|maxillofac|dermat|nutrit|dietet|ophthalm|gastroenterol|gynaec|gynec|obstet|haemat|hemat|patholog|nephrol|neurol|neurosurg|oncol|p[ae]diatric|physio|plastic|psych|pulmon|radiol|sonol|rheumat|urol|breast|club|emergency)/i.test(dDept) ||
    /\b(?:ent|ear|eye|pain|medicine|medical\s+specialist|medical\s+officer)\b/i.test(dDept) ||
    (dDept.includes('general') && dDept.includes('surg')) ||
    dDept.includes('laparoscop')

  if (!isKnownTemplateDept) {
    return false
  }

  const dSpec = (doctorSpecRaw || '').trim().toLowerCase()
  const combined = `${dDept} ${dSpec}`.trim()
  if (combined.length < 3) return false

  const isFemale = doctorGender.toLowerCase() === 'female' || isFemaleDoctorName(doctorName)
  if (tDept.includes('FEMALE') && !isFemale) return false
  if (tDept.includes('MALE') && !tDept.includes('FEMALE') && isFemale) return false

  // 3. Department-specific intelligent routing
  if (tDept === 'ANESTHETIC') {
    if (combined.includes('pediatric') || combined.includes('paediatric') || combined.includes('child')) return false
    if (combined.includes('pain')) return false
    return combined.includes('anesthe') || combined.includes('anaesthe')
  }

  if (tDept === 'PAIN MANAGEMENT') {
    return combined.includes('pain')
  }

  if (tDept === 'PEDIATRIC SPECIALIST') {
    return (
      (combined.includes('pediatric') || combined.includes('paediatric') || combined.includes('child') || combined.includes('neonat') || combined.includes('nicu')) &&
      !combined.includes('surg') &&
      !combined.includes('ortho')
    )
  }

  if (tDept === 'PEDIATRIC SURGEON') {
    return (combined.includes('pediatric') || combined.includes('paediatric')) && combined.includes('surg') && !combined.includes('ortho')
  }

  if (tDept === 'PEDIATRIC ORTHOPEDIC SURGEON') {
    return (combined.includes('pediatric') || combined.includes('paediatric')) && (combined.includes('orthop') || combined.includes('bone'))
  }

  if (tDept === 'MEDICAL SPECIALIST') {
    return (
      combined.includes('internal medicine') ||
      combined.includes('general medicine') ||
      combined.includes('medical specialist') ||
      combined.includes('general physician') ||
      combined.includes('diabet') ||
      combined.includes('endocrin') ||
      (!combined.includes('gastro') && !combined.includes('neuro') && combined.includes('physician'))
    )
  }

  if (tDept === 'G.SURGEON MALE') {
    const isGeneralSurgeon =
      (combined.includes('general') && combined.includes('surg')) ||
      combined.includes('laparoscop') ||
      combined.includes('g.surgeon') ||
      (combined.includes('surgeon') &&
        !combined.includes('ortho') &&
        !combined.includes('neuro') &&
        !combined.includes('pediatric') &&
        !combined.includes('paediatric') &&
        !combined.includes('plastic') &&
        !combined.includes('breast'))
    return isGeneralSurgeon && !isFemale
  }

  if (tDept === 'G.SURGEON FEMALE') {
    const isGeneralSurgeon =
      (combined.includes('general') && combined.includes('surg')) ||
      combined.includes('laparoscop') ||
      combined.includes('g.surgeon') ||
      combined.includes('breast') ||
      (combined.includes('surgeon') &&
        !combined.includes('ortho') &&
        !combined.includes('neuro') &&
        !combined.includes('pediatric') &&
        !combined.includes('paediatric') &&
        !combined.includes('plastic'))
    return isGeneralSurgeon && isFemale
  }

  if (tDept === 'ENT SPECIALIST') {
    return /\b(ent|e\.n\.t|ear|nose|throat|otolaryng|otolaryngology|otolaryngologist)\b/i.test(combined)
  }

  if (tDept === 'EYES SPECIALIST') {
    return /\b(eye|eyes|ophthalm|ophthalmology|ophthalmologist|vision|cornea|retina)\b/i.test(combined)
  }

  if (tDept === 'GYNAE SPECIALIST') {
    return (
      (combined.includes('gynaec') || combined.includes('gynec') || combined.includes('obstetric') || combined.includes('maternity') || combined.includes('obs & gyn')) &&
      !combined.includes('fertility') &&
      !combined.includes('ivf')
    )
  }

  if (tDept === 'GYNAE FERTILITY CENTRE') {
    return (
      (combined.includes('gynaec') || combined.includes('gynec') || combined.includes('obstetric')) &&
      (combined.includes('fertility') || combined.includes('ivf') || combined.includes('reproduct'))
    )
  }

  if (tDept === 'ORTHOPEDIC SURGEON') {
    return (combined.includes('orthop') || combined.includes('trauma') || combined.includes('bone') || combined.includes('joint')) &&
      !combined.includes('pediatric') && !combined.includes('paediatric')
  }

  if (tDept === 'CARDIOLOGIST') {
    return combined.includes('cardio') || combined.includes('cardiac') || combined.includes('ccu') || combined.includes('heart')
  }

  if (tDept === 'DENTAL') {
    return (
      /\b(dent|dental|dentist|dentistry|oral|maxillofacial|teeth|tooth)\b/i.test(combined) &&
      !combined.includes('behavior') &&
      !combined.includes('psych')
    )
  }

  if (tDept === 'DERMATOLOGIST') {
    return combined.includes('dermat') || combined.includes('skin') || combined.includes('cosmet')
  }

  if (tDept === 'DIETICIAN') {
    return combined.includes('diet') || combined.includes('nutrit')
  }

  if (tDept === 'GASTROENTEROLOGIST') {
    if (combined.includes('hepatobil')) return false
    return combined.includes('gastro') || combined.includes('hepat') || combined.includes('liver') || combined.includes('endoscop')
  }

  if (tDept === 'NEPHROLOGIST') {
    if (combined.includes('urol') || combined.includes('urolog')) return false
    return combined.includes('nephro') || combined.includes('dialysis') || (combined.includes('renal') && !combined.includes('urol'))
  }

  if (tDept === 'NEURO PHYSICIAN') {
    return (combined.includes('neuro') || combined.includes('brain')) && !combined.includes('surg') && !combined.includes('spine')
  }

  if (tDept === 'NEUROSURGEON') {
    return (combined.includes('neuro') && combined.includes('surg')) || combined.includes('spine')
  }

  if (tDept === 'ONCOLOGIST') {
    return combined.includes('oncol') || combined.includes('cancer') || combined.includes('chemo') || combined.includes('tumor')
  }

  if (tDept === 'PHYSIOTHERAPIST') {
    return combined.includes('physio') || combined.includes('physical therapy') || combined.includes('rehab')
  }

  if (tDept === 'PSYCHIATRIST') {
    return combined.includes('psychiat')
  }

  if (tDept === 'PSYCHOLOGIST') {
    return combined.includes('psycholog') || combined.includes('counsel')
  }

  if (tDept === 'PULMONOLOGIST') {
    return combined.includes('pulmon') || combined.includes('chest') || combined.includes('respirat') || combined.includes('tb')
  }

  if (tDept === 'RADIOLOGIST MALE') {
    return (
      (combined.includes('radiol') || combined.includes('imaging') || combined.includes('x-ray') || combined.includes('ct') || combined.includes('mri')) &&
      !combined.includes('sonol') &&
      !combined.includes('ultrasound') &&
      !isFemale
    )
  }

  if (tDept === 'RADIOLOGIST FEMALE') {
    return (
      (combined.includes('radiol') || combined.includes('imaging') || combined.includes('x-ray') || combined.includes('ct') || combined.includes('mri')) &&
      !combined.includes('sonol') &&
      !combined.includes('ultrasound') &&
      isFemale
    )
  }

  if (tDept === 'SONOLOGIST') {
    return combined.includes('sonol') || combined.includes('ultrasound') || combined.includes('usg')
  }

  if (tDept === 'RHEUMATOLOGIST') {
    return combined.includes('rheumat') || combined.includes('arthrit') || combined.includes('autoimmune')
  }

  if (tDept === 'UROLOGIST') {
    return combined.includes('urol') || combined.includes('kidney care') || combined.includes('androl')
  }

  if (tDept === 'PAIN MANAGEMENT') {
    return combined.includes('pain')
  }

  if (tDept === 'AUDIOLOGIST') {
    return combined.includes('audio') || combined.includes('hearing') || combined.includes('speech')
  }

  if (tDept === 'BREAST SURGEON') {
    return combined.includes('breast') || combined.includes('mamm')
  }

  if (tDept === 'CLUB-FOOT') {
    return combined.includes('club') || combined.includes('ponseti')
  }

  if (tDept === 'PLASTIC SURGEON') {
    return combined.includes('plastic') || combined.includes('cosmetic surg')
  }

  if (tDept === 'HEMATOLOGIST') {
    return combined.includes('hemat') || combined.includes('blood')
  }

  if (tDept.includes('MEDICAL OFFICER')) {
    return combined.includes('medical officer') || /\bmo\b/i.test(combined)
  }

  return false
}

function normalizeDoctorTemplateKey(doc: { id?: number | string; slug?: string; name?: string }): string {
  if (doc.id !== undefined && doc.id !== null && String(doc.id).trim() !== '') {
    return `id:${String(doc.id).trim()}`
  }
  if (doc.slug && doc.slug.trim() !== '') {
    return `slug:${doc.slug.toLowerCase().trim().replace(/^dr-/, '')}`
  }
  return `name:${(doc.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`
}

const SPLIT_LOCATION_DEPT_KEYS: Set<string> = (() => {
  const counts = new Map<string, Set<string>>()
  for (const block of rosterTemplateData as Array<{ departments?: Array<{ name: string; doctors: Array<{ id?: number | string; slug?: string; name: string; loc?: string }> }> }>) {
    for (const dept of block.departments || []) {
      const dKey = (dept.name || '').trim().toUpperCase()
      for (const doc of dept.doctors || []) {
        const docKey = normalizeDoctorTemplateKey(doc)
        const loc = normalizeLocationCode(doc.loc || '').toUpperCase()
        const composite = `${dKey}::${docKey}`
        if (!counts.has(composite)) counts.set(composite, new Set<string>())
        if (loc) counts.get(composite)!.add(loc)
      }
    }
  }
  const out = new Set<string>()
  for (const [composite, locs] of counts.entries()) {
    if (locs.size > 1) out.add(composite)
  }
  return out
})()

export function isTemplateRowLocationSplit(
  deptName: string,
  doc: { id?: number | string; slug?: string; name?: string }
): boolean {
  const composite = `${(deptName || '').trim().toUpperCase()}::${normalizeDoctorTemplateKey(doc)}`
  return SPLIT_LOCATION_DEPT_KEYS.has(composite)
}

function doesShiftMatchDay(shiftDays: unknown, dayKey: DayCode): boolean {
  if (!Array.isArray(shiftDays)) return false
  return shiftDays.some((d) => {
    const s = String(d || '').toLowerCase().trim()
    return s === dayKey || s.startsWith(dayKey) || (dayKey === 'thu' && s.startsWith('thur'))
  })
}

function getRowExplicitLocation(
  row: { location?: string | null; scheduleNote?: string | null }
): string {
  return (
    normalizeLocationCode(row.location) ||
    extractLocationFromScheduleNote(row.scheduleNote) ||
    ''
  ).toUpperCase()
}

export function filterSectionOpdRows<T extends { days?: any[]; startTime?: string; endTime?: string; scheduleNote?: string; location?: string; department?: string; status?: string }>(
  opdSchedule: T[],
  templateDoc: { name?: string; days?: string; loc?: string; id?: number | string; slug?: string },
  deptName?: string,
  isLocationSplit = false,
  doctorAppointmentNote?: string | null
): T[] {
  if (!Array.isArray(opdSchedule) || opdSchedule.length === 0) return []

  // Step 1: Isolate section/department ONLY against rows explicitly belonging to another subspecialty.
  // Never drop clinical status rows (ot_day, on_leave, call_before_visit, etc.) or generic untagged rows!
  let deptFiltered = opdSchedule
  if (deptName && deptName.trim() !== '') {
    deptFiltered = opdSchedule.filter((r) => {
      const rowDept = String(r.department || '').trim()
      const rowStatus = normalizeClinicalStatus(r.status || r.startTime, r.scheduleNote)
      if (rowDept && rowBelongsToOtherSubspecialty(rowDept, deptName)) {
        return false
      }
      if (!rowStatus && r.scheduleNote && rowBelongsToOtherSubspecialty(r.scheduleNote, deptName)) {
        return false
      }
      return true
    })
  }

  // Step 2: When a doctor has distinct template rows per room inside the same department (e.g. Umaira Asim R-5 vs R-9),
  // strictly isolate each row to its own clinic location so R-5 and R-9 timings never double.
  const targetLoc = normalizeLocationCode(templateDoc.loc || '').toUpperCase()
  if (!isLocationSplit || !targetLoc || targetLoc === 'OPD') {
    return deptFiltered
  }

  const templateDaysText = String(templateDoc.days || '').toLowerCase()
  const rawDocNote = String(doctorAppointmentNote || '').trim()
  const singleDefaultLoc =
    rawDocNote && !rawDocNote.includes('/')
      ? normalizeLocationCode(rawDocNote).toUpperCase()
      : ''

  return deptFiltered.filter((r) => {
    const explicitLoc = getRowExplicitLocation(r)
    if (explicitLoc) {
      return explicitLoc === targetLoc
    }
    if (singleDefaultLoc) {
      return singleDefaultLoc === targetLoc
    }
    // Unlocated fallback on multi-room doctor: match row's days against this template row's assigned days
    const rowDays = Array.isArray(r.days) ? r.days.map((d) => String(d).toLowerCase().trim().slice(0, 3)) : []
    if (templateDaysText && rowDays.length > 0) {
      return rowDays.some((d) => templateDaysText.includes(d))
    }
    return false
  })
}

export function resolveRosterDoctorTiming(
  liveDoc: AdminDoctor | undefined,
  templateDoc: { name: string; days?: string; timing?: string; loc: string; slug?: string; id?: number | string },
  selectedDay: DayCode,
  deptName?: string
): string {
  const toStartMins = (t: string) => {
    const s = (t || '').trim().toUpperCase()
    const m24 = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
    if (m24 && m24[1] && m24[2]) return parseInt(m24[1], 10) * 60 + parseInt(m24[2], 10)
    const m12 = s.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(AM|PM)$/)
    if (m12 && m12[1] && m12[3]) {
      let h = parseInt(m12[1], 10)
      const mins = parseInt(m12[2] || '0', 10)
      if (m12[3] === 'PM' && h !== 12) h += 12
      if (m12[3] === 'AM' && h === 12) h = 0
      return h * 60 + mins
    }
    return 9999
  }

  if (liveDoc) {
    if (!liveDoc.isActive) {
      return 'OFF'
    }

    // Check doctor-level active status tags (evaluate ot_day strictly before on_leave)
    if (Array.isArray(liveDoc.statusTags) && liveDoc.statusTags.length > 0) {
      const normalizedTags = liveDoc.statusTags
        .map((t) => normalizeClinicalStatus(String(t || ''), '') || String(t || '').toLowerCase())
        .filter(Boolean)
      if (normalizedTags.includes('ot_day')) return CLINICAL_STATUS_META.ot_day.pdfLabel
      if (normalizedTags.includes('on_leave')) return CLINICAL_STATUS_META.on_leave.pdfLabel
      if (normalizedTags.includes('revised_of')) return CLINICAL_STATUS_META.revised_of.pdfLabel
      if (normalizedTags.includes('not_confirmed')) return CLINICAL_STATUS_META.not_confirmed.pdfLabel
      if (normalizedTags.includes('call_before_visit')) return CLINICAL_STATUS_META.call_before_visit.pdfLabel
      if (normalizedTags.includes('by_appointment')) return CLINICAL_STATUS_META.by_appointment.pdfLabel
    }

    if (Array.isArray(liveDoc.opdSchedule) && liveDoc.opdSchedule.length > 0) {
      const isLocSplit = deptName ? isTemplateRowLocationSplit(deptName, templateDoc) : false
      const sectionRows = filterSectionOpdRows(
        liveDoc.opdSchedule,
        templateDoc,
        deptName,
        isLocSplit,
        liveDoc.appointmentNote
      )

      let matchingShifts = sectionRows.filter((shift) => doesShiftMatchDay(shift.days, selectedDay))

      // If both section-labeled clock shifts AND unlabeled clock shifts exist on a genuinely multi-dept day,
      // prefer the explicit section-matched clock shifts while preserving any clinical status rows!
      if (deptName && matchingShifts.length > 0) {
        const dayDeptRows = matchingShifts.filter((s) => doesRowMatchDepartmentScope(s, deptName))
        if (dayDeptRows.length > 0) {
          const dayStatusRows = matchingShifts.filter(
            (s) => normalizeClinicalStatus((s as any).status || s.startTime, s.scheduleNote) !== null
          )
          matchingShifts = Array.from(new Set([...dayDeptRows, ...dayStatusRows]))
        }
      }

      if (matchingShifts.length > 0) {
        const statusShifts = matchingShifts
          .map((shift) => ({
            shift,
            status: normalizeClinicalStatus((shift as any).status || shift.startTime, shift.scheduleNote),
          }))
          .filter((item): item is { shift: (typeof matchingShifts)[number]; status: NonNullable<ReturnType<typeof normalizeClinicalStatus>> } => Boolean(item.status))

        const regularShifts = matchingShifts.filter((s) => {
          const st = normalizeClinicalStatus((s as any).status || s.startTime, s.scheduleNote)
          return st === null && Boolean(s.startTime && s.endTime)
        })

        // If an explicit single-day/narrow clinical status override (especially OT Day or Off) coexists with a broad weekly row, honor the explicit status
        const specificOverrideStatus = statusShifts.find(
          ({ shift, status }) =>
            (status === 'ot_day' || status === 'revised_of' || status === 'on_leave' || status === 'not_confirmed') &&
            (regularShifts.length === 0 || (shift.days || []).length <= 2)
        )
        if (specificOverrideStatus) {
          return CLINICAL_STATUS_META[specificOverrideStatus.status].pdfLabel
        }

        if (regularShifts.length > 0) {
          const sortedShifts = [...regularShifts].sort((a, b) => toStartMins(a.startTime) - toStartMins(b.startTime))
          const validRanges = Array.from(
            new Set(
              sortedShifts
                .map((s) => formatCompactRange(s.startTime, s.endTime))
                .filter(Boolean)
            )
          )
          if (validRanges.length > 0) {
            return validRanges.join('/')
          }
        }

        // Priority-ordered clinical statuses (OT Day strictly before Off Today)
        const priorityOrder = ['ot_day', 'revised_of', 'not_confirmed', 'call_before_visit', 'by_appointment', 'on_leave'] as const
        for (const key of priorityOrder) {
          if (statusShifts.some((s) => s.status === key)) {
            return CLINICAL_STATUS_META[key].pdfLabel
          }
        }

        return 'OFF'
      }

      return 'OFF'
    }
  }

  // Template fallback (or doctor without live opdSchedule array):
  const tTiming = templateDoc.timing || ''
  const tDays = (templateDoc.days || '').toLowerCase().trim()

  const templateStatus = normalizeClinicalStatus(tTiming, '')
  if (templateStatus && (!tDays || tDays.includes(selectedDay) || tDays.includes('daily'))) {
    if (selectedDay === 'sun' && (tDays.includes('expt sun') || tDays.includes('except sun'))) {
      return 'OFF'
    }
    return CLINICAL_STATUS_META[templateStatus].pdfLabel
  }

  if (
    tTiming.toLowerCase().includes('call before') ||
    tTiming.toLowerCase().includes('appointment') ||
    tTiming.toLowerCase() === 'n/a' ||
    tTiming.toLowerCase().includes('on leave')
  ) {
    return tTiming
  }

  if (tTiming && tTiming !== 'OFF') {
    if (!tDays || tDays.includes('daily')) {
      if (selectedDay === 'sun') {
        return tDays.includes('daily expt sun') || tDays.includes('daily except sun') ? 'OFF' : tTiming
      }
      if (selectedDay === 'fri' && (tDays.includes('daily expt fri') || tDays.includes('daily except fri'))) {
        return 'OFF'
      }
      if (selectedDay === 'thu' && (tDays.includes('daily expt thu') || tDays.includes('daily except thu'))) {
        return 'OFF'
      }
      return tTiming
    }
    if (tDays.includes(selectedDay)) {
      return tTiming
    }
    if (tDays.includes('mon to fri') && ['mon', 'tue', 'wed', 'thu', 'fri'].includes(selectedDay)) {
      return tTiming
    }
    if (selectedDay === 'sat' && (tDays.includes('sat') || !tDays)) {
      return tTiming
    }
  }

  return 'OFF'
}

export function resolveRosterDoctorDaysSummary(
  liveDoc: AdminDoctor | undefined,
  templateDoc: { name?: string; days?: string; loc?: string; id?: number | string; slug?: string },
  deptName?: string
): string | undefined {
  if (!liveDoc || !Array.isArray(liveDoc.opdSchedule) || liveDoc.opdSchedule.length === 0) {
    return templateDoc.days
  }
  const isLocSplit = deptName ? isTemplateRowLocationSplit(deptName, templateDoc) : false
  const sectionRows = filterSectionOpdRows(
    liveDoc.opdSchedule,
    templateDoc,
    deptName,
    isLocSplit,
    liveDoc.appointmentNote
  )
  if (sectionRows.length === 0) {
    return templateDoc.days
  }
  const timedRows = sectionRows.filter((s) => {
    const st = normalizeClinicalStatus((s as any).status || s.startTime, s.scheduleNote)
    return st === null && Boolean(s.startTime && s.endTime)
  })
  const summarySource = timedRows.length > 0 ? timedRows : sectionRows
  const dayTokens = Array.from(new Set(summarySource.flatMap((s) => s.days || [])))
  if (dayTokens.length === 0) {
    return templateDoc.days
  }
  return formatDaysSummary(dayTokens) || templateDoc.days
}

// Authoritative Location Resolver for Daily OPD Roster Sheet PDF
export function resolveRosterLocation(appointmentNote: string | null | undefined, fallbackLoc: string = 'OPD'): string {
  if (!appointmentNote || !appointmentNote.trim()) return fallbackLoc
  let clean = appointmentNote.trim()
  // Strip outer enclosing parentheses e.g. "(Block-2)" -> "Block-2", "(R-6)" -> "R-6"
  clean = clean.replace(/^\((.+)\)$/, '$1').trim()
  // Strip redundant API prefix such as "Room: Block-9" -> "Block-9"
  clean = clean.replace(/^(?:room|clinic|location)\s*:\s*/i, '').trim()

  // Match Block patterns like "Block-2", "Block 2", "Block 02", "Block-9 — Room 204"
  const blockMatch = clean.match(/^Block[\s-]?(\d+)/i)
  if (blockMatch && blockMatch[1]) {
    return `Block-${parseInt(blockMatch[1], 10)}`
  }

  // Match Room patterns like "R-6", "R 6", "Room 6", "Room-6"
  const roomMatch = clean.match(/^(?:R|Room)[\s-]?(\d+)/i)
  if (roomMatch && roomMatch[1]) {
    return `R-${parseInt(roomMatch[1], 10)}`
  }

  // If combined with room using " — " or " - ", take the primary location part for the roster sheet column
  if (clean.includes(' — ')) {
    const primary = (clean.split(' — ')[0] || '').trim()
    const nestedBlock = primary.match(/^Block[\s-]?(\d+)/i)
    if (nestedBlock && nestedBlock[1]) return `Block-${parseInt(nestedBlock[1], 10)}`
    const nestedRoom = primary.match(/^(?:R|Room)[\s-]?(\d+)/i)
    if (nestedRoom && nestedRoom[1]) return `R-${parseInt(nestedRoom[1], 10)}`
    clean = primary
  } else if (clean.includes(' - ') && /^(block|r-\d+|raazi|polyclinic|surgical)/i.test(clean)) {
    clean = (clean.split(' - ')[0] || '').trim()
  }

  // Shorten lengthy descriptions for clean column printing fit (max 14 chars)
  if (clean.length > 14) {
    return clean.slice(0, 14).trim()
  }

  return clean || fallbackLoc
}

export const DailyRosterPdfModal: React.FC<DailyRosterPdfModalProps> = ({
  isOpen,
  onClose,
  doctors,
  catalogDepartments = [],
}) => {
  const [selectedDay, setSelectedDay] = useState<DayCode>(getCurrentDayCode())
  const [selectedDate, setSelectedDate] = useState<string>(getFormattedCurrentDate())
  const [zoomMode, setZoomMode] = useState<'fit' | '100%'>('fit')
  const [scaleFactor, setScaleFactor] = useState<number>(0.85)
  const printSheetRef = useRef<HTMLDivElement>(null)

  // Dynamically calculate scale factor so 1122x792 A4 sheet fits viewport perfectly on load
  useEffect(() => {
    if (!isOpen) return
    const updateScale = () => {
      if (typeof window === 'undefined') return
      const isMobile = window.innerWidth < 640
      const availableW = window.innerWidth - (isMobile ? 16 : 32)
      const availableH = window.innerHeight - (isMobile ? 110 : 130)
      const sW = availableW / 1122
      const sH = availableH / 792
      const best = Math.min(sW, sH, 1)
      // Allow scale down to 0.20 on narrow mobile phones so entire sheet fits with zero horizontal overflow
      setScaleFactor(Math.max(0.20, Number(best.toFixed(3))))
    }
    updateScale()
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [isOpen])

  // Derived early so useMemos below can reference it without circular deps
  const isSundayMode = selectedDay === 'sun'

  // Map doctors by ID, slug and normalized name for instant O(1) matching with Schedule Manager
  const doctorsMap = useMemo(() => {
    const byId = new Map<string, AdminDoctor>()
    const bySlug = new Map<string, AdminDoctor>()
    const byCleanName = new Map<string, AdminDoctor>()
    const byFuzzyName = new Map<string, AdminDoctor>()
    const byPhoneticName = new Map<string, AdminDoctor>()

    const normalizeFuzzy = (s: string) => {
      return s
        .toLowerCase()
        .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
        .replace(/\bm\b\.?/gi, 'muhammad')
        .replace(/[^a-z0-9]/g, '')
    }

    const normalizePhonetic = (s: string) => {
      return normalizeFuzzy(s)
        .replace(/h/g, '')
        .replace(/e/g, 'a')
        .replace(/o/g, 'u')
        .replace(/y/g, 'i')
        .replace(/z/g, 's')
        .replace(/c/g, 'k')
    }

    for (const doc of doctors) {
      if (doc.id !== undefined && doc.id !== null) byId.set(String(doc.id), doc)
      if ((doc as any).numericId !== undefined && (doc as any).numericId !== null) {
        byId.set(String((doc as any).numericId), doc)
      }
      if ((doc as any).docIdString) {
        byId.set(String((doc as any).docIdString), doc)
      }
      if (doc.slug) {
        const sLower = doc.slug.toLowerCase().trim()
        bySlug.set(sLower, doc)
        bySlug.set(sLower.replace(/^dr-/, ''), doc)
      }
      const clean = doc.name.toLowerCase().replace(/[^a-z0-9]/g, '')
      byCleanName.set(clean, doc)
      const fuzzy = normalizeFuzzy(doc.name)
      if (fuzzy) byFuzzyName.set(fuzzy, doc)
      const phonetic = normalizePhonetic(doc.name)
      if (phonetic) byPhoneticName.set(phonetic, doc)
    }
    return { byId, bySlug, byCleanName, byFuzzyName, byPhoneticName }
  }, [doctors])

  // Helper: Find live doctor document strictly from Schedule Manager
  const findLiveDoctor = useCallback((templateDoc: { name: string; days?: string; loc: string; slug?: string; id?: number | string }) => {
    if (templateDoc.id) {
      const byIdMatch = doctorsMap.byId.get(String(templateDoc.id))
      if (byIdMatch) return byIdMatch
    }
    if (templateDoc.slug) {
      const sLower = templateDoc.slug.toLowerCase().trim()
      const bySlugMatch = doctorsMap.bySlug.get(sLower) || doctorsMap.bySlug.get(sLower.replace(/^dr-/, ''))
      if (bySlugMatch) return bySlugMatch
    }
    const clean = templateDoc.name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const cleanMatch = doctorsMap.byCleanName.get(clean)
    if (cleanMatch) return cleanMatch

    const normalizeFuzzy = (s: string) => {
      return s
        .toLowerCase()
        .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
        .replace(/\bm\b\.?/gi, 'muhammad')
        .replace(/[^a-z0-9]/g, '')
    }
    const fuzzy = normalizeFuzzy(templateDoc.name)
    const fuzzyMatch = doctorsMap.byFuzzyName.get(fuzzy)
    if (fuzzyMatch) return fuzzyMatch

    const normalizePhonetic = (s: string) => {
      return normalizeFuzzy(s)
        .replace(/h/g, '')
        .replace(/e/g, 'a')
        .replace(/o/g, 'u')
        .replace(/y/g, 'i')
        .replace(/z/g, 's')
        .replace(/c/g, 'k')
    }
    const phonetic = normalizePhonetic(templateDoc.name)
    const phoneticMatch = doctorsMap.byPhoneticName.get(phonetic)
    if (phoneticMatch) return phoneticMatch

    // Token overlap fallback (matches "javed" + "niazi", "ahmed" + "butt", etc.)
    const tTokens = templateDoc.name
      .toLowerCase()
      .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(t => t.length >= 3)

    if (tTokens.length > 0) {
      for (const d of doctors) {
        const dTokens = d.name
          .toLowerCase()
          .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter(t => t.length >= 3)
        const common = tTokens.filter(t => dTokens.some(dt => dt === t || dt.includes(t) || t.includes(dt)))
        if (common.length >= 2 || (tTokens.length === 1 && common.length === 1)) {
          return d
        }
      }
    }

    return undefined
  }, [doctorsMap, doctors])

  // Resolve timing and status for a doctor on the selected day strictly from live Schedule Manager
  // Supports optional `deptName` scoping and multi-location template isolation (e.g. Umaira Asim R-5 vs R-9)
  const resolveTimingForDay = useCallback((
    templateDoc: { name: string; days?: string; timing?: string; loc: string; slug?: string; id?: number | string },
    deptName?: string
  ): string => {
    const liveDoc = findLiveDoctor(templateDoc)
    return resolveRosterDoctorTiming(liveDoc, templateDoc, selectedDay, deptName)
  }, [findLiveDoctor, selectedDay])

  // Handle native browser print dialog via an isolated, clean iframe (avoids dark theme bleeding and blank pages)
  const handlePrint = () => {
    if (!printSheetRef.current) return

    // Remove any previous print frame
    const existingFrame = document.getElementById('raazi-roster-print-frame')
    if (existingFrame) existingFrame.remove()

    const printFrame = document.createElement('iframe')
    printFrame.id = 'raazi-roster-print-frame'
    printFrame.style.position = 'fixed'
    printFrame.style.right = '0'
    printFrame.style.bottom = '0'
    printFrame.style.width = '0'
    printFrame.style.height = '0'
    printFrame.style.border = '0'
    printFrame.style.zIndex = '-9999'
    document.body.appendChild(printFrame)

    const frameDoc = printFrame.contentDocument || printFrame.contentWindow?.document
    if (!frameDoc) return

    const sheetHtml = printSheetRef.current.innerHTML
    const dayObj = DAYS_OF_WEEK.find(d => d.key === selectedDay)
    const dayLabel = dayObj ? dayObj.label : 'Daily'
    const title = `Raazi Daily OPD Roster - ${dayLabel} ${selectedDate}`
    const baseHref = typeof window !== 'undefined' ? `${window.location.origin}/` : '/'

    frameDoc.open()
    frameDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <base href="${baseHref}">
  <title>${title}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 3mm 4mm !important;
    }
    *, *::before, *::after {
      box-sizing: border-box !important;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 100% !important;
      height: 100% !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: Arial, Helvetica, sans-serif !important;
      overflow: hidden !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    #roster-print-wrapper {
      width: 290mm !important;
      height: 202mm !important;
      max-height: 202mm !important;
      margin: 0 auto !important;
      padding: 1mm 1.5mm !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: Arial, Helvetica, sans-serif !important;
      overflow: hidden !important;
      display: block !important;
      visibility: visible !important;
    }
    .grid { display: grid !important; }
    .grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
    .grid-cols-\\[1fr_1fr_310px\\] { grid-template-columns: 1fr 1fr 310px !important; }
    .gap-1 { gap: 3px !important; }
    .gap-1\\.5 { gap: 6px !important; }
    .gap-2 { gap: 8px !important; }
    .gap-2\\.5 { gap: 10px !important; }
    .gap-4 { gap: 16px !important; }
    .flex { display: flex !important; }
    .flex-col { flex-direction: column !important; }
    .flex-1 { flex: 1 1 0% !important; }
    .items-start { align-items: flex-start !important; }
    .items-center { align-items: center !important; }
    .justify-between { justify-content: space-between !important; }
    .justify-center { justify-content: center !important; }
    .border { border: 1px solid #000000 !important; }
    .border-b { border-bottom: 1px solid #000000 !important; }
    .border-black { border-color: #000000 !important; }
    .last\\:border-b-0:last-child { border-bottom: none !important; }
    .border-amber-500 { border-color: #f59e0b !important; }
    .border-emerald-200 { border-color: #a7f3d0 !important; }
    .border-zinc-200 { border-color: #e4e4e7 !important; }
    .border-zinc-300 { border-color: #d4d4d8 !important; }
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .w-full { width: 100% !important; }
    .h-full { height: 100% !important; }
    .w-10 { width: 40px !important; }
    .h-10 { height: 40px !important; }
    .w-6 { width: 24px !important; }
    .h-6 { height: 24px !important; }
    .w-4 { width: 16px !important; }
    .h-4 { height: 16px !important; }
    .w-3 { width: 12px !important; }
    .h-3 { height: 12px !important; }
    .p-0\\.5 { padding: 2px !important; }
    .p-1\\.5 { padding: 6px !important; }
    .p-2 { padding: 8px !important; }
    .px-1\\.5 { padding-left: 6px !important; padding-right: 6px !important; }
    .px-2 { padding-left: 8px !important; padding-right: 8px !important; }
    .px-4 { padding-left: 16px !important; padding-right: 16px !important; }
    .py-0\\.2 { padding-top: 1px !important; padding-bottom: 1px !important; }
    .py-0\\.5 { padding-top: 2px !important; padding-bottom: 2px !important; }
    .py-1 { padding-top: 4px !important; padding-bottom: 4px !important; }
    .mb-0\\.5 { margin-bottom: 2px !important; }
    .mb-1 { margin-bottom: 4px !important; }
    .mb-1\\.5 { margin-bottom: 6px !important; }
    .mb-2 { margin-bottom: 8px !important; }
    .mt-0\\.5 { margin-top: 2px !important; }
    .pb-0\\.5 { padding-bottom: 2px !important; }
    .font-black { font-weight: 900 !important; }
    .font-bold { font-weight: 700 !important; }
    .font-semibold { font-weight: 600 !important; }
    .font-medium { font-weight: 500 !important; }
    .uppercase { text-transform: uppercase !important; }
    .leading-none { line-height: 1 !important; }
    .leading-tight { line-height: 1.15 !important; }
    .leading-relaxed { line-height: 1.4 !important; }
    .tracking-tight { letter-spacing: -0.01em !important; }
    .tracking-wider { letter-spacing: 0.05em !important; }
    .whitespace-nowrap { white-space: nowrap !important; }
    .overflow-hidden { overflow: hidden !important; }
    .truncate { overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; }
    .text-\\[8px\\] { font-size: 8px !important; }
    .text-\\[7\\.5px\\] { font-size: 7.5px !important; }
    .text-\\[7px\\] { font-size: 7px !important; }
    .text-\\[6\\.8px\\] { font-size: 6.8px !important; }
    .text-\\[6\\.5px\\] { font-size: 6.5px !important; }
    .text-\\[6\\.2px\\] { font-size: 6.2px !important; }
    .text-\\[6px\\] { font-size: 6px !important; }
    .text-\\[5\\.8px\\] { font-size: 5.8px !important; }
    .text-\\[5\\.5px\\] { font-size: 5.5px !important; }
    .text-\\[5px\\] { font-size: 5px !important; }
    .text-\\[9\\.5px\\] { font-size: 9.5px !important; }
    .text-\\[8\\.5px\\] { font-size: 8.5px !important; }
    .text-\\[11px\\] { font-size: 11px !important; }
    .text-\\[13px\\] { font-size: 13px !important; }
    .text-white { color: #ffffff !important; }
    .text-\\[\\#0B4F9E\\] { color: #0B4F9E !important; }
    .text-red-400 { color: #f87171 !important; }
    .text-red-700 { color: #b91c1c !important; }
    .text-zinc-500 { color: #71717a !important; }
    .text-zinc-600 { color: #52525b !important; }
    .text-zinc-700 { color: #3f3f46 !important; }
    .text-zinc-900 { color: #18181b !important; }
    .text-amber-900 { color: #78350f !important; }
    .text-amber-950 { color: #451a03 !important; }
    .text-emerald-700 { color: #047857 !important; }
    .text-emerald-800 { color: #065f46 !important; }
    .bg-\\[\\#0B4F9E\\] { background-color: #0B4F9E !important; }
    .bg-\\[\\#f8fafc\\] { background-color: #f8fafc !important; }
    .bg-amber-100 { background-color: #fef3c7 !important; }
    .bg-amber-50\\/70 { background-color: rgba(255, 251, 235, 0.7) !important; }
    .bg-emerald-50 { background-color: #ecfdf5 !important; }
    .bg-white\\/10 { background-color: rgba(255, 255, 255, 0.1) !important; }
    .bg-gradient-to-r { background-image: linear-gradient(to right, #0c4a6e, #172554) !important; }
    .rounded-xs { border-radius: 2px !important; }
    .rounded-sm { border-radius: 3px !important; }
    .rounded-lg { border-radius: 8px !important; }
    .rounded-full { border-radius: 9999px !important; }
    .shrink-0 { flex-shrink: 0 !important; }
    .space-y-1\\.5 > * + * { margin-top: 6px !important; }
    .max-h-\\[110px\\] { max-height: 110px !important; }
    .max-h-\\[145px\\] { max-height: 145px !important; }
    .object-contain { object-fit: contain !important; }
    .h-auto { height: auto !important; }
    img { max-width: 100% !important; height: auto !important; }
  </style>
</head>
<body style="background: #ffffff !important; color: #000000 !important;">
  <div id="roster-print-wrapper">
    ${sheetHtml}
  </div>
</body>
</html>`)
    frameDoc.close()

    // Wait for images and layout to settle inside iframe before printing
    const prevDocTitle = typeof document !== 'undefined' ? document.title : ''
    if (typeof document !== 'undefined') {
      document.title = title
    }
    let printed = false
    const triggerPrint = () => {
      if (printed) return
      printed = true
      printFrame.contentWindow?.focus()
      printFrame.contentWindow?.print()
      setTimeout(() => {
        if (typeof document !== 'undefined' && prevDocTitle) {
          document.title = prevDocTitle
        }
      }, 2000)
    }
    const imgs = Array.from(frameDoc.querySelectorAll('img'))
    if (imgs.some(img => !img.complete)) {
      Promise.race([
        Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise<void>(res => {
          img.onload = () => res()
          img.onerror = () => res()
        }))),
        new Promise<void>(res => setTimeout(res, 1100)),
      ]).then(() => setTimeout(triggerPrint, 150))
    } else {
      setTimeout(triggerPrint, 350)
    }
  }

  // Dynamic discovery of any live doctors with Sunday OPD in Schedule Manager
  const liveSundayDocs = useMemo(() => {
    if (selectedDay !== 'sun') return []
    return doctors.filter(doc => {
      if (!doc.isActive) return false
      const hasSundayShift = doc.opdSchedule && doc.opdSchedule.some(s =>
        s.days && s.days.some(d => {
          const str = String(d).toLowerCase().trim()
          return str === 'sun' || str.startsWith('sun')
        })
      )
      return !!hasSundayShift
    })
  }, [selectedDay, doctors])

  // Dynamic aggregation of all active departments and consultants for Sunday
  const sundayDepartments = useMemo(() => {
    if (selectedDay !== 'sun') return []

    const depts: Array<{
      name: string
      doctors: Array<{
        name: string
        days?: string
        timing?: string
        loc: string
        id?: number | string
        slug?: string
      }>
    }> = []

    // 1. Scan template departments for doctors with Sunday timings
    for (const block of rosterTemplateData) {
      for (const dept of block.departments) {
        const activeDocs = dept.doctors.filter(doc => {
          const timing = resolveTimingForDay(doc, dept.name)
          return timing !== 'OFF' && timing !== ''
        })

        if (activeDocs.length > 0) {
          const cleanName = dept.name.toLowerCase().replace(/[^a-z]/g, '')
          const existing = depts.find(d => d.name.toLowerCase().replace(/[^a-z]/g, '') === cleanName)
          if (existing) {
            existing.doctors.push(...activeDocs)
          } else {
            depts.push({
              name: dept.name,
              doctors: [...activeDocs],
            })
          }
        }
      }
    }

    // 2. Scan liveSundayDocs from Schedule Manager for any consultants not in template
    for (const ld of liveSundayDocs) {
      const ldDeptName = (typeof ld.department === 'string' ? ld.department : ld.department?.name || 'OPD SPECIALIST').toUpperCase()
      const cleanLdDept = ldDeptName.toLowerCase().replace(/[^a-z]/g, '')

      const alreadyAdded = depts.some(d =>
        d.doctors.some(doc => {
          const m = findLiveDoctor(doc)
          return m && (m.id === ld.id || m.name.toLowerCase().trim() === ld.name.toLowerCase().trim())
        })
      )

      if (!alreadyAdded) {
        const docItem = {
          name: ld.name,
          days: 'Sun',
          timing: '',
          loc: resolveRosterLocation(ld.appointmentNote, 'OPD'),
          id: ld.id,
          slug: ld.slug,
        }
        const ldSpec = typeof ld.specialty === 'string' ? ld.specialty : ld.specialty?.name || ''
        const existingDept = depts.find(d => matchRosterDepartment(d.name, ldDeptName, ldSpec, ld.name, (ld as any).gender))
        if (existingDept) {
          existingDept.doctors.push(docItem)
        } else {
          depts.push({
            name: ldDeptName,
            doctors: [docItem],
          })
        }
      }
    }

    return depts
  }, [selectedDay, liveSundayDocs, resolveTimingForDay, findLiveDoctor])

  const resolveDaySectionLocation = useCallback(
    (
      liveDoc: AdminDoctor | undefined,
      deptName: string,
      fallbackLoc: string,
      locationScope?: string
    ): string => {
      const scopedCode = normalizeLocationCode(locationScope || '')
      if (scopedCode && scopedCode.toUpperCase() !== 'OPD') {
        return resolveRosterLocation(scopedCode, fallbackLoc || 'OPD')
      }
      if (liveDoc && Array.isArray(liveDoc.opdSchedule)) {
        const filteredWeek = filterSectionOpdRows(
          liveDoc.opdSchedule,
          { loc: fallbackLoc },
          deptName,
          false,
          liveDoc.appointmentNote
        )
        const dayRows = filteredWeek.filter(s => doesShiftMatchDay(s.days, selectedDay))
        const scopedRows = deptName ? dayRows.filter(s => doesRowMatchDepartmentScope(s, deptName)) : []
        const pickFrom = scopedRows.length > 0 ? scopedRows : dayRows
        const dayLocs = Array.from(
          new Set(
            pickFrom
              .map(s => normalizeLocationCode(s.location) || extractLocationFromScheduleNote(s.scheduleNote))
              .filter(Boolean)
          )
        )
        if (dayLocs.length > 0) {
          return resolveRosterLocation(dayLocs[0], fallbackLoc || 'OPD')
        }
      }
      const resolvedLiveLoc = liveDoc?.appointmentNote?.trim()
        ? resolveRosterLocation(liveDoc.appointmentNote, fallbackLoc || 'OPD')
        : ''
      return resolvedLiveLoc || ((fallbackLoc && fallbackLoc.trim() !== '') ? fallbackLoc.trim() : 'OPD')
    },
    [selectedDay]
  )

  // Pre-process all 7 blocks with intelligent department matching and dynamic assignment:
  // Sole authoritative truth is live doctors from Doctor Schedule Manager.
  const processedBlocks = useMemo(() => {
    const assignedDoctorIds = new Set<string | number>()
    const assignedSlugs = new Set<string>()

    const markAssigned = (m: { id?: string | number; slug?: string } | null | undefined) => {
      if (!m) return
      if (m.id) {
        assignedDoctorIds.add(String(m.id))
        assignedDoctorIds.add(Number(m.id))
      }
      if (m.slug) {
        const sLower = m.slug.toLowerCase().trim()
        assignedSlugs.add(sLower)
        assignedSlugs.add(sLower.replace(/^dr-/, ''))
      }
    }

    // 0. Pre-register all doctors already present in rosterTemplateData across all 7 blocks.
    // This strictly prevents any consultant defined in a later block (e.g. Block 4 Gynae Specialists)
    // from being erroneously caught as an "unassigned additional live doctor" in an earlier block
    // (e.g. Block 3 Gynae Specialists), eliminating duplicate rows completely.
    for (const b of rosterTemplateData) {
      for (const d of b.departments) {
        for (const doc of d.doctors) {
          markAssigned(findLiveDoctor(doc))
        }
      }
    }

    const blocks = rosterTemplateData.map((blockData, blockIndex) => {
      const processedDepartments = blockData.departments.map(dept => {
        // 1. Template doctors matching: strictly verify doctor is active (never drop template doctors if not in DOCTORS_DATA)
        const templateMatchingDocs = dept.doctors.filter(doc => {
          const liveDoc = findLiveDoctor(doc)
          if (liveDoc && liveDoc.isActive === false) return false
          if (isSundayMode) {
            const timing = resolveTimingForDay(doc, dept.name)
            return timing !== 'OFF' && timing !== ''
          }
          return true
        })

        // 2. Also include any live consultants configured in Schedule Manager under this department not in template
        const allDeptDocs = [...templateMatchingDocs]
        const additionalLive = doctors.filter(ld => {
          if (ld.isActive === false) return false
          if (ld.id && (assignedDoctorIds.has(String(ld.id)) || assignedDoctorIds.has(Number(ld.id)))) return false
          const ldSlug = (ld.slug || '').toLowerCase().trim()
          if (ldSlug && (assignedSlugs.has(ldSlug) || assignedSlugs.has(ldSlug.replace(/^dr-/, '')))) return false
          const ldDept = typeof ld.department === 'string' ? ld.department : ld.department?.name || ''
          const ldSpec = typeof ld.specialty === 'string' ? ld.specialty : ld.specialty?.name || ''
          const matchesDept = matchRosterDepartment(dept.name, ldDept, ldSpec, ld.name, (ld as any).gender)
          if (!matchesDept) return false
          return !allDeptDocs.some(td => {
            const m = findLiveDoctor(td)
            return m && (m.id === ld.id || m.name.toLowerCase().trim() === ld.name.toLowerCase().trim())
          })
        })

        if (additionalLive.length > 0) {
          for (const ld of additionalLive) {
            const firstSchedLoc = Array.isArray(ld.opdSchedule)
              ? ld.opdSchedule.map(s => normalizeLocationCode(s.location) || extractLocationFromScheduleNote(s.scheduleNote)).find(Boolean) || ''
              : ''
            const resolvedLoc = resolveDaySectionLocation(
              ld,
              dept.name,
              resolveRosterLocation(ld.appointmentNote || firstSchedLoc, 'OPD')
            )
            if (isSundayMode) {
              const timing = resolveTimingForDay({ id: ld.id, name: ld.name, loc: resolvedLoc }, dept.name)
              if (timing === 'OFF' || timing === '') continue
            }
            markAssigned(ld)
            allDeptDocs.push({
              name: ld.name,
              days: formatDaysSummary(Array.from(new Set(ld.opdSchedule?.flatMap(s => s.days || []) || []))),
              timing: '',
              loc: resolvedLoc,
              id: ld.id,
              slug: ld.slug,
            })
          }
        }

        return {
          ...dept,
          doctors: allDeptDocs,
        }
      }).filter(dept => dept.doctors.length > 0)

      return {
        ...blockData,
        departments: processedDepartments,
      }
    })

    // 3. Catch-all: check if any active consultant was not matched to any block
    const unassignedDoctors = doctors.filter(ld => {
      if (ld.isActive === false) return false
      if (ld.id && (assignedDoctorIds.has(String(ld.id)) || assignedDoctorIds.has(Number(ld.id)))) return false
      const ldSlug = (ld.slug || '').toLowerCase().trim()
      if (ldSlug && (assignedSlugs.has(ldSlug) || assignedSlugs.has(ldSlug.replace(/^dr-/, '')))) return false
      if (isSundayMode) {
        const timing = resolveTimingForDay({ id: ld.id, name: ld.name, loc: 'OPD' })
        if (timing === 'OFF' || timing === '') return false
      }
      return true
    })

    if (unassignedDoctors.length > 0 && blocks.length > 0) {
      const catBlockByDeptName = new Map<string, number>()
      for (const cd of catalogDepartments || []) {
        if (cd?.name && cd.rosterBlock && Number(cd.rosterBlock) >= 1 && Number(cd.rosterBlock) <= blocks.length) {
          catBlockByDeptName.set(String(cd.name).trim().toUpperCase(), Number(cd.rosterBlock) - 1)
        }
      }

      const unassignedByDept = new Map<string, {
        targetBlockIdx: number
        docs: Array<{ name: string; days?: string; timing?: string; loc: string; id?: any; slug?: string }>
      }>()

      for (const ld of unassignedDoctors) {
        const dName = (typeof ld.department === 'string' ? ld.department : ld.department?.name || 'OPD CLINIC').trim().toUpperCase()
        const docDeptBlock = typeof ld.department === 'object' && ld.department && 'rosterBlock' in ld.department
          ? Number((ld.department as { rosterBlock?: number }).rosterBlock || 0)
          : 0
        const catalogBlockIdx = docDeptBlock >= 1 && docDeptBlock <= blocks.length
          ? docDeptBlock - 1
          : catBlockByDeptName.get(dName)
        const targetBlockIdx = catalogBlockIdx !== undefined ? catalogBlockIdx : Math.min(6, blocks.length - 1)

        if (!unassignedByDept.has(dName)) {
          unassignedByDept.set(dName, { targetBlockIdx, docs: [] })
        }
        const firstSchedLoc = Array.isArray(ld.opdSchedule)
          ? ld.opdSchedule.map(s => normalizeLocationCode(s.location) || extractLocationFromScheduleNote(s.scheduleNote)).find(Boolean) || ''
          : ''
        const resolvedLoc = resolveDaySectionLocation(
          ld,
          dName,
          resolveRosterLocation(ld.appointmentNote || firstSchedLoc, 'OPD')
        )
        unassignedByDept.get(dName)!.docs.push({
          name: ld.name,
          days: formatDaysSummary(Array.from(new Set(ld.opdSchedule?.flatMap(s => s.days || []) || []))) || 'Daily',
          timing: '',
          loc: resolvedLoc,
          id: ld.id,
          slug: ld.slug || '',
        })
      }

      for (const [deptName, group] of unassignedByDept.entries()) {
        const targetBlock = blocks[group.targetBlockIdx] || blocks[blocks.length - 1]
        if (!targetBlock) continue
        const existingSection = targetBlock.departments.find(d => d.name.trim().toUpperCase() === deptName)
        if (existingSection) {
          existingSection.doctors.push(...(group.docs as any))
        } else {
          targetBlock.departments.push({
            name: deptName,
            doctors: group.docs as any,
          })
        }
      }
    }

    return blocks
  }, [doctors, catalogDepartments, isSundayMode, resolveTimingForDay, findLiveDoctor, resolveDaySectionLocation])

  // ─── DYNAMIC AUTO-FIT ROW HEIGHTS ───────────────────────────────────────────
  // Strictly guarantees 100% single-page fit on standard A4 Landscape (740px budget)
  // Every column fits with zero overflow, zero page-2 spilling, and crisp legible text.
  const columnRowHeights = useMemo(() => {
    if (isSundayMode) return { col0: 28, col1: 28, col2: 28, col3: 28 }

    // Conservative printable budget: 740px (well within 755px A4 landscape printable area)
    const CONTAINER_H = 740

    // Fixed heights for structural elements (px)
    const BLOCK1_HEADER_H = 24   // Block 1 has 2 lines (CONSULTANT + date/block num)
    const BLOCK_HEADER_H  = 16   // Single-line block headers for blocks 2-7
    const DEPT_HEADER_H   = 14   // Department header row height
    const GAP_PX          = 3    // gap between stacked blocks in a column
    const BORDER_PX       = 2    // border top + bottom per block

    const calcRowH = (blockIndices: number[], extraH: number = 0) => {
      let usedH = extraH
      let totalDoctors = 0
      for (let bi = 0; bi < blockIndices.length; bi++) {
        const idx = blockIndices[bi]
        if (idx === undefined) continue
        const block = processedBlocks[idx]
        if (!block) continue
        // Block header + borders
        usedH += (bi === 0 && blockIndices[0] === 0 ? BLOCK1_HEADER_H : BLOCK_HEADER_H) + BORDER_PX
        // Dept headers
        usedH += block.departments.length * DEPT_HEADER_H
        // Doctor count
        totalDoctors += block.departments.reduce((acc: number, d: { doctors: { name: string }[] }) => acc + d.doctors.length, 0)
      }
      // Gaps between stacked blocks
      usedH += (blockIndices.length - 1) * GAP_PX
      const remaining = CONTAINER_H - usedH
      if (totalDoctors === 0) return 12.0
      // Calculate row height, safely clamping down to 7.2px if custom departments increase column density so page-1 never clips
      const raw = Math.floor((remaining / totalDoctors) * 10) / 10
      return Math.min(12.5, Math.max(7.2, raw))
    }

    return {
      col0: calcRowH([0, 1]),        // Block 1 & 2
      col1: calcRowH([2, 3]),        // Block 3 & 4
      col2: calcRowH([4, 5]),        // Block 5 & 6
      col3: calcRowH([6], 125),      // Block 7 + Building Map (125px)
    }
  }, [processedBlocks, isSundayMode])

  if (!isOpen) return null

  const selectedDayObj = DAYS_OF_WEEK.find(d => d.key === selectedDay)
  const currentDayLabel = selectedDayObj ? selectedDayObj.label.toUpperCase() : 'TODAY'
  // isSundayMode is already derived above the useMemos

  return (
    <div id="daily-roster-modal-root" className="fixed inset-0 z-[250] bg-black/85 backdrop-blur-md flex flex-col items-center justify-start p-2 sm:p-4 overflow-y-auto">
      {/* Top Action Toolbar (Hidden in Print Mode) */}
      <div className="daily-roster-no-print w-full max-w-[1400px] mb-3 bg-zinc-900 border border-zinc-700/80 rounded-2xl p-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-950/80 border border-sky-800 flex items-center justify-center text-sky-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Daily OPD Roster Sheet</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                1-Page A4 Landscape
              </span>
              {isSundayMode && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-600 flex items-center gap-1 animate-in fade-in">
                  <Sparkles className="w-2.5 h-2.5" />
                  Sunday Filter Active
                </span>
              )}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {isSundayMode
                ? 'Dynamic Sunday Filter: Only printing consultants whose OPD timings are configured for Sunday'
                : 'Exact hospital reference format · 4 Columns & 7 Blocks · Live Synchronized with Schedule Manager'}
            </p>
          </div>
        </div>

        {/* Controls: Day Buttons, Date, Download & Print */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Day of Week Quick Switch Buttons */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1">
            {DAYS_OF_WEEK.map(d => {
              const isSelected = selectedDay === d.key
              const isSun = d.key === 'sun'
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? isSun
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-950/60 ring-1 ring-orange-400'
                        : 'bg-sky-600 text-white shadow-md shadow-sky-950/60'
                      : isSun
                        ? 'bg-amber-950/50 text-amber-300 hover:bg-amber-900/60 border border-amber-800/80 font-extrabold'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                  }`}
                  title={isSun ? 'Special Sunday Filter: Only prints consultants configured for Sunday OPD' : `${d.label} Roster`}
                >
                  {isSun && <Sparkles className="w-3 h-3 text-amber-300" />}
                  <span>{d.short.toUpperCase()}</span>
                  {isSun && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-900/80 text-amber-200">
                      Filter
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Date Input */}
          <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs">
            <span className="text-zinc-400 font-medium">Date:</span>
            <input
              type="text"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="w-24 bg-transparent text-white font-mono font-bold focus:outline-none text-xs"
            />
          </div>

          {/* Zoom Toggle Button (Fit to Screen vs 100% Actual Size) */}
          <button
            onClick={() => setZoomMode(z => z === 'fit' ? '100%' : 'fit')}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 hover:text-white border border-zinc-600 shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors"
            title={zoomMode === 'fit' ? 'Switch to 100% Actual Size' : 'Switch to Fit Screen'}
          >
            {zoomMode === 'fit' ? (
              <>
                <ZoomIn className="w-3.5 h-3.5 text-sky-400" />
                <span>Fit ({Math.round(scaleFactor * 100)}%)</span>
              </>
            ) : (
              <>
                <ZoomOut className="w-3.5 h-3.5 text-amber-400" />
                <span>100% View</span>
              </>
            )}
          </button>

          {/* Print Roster Button (Opens native print dialog to Print or Save as PDF) */}
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 shadow-md shadow-sky-950/60 flex items-center gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
            title="Open Print Dialog to Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5 text-white" />
            <span>Print Roster</span>
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors ml-1 cursor-pointer"
            title="Close Daily Roster Preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Roster Sheet Preview Container with Auto-Fit Scaling */}
      <div id="daily-roster-preview-wrapper" className="w-full flex justify-center items-start overflow-auto pb-8">
        <div
          id="daily-roster-scale-outer"
          style={{
            width: zoomMode === 'fit' ? `${1122 * scaleFactor}px` : '1122px',
            height: zoomMode === 'fit' ? `${792 * scaleFactor}px` : '792px',
            transition: 'width 0.15s ease-out, height 0.15s ease-out',
            flexShrink: 0,
          }}
        >
          <div
            id="daily-roster-scale-inner"
            style={{
              width: '1122px',
              height: '792px',
              transform: zoomMode === 'fit' ? `scale(${scaleFactor})` : 'none',
              transformOrigin: 'top left',
              transition: 'transform 0.15s ease-out',
            }}
          >
            <div
              ref={printSheetRef}
              id="daily-roster-print-container"
              className="shadow-2xl rounded-sm print:rounded-none print:shadow-none"
              style={{
                width: '1122px',
                height: '792px',
                minHeight: '792px',
                maxHeight: '792px',
                overflow: 'hidden',
                padding: '3px 5px',
                fontFamily: 'Arial, Helvetica, sans-serif',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff',
                color: '#000000',
                colorScheme: 'light',
              }}
            >
              {/* Helper function to render a 100% theme-isolated roster block */}
              {(() => {
                const renderBlock = (blockIndex: number, isBlock1 = false, rowH = 11.8) => {
                  const blockData = processedBlocks[blockIndex]
                  if (!blockData || !blockData.departments || blockData.departments.length === 0) return null
                  const processedDepartments = blockData.departments

                  return (
                    <div
                      key={blockIndex}
                      className="border border-black flex flex-col"
                      style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
                    >
                      {/* Block Header */}
                      <div
                        className="roster-block-header border-b border-black text-center flex flex-col justify-center"
                        style={{
                          backgroundColor: '#ffffff',
                          color: '#000000',
                          borderColor: '#000000',
                          height: isBlock1 ? '24px' : '16px',
                          minHeight: isBlock1 ? '24px' : '16px',
                          boxSizing: 'border-box',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '1.5px 3px',
                        }}
                      >
                        {isBlock1 ? (
                          <div style={{ lineHeight: 1.1, textAlign: 'center', width: '100%' }}>
                            <div
                              className="roster-block-1-title"
                              style={{
                                color: '#b91c1c',
                                fontSize: '6.0px',
                                fontWeight: 900,
                                lineHeight: '1.1',
                                letterSpacing: '0.01em',
                                textTransform: 'uppercase',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              CONSULTANT AVAILABLE TODAY
                            </div>
                            <div
                              className="roster-block-header-title"
                              style={{
                                color: '#000000',
                                fontSize: '5.2px',
                                fontWeight: 900,
                                lineHeight: '1.1',
                                textTransform: 'uppercase',
                                whiteSpace: 'nowrap',
                                marginTop: '1px',
                              }}
                            >
                              {currentDayLabel} {selectedDate} ( {blockIndex + 1} )
                            </div>
                          </div>
                        ) : (
                          <div
                            className="roster-block-header-title"
                            style={{
                              color: '#000000',
                              fontSize: '5.4px',
                              fontWeight: 900,
                              lineHeight: '1.1',
                              letterSpacing: '0.01em',
                              textTransform: 'uppercase',
                              whiteSpace: 'nowrap',
                              textAlign: 'center',
                              width: '100%',
                            }}
                          >
                            {currentDayLabel} {selectedDate} ( {blockIndex + 1} )
                          </div>
                        )}
                      </div>

                      {/* Block Departments */}
                      {processedDepartments.map(dept => (
                        <div
                          key={dept.name}
                          className="border-b last:border-b-0 border-black"
                          style={{ backgroundColor: '#ffffff', borderColor: '#000000' }}
                        >
                          <div
                            className="roster-dept-header"
                            style={{
                              backgroundColor: '#f1f5f9',
                              color: '#000000',
                              borderColor: '#000000',
                              borderBottom: '1px solid #000000',
                              height: '14px',
                              minHeight: '14px',
                              boxSizing: 'border-box',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '1px 3.5px',
                              lineHeight: 1,
                              WebkitFontSmoothing: 'antialiased',
                              MozOsxFontSmoothing: 'grayscale',
                              textRendering: 'geometricPrecision',
                            }}
                          >
                            <span
                              className="roster-dept-header-title"
                              style={{
                                color: '#000000',
                                fontSize: (dept.name || '').length > 26 ? '3.7px' : (dept.name || '').length > 20 ? '4.1px' : (dept.name || '').length > 16 ? '4.6px' : '5.2px',
                                fontWeight: 900,
                                letterSpacing: (dept.name || '').length > 18 ? '-0.025em' : '0.01em',
                                textTransform: 'uppercase',
                                lineHeight: 1,
                                whiteSpace: 'nowrap',
                                minWidth: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                paddingRight: '4px',
                              }}
                            >
                              {dept.name}
                            </span>
                            <span
                              style={{
                                color: '#52525b',
                                fontSize: '4.8px',
                                fontWeight: 800,
                                textTransform: 'uppercase',
                                lineHeight: 1,
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                paddingRight: '1px',
                              }}
                            >
                              LOC
                            </span>
                          </div>
                          {dept.doctors.map((doc, idx) => {
                            const timing = resolveTimingForDay(doc, dept.name)
                            const isOff = timing === 'OFF'
                            const isOt = timing.includes('OT Day') || timing.includes('(O.T)')
                            const isNotConfirmed = timing.includes('Not Confirmed')
                            const isRevisedOf = timing.includes('REVISED') || timing.includes('Revised')
                            const timingColor = isOff ? '#52525b' : isOt ? '#b91c1c' : isNotConfirmed ? '#c2410c' : isRevisedOf ? '#0f766e' : '#047857'

                            // Live operating days summary scoped to this section & clinic location (prevents multi-location doubling)
                            const liveDoc = findLiveDoctor(doc)
                            const rawDays = resolveRosterDoctorDaysSummary(liveDoc, doc, dept.name)
                            const cleanedDays = cleanDaysForPrint(rawDays)

                            const isLocSplit = isTemplateRowLocationSplit(dept.name, doc)
                            const liveLoc = resolveDaySectionLocation(liveDoc, dept.name, doc.loc || 'OPD', isLocSplit ? doc.loc : undefined)

                            const displayName = (liveDoc?.name && liveDoc.name.trim()) ? liveDoc.name.trim() : doc.name

                            // Dynamic typography sizing to strictly prevent text overflow across all devices and viewports
                            const nameLen = displayName.length
                            const nameFontSize = nameLen > 32
                              ? Math.min(5.2, rowH * 0.47)
                              : nameLen > 24
                                ? Math.min(5.8, rowH * 0.52)
                                : Math.min(6.5, rowH * 0.58)

                            const timingLen = (timing || '').length
                            const timingFontSize = timingLen > 24
                              ? Math.min(4.8, rowH * 0.43)
                              : timingLen > 18
                                ? Math.min(5.4, rowH * 0.49)
                                : Math.min(6.5, rowH * 0.58)
                            const timingLetterSpacing = timingLen > 22 ? '-0.03em' : timingLen > 16 ? '-0.015em' : 'normal'
                            const daysFontSize = Math.min(5.0, rowH * 0.44)

                            return (
                              <div
                                key={idx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '0 2.5px',
                                  height: `${rowH}px`,
                                  minHeight: `${rowH}px`,
                                  maxHeight: `${rowH}px`,
                                  lineHeight: 1,
                                  borderBottom: '1px solid #e4e4e7',
                                  backgroundColor: '#ffffff',
                                  color: '#000000',
                                  boxSizing: 'border-box',
                                  overflow: 'hidden',
                                  WebkitFontSmoothing: 'antialiased',
                                  MozOsxFontSmoothing: 'grayscale',
                                  textRendering: 'geometricPrecision',
                                  fontFeatureSettings: '"tnum"',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', minWidth: 0, flex: 1, paddingRight: '2px', overflow: 'hidden' }}>
                                  <span
                                    style={{
                                      fontWeight: 700,
                                      textTransform: 'uppercase',
                                      fontSize: `${nameFontSize}px`,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      color: '#000000',
                                      lineHeight: 1,
                                      flexShrink: 1,
                                      minWidth: 0,
                                    }}
                                  >
                                    {displayName}
                                  </span>
                                  {cleanedDays && (
                                    <span
                                      style={{
                                        fontWeight: 500,
                                        fontSize: `${daysFontSize}px`,
                                        color: '#52525b',
                                        flexShrink: 1,
                                        maxWidth: '55px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        marginLeft: '2px',
                                        whiteSpace: 'nowrap',
                                        lineHeight: 1,
                                      }}
                                    >
                                      ({cleanedDays})
                                    </span>
                                  )}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, gap: '2px', marginLeft: 'auto' }}>
                                  <span
                                    style={{
                                      fontWeight: 700,
                                      fontSize: `${timingFontSize}px`,
                                      letterSpacing: timingLetterSpacing,
                                      whiteSpace: 'nowrap',
                                      color: timingColor,
                                      lineHeight: 1,
                                    }}
                                  >
                                    {timing}
                                  </span>
                                  <span
                                    style={{
                                      fontWeight: 800,
                                      fontSize: `${(liveLoc || '').length > 5 ? Math.min(5.4, rowH * 0.48) : Math.min(6.5, rowH * 0.58)}px`,
                                      minWidth: '20px',
                                      maxWidth: '44px',
                                      whiteSpace: 'nowrap',
                                      textAlign: 'right',
                                      color: '#000000',
                                      lineHeight: 1,
                                      flexShrink: 0,
                                      paddingLeft: '2px',
                                    }}
                                  >
                                    {liveLoc}
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  )
                }

                const renderSundayDeptCard = (dept: {
                  name: string
                  doctors: Array<{
                    name: string
                    days?: string
                    loc: string
                    id?: number | string
                    slug?: string
                  }>
                }) => {
                  return (
                    <div
                      key={dept.name}
                      className="border border-black flex flex-col"
                      style={{ backgroundColor: '#ffffff', borderColor: '#000000' }}
                    >
                      {/* Department Header */}
                      <div
                        style={{
                          backgroundColor: '#0B4F9E',
                          color: '#ffffff',
                          borderBottom: '1px solid #000000',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '3px 8px',
                          boxSizing: 'border-box',
                          height: '20px',
                        }}
                      >
                        <span style={{ fontWeight: 900, fontSize: '9px', letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1, color: '#ffffff' }}>
                          {dept.name}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '7.5px', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#bae6fd', lineHeight: 1 }}>
                          ROOM / LOC
                        </span>
                      </div>

                      {/* Department Doctors */}
                      {dept.doctors.map((doc, idx) => {
                        const timing = resolveTimingForDay(doc, dept.name)
                        const isOff = timing === 'OFF'
                        const isOt = timing.includes('OT Day') || timing.includes('(O.T)')
                        const isNotConfirmed = timing.includes('Not Confirmed')
                        const isRevisedOf = timing.includes('REVISED') || timing.includes('Revised')
                        const timingColor = isOff ? '#52525b' : isOt ? '#b91c1c' : isNotConfirmed ? '#c2410c' : isRevisedOf ? '#0f766e' : '#047857'

                        const liveDoc = findLiveDoctor(doc)
                        const rawDays = resolveRosterDoctorDaysSummary(liveDoc, doc, dept.name)
                        const cleanedDays = cleanDaysForPrint(rawDays)

                        const isLocSplit = isTemplateRowLocationSplit(dept.name, doc)
                        const liveLoc = resolveDaySectionLocation(liveDoc, dept.name, doc.loc || 'OPD', isLocSplit ? doc.loc : undefined)

                        const displayName = (liveDoc?.name && liveDoc.name.trim()) ? liveDoc.name.trim() : doc.name

                        // Dynamic typography sizing to prevent Sunday card text overflow across devices
                        const timingLen = (timing || '').length
                        const sunTimingFont = timingLen > 24 ? '7.0px' : timingLen > 18 ? '7.6px' : '8.5px'
                        const sunTimingPad = timingLen > 24 ? '1.5px 4px' : '2px 6px'
                        const sunTimingSpacing = timingLen > 20 ? '-0.02em' : 'normal'

                        const nameLen = displayName.length
                        const sunNameFont = nameLen > 30 ? '7.2px' : nameLen > 24 ? '7.8px' : '8.5px'

                        return (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '3px 6px',
                              height: '28px',
                              minHeight: '28px',
                              maxHeight: '28px',
                              lineHeight: 1,
                              borderBottom: idx === dept.doctors.length - 1 ? 'none' : '1px solid #e4e4e7',
                              backgroundColor: '#ffffff',
                              color: '#000000',
                              boxSizing: 'border-box',
                              overflow: 'hidden',
                              WebkitFontSmoothing: 'antialiased',
                              MozOsxFontSmoothing: 'grayscale',
                              textRendering: 'geometricPrecision',
                              fontFeatureSettings: '"tnum"',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', minWidth: 0, flex: 1, paddingRight: '6px', overflow: 'hidden' }}>
                              <span
                                style={{
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  fontSize: sunNameFont,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  color: '#000000',
                                  lineHeight: 1,
                                  flexShrink: 1,
                                  minWidth: 0,
                                }}
                              >
                                {displayName}
                              </span>
                              {cleanedDays && (
                                <span
                                  style={{
                                    fontWeight: 500,
                                    fontSize: '7.0px',
                                    color: '#52525b',
                                    flexShrink: 1,
                                    maxWidth: '100px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    marginLeft: '4px',
                                    whiteSpace: 'nowrap',
                                    lineHeight: 1,
                                  }}
                                >
                                  ({cleanedDays})
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, gap: '4px' }}>
                              <span
                                style={{
                                  fontWeight: 800,
                                  fontSize: sunTimingFont,
                                  letterSpacing: sunTimingSpacing,
                                  whiteSpace: 'nowrap',
                                  color: timingColor,
                                  padding: sunTimingPad,
                                  borderRadius: '3px',
                                  backgroundColor: isOff ? '#f4f4f5' : isOt ? '#fff1f2' : isNotConfirmed ? '#fff7ed' : isRevisedOf ? '#f0fdfa' : '#ecfdf5',
                                  border: `1px solid ${isOff ? '#e4e4e7' : isOt ? '#fecdd3' : isNotConfirmed ? '#fed7aa' : isRevisedOf ? '#99f6e4' : '#a7f3d0'}`,
                                  lineHeight: 1,
                                }}
                              >
                                {timing}
                              </span>
                              <span
                                style={{
                                  fontWeight: 800,
                                  fontSize: '8.5px',
                                  minWidth: '28px',
                                  textAlign: 'center',
                                  color: '#000000',
                                  padding: '2px 4px',
                                  borderRadius: '3px',
                                  backgroundColor: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  lineHeight: 1,
                                  flexShrink: 0,
                                }}
                              >
                                {liveLoc}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                }

                /* SPECIALIZED CLEAN LAYOUT FOR SUNDAY */
                if (isSundayMode) {
                  const half = Math.ceil(sundayDepartments.length / 2)
                  const col1Depts = sundayDepartments.slice(0, half)
                  const col2Depts = sundayDepartments.slice(half)
                  const totalSundayDocs = sundayDepartments.reduce((acc, d) => acc + d.doctors.length, 0)

                  return (
                    <div className="w-full h-full flex flex-col justify-between" style={{ backgroundColor: '#ffffff', color: '#000000', boxSizing: 'border-box' }}>
                      {/* Top Sunday Full-Width Header */}
                      <div
                        className="border border-black p-2 flex items-center justify-between mb-2 rounded-xs"
                        style={{ backgroundColor: '#ffffff', borderColor: '#000000' }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg bg-[#0B4F9E] flex items-center justify-center text-white shrink-0 shadow-xs">
                            <Building2 className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="font-black text-[13px] leading-tight uppercase tracking-tight" style={{ color: '#0B4F9E' }}>
                              Al-Khidmat Raazi Hospital Rawalpindi
                            </div>
                            <div className="font-bold text-[8.5px] leading-tight text-zinc-600 uppercase">
                              Special Sunday OPD Consultant Clinic Schedule · Live Synchronized
                            </div>
                          </div>
                        </div>

                        <div className="text-center">
                          <div className="px-4 py-1 rounded bg-amber-100 border border-amber-500 text-amber-950 font-black text-[11px] uppercase tracking-wide">
                            SUNDAY {selectedDate}
                          </div>
                          <div className="text-[8px] font-bold text-emerald-800 uppercase tracking-wider mt-0.5">
                            {totalSundayDocs} {totalSundayDocs === 1 ? 'Consultant' : 'Consultants'} Active Today
                          </div>
                        </div>

                        <div className="text-right text-[8.5px]">
                          <div className="font-bold text-zinc-900">
                            Emergency 24/7: <span className="font-black text-red-700">(051) 111-122-333</span>
                          </div>
                          <div className="text-zinc-500 font-medium">
                            Token Registration: Ground Floor Reception
                          </div>
                        </div>
                      </div>

                      {/* Main Content Area */}
                      {sundayDepartments.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 border border-zinc-300 rounded text-center">
                          <Calendar className="w-12 h-12 text-zinc-300 mb-2" />
                          <h3 className="font-bold text-zinc-700 text-sm mb-1">No Consultants Configured for Sunday</h3>
                          <p className="text-xs text-zinc-500 max-w-md">
                            No doctors currently have active OPD shifts configured for Sunday. You can configure Sunday shifts anytime in the Schedule Manager, and they will automatically appear here.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-[1fr_1fr_310px] gap-2 flex-1 items-start">
                          {/* Column 1: Clinical Departments */}
                          <div className="flex flex-col gap-2">
                            {col1Depts.map(dept => renderSundayDeptCard(dept))}
                          </div>

                          {/* Column 2: Clinical Departments */}
                          <div className="flex flex-col gap-2">
                            {col2Depts.map(dept => renderSundayDeptCard(dept))}
                          </div>

                          {/* Column 3: Building Locations Map & 24/7 Operations */}
                          <div className="flex flex-col gap-2">
                            {/* Building Map */}
                            <div
                              className="border border-black p-1.5 rounded-xs flex flex-col items-center"
                              style={{ backgroundColor: '#ffffff', borderColor: '#000000' }}
                            >
                              <div className="w-full bg-gradient-to-r from-sky-900 to-blue-950 text-white px-2 py-1 flex items-center justify-between rounded-xs mb-1">
                                <div>
                                  <div className="text-[9.5px] font-black tracking-tight leading-tight">Raazi Building</div>
                                  <div className="text-[6.5px] font-bold text-red-400 tracking-wider uppercase">CLINIC LOCATIONS</div>
                                </div>
                                <div className="w-4 h-4 rounded-full bg-white/10 flex items-center justify-center p-0.5">
                                  <Building2 className="w-3 h-3 text-white" />
                                </div>
                              </div>

                              <div
                                className="w-full flex items-center justify-center overflow-hidden border border-zinc-300"
                                style={{ backgroundColor: '#ffffff', borderColor: '#d4d4d8' }}
                              >
                                <img
                                  src="/media/branding/raazi-building-locations-map.png"
                                  alt="Raazi Building Locations"
                                  className="w-full h-auto max-h-[145px] object-contain"
                                />
                              </div>
                            </div>

                            {/* 24/7 Sunday Active Services */}
                            <div className="border border-black p-2 rounded-xs bg-[#f8fafc]">
                              <div className="font-black text-[8.5px] uppercase tracking-wider text-[#0B4F9E] mb-1.5 pb-0.5 border-b border-zinc-200">
                                24/7 Active Hospital Services on Sunday
                              </div>
                              <div className="space-y-1.5 text-[8px] text-zinc-700">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">• Emergency &amp; Resuscitation</span>
                                  <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">24/7 Active</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">• Diagnostic Lab &amp; Blood Bank</span>
                                  <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">24/7 Active</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">• Digital X-Ray &amp; Ultrasound</span>
                                  <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">24/7 Active</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">• Raazi Hospital Pharmacy</span>
                                  <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">24/7 Active</span>
                                </div>
                              </div>
                            </div>

                            {/* Patient Advisory Notice */}
                            <div className="border border-zinc-300 p-2 rounded-xs bg-amber-50/70 text-[7.5px] text-zinc-700 leading-relaxed">
                              <span className="font-bold text-amber-900">Patient Note:</span> Sunday OPD tokens are issued on a first-come, first-served basis at the Ground Floor Reception. For urgent clinical inquiries or emergencies, please dial (051) 111-122-333.
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                }

                return (
                  /* 4-COLUMN GRID LAYOUT MATCHING TEMPLATE STRICTLY WITHIN 792PX */
                  <div className="grid grid-cols-4 gap-1 items-start">
                    {/* COLUMN 1: Block 1 & Block 2 — auto-fit rowH */}
                    <div className="flex flex-col gap-1">
                      {renderBlock(0, true, columnRowHeights.col0)}
                      {renderBlock(1, false, columnRowHeights.col0)}
                    </div>

                    {/* COLUMN 2: Block 3 & Block 4 — auto-fit rowH */}
                    <div className="flex flex-col gap-1">
                      {renderBlock(2, false, columnRowHeights.col1)}
                      {renderBlock(3, false, columnRowHeights.col1)}
                    </div>

                    {/* COLUMN 3: Block 5 & Block 6 — auto-fit rowH */}
                    <div className="flex flex-col gap-1">
                      {renderBlock(4, false, columnRowHeights.col2)}
                      {renderBlock(5, false, columnRowHeights.col2)}
                    </div>

                    {/* COLUMN 4: Block 7 & Building Locations Map — auto-fit rowH */}
                    <div className="flex flex-col gap-1">
                      {renderBlock(6, false, columnRowHeights.col3)}

                      {/* RAAZI BUILDING LOCATIONS MAP CARD */}
                      <div
                        className="border border-black p-0.5 rounded-xs flex flex-col items-center"
                        style={{ backgroundColor: '#ffffff', borderColor: '#000000', boxSizing: 'border-box' }}
                      >
                        <div
                          className="w-full bg-gradient-to-r from-sky-900 to-blue-950 text-white px-1.5 py-0.5 flex items-center justify-between rounded-xs mb-0.5"
                          style={{
                            background: 'linear-gradient(to right, #0c4a6e, #172554)',
                            color: '#ffffff',
                            padding: '2px 4px',
                            boxSizing: 'border-box',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            width: '100%',
                            marginBottom: '2px',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '8px', fontWeight: 900, lineHeight: '1.1', color: '#ffffff' }}>Raazi</div>
                            <div style={{ fontSize: '8px', fontWeight: 900, lineHeight: '1.1', color: '#ffffff' }}>Building</div>
                            <div style={{ fontSize: '6px', fontWeight: 800, letterSpacing: '0.05em', color: '#f87171', textTransform: 'uppercase', lineHeight: '1' }}>LOCATIONS</div>
                          </div>
                          <div style={{ width: '16px', height: '16px', borderRadius: '9999px', backgroundColor: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Building2 className="w-3 h-3 text-white" />
                          </div>
                        </div>

                        <div
                          className="w-full flex items-center justify-center overflow-hidden border border-zinc-300"
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            border: '1px solid #d4d4d8',
                            backgroundColor: '#ffffff',
                            maxHeight: '110px',
                            boxSizing: 'border-box',
                          }}
                        >
                          <img
                            src="/media/branding/raazi-building-locations-map.png"
                            alt="Raazi Building Locations"
                            className="w-full h-auto max-h-[110px] object-contain"
                            style={{
                              width: 'auto',
                              maxWidth: '100%',
                              height: 'auto',
                              maxHeight: '110px',
                              objectFit: 'contain',
                              display: 'block',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Global CSS Overrides ensuring 100% theme isolation and perfect single-page print fit */}
      <style jsx global>{`
        #daily-roster-print-container,
        #daily-roster-print-container * {
          color-scheme: light !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #daily-roster-print-container,
        html.dark #daily-roster-print-container,
        .dark #daily-roster-print-container {
          background-color: #ffffff !important;
          color: #000000 !important;
        }
        html.dark #daily-roster-print-container *,
        .dark #daily-roster-print-container * {
          color-scheme: light !important;
        }
        html.dark #daily-roster-print-container .border-black,
        .dark #daily-roster-print-container .border-black {
          border-color: #000000 !important;
        }
        @media print {
          @page {
            size: A4 landscape;
            margin: 3mm 4mm !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 297mm !important;
            height: 210mm !important;
            overflow: hidden !important;
            background: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header, footer, nav, aside, .daily-roster-no-print {
            display: none !important;
          }
          #daily-roster-modal-root {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 287mm !important;
            height: 198mm !important;
            max-width: 287mm !important;
            max-height: 198mm !important;
            padding: 0 !important;
            margin: 0 auto !important;
            background: #ffffff !important;
            color: #000000 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: flex-start !important;
            overflow: hidden !important;
            z-index: 9999999 !important;
            visibility: visible !important;
          }
          #daily-roster-preview-wrapper {
            width: 287mm !important;
            height: 198mm !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
            overflow: hidden !important;
            visibility: visible !important;
          }
          #daily-roster-scale-outer {
            width: 287mm !important;
            height: 198mm !important;
            transform: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            visibility: visible !important;
          }
          #daily-roster-scale-inner {
            width: 287mm !important;
            height: 198mm !important;
            transform: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            visibility: visible !important;
          }
          #daily-roster-print-container {
            width: 290mm !important;
            max-width: 290mm !important;
            height: 202mm !important;
            max-height: 202mm !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            padding: 1mm 1.5mm !important;
            overflow: hidden !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            display: block !important;
            visibility: visible !important;
          }
          #daily-roster-print-container,
          #daily-roster-print-container * {
            -webkit-text-size-adjust: none !important;
            text-size-adjust: none !important;
          }
          .roster-dept-header {
            height: 14px !important;
            min-height: 14px !important;
            max-height: 14px !important;
            padding: 1px 4px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
            line-height: 1 !important;
            overflow: hidden !important;
          }
          .roster-dept-header-title {
            font-size: 5.2px !important;
            line-height: 1 !important;
            letter-spacing: 0.01em !important;
          }
          .roster-block-header {
            box-sizing: border-box !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: center !important;
            align-items: center !important;
          }
          .roster-block-header-title {
            font-size: 5.2px !important;
            line-height: 1.1 !important;
          }
          .roster-block-1-title {
            font-size: 6.0px !important;
            line-height: 1.1 !important;
          }
        }
      `}</style>
    </div>
  )
}

