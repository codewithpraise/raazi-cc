import { normalizePakistaniNamePhonetics } from '@/lib/data/doctor-card-map'

export type ClinicalDayCode = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type ClinicalStatusType =
  | 'ot_day'
  | 'on_leave'
  | 'revised_of'
  | 'not_confirmed'
  | 'call_before_visit'
  | 'by_appointment'

export interface NormalizedOpdRow {
  id?: string | null
  days: ClinicalDayCode[]
  startTime: string
  endTime: string
  scheduleNote: string
  scheduleVerified: boolean
  location?: string
}

export interface ClinicalStatusMeta {
  code: ClinicalStatusType
  adminLabel: string
  startTimeValue: string
  publicLabelEn: string
  publicLabelUr: string
  pdfLabel: string
}

export const CLINICAL_STATUS_META: Record<ClinicalStatusType, ClinicalStatusMeta> = {
  ot_day: {
    code: 'ot_day',
    adminLabel: 'OT Day',
    startTimeValue: 'OT Day',
    publicLabelEn: 'Operation Theater (OT) Day',
    publicLabelUr: 'آپریشن تھیٹر ڈے (او ٹی ڈے)',
    pdfLabel: 'OT Day',
  },
  on_leave: {
    code: 'on_leave',
    adminLabel: 'Off Today',
    startTimeValue: 'Off Today',
    publicLabelEn: 'Off Today',
    publicLabelUr: 'آج چھٹی پر',
    pdfLabel: 'OFF',
  },
  revised_of: {
    code: 'revised_of',
    adminLabel: 'Revised Off',
    startTimeValue: 'Revised Off',
    publicLabelEn: 'Revised Off',
    publicLabelUr: 'ریوائزڈ آف',
    pdfLabel: 'Revised Off',
  },
  not_confirmed: {
    code: 'not_confirmed',
    adminLabel: 'Not Confirmed',
    startTimeValue: 'Not Confirmed',
    publicLabelEn: 'Not Confirmed',
    publicLabelUr: 'تایید نہیں ہوئی',
    pdfLabel: 'Not Confirmed',
  },
  call_before_visit: {
    code: 'call_before_visit',
    adminLabel: 'Call Before Visit',
    startTimeValue: 'Call Before Visit',
    publicLabelEn: 'Call Before Visit',
    publicLabelUr: 'آمد سے قبل کال کریں',
    pdfLabel: 'call before visit',
  },
  by_appointment: {
    code: 'by_appointment',
    adminLabel: 'By Appointment',
    startTimeValue: 'By Appointment',
    publicLabelEn: 'By Appointment Only',
    publicLabelUr: 'صرف پیشگی وقت سے',
    pdfLabel: 'By Appt',
  },
}

export const CLINICAL_STATUS_OPTION_LIST: Array<{
  key: ClinicalStatusType
  label: string
  start: string
  badgeCls: string
}> = [
  { key: 'ot_day', label: 'OT Day', start: 'OT Day', badgeCls: 'text-amber-300' },
  { key: 'on_leave', label: 'Off Today', start: 'Off Today', badgeCls: 'text-rose-300' },
  { key: 'revised_of', label: 'Revised Off', start: 'Revised Off', badgeCls: 'text-red-300' },
  { key: 'not_confirmed', label: 'Not Confirmed', start: 'Not Confirmed', badgeCls: 'text-orange-300' },
  { key: 'call_before_visit', label: 'Call Before Visit', start: 'Call Before Visit', badgeCls: 'text-sky-300' },
  { key: 'by_appointment', label: 'By Appointment', start: 'By Appointment', badgeCls: 'text-indigo-300' },
]

export const HOSPITAL_ROOM_LOCATIONS: string[] = [
  'R-1',
  'R-2',
  'R-3',
  'R-4',
  'R-5',
  'R-6',
  'R-7',
  'R-8',
  'R-9',
  'R-10',
  'R-11',
  'R-12',
  'NICU',
  'OPD Block',
  'Admin Block',
  'Surgical Block',
  'Diagnostic Center',
  'Emergency',
  'OT Complex',
  'Gynae Fertility Centre',
]

export const CLINICAL_TIME_OPTIONS: string[] = [
  '07:00 AM', '07:30 AM', '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
  '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM', '09:30 PM',
  '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM',
]

export const CLINICAL_TIME_PRESETS: Array<{ id: string; label: string; start: string; end: string }> = [
  { id: '8-2', label: 'Morning OPD · 08:00 AM – 02:00 PM', start: '08:00 AM', end: '02:00 PM' },
  { id: '9-1', label: 'Morning Specialist · 09:00 AM – 01:00 PM', start: '09:00 AM', end: '01:00 PM' },
  { id: '10-1', label: 'Mid-Morning · 10:00 AM – 01:00 PM', start: '10:00 AM', end: '01:00 PM' },
  { id: '11-2', label: 'Midday · 11:00 AM – 02:00 PM', start: '11:00 AM', end: '02:00 PM' },
  { id: '2-5', label: 'Afternoon · 02:00 PM – 05:00 PM', start: '02:00 PM', end: '05:00 PM' },
  { id: '4-7', label: 'Senior Evening · 04:00 PM – 07:00 PM', start: '04:00 PM', end: '07:00 PM' },
  { id: '5-8', label: 'Evening Specialist · 05:00 PM – 08:00 PM', start: '05:00 PM', end: '08:00 PM' },
  { id: '7-10', label: 'Late Clinic · 07:00 PM – 10:00 PM', start: '07:00 PM', end: '10:00 PM' },
  { id: '2-10', label: 'Full Evening OPD · 02:00 PM – 10:00 PM', start: '02:00 PM', end: '10:00 PM' },
]

export const COMMON_SLOT_PURPOSE_PRESETS: string[] = [
  'General OPD',
  'Morning',
  'Evening',
  'Night',
  'Ortho',
  'Clubfoot',
  'Ortho Evening',
  'Pain Mgmt',
  'Anesthesia',
  'Gynae',
  'Gynae Fertility',
  'Cardiology',
  'Pediatrics',
  'NICU',
  'Paeds Surgery',
  'ENT',
  'Eye Care',
  'Dental',
  'General Surgery',
  'Gastro',
  'Neurology',
  'Neurosurgery',
  'Nephrology',
  'Urology',
  'Dermatology',
  'Pulmonology',
  'Oncology',
  'Physiotherapy',
  'Dietician',
  'Psychiatry',
  'Psychology',
  'Audiology',
  'Radiology',
  'Rheumatology',
  'Plastic Surgery',
  'Breast Surgery',
  'Follow-up',
  'Procedure / OT',
]

const ALL_DAY_CODES: ClinicalDayCode[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

const DAY_TOKEN_MAP: Record<string, ClinicalDayCode> = {
  mon: 'mon',
  monday: 'mon',
  tue: 'tue',
  tues: 'tue',
  tuesday: 'tue',
  wed: 'wed',
  wednesday: 'wed',
  thu: 'thu',
  thur: 'thu',
  thurs: 'thu',
  thursday: 'thu',
  fri: 'fri',
  friday: 'fri',
  sat: 'sat',
  saturday: 'sat',
  sun: 'sun',
  sunday: 'sun',
}

/**
 * Strictly parses any raw clinical day status string (from UI, JSON, LLM output,
 * or legacy PDF roster imports) into its canonical status tag.
 *
 * CRITICAL INVARIANT: OT Day synonyms (`ot`, `ot_day`, `(O.T)`, `Operation Theater/Theatre`)
 * are evaluated strictly BEFORE off/leave synonyms so OT Day never turns into Off Today.
 */
export function normalizeClinicalStatus(
  rawPrimary?: string | null,
  rawSecondary?: string | null
): ClinicalStatusType | null {
  const primary = String(rawPrimary || '').toLowerCase().trim()
  const secondary = String(rawSecondary || '').toLowerCase().trim()
  // If startTime is an explicit clock time (e.g. "09:00 AM"), do not allow a slot label like "OT" in scheduleNote to erase timing hours.
  const hasExplicitClockStart = /\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(primary)
  const candidates = (hasExplicitClockStart ? [primary] : [primary, secondary]).filter(Boolean)

  if (candidates.length === 0) return null

  for (const s of candidates) {
    // Strip wrapping punctuation like (O.T) -> o.t for exact checks
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'ot' ||
      bare === 'o.t' ||
      bare === 'o.t.' ||
      bare === 'ot_day' ||
      bare === 'ot day' ||
      bare === 'ot_only' ||
      bare === 'ot only' ||
      bare === 'only ot' ||
      bare === 'only-ot' ||
      bare === 'in ot' ||
      bare === 'ot complex' ||
      bare === 'ot schedule' ||
      bare === 'surgery day' ||
      /\boperation\s*theat(?:er|re)\b/i.test(bare) ||
      /\bot\s*day\b/i.test(bare) ||
      /\(\s*o\.?\s*t\.?\s*\)/i.test(s) ||
      /\(\s*ot\s*(?:day|only)?\s*\)/i.test(s) ||
      s.includes('آپریشن تھیٹر') ||
      s.includes('او ٹی')
    ) {
      return 'ot_day'
    }
  }

  for (const s of candidates) {
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'revised_of' ||
      bare === 'revised_off' ||
      bare === 'revised off' ||
      bare === 'revised of' ||
      bare === 'revised' ||
      /\brevised\s+off?\b/i.test(bare) ||
      s.includes('ریوائزڈ آف')
    ) {
      return 'revised_of'
    }
  }

  for (const s of candidates) {
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'call_before_visit' ||
      bare === 'call_before' ||
      bare === 'call before visit' ||
      bare === 'call before' ||
      /\bcall\s*before\s*visit\b/i.test(bare) ||
      s.includes('کال کریں')
    ) {
      return 'call_before_visit'
    }
  }

  for (const s of candidates) {
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'by_appointment' ||
      bare === 'by appointment' ||
      bare === 'by appointment only' ||
      bare === 'appointment only' ||
      bare === 'by appt' ||
      /\bby\s*app(?:t|ointment)\b/i.test(bare) ||
      s.includes('پیشگی وقت')
    ) {
      return 'by_appointment'
    }
  }

  for (const s of candidates) {
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'not_confirmed' ||
      bare === 'not confirmed' ||
      bare === 'unconfirmed' ||
      bare === 'tbd' ||
      bare === 'pending confirmation' ||
      /\bnot\s*confirmed\b/i.test(bare) ||
      s.includes('تایید نہیں')
    ) {
      return 'not_confirmed'
    }
  }

  for (const s of candidates) {
    const bare = s.replace(/^[(\s]+|[)\s]+$/g, '').replace(/\s+/g, ' ')
    if (
      bare === 'on_leave' ||
      bare === 'on leave' ||
      bare === 'off' ||
      bare === 'off_today' ||
      bare === 'off today' ||
      bare === 'off_day' ||
      bare === 'off day' ||
      bare === 'leave' ||
      bare === 'absent' ||
      bare === 'holiday' ||
      /^(?:off|on\s+leave)\b/i.test(bare) ||
      s.includes('چھٹی پر') ||
      s === 'آف'
    ) {
      return 'on_leave'
    }
  }

  return null
}

export function getCanonicalStatusRowValues(status: ClinicalStatusType): {
  startTime: string
  endTime: string
  scheduleNote: string
} {
  const meta = CLINICAL_STATUS_META[status]
  return {
    startTime: meta.startTimeValue,
    endTime: '',
    scheduleNote: meta.code,
  }
}

/**
 * Normalizes a room / location code such as `r-5`, `r 5`, `room 5`, or facility block names.
 */
export function normalizeLocationCode(raw?: string | null): string {
  if (!raw) return ''
  const trimmed = String(raw).trim()
  if (!trimmed) return ''

  const roomMatch = trimmed.match(/^(?:room(?:\s*(?:no\.?|#))?\s*|r[\s\-_]*)(\d{1,3})$/i)
  if (roomMatch && roomMatch[1]) {
    return `R-${parseInt(roomMatch[1], 10)}`
  }

  // Handle composite codes like "r-5 / r-9"
  if (/room|r[\s\-_]*\d/i.test(trimmed) && trimmed.includes('/')) {
    return trimmed
      .split('/')
      .map((part) => normalizeLocationCode(part) || part.trim())
      .join(' / ')
  }

  return trimmed
}

/**
 * Extracts a legacy `(R-N)` room code from an old template scheduleNote if present.
 */
export function extractLocationFromScheduleNote(note?: string | null): string {
  if (!note) return ''
  const m = String(note).match(/\(\s*(R-\d{1,3})\s*\)/i)
  if (m && m[1]) {
    return normalizeLocationCode(m[1])
  }
  const trailing = String(note).match(/\b(?:Room\s*|R-)(\d{1,3})\b/i)
  if (trailing && trailing[1]) {
    return `R-${parseInt(trailing[1], 10)}`
  }
  return ''
}

const LEGACY_SECTION_LABEL_FRIENDLY_MAP: Record<string, string> = {
  'ANESTHETIC': 'Anesthesia',
  'AUDIOLOGIST': 'Audiology',
  'BREAST SURGEON': 'Breast Surgery',
  'CARDIOLOGIST': 'Cardiology',
  'CLUB-FOOT': 'Clubfoot',
  'CLUB FOOT': 'Clubfoot',
  'CLUBFOOT': 'Clubfoot',
  'DENTAL': 'Dental',
  'DERMATOLOGIST': 'Dermatology',
  'DIETICIAN': 'Dietician',
  'ENT SPECIALIST': 'ENT',
  'EYES SPECIALIST': 'Eye Care',
  'G.SURGEON FEMALE': 'Gen. Surgery',
  'G.SURGEON MALE': 'Gen. Surgery',
  'GASTROENTEROLOGIST': 'Gastro',
  'GYNAE FERTILITY CENTRE': 'Gynae Fertility',
  'GYNAE SPECIALIST': 'Gynae',
  'HEMATOLOGIST': 'Haematology',
  'MEDICAL SPECIALIST': 'Med. Specialist',
  'NEPHROLOGIST': 'Nephrology',
  'NEURO PHYSICIAN': 'Neurology',
  'NEUROSURGEON': 'Neurosurgery',
  'ONCOLOGIST': 'Oncology',
  'ORTHOPEDIC SURGEON': 'Ortho',
  'PAIN MANAGEMENT': 'Pain Mgmt',
  'PEDIATRIC ORTHOPEDIC SURGEON': 'Paeds Ortho',
  'PEDIATRIC SPECIALIST': 'Pediatrics',
  'PEDIATRIC SURGEON': 'Paeds Surgery',
  'PHYSIOTHERAPIST': 'Physiotherapy',
  'PLASTIC SURGEON': 'Plastic Surgery',
  'PSYCHIATRIST': 'Psychiatry',
  'PSYCHOLOGIST': 'Psychology',
  'PULMONOLOGIST': 'Pulmonology',
  'RHEUMATOLOGIST': 'Rheumatology',
  'SONOLOGIST': 'Sonology',
  'UROLOGIST': 'Urology',
}

function isInternalProvenanceNote(note: string): boolean {
  const trimmed = note.trim()
  if (!trimmed) return true
  if (normalizeClinicalStatus('', trimmed) !== null) return true

  const lower = trimmed.toLowerCase()
  if (
    lower.includes('sheet') ||
    lower.includes('verified') ||
    lower.includes('legacy') ||
    lower.includes('approved') ||
    lower.includes('staging') ||
    lower === 'system' ||
    lower.startsWith('data ') ||
    lower.startsWith('data_') ||
    lower.startsWith('consultant roster') ||
    lower === 'clinic session' ||
    lower === 'n/a'
  ) {
    return true
  }

  // Standalone room codes without any department/purpose text are location indicators, not slot labels
  if (/^(?:Room\s*)?R-\d{1,3}$/i.test(trimmed)) return true

  return false
}

export function isLegacyTemplateSectionNote(note: string): boolean {
  const trimmed = note.trim()
  if (!trimmed) return false
  return /^[A-Z0-9\s.&/\-]+\(\s*R-\d{1,3}\s*\)$/.test(trimmed)
}

function humanizeLegacySectionHeader(note: string): string {
  const withoutRoom = note.replace(/\s*\(\s*R-\d{1,3}\s*\)$/i, '').trim()
  const upper = withoutRoom.toUpperCase()
  if (LEGACY_SECTION_LABEL_FRIENDLY_MAP[upper]) {
    return LEGACY_SECTION_LABEL_FRIENDLY_MAP[upper]
  }
  return withoutRoom
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase())
}

/**
 * Resolves the human-facing slot label from an OPD row's `scheduleNote`.
 *
 * Behavior:
 * - Legacy all-caps seeded section tags like `MEDICAL SPECIALIST (R-1)` are suppressed
 *   on single-slot days (and when all multi-slots on that day share the identical legacy tag),
 *   while legacy multi-slots across genuinely DIFFERENT sections (e.g. `ORTHOPEDIC SURGEON (R-6)`
 *   vs `CLUB-FOOT (R-10)`) are promoted into clean labels (`Ortho` vs `Clubfoot`).
 * - Any explicit user/department/purpose label (without legacy all-caps `(R-N)` wrapping) is ALWAYS
 *   preserved and returned on both 1-slot and multi-slot cards.
 */
export function extractVisibleSlotLabel(
  scheduleNote?: string | null,
  allNotesInDay: string[] = []
): string {
  const raw = (scheduleNote || '').trim()
  if (!raw || isInternalProvenanceNote(raw)) return ''

  if (isLegacyTemplateSectionNote(raw)) {
    const cleanedGroup = allNotesInDay
      .filter(Boolean)
      .filter((n) => !isInternalProvenanceNote(n))
      .map((n) => n.replace(/\s*\(\s*R-\d{1,3}\s*\)$/i, '').trim().toUpperCase())
    const uniqueCount = new Set(cleanedGroup).size
    if (allNotesInDay.length > 1 && uniqueCount > 1) {
      return humanizeLegacySectionHeader(raw)
    }
    return ''
  }

  // Strip optional trailing `(R-N)` if someone pasted a title-cased room suffix
  return raw.replace(/\s*\(\s*R-\d{1,3}\s*\)$/i, '').trim()
}

const CLINICAL_ABBREVIATION_MAP: Record<string, string> = {
  'orthopaedics & trauma surgery': 'Ortho',
  'orthopedics & clubfoot': 'Ortho/Clubft',
  'orthopedics & joint replacement': 'Ortho/Joints',
  'orthopedic surgeon': 'Ortho Surg',
  'orthopaedic surgeon': 'Ortho Surg',
  'orthopedics': 'Ortho',
  'orthopaedics': 'Ortho',
  'anaesthesiology & pain medicine': 'Anesth/Pain',
  'anesthesiology & pain management': 'Anesth/Pain',
  'anaesthesiology': 'Anesthesia',
  'anesthesiology': 'Anesthesia',
  'audiology & speech therapy': 'Audiology',
  'cardiology & interventional cardiology': 'Cardiology',
  'interventional cardiology': 'Cardiology',
  'clinical nutrition & dietetics': 'Dietetics',
  'clinical nutrition': 'Nutrition',
  'clinical psychology & behavioral sciences': 'Psychology',
  'clinical psychology': 'Psychology',
  'dental surgery & maxillofacial': 'Dental/OMFS',
  'maxillofacial surgery': 'Maxillofacial',
  'dermatology & cosmetology': 'Dermatology',
  'ear, nose & throat (ent) surgery': 'ENT Surgery',
  'ear, nose & throat': 'ENT',
  'emergency & outpatient services': 'Emergency',
  'emergency medicine': 'Emergency',
  'gastroenterology & hepatology': 'Gastro',
  'gastroenterology': 'Gastro',
  'general & laparoscopic surgery': 'Gen. Surgery',
  'general surgery': 'Gen. Surgery',
  'general medicine & allied': 'Gen. Medicine',
  'internal medicine': 'Internal Med',
  'medical specialist & diabetologist': 'Med/Diabetes',
  'medical specialist': 'Med. Spec',
  'haematology & clinical pathology': 'Haematology',
  'hematology & clinical pathology': 'Hematology',
  'medical oncology & cancer care': 'Oncology',
  'nephrology & dialysis unit': 'Nephrology',
  'neurology & stroke care': 'Neurology',
  'neurosurgery & spine center': 'Neurosurgery',
  'neuro physician': 'Neurology',
  'obstetrics & gynaecology (maternity complex)': 'Gynae & Obs',
  'obstetrics & gynaecology': 'Gynae & Obs',
  'gynaecology & fertility': 'Gynae/Fert',
  'gynae fertility centre': 'Gynae/Fert',
  'gynae fertility': 'Gynae/Fert',
  'gynae specialist': 'Gynae OPD',
  'ophthalmology (eye care)': 'Eye Care',
  'ophthalmology': 'Eye Care',
  'paediatric orthopaedics': 'Paeds Ortho',
  'pediatric orthopedic surgeon': 'Paeds Ortho',
  'paediatric surgery': 'Paeds Surg',
  'pediatric surgery': 'Paeds Surg',
  'pediatrics & neonatal intensive care (nicu)': 'Paeds/NICU',
  'pediatrics & neonatology': 'Paeds/Neo',
  'pediatrics & nicu': 'Paeds/NICU',
  'pediatric specialist': 'Pediatrics',
  'physiotherapy & rehabilitation': 'Physiotherapy',
  'plastic & reconstructive surgery': 'Plastic Surg',
  'plastic surgery': 'Plastic Surg',
  'psychiatry & mental health': 'Psychiatry',
  'pulmonology & respiratory medicine': 'Pulmonology',
  'radiology & diagnostic imaging': 'Radiology',
  'rheumatology & autoimmune disorders': 'Rheumatology',
  'rheumatology': 'Rheumatology',
  'sonology & ultrasound': 'Ultrasound',
  'urology & renal transplantation': 'Urology',
  'pain management': 'Pain Mgmt',
  'breast surgery': 'Breast Surg',
  'follow-up clinic': 'Follow-up',
  'walk-in clinic': 'Walk-in',
  'procedure / ot': 'Proc / OT',
  'by appointment': 'By Appt',
  'medical officer': 'Med. Officer',
}

/**
 * Ensures any slot label stays compact enough so `<Label>: <Timing>` fits on ONE line on public cards.
 * Keeps the full label untouched whenever `fullLabel.length <= maxLength`.
 */
export function abbreviateClinicalLabel(
  fullLabel: string,
  maxLength = 13
): { fullLabel: string; shortLabel: string; wasAbbreviated: boolean } {
  const clean = (fullLabel || '').trim()
  if (!clean) return { fullLabel: '', shortLabel: '', wasAbbreviated: false }
  if (clean.length <= maxLength) {
    return { fullLabel: clean, shortLabel: clean, wasAbbreviated: false }
  }

  const key = clean.toLowerCase().replace(/\s+/g, ' ')
  const exactMapped = CLINICAL_ABBREVIATION_MAP[key]
  if (exactMapped && exactMapped.length <= maxLength + 1) {
    const capped =
      exactMapped.length <= maxLength
        ? exactMapped
        : `${exactMapped.slice(0, Math.max(4, maxLength - 1)).trimEnd()}…`
    return {
      fullLabel: clean,
      shortLabel: capped,
      wasAbbreviated: capped !== clean,
    }
  }

  // Strip trailing parentheticals first
  let candidate = clean.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim()
  if (candidate.length <= maxLength) {
    return { fullLabel: clean, shortLabel: candidate, wasAbbreviated: candidate !== clean }
  }

  // Check exact map again after stripping parentheticals
  const strippedKey = candidate.toLowerCase()
  const mappedAfterStrip = CLINICAL_ABBREVIATION_MAP[strippedKey]
  if (mappedAfterStrip) {
    const capped =
      mappedAfterStrip.length <= maxLength
        ? mappedAfterStrip
        : `${mappedAfterStrip.slice(0, Math.max(4, maxLength - 1)).trimEnd()}…`
    return { fullLabel: clean, shortLabel: capped, wasAbbreviated: capped !== clean }
  }

  // Token compression for custom multi-word labels
  const replacements: Array<[RegExp, string]> = [
    [/\bOrthopaedics\b|\bOrthopedics\b|\bOrthopaedic\b|\bOrthopedic\b/gi, 'Ortho'],
    [/\bGynaecology\b|\bGynecology\b|\bGynaecologist\b|\bGynecologist\b/gi, 'Gynae'],
    [/\bPediatrics\b|\bPaediatrics\b|\bPediatric\b|\bPaediatric\b/gi, 'Paeds'],
    [/\bGastroenterology\b/gi, 'Gastro'],
    [/\bAnaesthesiology\b|\bAnesthesiology\b/gi, 'Anesth'],
    [/\bRehabilitation\b/gi, 'Rehab'],
    [/\bManagement\b/gi, 'Mgmt'],
    [/\bDepartment\b/gi, 'Dept'],
    [/\bSpecialist\b/gi, 'Spec'],
    [/\bSurgeon\b/gi, 'Surg'],
    [/\bSurgery\b/gi, 'Surg'],
    [/\bMedicine\b/gi, 'Med'],
    [/\bMedical\b/gi, 'Med'],
    [/\bComplex\b/gi, 'Cmplx'],
    [/\bCenter\b|\bCentre\b/gi, 'Ctr'],
    [/\bMorning\b/gi, 'Morn'],
    [/\bEvening\b/gi, 'Eve'],
    [/\s*&\s*/g, '/'],
  ]
  for (const [pattern, rep] of replacements) {
    candidate = candidate.replace(pattern, rep)
  }
  candidate = candidate.replace(/\s+/g, ' ').trim()

  if (candidate.length <= maxLength) {
    return { fullLabel: clean, shortLabel: candidate, wasAbbreviated: candidate !== clean }
  }

  // Safe clean ellipsis truncation within maxLength
  const cut = candidate.slice(0, Math.max(4, maxLength - 1)).trimEnd()
  const shortLabel = `${cut}…`
  return { fullLabel: clean, shortLabel, wasAbbreviated: true }
}

/**
 * Formats `<Label>: <Time>` on a single line, returning full label for tooltip/modals.
 */
export function formatSingleLineLabeledSlot(
  label: string,
  timeFormatted: string,
  maxLabelLength = 13
): { displayText: string; fullText: string; shortLabel: string; fullLabel: string } {
  const cleanTime = (timeFormatted || '').trim()
  const cleanLabel = (label || '').trim()
  if (!cleanLabel) {
    return { displayText: cleanTime, fullText: cleanTime, shortLabel: '', fullLabel: '' }
  }
  const { fullLabel, shortLabel } = abbreviateClinicalLabel(cleanLabel, maxLabelLength)
  return {
    displayText: `${shortLabel}: ${cleanTime}`,
    fullText: `${fullLabel}: ${cleanTime}`,
    shortLabel,
    fullLabel,
  }
}

/* ============================================================================
 * SMART JSON IMPORTER (LLM / CHATGPT / PARTIAL / DEPARTMENT-SCOPED + BACKUP)
 * ========================================================================== */

export interface ScopedJsonMergeDoctorLike {
  id: number
  name: string
  slug: string
  department?: { id: number; name: string; slug: string } | string | null
  specialty?: { id: number; name: string; slug: string } | string | null
  opdSchedule: NormalizedOpdRow[]
  statusTags?: string[]
  statusTagsDate?: string
  appointmentNote?: string
  updatedAt?: string
}

export interface ScopedJsonMergeChange {
  doctorId: number
  doctorName: string
  scopedDepartment: string | null
  addedOrUpdatedDays: string[]
  preservedOtherDeptSlots: number
  otDaysAssigned: number
  offDaysAssigned: number
  locationChanges: string[]
}

export interface ScopedJsonMergeResult<T extends ScopedJsonMergeDoctorLike> {
  mode: 'full_backup' | 'scoped_merge'
  updatedDoctors: T[]
  touchedDoctorIds: number[]
  changes: ScopedJsonMergeChange[]
  unmatchedTargets: string[]
  warnings: string[]
  rawFullBackupPayload?: Record<string, unknown>
}

function getDeptOrSpecName(val: unknown): string {
  if (!val) return ''
  if (typeof val === 'string') return val.trim()
  if (typeof val === 'object' && 'name' in val) return String((val as { name?: string }).name || '').trim()
  return ''
}

function stripDoctorTitlesForMatch(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(prof|asso|assoc|associate|assistant|asst|dr|brig|maj|gen|col|lt|h\.?o\.?d|hod|consultant|mr|mrs|ms)\b\.?/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeScopeSlug(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const SCOPE_SYNONYM_GROUPS: string[][] = [
  ['clubfoot', 'club foot', 'club-foot', 'ponseti'],
  ['ortho', 'orthopedic', 'orthopedics', 'orthopaedic', 'orthopaedics', 'trauma', 'joint replacement'],
  ['pain', 'pain management', 'pain mgmt', 'pain clinic', 'pain medicine'],
  ['anesthesia', 'anaesthesia', 'anesthetic', 'anesthesiology', 'anaesthesiology'],
  ['fertility', 'gynae fertility', 'gynae fertility centre', 'ivf'],
  ['gynae', 'gynaecology', 'gynecology', 'obstetrics', 'maternity'],
  ['peds', 'paeds', 'pediatric', 'paediatric', 'pediatrics', 'paediatrics', 'child'],
  ['nicu', 'neonatology', 'neonatal'],
  ['peds surgery', 'paeds surgery', 'pediatric surgeon', 'pediatric surgery', 'paediatric surgery'],
  ['eye', 'eyes', 'ophthalmology', 'eye care'],
  ['ent', 'ear nose throat'],
  ['gastro', 'gastroenterology', 'hepatology'],
  ['cardio', 'cardiology', 'interventional cardiology'],
  ['neuro', 'neurology', 'neuro physician', 'stroke'],
  ['neurosurgery', 'neuro surgeon', 'spine'],
  ['dental', 'dentistry', 'maxillofacial'],
  ['derma', 'dermatology', 'cosmetology', 'skin'],
  ['nephro', 'nephrology', 'dialysis'],
  ['uro', 'urology', 'renal'],
  ['pulmo', 'pulmonology', 'respiratory', 'chest'],
  ['physio', 'physiotherapy', 'rehabilitation'],
  ['diet', 'dietician', 'dietitian', 'nutrition', 'clinical nutrition'],
  ['general surgery', 'gen surgery', 'g surgeon', 'laparoscopic'],
  ['medicine', 'medical specialist', 'internal medicine', 'diabetologist', 'general medicine'],
]

function expandScopeKeywords(scope: string): string[] {
  const norm = normalizeScopeSlug(scope)
  if (!norm) return []
  const tokens = new Set<string>([norm])
  for (const part of norm.split(/\s+/)) {
    if (part.length >= 3 && !['and', 'the', 'unit', 'care', 'dept', 'department', 'centre', 'center', 'clinic', 'specialist', 'surgeon'].includes(part)) {
      tokens.add(part)
    }
  }
  for (const group of SCOPE_SYNONYM_GROUPS) {
    if (group.some((alias) => norm === alias || norm.includes(alias) || alias.includes(norm))) {
      for (const alias of group) tokens.add(alias)
    }
  }
  return Array.from(tokens)
}

export function rowBelongsToOtherSubspecialty(
  rowNote: string,
  targetScope: string
): boolean {
  const noteNorm = normalizeScopeSlug(rowNote)
  const targetKeywords = expandScopeKeywords(targetScope)
  if (!noteNorm) return false

  // If the note explicitly matches target keywords, it does NOT belong to another dept
  if (targetKeywords.some((kw) => noteNorm.includes(kw))) {
    return false
  }

  // Distinct well-known multi-dept split markers (Clubfoot vs Ortho, Pain vs Anesthesia, Fertility vs Gynae, Eye vs ENT, etc.)
  for (const group of SCOPE_SYNONYM_GROUPS) {
    const groupHitsTarget = group.some((kw) => targetKeywords.includes(kw))
    if (!groupHitsTarget && group.some((alias) => noteNorm.includes(alias))) {
      return true
    }
  }
  return false
}

export function doesRowMatchDepartmentScope(
  row: { scheduleNote?: string | null; department?: string | null },
  targetScope: string
): boolean {
  const scopeNorm = normalizeScopeSlug(targetScope)
  if (!scopeNorm) return true
  const keywords = expandScopeKeywords(scopeNorm)

  const noteNorm = normalizeScopeSlug(row.scheduleNote || '')
  const rowDeptNorm = normalizeScopeSlug(row.department || '')

  if (rowDeptNorm) {
    if (keywords.some((kw) => rowDeptNorm.includes(kw))) return true
    if (rowBelongsToOtherSubspecialty(rowDeptNorm, targetScope)) return false
  }
  if (noteNorm && keywords.some((kw) => noteNorm.includes(kw))) {
    return true
  }

  // Fallback for general/unlabeled rows only if the row isn't tagged to another specialty
  if (!noteNorm) return false
  if (rowBelongsToOtherSubspecialty(noteNorm, targetScope)) return false
  return false
}

function parseTimeRangeStringTo12h(rawTime: string): { startTime: string; endTime: string } | null {
  const cleaned = String(rawTime || '')
    .replace(/\u2013|\u2014|\bto\b/gi, '-')
    .trim()
  if (!cleaned) return null
  const parts = cleaned.split('-').map((p) => p.trim()).filter(Boolean)
  if (parts.length < 2) return null

  const fmt = (token: string, fallbackMeridiem?: string): string => {
    const m = token.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i)
    if (!m || !m[1]) return token
    let h = parseInt(m[1], 10)
    const min = m[2] ? m[2] : '00'
    let mer = (m[3] || fallbackMeridiem || '').toUpperCase()
    if (!mer) {
      if (h === 12) mer = 'PM'
      else if (h >= 13) {
        mer = 'PM'
        h = h > 12 ? h - 12 : h
      } else if (h >= 8 && h <= 11) mer = 'AM'
      else mer = 'PM'
    } else if (h > 12) {
      h = h - 12
    }
    const hh = String(h === 0 ? 12 : h).padStart(2, '0')
    return `${hh}:${min} ${mer}`
  }

  const endRaw = parts[1] || ''
  const endMerMatch = endRaw.match(/(am|pm)/i)
  const endMer = endMerMatch ? endMerMatch[1]?.toUpperCase() : undefined
  return {
    startTime: fmt(parts[0] || '', endMer),
    endTime: fmt(endRaw),
  }
}

function parseDayKeysInput(input: unknown): ClinicalDayCode[] {
  if (Array.isArray(input)) {
    const out = new Set<ClinicalDayCode>()
    for (const item of input) {
      const tok = String(item || '').toLowerCase().trim()
      if (tok === 'daily') return [...ALL_DAY_CODES]
      const mapped = DAY_TOKEN_MAP[tok]
      if (mapped) out.add(mapped)
    }
    return ALL_DAY_CODES.filter((d) => out.has(d))
  }
  if (typeof input === 'string') {
    const low = input.toLowerCase().trim()
    if (low === 'daily' || low === 'everyday') return [...ALL_DAY_CODES]
    const out = new Set<ClinicalDayCode>()
    for (const part of low.split(/[\s,;&+/]+/)) {
      const mapped = DAY_TOKEN_MAP[part]
      if (mapped) out.add(mapped)
    }
    return ALL_DAY_CODES.filter((d) => out.has(d))
  }
  return []
}

function parseSingleSlotOrDayEntry(
  rawEntry: unknown,
  days: ClinicalDayCode[],
  defaultLabel: string,
  defaultLocation: string
): NormalizedOpdRow[] {
  if (rawEntry === null || rawEntry === undefined || rawEntry === false || rawEntry === '') {
    return []
  }

  if (Array.isArray(rawEntry)) {
    const results: NormalizedOpdRow[] = []
    for (const sub of rawEntry) {
      results.push(...parseSingleSlotOrDayEntry(sub, days, defaultLabel, defaultLocation))
    }
    return results
  }

  if (typeof rawEntry === 'string') {
    const str = rawEntry.trim()
    if (!str || /^clear$/i.test(str) || /^none$/i.test(str) || /^empty$/i.test(str)) return []

    const status = normalizeClinicalStatus(str, str)
    if (status) {
      const canonical = getCanonicalStatusRowValues(status)
      return [{
        days,
        startTime: canonical.startTime,
        endTime: canonical.endTime,
        scheduleNote: canonical.scheduleNote,
        scheduleVerified: true,
        ...(defaultLocation ? { location: defaultLocation } : {}),
      }]
    }

    // Parse optional prefix label like "Clubfoot: 11:00 AM - 01:00 PM"
    const labelTimeSplit = str.match(/^([A-Za-z][A-Za-z0-9\s.&/\-]{1,40}):\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:-|–|to)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?)$/i)
    const timeSource = labelTimeSplit ? (labelTimeSplit[2] || str) : str
    const extractedLabel = labelTimeSplit ? (labelTimeSplit[1] || '').trim() : ''
    const range = parseTimeRangeStringTo12h(timeSource)
    if (!range) return []

    return [{
      days,
      startTime: range.startTime,
      endTime: range.endTime,
      scheduleNote: extractedLabel || defaultLabel,
      scheduleVerified: true,
      ...(defaultLocation ? { location: defaultLocation } : {}),
    }]
  }

  if (typeof rawEntry === 'object') {
    const obj = rawEntry as Record<string, unknown>
    const rowDays = obj.days ? parseDayKeysInput(obj.days) : days
    const finalDays = rowDays.length > 0 ? rowDays : days
    if (finalDays.length === 0) return []

    // Multi-slot wrapper: { location: "R-5", slots: [...] }
    if (Array.isArray(obj.slots)) {
      const slotDefaultLoc = normalizeLocationCode(String(obj.location || obj.room || defaultLocation))
      const slotDefaultLabel = String(obj.label || obj.department || obj.specialty || defaultLabel).trim()
      return parseSingleSlotOrDayEntry(obj.slots, finalDays, slotDefaultLabel, slotDefaultLoc)
    }

    const rowLocation = normalizeLocationCode(
      String(obj.location || obj.room || obj.roomCode || defaultLocation || '')
    )
    const rowLabel = String(
      obj.label ||
      obj.slotLabel ||
      obj.department ||
      obj.specialty ||
      obj.purpose ||
      obj.scheduleNote ||
      defaultLabel ||
      ''
    ).trim()

    const statusCandidate = obj.otDay === true
      ? 'ot_day'
      : normalizeClinicalStatus(
          String(obj.status || obj.statusTag || obj.state || obj.startTime || obj.start || obj.timing || ''),
          String(obj.scheduleNote || obj.note || '')
        )

    if (statusCandidate) {
      const canonical = getCanonicalStatusRowValues(statusCandidate)
      return [{
        id: obj.id ? String(obj.id) : undefined,
        days: finalDays,
        startTime: canonical.startTime,
        endTime: canonical.endTime,
        scheduleNote: canonical.scheduleNote,
        scheduleVerified: true,
        ...(rowLocation ? { location: rowLocation } : {}),
      }]
    }

    let start = String(obj.startTime || obj.start || obj.from || '').trim()
    let end = String(obj.endTime || obj.end || obj.to || '').trim()

    if (!start && typeof obj.timing === 'string') {
      const range = parseTimeRangeStringTo12h(obj.timing)
      if (range) {
        start = range.startTime
        end = range.endTime
      }
    } else if (!start && typeof obj.time === 'string') {
      const range = parseTimeRangeStringTo12h(obj.time)
      if (range) {
        start = range.startTime
        end = range.endTime
      }
    } else if (start && end) {
      const range = parseTimeRangeStringTo12h(`${start} - ${end}`)
      if (range) {
        start = range.startTime
        end = range.endTime
      }
    }

    if (!start) return []

    // Clean any internal status strings that shouldn't leak into rowLabel unless it was an explicit label
    const finalNote = normalizeClinicalStatus(rowLabel, '') ? '' : rowLabel
    return [{
      id: obj.id ? String(obj.id) : undefined,
      days: finalDays,
      startTime: start,
      endTime: end,
      scheduleNote: finalNote || defaultLabel,
      scheduleVerified: obj.scheduleVerified !== false,
      ...(rowLocation ? { location: rowLocation } : {}),
    }]
  }

  return []
}

function getTodayPktYmd(baseDate = new Date()): string {
  const pkt = new Date(baseDate.getTime() + 5 * 60 * 60 * 1000)
  const y = pkt.getUTCFullYear()
  const m = String(pkt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(pkt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function resolveMatchingDoctor<T extends ScopedJsonMergeDoctorLike>(
  item: Record<string, unknown>,
  doctors: T[],
  preferredScope = ''
): { doctor: T | null; reason?: string } {
  const pickByScope = (candidates: T[]): T | null => {
    if (candidates.length === 0) return null
    if (candidates.length === 1) return candidates[0] || null
    const scopeHint = String(
      item.scopeDepartment ||
      item.targetDepartment ||
      (typeof item.department === 'string' ? item.department : '') ||
      (typeof item.specialty === 'string' ? item.specialty : '') ||
      preferredScope ||
      ''
    ).trim()
    if (!scopeHint) return null
    const kws = expandScopeKeywords(scopeHint)
    const scoped = candidates.filter((c) => {
      const combined = normalizeScopeSlug(`${getDeptOrSpecName(c.department)} ${getDeptOrSpecName(c.specialty)}`)
      return kws.some((kw) => combined.includes(kw))
    })
    return scoped.length === 1 ? (scoped[0] || null) : null
  }

  const rawId = item.id ?? item.doctorId ?? item.numericId
  if (rawId !== undefined && rawId !== null && String(rawId).trim() !== '') {
    const idNum = Number(rawId)
    const foundById = doctors.find((d) => d.id === idNum || String(d.id) === String(rawId))
    if (foundById) return { doctor: foundById }
  }

  const rawSlug = String(item.slug || '').toLowerCase().trim()
  if (rawSlug) {
    const cleanSlug = rawSlug.replace(/^dr-/, '')
    const foundBySlug = doctors.find(
      (d) => d.slug.toLowerCase() === rawSlug || d.slug.toLowerCase().replace(/^dr-/, '') === cleanSlug
    )
    if (foundBySlug) return { doctor: foundBySlug }
  }

  const rawName = String(item.name || item.doctor || item.doctorName || item.consultant || '').trim()
  if (!rawName) return { doctor: null, reason: 'Missing doctor id/slug/name' }

  const lowerExact = rawName.toLowerCase().trim()
  const exactMatches = doctors.filter((d) => d.name.toLowerCase().trim() === lowerExact)
  if (exactMatches.length === 1 && exactMatches[0]) return { doctor: exactMatches[0] }
  const exactScoped = pickByScope(exactMatches)
  if (exactScoped) return { doctor: exactScoped }

  const targetCore = stripDoctorTitlesForMatch(rawName)
  const coreMatches = doctors.filter((d) => stripDoctorTitlesForMatch(d.name) === targetCore)
  if (coreMatches.length === 1 && coreMatches[0]) return { doctor: coreMatches[0] }
  const coreScoped = pickByScope(coreMatches)
  if (coreScoped) return { doctor: coreScoped }

  const targetPhonetic = normalizePakistaniNamePhonetics(targetCore)
  const phoneticMatches = doctors.filter(
    (d) => normalizePakistaniNamePhonetics(stripDoctorTitlesForMatch(d.name)) === targetPhonetic
  )
  if (phoneticMatches.length === 1 && phoneticMatches[0]) return { doctor: phoneticMatches[0] }
  const phoneticScoped = pickByScope(phoneticMatches)
  if (phoneticScoped) return { doctor: phoneticScoped }

  // Substring token match when all tokens appear in exactly one doctor name
  const queryTokens = targetCore.split(/\s+/).filter((t) => t.length >= 2)
  if (queryTokens.length > 0) {
    const subsetMatches = doctors.filter((d) => {
      const dPhon = normalizePakistaniNamePhonetics(stripDoctorTitlesForMatch(d.name))
      return queryTokens.every((qt) => dPhon.includes(normalizePakistaniNamePhonetics(qt)))
    })
    if (subsetMatches.length === 1 && subsetMatches[0]) return { doctor: subsetMatches[0] }
    const subsetScoped = pickByScope(subsetMatches)
    if (subsetScoped) return { doctor: subsetScoped }
    if (subsetMatches.length > 1) {
      return { doctor: null, reason: `Ambiguous doctor match for "${rawName}" (${subsetMatches.map((m) => m.name).join(', ')})` }
    }
  }

  return { doctor: null, reason: `Doctor not found: "${rawName}"` }
}

/**
 * Reconciles a downloaded backup bundle whose `snapshot.doctors` or `doctors` array might have
 * been manually or LLM-edited while `overrides` stayed untouched, and normalizes all `OT Day` rows.
 */
export function reconcileBackupBundlePayload(payload: Record<string, unknown>): Record<string, unknown> {
  const cloned = JSON.parse(JSON.stringify(payload)) as Record<string, unknown>
  const snapDoctors =
    cloned.snapshot &&
    typeof cloned.snapshot === 'object' &&
    Array.isArray((cloned.snapshot as { doctors?: unknown[] }).doctors)
      ? ((cloned.snapshot as { doctors: Record<string, unknown>[] }).doctors)
      : null

  const overrides =
    cloned.overrides && typeof cloned.overrides === 'object'
      ? (cloned.overrides as Record<string, Record<string, unknown>>)
      : null

  const normalizeRowList = (rows: unknown[]): NormalizedOpdRow[] => {
    const out: NormalizedOpdRow[] = []
    for (const r of rows) {
      if (!r || typeof r !== 'object') continue
      const rowObj = r as Record<string, unknown>
      const days = parseDayKeysInput(rowObj.days)
      if (days.length === 0) continue
      const st = normalizeClinicalStatus(
        String(rowObj.status || rowObj.statusTag || rowObj.state || rowObj.startTime || ''),
        String(rowObj.scheduleNote || '')
      )
      const loc = normalizeLocationCode(String(rowObj.location || rowObj.room || ''))
      if (st) {
        const canonical = getCanonicalStatusRowValues(st)
        out.push({
          id: rowObj.id ? String(rowObj.id) : undefined,
          days,
          startTime: canonical.startTime,
          endTime: canonical.endTime,
          scheduleNote: canonical.scheduleNote,
          scheduleVerified: true,
          ...(loc ? { location: loc } : {}),
        })
      } else {
        out.push({
          id: rowObj.id ? String(rowObj.id) : undefined,
          days,
          startTime: String(rowObj.startTime || ''),
          endTime: String(rowObj.endTime || ''),
          scheduleNote: String(rowObj.scheduleNote || rowObj.label || ''),
          scheduleVerified: rowObj.scheduleVerified !== false,
          ...(loc ? { location: loc } : {}),
        })
      }
    }
    return out
  }

  const normalizeStatusTagsList = (tags: unknown): string[] => {
    if (!Array.isArray(tags)) return []
    const out = new Set<string>()
    for (const t of tags) {
      const norm = normalizeClinicalStatus(String(t || ''), '')
      out.add(norm || String(t || '').trim())
    }
    return Array.from(out).filter(Boolean)
  }

  // If snapshot.doctors exists alongside overrides, reconcile bids using updatedAt timestamps
  // while preserving manual edits in downloaded backup files and propagating ALL canonical alias keys.
  const parseIsoTs = (val: unknown): number => {
    if (typeof val !== 'string' || !val.trim()) return 0
    const ms = Date.parse(val)
    return Number.isFinite(ms) ? ms : 0
  }

  if (snapDoctors && overrides) {
    for (const doc of snapDoctors) {
      const idKey = doc.id !== undefined ? String(doc.id) : ''
      const slugKey = typeof doc.slug === 'string' ? doc.slug.toLowerCase().trim() : ''
      const cleanSlug = slugKey ? slugKey.replace(/^dr-/, '') : ''
      const drPrefixedSlug = cleanSlug ? `dr-${cleanSlug}` : ''
      const aliasKeys = Array.from(new Set([idKey, slugKey, cleanSlug, drPrefixedSlug].filter(Boolean)))

      if (Array.isArray(doc.opdSchedule)) {
        doc.opdSchedule = normalizeRowList(doc.opdSchedule)
      }
      if (Array.isArray(doc.statusTags)) {
        doc.statusTags = normalizeStatusTagsList(doc.statusTags)
      }

      // Pick the newest override record across any alias key so stale dr- keys never win
      let existingOvr: Record<string, any> | null = null
      let bestOvrTs = -1
      for (const k of aliasKeys) {
        const cand = overrides[k]
        if (cand && typeof cand === 'object') {
          const ts = parseIsoTs(cand.updatedAt)
          if (!existingOvr || ts > bestOvrTs) {
            existingOvr = cand
            bestOvrTs = ts
          }
        }
      }

      if (existingOvr) {
        const ovrNorm = Array.isArray(existingOvr.opdSchedule) ? normalizeRowList(existingOvr.opdSchedule) : []
        const ovrTagsNorm = Array.isArray(existingOvr.statusTags) ? normalizeStatusTagsList(existingOvr.statusTags) : []
        const snapTs = parseIsoTs(doc.updatedAt)
        const ovrTs = Math.max(bestOvrTs, 0)

        if (ovrTs > snapTs && snapTs > 0) {
          // Overrides is strictly newer than snapshot entry — preserve overrides and sync snapshot.doctors
          const canonicalRec = {
            ...existingOvr,
            opdSchedule: ovrNorm,
            ...(Array.isArray(existingOvr.statusTags) ? { statusTags: ovrTagsNorm } : {}),
          }
          if (Array.isArray(existingOvr.opdSchedule)) doc.opdSchedule = ovrNorm
          if (Array.isArray(existingOvr.statusTags)) doc.statusTags = ovrTagsNorm
          if (existingOvr.statusTagsDate !== undefined) doc.statusTagsDate = existingOvr.statusTagsDate
          if (existingOvr.appointmentNote !== undefined) doc.appointmentNote = existingOvr.appointmentNote
          if (typeof existingOvr.isActive === 'boolean') doc.isActive = existingOvr.isActive
          if (typeof existingOvr.updatedAt === 'string' && existingOvr.updatedAt) doc.updatedAt = existingOvr.updatedAt
          for (const k of aliasKeys) {
            overrides[k] = canonicalRec
          }
        } else if (Array.isArray(doc.opdSchedule) && (
          JSON.stringify(ovrNorm) !== JSON.stringify(doc.opdSchedule) ||
          (Array.isArray(doc.statusTags) && JSON.stringify(ovrTagsNorm) !== JSON.stringify(doc.statusTags))
        )) {
          // Prefer snapshot.doctors edit when snapshot is equal/newer or timestamps are missing (manual JSON edit)
          const mergedRec = {
            ...existingOvr,
            opdSchedule: doc.opdSchedule,
            ...(Array.isArray(doc.statusTags) ? { statusTags: doc.statusTags } : {}),
            ...(doc.statusTagsDate ? { statusTagsDate: doc.statusTagsDate } : {}),
            ...(doc.appointmentNote !== undefined ? { appointmentNote: doc.appointmentNote } : {}),
          }
          for (const k of aliasKeys) {
            overrides[k] = mergedRec
          }
        } else {
          existingOvr.opdSchedule = ovrNorm
          if (Array.isArray(existingOvr.statusTags)) {
            existingOvr.statusTags = ovrTagsNorm
          }
          for (const k of aliasKeys) {
            overrides[k] = existingOvr
          }
        }
      }
    }
  } else if (overrides) {
    for (const key of Object.keys(overrides)) {
      const ovr = overrides[key]
      if (ovr && typeof ovr === 'object') {
        if (Array.isArray(ovr.opdSchedule)) {
          ovr.opdSchedule = normalizeRowList(ovr.opdSchedule)
        }
        if (Array.isArray(ovr.statusTags)) {
          ovr.statusTags = normalizeStatusTagsList(ovr.statusTags)
        }
      }
    }
  }

  return cloned
}

/**
 * Parses and merges EITHER a full Raazi server backup bundle OR a ChatGPT/LLM/partial JSON
 * payload against current doctors with strict department/specialty scoping and OT Day accuracy.
 */
export function parseAndMergeLlmOrBackupJson<T extends ScopedJsonMergeDoctorLike>(
  currentDoctors: T[],
  rawPayload: unknown,
  baseDate: Date = new Date()
): ScopedJsonMergeResult<T> {
  if (!rawPayload || (typeof rawPayload !== 'object' && !Array.isArray(rawPayload))) {
    throw new Error('JSON must be an object or an array of doctor schedule updates.')
  }

  const todayYmd = getTodayPktYmd(baseDate)

  // Detect full Raazi server backup snapshot (`overrides` object + `snapshot`)
  if (!Array.isArray(rawPayload)) {
    const obj = rawPayload as Record<string, unknown>
    if (obj.overrides && typeof obj.overrides === 'object' && !obj.updates && !obj.scopeDepartment && !obj.department) {
      const reconciled = reconcileBackupBundlePayload(obj)
      return {
        mode: 'full_backup',
        updatedDoctors: currentDoctors,
        touchedDoctorIds: [],
        changes: [],
        unmatchedTargets: [],
        warnings: [],
        rawFullBackupPayload: reconciled,
      }
    }
  }

  // Extract root options + items array
  const rootObj = Array.isArray(rawPayload) ? {} : (rawPayload as Record<string, unknown>)
  const rootScopeDept = String(
    rootObj.scopeDepartment || rootObj.targetDepartment || rootObj.department || rootObj.specialty || ''
  ).trim()
  const rootDefaultLabel = String(rootObj.label || rootScopeDept || '').trim()
  const rootDefaultLoc = normalizeLocationCode(String(rootObj.location || rootObj.room || ''))

  let items: Record<string, unknown>[] = []
  if (Array.isArray(rawPayload)) {
    items = rawPayload.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
  } else if (Array.isArray(rootObj.updates)) {
    items = rootObj.updates.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
  } else if (Array.isArray(rootObj.doctors)) {
    items = rootObj.doctors.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
  } else if (Array.isArray(rootObj.schedule)) {
    items = rootObj.schedule.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
  } else if (rootObj.name || rootObj.doctor || rootObj.doctorName || rootObj.id || rootObj.slug) {
    items = [rootObj]
  } else {
    throw new Error(
      'Unrecognized JSON format. Include { updates: [...] }, { doctors: [...] }, an array [...], or a Raazi backup file.'
    )
  }

  if (items.length === 0) {
    throw new Error('JSON file contains zero doctor schedule entries.')
  }

  const cloneMap = new Map<number, T>()
  for (const doc of currentDoctors) {
    cloneMap.set(doc.id, {
      ...doc,
      opdSchedule: (doc.opdSchedule || []).map((r) => ({ ...r, days: [...r.days] })),
      statusTags: [...(doc.statusTags || [])],
    })
  }

  const touchedIds = new Set<number>()
  const changes: ScopedJsonMergeChange[] = []
  const unmatchedTargets: string[] = []
  const warnings: string[] = []

  for (const item of items) {
    const matched = resolveMatchingDoctor(item, currentDoctors, rootScopeDept)
    if (!matched.doctor) {
      unmatchedTargets.push(matched.reason || 'Unmatched doctor entry')
      continue
    }

    const doc = cloneMap.get(matched.doctor.id)!
    const itemScopeDept = String(
      item.scopeDepartment ||
      item.targetDepartment ||
      item.departmentScope ||
      item.section ||
      (!item.opdSchedule && item.department && typeof item.department === 'string' ? item.department : '') ||
      (item.department && typeof item.department === 'string' && rootScopeDept === '' ? item.department : '') ||
      (item.specialty && typeof item.specialty === 'string' && !Array.isArray(item.opdSchedule) ? item.specialty : '') ||
      item.scopeLabel ||
      rootScopeDept ||
      ''
    ).trim()

    // Explicit `scopeDepartment` / `department` / `specialty` string in a schedule update acts as department filter!
    const explicitScope = String(
      item.scopeDepartment ||
      item.targetDepartment ||
      item.departmentScope ||
      item.section ||
      (typeof item.department === 'string' ? item.department : '') ||
      (typeof item.specialty === 'string' ? item.specialty : '') ||
      rootScopeDept ||
      ''
    ).trim()

    const docMainDept = getDeptOrSpecName(doc.department)
    const docMainSpec = getDeptOrSpecName(doc.specialty)
    const defaultSlotLabel = String(
      item.label ||
      item.slotLabel ||
      rootDefaultLabel ||
      (explicitScope && explicitScope.toLowerCase() !== docMainDept.toLowerCase()
        ? explicitScope
        : explicitScope || '')
    ).trim()
    const defaultItemLoc = normalizeLocationCode(
      String(item.location || item.room || item.roomCode || rootDefaultLoc || '')
    )

    const incomingRows: NormalizedOpdRow[] = []

    // 1. Extract from `days: { mon: ..., tue: ... }` or direct weekday keys `item.mon`, `item.sat`, etc.
    const dayMapSource =
      item.days && !Array.isArray(item.days) && typeof item.days === 'object'
        ? (item.days as Record<string, unknown>)
        : item.schedule && !Array.isArray(item.schedule) && typeof item.schedule === 'object'
          ? (item.schedule as Record<string, unknown>)
          : item

    const explicitClearedDays = new Set<ClinicalDayCode>()
    for (const [key, val] of Object.entries(dayMapSource)) {
      const mappedDay = DAY_TOKEN_MAP[key.toLowerCase().trim()]
      if (!mappedDay) continue
      if (val === null || val === '' || (typeof val === 'string' && /^(clear|none|remove|empty)$/i.test(val.trim()))) {
        explicitClearedDays.add(mappedDay)
        continue
      }
      const parsedForDay = parseSingleSlotOrDayEntry(val, [mappedDay], defaultSlotLabel, defaultItemLoc)
      incomingRows.push(...parsedForDay)
    }

    // 2. Also extract from explicit `opdSchedule` / `slots` array if present
    const rawArr = Array.isArray(item.opdSchedule)
      ? item.opdSchedule
      : Array.isArray(item.slots)
        ? item.slots
        : []

    for (const row of rawArr) {
      if (!row || typeof row !== 'object') continue
      const rObj = row as Record<string, unknown>
      const rDays = parseDayKeysInput(rObj.days)
      if (rDays.length === 0) continue
      incomingRows.push(
        ...parseSingleSlotOrDayEntry(
          rObj,
          rDays,
          String(rObj.department || rObj.specialty || rObj.label || defaultSlotLabel),
          defaultItemLoc
        )
      )
    }

    // 3. Apply per-doctor status tags if explicitly provided cleanly (`statusTags`, `status`)
    if (Array.isArray(item.statusTags) || typeof item.status === 'string') {
      const rawTagInputs = Array.isArray(item.statusTags)
        ? item.statusTags
        : [item.status]
      const normalizedTags = new Set<string>()
      for (const t of rawTagInputs) {
        const s = normalizeClinicalStatus(String(t || ''), '')
        if (s) normalizedTags.add(s)
      }
      if (normalizedTags.size > 0) {
        doc.statusTags = Array.from(normalizedTags)
        doc.statusTagsDate = String(item.statusTagsDate || todayYmd)
      } else if (Array.isArray(item.statusTags) && item.statusTags.length === 0) {
        doc.statusTags = []
      }
    }

    // Check if the incoming schedule contains explicit days vs full weekly replacement
    const touchedDaySet = new Set<ClinicalDayCode>(explicitClearedDays)
    for (const row of incomingRows) {
      for (const d of row.days) touchedDaySet.add(d)
    }

    const replaceMode =
      String(item.mode || rootObj.mode || '').toLowerCase() === 'replace_all' ||
      (Array.isArray(item.opdSchedule) && !explicitScope && item.mode !== 'merge')

    const prevSchedule = doc.opdSchedule || []
    let nextSchedule: NormalizedOpdRow[] = []
    let preservedOtherDeptCount = 0

    if (explicitScope) {
      // STRICT DEPARTMENT-SCOPED MERGE:
      // Keep every slot that belongs to ANY OTHER department/specialty completely intact,
      // and only replace/update slots matching `explicitScope` on the affected days (or across all days if `replaceDepartmentDays: true`).
      const replaceEntireDept =
        Boolean(item.replaceDepartment) ||
        Boolean(rootObj.replaceDepartment) ||
        Array.isArray(item.opdSchedule)

      const normalizedScopeLabel = defaultSlotLabel || explicitScope
      const docIsOnlyThisDept =
        normalizeScopeSlug(docMainDept) === normalizeScopeSlug(explicitScope) &&
        !prevSchedule.some((r) => rowBelongsToOtherSubspecialty(r.scheduleNote || '', explicitScope))

      for (const existingRow of prevSchedule) {
        const matchesScope = doesRowMatchDepartmentScope(existingRow, explicitScope)
        const belongsElsewhere = rowBelongsToOtherSubspecialty(existingRow.scheduleNote || '', explicitScope)

        // Never drop slots explicitly tagged to another subspecialty (e.g. Ortho vs Clubfoot, Pain vs Anesthesia)
        if (belongsElsewhere || (!matchesScope && !docIsOnlyThisDept && explicitScope !== docMainSpec)) {
          nextSchedule.push({ ...existingRow, days: [...existingRow.days] })
          preservedOtherDeptCount++
          continue
        }

        // Row belongs to the scoped department! Keep untouched days unless full department replacement requested.
        const remainingDays = replaceEntireDept
          ? []
          : existingRow.days.filter((d) => !touchedDaySet.has(d))

        if (remainingDays.length > 0) {
          nextSchedule.push({ ...existingRow, days: remainingDays })
        }
      }

      // Add normalized incoming rows for the scoped department
      for (const inc of incomingRows) {
        const incStatus = normalizeClinicalStatus(inc.startTime, inc.scheduleNote)
        // If scoped to a department (e.g. Clubfoot) and the incoming row has a generic/empty label,
        // tag it clearly with the scoped department label so both UI and future scoped imports recognize it!
        const finalNote = incStatus
          ? inc.scheduleNote
          : inc.scheduleNote && doesRowMatchDepartmentScope({ scheduleNote: inc.scheduleNote }, explicitScope)
            ? inc.scheduleNote
            : normalizedScopeLabel
        nextSchedule.push({
          ...inc,
          scheduleNote: finalNote,
          id: inc.id || `opd_${doc.slug}_${inc.days.join('-')}_${Math.random().toString(36).slice(2, 6)}`,
        })
      }

      if (defaultSlotLabel && !doc.opdSchedule.length && incomingRows.length === 0 && explicitClearedDays.size === 0) {
        warnings.push(`${doc.name}: no day schedules parsed for department "${explicitScope}".`)
      }
    } else if (replaceMode) {
      nextSchedule = incomingRows.map((inc, idx) => ({
        ...inc,
        id: inc.id || `opd_${doc.slug}_${idx + 1}`,
      }))
    } else {
      // Unscoped partial day merge: replace ONLY days explicitly named in incoming JSON; keep unmentioned days intact!
      for (const existingRow of prevSchedule) {
        const remainingDays = existingRow.days.filter((d) => !touchedDaySet.has(d))
        if (remainingDays.length > 0) {
          nextSchedule.push({ ...existingRow, days: remainingDays })
        }
      }
      for (const inc of incomingRows) {
        nextSchedule.push({
          ...inc,
          id: inc.id || `opd_${doc.slug}_${inc.days.join('-')}_${Math.random().toString(36).slice(2, 6)}`,
        })
      }
    }

    // Update doctor default appointmentNote only if explicitly specified at doctor-level (not per-day location override)
    if (typeof item.appointmentNote === 'string' && item.appointmentNote.trim()) {
      doc.appointmentNote = normalizeLocationCode(item.appointmentNote)
    } else if (!explicitScope && defaultItemLoc && !incomingRows.some((r) => Boolean(r.location))) {
      doc.appointmentNote = defaultItemLoc
    }

    doc.opdSchedule = nextSchedule
    doc.updatedAt = new Date().toISOString()
    touchedIds.add(doc.id)

    const otCount = incomingRows.filter((r) => normalizeClinicalStatus(r.startTime, r.scheduleNote) === 'ot_day').length
    const offCount = incomingRows.filter((r) => normalizeClinicalStatus(r.startTime, r.scheduleNote) === 'on_leave').length
    const locChanges = Array.from(
      new Set(
        incomingRows
          .filter((r) => Boolean(r.location))
          .map((r) => `${r.days.join('/')}: ${r.location}`)
      )
    )

    changes.push({
      doctorId: doc.id,
      doctorName: doc.name,
      scopedDepartment: explicitScope || null,
      addedOrUpdatedDays: Array.from(touchedDaySet),
      preservedOtherDeptSlots: preservedOtherDeptCount,
      otDaysAssigned: otCount,
      offDaysAssigned: offCount,
      locationChanges: locChanges,
    })
  }

  return {
    mode: 'scoped_merge',
    updatedDoctors: currentDoctors.map((d) => cloneMap.get(d.id) || d),
    touchedDoctorIds: Array.from(touchedIds),
    changes,
    unmatchedTargets,
    warnings,
  }
}

export function buildChatGptSchedulePrompt(sampleDept = 'Clubfoot'): string {
  return `Generate a JSON file for Al-Khidmat Raazi Hospital Schedule Manager using this exact schema.
Rules:
1. If updating ONLY one department/specialty of a multi-department doctor (for example "Clubfoot" or "Pain Management" for a doctor who also sits in another department), ALWAYS set "department" so other departments are NOT overwritten.
2. For OT days, use "OT Day". For off/leave days, use "Off Today". Other valid statuses: "Call Before Visit", "Not Confirmed", "By Appointment", "Revised Off".
3. You can specify a different clinic room per day using "location" (e.g. "R-1" to "R-12").
4. For multiple slots on the same day, provide an array of objects with "start", "end", optional "label" (short specialty/purpose name), and optional "location".

Example JSON:
{
  "scopeDepartment": "${sampleDept}",
  "updates": [
    {
      "name": "Dr Hidayat Ullah",
      "department": "${sampleDept}",
      "days": {
        "mon": { "start": "11:00 AM", "end": "01:00 PM", "label": "${sampleDept}", "location": "R-10" },
        "thu": [
          { "start": "11:00 AM", "end": "01:00 PM", "label": "${sampleDept}", "location": "R-10" }
        ],
        "sat": { "status": "OT Day", "location": "R-6" }
      }
    }
  ]
}`
}
