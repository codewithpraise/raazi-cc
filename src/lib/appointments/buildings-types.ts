/**
 * Alkhidmat Raazi Hospital Rawalpindi — Multi-Building, Department & Token Engine
 *
 * Defaults grounded strictly in:
 *  - src/lib/data/locations.ts (official R-# codes, names, addresses, verified Google Maps links)
 *  - public/api/data/default_public_doctors_seed.json (151/151 doctors mapped, 0 unassigned)
 *
 * Zero fabricated room numbers, timings, or fees. Optional fields default to '' / 'Payable at Counter'
 * so authorized staff can customize every building & department live without developer changes.
 */

export type TokenMode = 'combined' | 'per_building'

export type TokenScope =
  | 'per_doctor_date'
  | 'hospital_date'
  | 'per_building_date'
  | 'per_building_doctor_date'
  | 'per_building_dept_date'

export type TokenResetCycle = 'daily' | 'per_shift' | 'never'

export interface DepartmentConfig {
  id: string
  nameEn: string
  nameUr: string
  shortCode: string
  buildingCode: string
  enabled: boolean
  bookingEnabled: boolean
  floorWing: string
  roomCounter: string
  opdHours: string
  tokenCutoff: string
  feeLabel: string
  dailyCap: number
  prepNoteEn: string
  prepNoteUr: string
  /** When true, hides specialty code/name from public waiting-room TV boards for patient privacy. */
  isSensitive: boolean
}

export interface BuildingTokenConfig {
  code: string
  prefix: string
  nameEn: string
  nameUr: string
  categoryEn: string
  categoryUr: string
  enabled: boolean
  bookingPaused: boolean
  pauseNoteEn: string
  pauseNoteUr: string
  startNumber: number
  counterLabel: string
  hasEmergency247: boolean
  isConfirmed: boolean
  isCustom?: boolean
  doctorCountSeed: number
  addressEn: string
  addressUr: string
  phone: string
  mapsUrl: string
  nearestGate: string
  parkingNote: string
  wheelchairAccess: boolean
  wheelchairNote: string
  hoursEn: string
  hoursUr: string
  tokenCutoffEn: string
  tokenCutoffUr: string
  breakNoteEn: string
  breakNoteUr: string
  alertBannerEn: string
  alertBannerUr: string
  /** Legacy/compact name list kept auto-synced with departmentConfigs for full backward compatibility. */
  departments: string[]
  /** Rich per-department configuration managed directly by hospital staff inside the dashboard. */
  departmentConfigs: DepartmentConfig[]
}

export interface ClinicDelayNotice {
  key: string
  scope: 'building' | 'doctor'
  targetCode: string
  label: string
  delayMinutes: number
  status: 'delayed' | 'emergency' | 'paused'
  messageEn: string
  messageUr: string
  updatedAt: string
  updatedBy: string
}

export interface TokenConfig {
  /** Option A = 'combined', Option B = 'per_building' */
  mode: TokenMode
  /** Exact counter bucket scope */
  scope: TokenScope
  /** Optional prefix used in Option A (Combined), e.g. '' -> '01', 'RH' -> 'RH-001' */
  combinedPrefix: string
  separator: '-' | '/' | ''
  padDigits: 2 | 3 | 4
  startNumber: number
  resetCycle: TokenResetCycle
  /** Optional short department code segment (e.g. R6-CAR-001) */
  includeDeptCode: boolean
  /** Optional M (Morning <2PM) / E (Evening >=2PM) code */
  includeShiftCode: boolean
  showBuildingOnReceipt: boolean
  showBuildingOnBooking: boolean
  /** Fallback block code when a doctor/session has no explicit R-# tag */
  defaultBuildingCode: string
  /** Optional admin overrides: lowercase dept slug/name -> building code */
  departmentBuildingOverrides: Record<string, string>
  /** Optional admin overrides: string doctorId -> building code */
  doctorBuildingOverrides: Record<string, string>
  /** Live clinic delays/alerts broadcast to TV displays & patient trackers */
  clinicDelays: ClinicDelayNotice[]
  buildings: BuildingTokenConfig[]
}

const DEPT_CODE_MAP: Array<[string, string]> = [
  ['cardio', 'CAR'],
  ['pediatric surgery', 'PSU'],
  ['pediatric', 'PED'],
  ['pead', 'PED'],
  ['gynae', 'GYN'],
  ['gynec', 'GYN'],
  ['obs', 'GYN'],
  ['ortho', 'ORT'],
  ['general surgery', 'SUR'],
  ['laparoscopic', 'SUR'],
  ['ophthalm', 'EYE'],
  ['eye', 'EYE'],
  ['ent', 'ENT'],
  ['ear', 'ENT'],
  ['urolog', 'URO'],
  ['nephro', 'NEP'],
  ['gastro', 'GAS'],
  ['derma', 'DER'],
  ['dental', 'DEN'],
  ['neurosurg', 'NSG'],
  ['neuro', 'NEU'],
  ['psycholog', 'PSY'],
  ['psychiat', 'PSC'],
  ['physio', 'PHY'],
  ['radiol', 'RAD'],
  ['anaesth', 'ANE'],
  ['anesthe', 'ANE'],
  ['oncol', 'ONC'],
  ['audio', 'AUD'],
  ['rheum', 'RHE'],
  ['pulmon', 'PUL'],
  ['nutrition', 'NUT'],
  ['haemat', 'HAE'],
  ['hemat', 'HAE'],
  ['patholog', 'LAB'],
  ['x-ray', 'RAD'],
  ['emergen', 'EMG'],
  ['medicine', 'MED'],
]

export function getDeptShortCode(deptName?: string | null): string {
  const low = String(deptName || '').toLowerCase()
  for (const [needle, code] of DEPT_CODE_MAP) {
    if (low.includes(needle)) return code
  }
  const letters = low.replace(/[^a-z]/g, '').toUpperCase()
  return (letters.slice(0, 3) || 'OPD').padEnd(3, 'X')
}

export function isSensitiveDeptName(deptName?: string | null): boolean {
  const low = String(deptName || '').toLowerCase()
  return /psychiat|psycholog|oncol|cancer|mental|subfertil|gynae|gynec|obs/.test(low)
}

export function slugifyDeptId(buildingCode: string, nameEn: string): string {
  const b = buildingCode.toLowerCase().replace(/[^a-z0-9]/g, '')
  const d = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${b}-${d || 'dept'}`
}

export function makeDefaultDeptConfig(buildingCode: string, nameEn: string): DepartmentConfig {
  return {
    id: slugifyDeptId(buildingCode, nameEn),
    nameEn: nameEn.trim(),
    nameUr: '',
    shortCode: getDeptShortCode(nameEn),
    buildingCode: buildingCode.toUpperCase(),
    enabled: true,
    bookingEnabled: true,
    floorWing: '',
    roomCounter: '',
    opdHours: '',
    tokenCutoff: '',
    feeLabel: '',
    dailyCap: 0,
    prepNoteEn: '',
    prepNoteUr: '',
    isSensitive: isSensitiveDeptName(nameEn),
  }
}

function makeBuilding(
  b: Omit<
    BuildingTokenConfig,
    | 'bookingPaused'
    | 'pauseNoteEn'
    | 'pauseNoteUr'
    | 'nearestGate'
    | 'parkingNote'
    | 'wheelchairAccess'
    | 'wheelchairNote'
    | 'hoursEn'
    | 'hoursUr'
    | 'tokenCutoffEn'
    | 'tokenCutoffUr'
    | 'breakNoteEn'
    | 'breakNoteUr'
    | 'alertBannerEn'
    | 'alertBannerUr'
    | 'departmentConfigs'
  > &
    Partial<BuildingTokenConfig>
): BuildingTokenConfig {
  const deptNames = b.departments || []
  return {
    bookingPaused: false,
    pauseNoteEn: '',
    pauseNoteUr: '',
    nearestGate: '',
    parkingNote: '',
    wheelchairAccess: true,
    wheelchairNote: '',
    hoursEn: '',
    hoursUr: '',
    tokenCutoffEn: '',
    tokenCutoffUr: '',
    breakNoteEn: '',
    breakNoteUr: '',
    alertBannerEn: '',
    alertBannerUr: '',
    isCustom: false,
    departmentConfigs: deptNames.map((n) => makeDefaultDeptConfig(b.code, n)),
    ...b,
    departments: [...deptNames],
  }
}

/**
 * Authoritative default campus buildings grounded verbatim in src/lib/data/locations.ts
 * and the 151-doctor seed audit. Includes the verified Raazi 11 (R-11) Google Maps listing.
 */
export const DEFAULT_BUILDINGS: BuildingTokenConfig[] = [
  makeBuilding({
    code: 'R-1',
    prefix: 'R1',
    nameEn: 'Alkhidmat Raazi Admin Block',
    nameUr: 'الخدمت رازی ایڈمن بلاک',
    categoryEn: 'Administration & Executive OPD',
    categoryUr: 'انتظامیہ و ایگزیکٹو او پی ڈی',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-1 Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 1,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/WBGone1R8hA2ZFCJ7?g_st=aw',
    departments: ['General Medicine & Allied'],
  }),
  makeBuilding({
    code: 'R-2',
    prefix: 'R2',
    nameEn: 'Alkhidmat Raazi Polyclinic II (Raazi 2)',
    nameUr: 'الخدمت رازی پولی کلینک ۲ (رازی ۲)',
    categoryEn: 'Outpatient Polyclinic',
    categoryUr: 'پولی کلینک او پی ڈی',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-2 Counter',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 9,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/DWWbaXn71ARS9cET6?g_st=aw',
    departments: ['Dental Surgery & Maxillofacial', 'Pediatrics & Neonatal Intensive Care (NICU)', 'General Medicine & Allied'],
  }),
  makeBuilding({
    code: 'R-3',
    prefix: 'R3',
    nameEn: 'Al-Khidmat Raazi Eye Clinic',
    nameUr: 'الخدمت رازی آئی کلینک',
    categoryEn: 'Ophthalmology & Eye Surgery',
    categoryUr: 'امراض چشم و آئی سرجری',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-3 Eye Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 7,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/AaBzR4J8hvcwEkup9?g_st=aw',
    departments: ['Ophthalmology (Eye Care)'],
  }),
  makeBuilding({
    code: 'R-4',
    prefix: 'R4',
    nameEn: 'Al Khidmat Raazi Diagnostic Center',
    nameUr: 'الخدمت رازی تشخیصی مرکز',
    categoryEn: 'Diagnostics (24/7 Lab & Imaging)',
    categoryUr: 'تشخیص (۲۴/۷)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-4 Lab Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 0,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '03111-1100330',
    mapsUrl: 'https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw',
    hoursEn: '24/7',
    hoursUr: '۲۴ گھنٹے',
    departments: ['Pathology & Diagnostic Lab', 'Digital X-Ray & Ultrasound'],
  }),
  makeBuilding({
    code: 'R-5',
    prefix: 'R5',
    nameEn: 'Alkhidmat Raazi Gyne Block',
    nameUr: 'الخدمت رازی گائنی بلاک',
    categoryEn: 'Maternal Care (24/7)',
    categoryUr: 'زچگی نگہداشت (۲۴/۷)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-5 Gynae Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 30,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw',
    departments: [
      'Obstetrics & Gynaecology (Maternity Complex)',
      'Radiology & Diagnostic Imaging',
      'Clinical Psychology & Behavioral Sciences',
      'Anaesthesiology & Pain Medicine',
      'Clinical Nutrition & Dietetics',
      'Haematology & Clinical Pathology',
      'Pediatrics & Neonatal Intensive Care (NICU)',
    ],
  }),
  makeBuilding({
    code: 'R-6',
    prefix: 'R6',
    nameEn: 'Al-Khidmat Raazi Hospital Surgical Block',
    nameUr: 'الخدمت رازی ہسپتال سرجیکل بلاک',
    categoryEn: 'Surgical Complex (50-Bed)',
    categoryUr: 'سرجیکل کمپلیکس',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-6 Surgical Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 38,
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw',
    departments: [
      'General & Laparoscopic Surgery',
      'Cardiology & Interventional Cardiology',
      'Orthopaedics & Trauma Surgery',
      'Ear, Nose & Throat (ENT) Surgery',
      'Radiology & Diagnostic Imaging',
      'Emergency & Outpatient Services',
    ],
  }),
  makeBuilding({
    code: 'R-9',
    prefix: 'R9',
    nameEn: 'Poly Clinic & Diagnostic Collection Center',
    nameUr: 'پولی کلینک و تشخیصی کلیکشن سینٹر',
    categoryEn: 'Polyclinic & Lab Collection (Daniyal Plaza)',
    categoryUr: 'پولی کلینک و لیب کلیکشن',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-9 Polyclinic Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 39,
    addressEn: 'Daniyal Plaza, Chandni Chowk, Rawalpindi',
    addressUr: 'دانیال پلازہ، چاندنی چوک، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/Lkq2Vwf9GNY4zKgH9?g_st=aw',
    departments: [
      'General Medicine & Allied',
      'Anaesthesiology & Pain Medicine',
      'Dermatology & Cosmetology',
      'Gastroenterology & Hepatology',
      'Nephrology & Dialysis Unit',
      'Neurosurgery & Spine Center',
      'Rheumatology & Autoimmune Disorders',
      'Urology & Renal Transplantation',
      'Neurology & Stroke Care',
      'Plastic & Reconstructive Surgery',
      'Pulmonology & Respiratory Medicine',
    ],
  }),
  makeBuilding({
    code: 'R-10',
    prefix: 'R10',
    nameEn: 'Alkhidmat Raazi Children Hospital',
    nameUr: 'الخدمت رازی اطفال ہسپتال',
    categoryEn: 'Children Hospital (24/7)',
    categoryUr: 'اطفال ہسپتال (۲۴/۷)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-10 Peads Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 28,
    addressEn: 'Chandni Chowk, Block B, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، بلاک بی، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/LjqDb9KhNEmRjM377?g_st=aw',
    departments: [
      'Pediatrics & Neonatal Intensive Care (NICU)',
      'Pediatric Surgery',
      'Physiotherapy & Rehabilitation',
      'Urology & Renal Transplantation',
      'Orthopaedics & Trauma Surgery',
      'Emergency & Outpatient Services',
      'Clinical Psychology & Behavioral Sciences',
      'Psychiatry & Mental Health',
    ],
  }),
  makeBuilding({
    code: 'R-11',
    prefix: 'R11',
    nameEn: 'Al-Khidmat Raazi Hospital Raazi 11 — Oncology Department & General Ward',
    nameUr: 'الخدمت رازی ہسپتال رازی ۱۱ — آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ',
    categoryEn: 'Oncology Department & General Ward',
    categoryUr: 'آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-11 Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 3,
    addressEn: 'Raazi 11 (Oncology Department & General Ward), Satellite Town, Rawalpindi',
    addressUr: 'رازی ۱۱ (آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ)، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    mapsUrl: 'https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A',
    departments: ['Medical Oncology & Cancer Care', 'Audiology & Speech Therapy', 'Nephrology & Dialysis Unit'],
  }),
]

export const DEFAULT_TOKEN_CONFIG: TokenConfig = {
  mode: 'combined',
  scope: 'per_doctor_date',
  combinedPrefix: '',
  separator: '-',
  padDigits: 2,
  startNumber: 1,
  resetCycle: 'daily',
  includeDeptCode: false,
  includeShiftCode: false,
  showBuildingOnReceipt: true,
  showBuildingOnBooking: true,
  defaultBuildingCode: 'R-6',
  departmentBuildingOverrides: {},
  doctorBuildingOverrides: {},
  clinicDelays: [],
  buildings: DEFAULT_BUILDINGS.map((b) => ({
    ...b,
    departments: [...b.departments],
    departmentConfigs: b.departmentConfigs.map((d) => ({ ...d })),
  })),
}

export function extractBuildingCodeFromText(raw?: string | null): string | null {
  const text = String(raw || '')
  const m = text.match(/\bR-?\s*(\d{1,2})\b/i)
  if (m && m[1]) return `R-${parseInt(m[1], 10)}`
  if (/eye\s*clinic/i.test(text)) return 'R-3'
  if (/gynae\s*block|maternity/i.test(text)) return 'R-5'
  if (/surgical\s*block/i.test(text)) return 'R-6'
  if (/children\s*hospital|raazi\s*10/i.test(text)) return 'R-10'
  if (/polyclinic\s*(?:ii|2)/i.test(text)) return 'R-2'
  if (/daniyal\s*plaza|collection\s*center/i.test(text)) return 'R-9'
  if (/diagnostic\s*center/i.test(text)) return 'R-4'
  if (/admin\s*block/i.test(text)) return 'R-1'
  return null
}

function sanitizeSafeUrl(raw: unknown, fallback = ''): string {
  const s = String(raw ?? '').trim()
  if (!s) return fallback
  if (/^https?:\/\//i.test(s)) return s.slice(0, 400)
  return fallback
}

function normalizeDeptConfigs(
  buildingCode: string,
  rawConfigs: unknown,
  fallbackNames: string[]
): DepartmentConfig[] {
  const out: DepartmentConfig[] = []
  const seen = new Set<string>()
  if (Array.isArray(rawConfigs)) {
    for (const rc of rawConfigs) {
      if (!rc || typeof rc !== 'object') continue
      const r = rc as Record<string, any>
      const nameEn = String(r.nameEn || r.name || '').trim()
      if (!nameEn) continue
      const key = nameEn.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const capRaw = Number(r.dailyCap)
      out.push({
        id: String(r.id || slugifyDeptId(buildingCode, nameEn)).trim().slice(0, 64),
        nameEn: nameEn.slice(0, 120),
        nameUr: String(r.nameUr || '').trim().slice(0, 120),
        shortCode: String(r.shortCode || getDeptShortCode(nameEn))
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 5) || getDeptShortCode(nameEn),
        buildingCode: String(r.buildingCode || buildingCode).toUpperCase().trim(),
        enabled: typeof r.enabled === 'boolean' ? r.enabled : true,
        bookingEnabled: typeof r.bookingEnabled === 'boolean' ? r.bookingEnabled : true,
        floorWing: String(r.floorWing || '').trim().slice(0, 80),
        roomCounter: String(r.roomCounter || '').trim().slice(0, 60),
        opdHours: String(r.opdHours || '').trim().slice(0, 100),
        tokenCutoff: String(r.tokenCutoff || '').trim().slice(0, 80),
        feeLabel: String(r.feeLabel || '').trim().slice(0, 60),
        dailyCap: Number.isFinite(capRaw) && capRaw >= 0 && capRaw <= 1000 ? Math.floor(capRaw) : 0,
        prepNoteEn: String(r.prepNoteEn || '').trim().slice(0, 260),
        prepNoteUr: String(r.prepNoteUr || '').trim().slice(0, 260),
        isSensitive: typeof r.isSensitive === 'boolean' ? r.isSensitive : isSensitiveDeptName(nameEn),
      })
    }
  }
  if (out.length === 0) {
    for (const nm of fallbackNames) {
      const clean = String(nm || '').trim()
      if (!clean || seen.has(clean.toLowerCase())) continue
      seen.add(clean.toLowerCase())
      out.push(makeDefaultDeptConfig(buildingCode, clean))
    }
  }
  return out
}

export function normalizeTokenConfig(raw: any): TokenConfig {
  const src = raw && typeof raw === 'object' ? raw : {}
  const mode: TokenMode = src.mode === 'per_building' ? 'per_building' : 'combined'
  const validScopes: TokenScope[] = [
    'per_doctor_date',
    'hospital_date',
    'per_building_date',
    'per_building_doctor_date',
    'per_building_dept_date',
  ]
  const defaultScope: TokenScope = mode === 'per_building' ? 'per_building_date' : 'per_doctor_date'
  const scope: TokenScope = validScopes.includes(src.scope) ? src.scope : defaultScope
  const separator = src.separator === '/' ? '/' : src.separator === '' ? '' : '-'
  const padRaw = Number(src.padDigits)
  const padDigits: 2 | 3 | 4 = padRaw === 4 ? 4 : padRaw === 3 ? 3 : padRaw === 2 ? 2 : mode === 'per_building' ? 3 : 2
  const startRaw = Number(src.startNumber)
  const startNumber = Number.isFinite(startRaw) && startRaw >= 1 && startRaw <= 9999 ? Math.floor(startRaw) : 1
  const resetCycle: TokenResetCycle =
    src.resetCycle === 'per_shift' || src.resetCycle === 'never' ? src.resetCycle : 'daily'

  const rawBuildings = Array.isArray(src.buildings) && src.buildings.length > 0 ? src.buildings : DEFAULT_BUILDINGS
  const seen = new Set<string>()
  const buildings: BuildingTokenConfig[] = []
  for (const rb of rawBuildings) {
    if (!rb || typeof rb !== 'object') continue
    const code = String(rb.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 12)
    if (!code || seen.has(code)) continue
    seen.add(code)
    const def = DEFAULT_BUILDINGS.find((d) => d.code === code)
    const cleanPrefix = String(rb.prefix ?? def?.prefix ?? code.replace(/[^A-Za-z0-9]/g, ''))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8)
    const bStart = Number(rb.startNumber)
    const legacyNames = Array.isArray(rb.departments)
      ? rb.departments.map((x: any) => String(x).trim()).filter(Boolean)
      : def
      ? [...def.departments]
      : []
    const deptConfigs = normalizeDeptConfigs(code, rb.departmentConfigs, legacyNames)
    const syncedNames = deptConfigs.map((d) => d.nameEn)
    let mapsUrl = sanitizeSafeUrl(rb.mapsUrl, def?.mapsUrl ?? '')
    let nameEn = String(rb.nameEn || def?.nameEn || code).trim().slice(0, 140)
    let nameUr = String(rb.nameUr || def?.nameUr || code).trim().slice(0, 140)
    let categoryEn = String(rb.categoryEn || def?.categoryEn || 'Hospital Building').trim().slice(0, 100)
    let categoryUr = String(rb.categoryUr || def?.categoryUr || '').trim().slice(0, 100)
    let addressEn = String(rb.addressEn ?? def?.addressEn ?? '').trim().slice(0, 200)
    let addressUr = String(rb.addressUr ?? def?.addressUr ?? '').trim().slice(0, 200)
    let isConfirmed = typeof rb.isConfirmed === 'boolean' ? rb.isConfirmed : Boolean(mapsUrl || (def?.isConfirmed ?? true))

    if (code === 'R-11') {
      if (!mapsUrl || mapsUrl.includes('K2iTy2GYaCPRfqNNA')) mapsUrl = 'https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A'
      isConfirmed = true
      if (!nameEn || /^Al-Khidmat Raazi Hospital Raazi 11$/i.test(nameEn) || /audiology clinic/i.test(nameEn)) {
        nameEn = 'Al-Khidmat Raazi Hospital Raazi 11 — Oncology Department & General Ward'
      }
      if (!nameUr || nameUr === 'الخدمت رازی ہسپتال رازی ۱۱' || nameUr.includes('آڈیولوجی کلینک')) {
        nameUr = 'الخدمت رازی ہسپتال رازی ۱۱ — آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ'
      }
      if (/maps pending|outpatient specialist building/i.test(categoryEn) || !categoryEn) categoryEn = 'Oncology Department & General Ward'
      if (categoryUr.includes('میپ زیر تکمیل') || categoryUr.includes('اسپیشلسٹ او پی ڈی بلڈنگ') || !categoryUr) categoryUr = 'آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ'
      if (/listing pending/i.test(addressEn) || addressEn === 'Raazi 11, Satellite Town, Rawalpindi' || !addressEn) {
        addressEn = 'Raazi 11 (Oncology Department & General Ward), Satellite Town, Rawalpindi'
      }
      if (addressUr.includes('لسٹنگ زیر تکمیل') || addressUr === 'رازی ۱۱، سیٹلائٹ ٹاؤن، راولپنڈی' || !addressUr) {
        addressUr = 'رازی ۱۱ (آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ)، سیٹلائٹ ٹاؤن، راولپنڈی'
      }
    }

    buildings.push({
      code,
      prefix: cleanPrefix || code.replace(/[^A-Z0-9]/g, ''),
      nameEn,
      nameUr,
      categoryEn,
      categoryUr,
      enabled: typeof rb.enabled === 'boolean' ? rb.enabled : true,
      bookingPaused: typeof rb.bookingPaused === 'boolean' ? rb.bookingPaused : false,
      pauseNoteEn: String(rb.pauseNoteEn || '').trim().slice(0, 260),
      pauseNoteUr: String(rb.pauseNoteUr || '').trim().slice(0, 260),
      startNumber: Number.isFinite(bStart) && bStart >= 1 && bStart <= 9999 ? Math.floor(bStart) : 1,
      counterLabel: String(rb.counterLabel || def?.counterLabel || `${code} Desk`).trim().slice(0, 64),
      hasEmergency247: typeof rb.hasEmergency247 === 'boolean' ? rb.hasEmergency247 : Boolean(def?.hasEmergency247),
      isConfirmed,
      isCustom: typeof rb.isCustom === 'boolean' ? rb.isCustom : !def,
      doctorCountSeed: typeof rb.doctorCountSeed === 'number' ? rb.doctorCountSeed : def?.doctorCountSeed ?? 0,
      addressEn,
      addressUr,
      phone: String(rb.phone ?? def?.phone ?? '051-111-122-333').trim().slice(0, 40),
      mapsUrl,
      nearestGate: String(rb.nearestGate || '').trim().slice(0, 80),
      parkingNote: String(rb.parkingNote || '').trim().slice(0, 140),
      wheelchairAccess: typeof rb.wheelchairAccess === 'boolean' ? rb.wheelchairAccess : true,
      wheelchairNote: String(rb.wheelchairNote || '').trim().slice(0, 140),
      hoursEn: String(rb.hoursEn ?? def?.hoursEn ?? '').trim().slice(0, 100),
      hoursUr: String(rb.hoursUr ?? def?.hoursUr ?? '').trim().slice(0, 100),
      tokenCutoffEn: String(rb.tokenCutoffEn || '').trim().slice(0, 100),
      tokenCutoffUr: String(rb.tokenCutoffUr || '').trim().slice(0, 100),
      breakNoteEn: String(rb.breakNoteEn || '').trim().slice(0, 140),
      breakNoteUr: String(rb.breakNoteUr || '').trim().slice(0, 140),
      alertBannerEn: String(rb.alertBannerEn || '').trim().slice(0, 240),
      alertBannerUr: String(rb.alertBannerUr || '').trim().slice(0, 240),
      departments: syncedNames,
      departmentConfigs: deptConfigs,
    })
  }
  for (const def of DEFAULT_BUILDINGS) {
    if (!seen.has(def.code)) {
      buildings.push({
        ...def,
        departments: [...def.departments],
        departmentConfigs: def.departmentConfigs.map((d) => ({ ...d })),
      })
    }
  }

  const clinicDelays: ClinicDelayNotice[] = []
  if (Array.isArray(src.clinicDelays)) {
    for (const d of src.clinicDelays) {
      if (!d || typeof d !== 'object') continue
      const key = String(d.key || '').trim()
      const targetCode = String(d.targetCode || '').trim()
      if (!key || !targetCode) continue
      const status = d.status === 'emergency' || d.status === 'paused' ? d.status : 'delayed'
      clinicDelays.push({
        key: key.slice(0, 80),
        scope: d.scope === 'doctor' ? 'doctor' : 'building',
        targetCode: targetCode.slice(0, 64),
        label: String(d.label || targetCode).trim().slice(0, 120),
        delayMinutes: Math.max(0, Math.min(240, Number(d.delayMinutes) || 0)),
        status,
        messageEn: String(d.messageEn || '').trim().slice(0, 240),
        messageUr: String(d.messageUr || '').trim().slice(0, 240),
        updatedAt: String(d.updatedAt || ''),
        updatedBy: String(d.updatedBy || 'Staff').slice(0, 64),
      })
    }
  }

  return {
    mode,
    scope,
    combinedPrefix: String(src.combinedPrefix ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
    separator,
    padDigits,
    startNumber,
    resetCycle,
    includeDeptCode: Boolean(src.includeDeptCode),
    includeShiftCode: Boolean(src.includeShiftCode),
    showBuildingOnReceipt: typeof src.showBuildingOnReceipt === 'boolean' ? src.showBuildingOnReceipt : true,
    showBuildingOnBooking: typeof src.showBuildingOnBooking === 'boolean' ? src.showBuildingOnBooking : true,
    defaultBuildingCode: String(src.defaultBuildingCode || 'R-6').toUpperCase(),
    departmentBuildingOverrides:
      src.departmentBuildingOverrides && typeof src.departmentBuildingOverrides === 'object'
        ? Object.fromEntries(
            Object.entries(src.departmentBuildingOverrides)
              .map(([k, v]) => [String(k).toLowerCase().trim(), String(v).toUpperCase().trim()])
              .filter(([k, v]) => k && v)
          )
        : {},
    doctorBuildingOverrides:
      src.doctorBuildingOverrides && typeof src.doctorBuildingOverrides === 'object'
        ? Object.fromEntries(
            Object.entries(src.doctorBuildingOverrides)
              .map(([k, v]) => [String(k).trim(), String(v).toUpperCase().trim()])
              .filter(([k, v]) => k && v)
          )
        : {},
    clinicDelays,
    buildings,
  }
}

export function getEffectiveDeptShortCode(config: TokenConfig, buildingCode?: string, deptName?: string | null): string {
  const nameLow = String(deptName || '').toLowerCase().trim()
  if (nameLow) {
    const b = config.buildings.find((x) => x.code === (buildingCode || '').toUpperCase())
    const hit = b?.departmentConfigs.find((d) => d.nameEn.toLowerCase() === nameLow)
    if (hit?.shortCode) return hit.shortCode
    for (const blk of config.buildings) {
      const anyHit = blk.departmentConfigs.find((d) => d.nameEn.toLowerCase() === nameLow)
      if (anyHit?.shortCode) return anyHit.shortCode
    }
  }
  return getDeptShortCode(deptName)
}

export function formatTokenSample(
  config: TokenConfig,
  opts: { buildingCode?: string; seq?: number; deptName?: string; shift?: 'M' | 'E' } = {}
): string {
  const targetBuilding = opts.buildingCode || 'R-5'
  const seqNum =
    opts.seq ??
    (config.mode === 'per_building'
      ? config.buildings.find((b) => b.code === targetBuilding)?.startNumber ?? config.startNumber
      : config.startNumber)
  const padded = String(seqNum).padStart(config.padDigits, '0')
  const parts: string[] = []

  if (config.mode === 'per_building') {
    const b = config.buildings.find((x) => x.code === targetBuilding)
    if (b?.prefix) parts.push(b.prefix)
  } else if (config.combinedPrefix) {
    parts.push(config.combinedPrefix)
  }

  if (config.includeDeptCode && opts.deptName) {
    parts.push(getEffectiveDeptShortCode(config, targetBuilding, opts.deptName))
  }
  if (config.includeShiftCode && (opts.shift || config.resetCycle === 'per_shift')) {
    parts.push(opts.shift || 'M')
  }
  parts.push(padded)

  return parts.join(config.separator)
}

export function getBuildingMeta(config: TokenConfig, code?: string | null): BuildingTokenConfig | undefined {
  const c = String(code || '').toUpperCase().trim()
  return config.buildings.find((b) => b.code === c)
}

export function getDepartmentConfig(
  config: TokenConfig,
  buildingCode?: string | null,
  deptName?: string | null
): DepartmentConfig | undefined {
  const nameLow = String(deptName || '').toLowerCase().trim()
  if (!nameLow) return undefined
  if (buildingCode) {
    const b = getBuildingMeta(config, buildingCode)
    const exact = b?.departmentConfigs.find((d) => d.nameEn.toLowerCase() === nameLow)
    if (exact) return exact
  }
  for (const b of config.buildings) {
    const any = b.departmentConfigs.find((d) => d.nameEn.toLowerCase() === nameLow)
    if (any) return any
  }
  return undefined
}

export function resolveBuildingCodeForClient(
  config: TokenConfig,
  input: {
    doctorId?: number | string | null
    roomNumber?: string | null
    departmentName?: string | null
    departmentSlug?: string | null
    buildingCode?: string | null
  }
): string {
  if (input.doctorId != null) {
    const docOv = config.doctorBuildingOverrides[String(input.doctorId)]
    if (docOv) return docOv
  }
  if (input.buildingCode) {
    const ex = extractBuildingCodeFromText(input.buildingCode)
    if (ex) return ex
  }
  if (input.roomNumber) {
    const ex = extractBuildingCodeFromText(input.roomNumber)
    if (ex) return ex
  }
  const slugKey = String(input.departmentSlug || '').toLowerCase().trim()
  const nameKey = String(input.departmentName || '').toLowerCase().trim()
  if (slugKey || nameKey) {
    if (slugKey && config.departmentBuildingOverrides[slugKey]) return config.departmentBuildingOverrides[slugKey]!
    if (nameKey && config.departmentBuildingOverrides[nameKey]) return config.departmentBuildingOverrides[nameKey]!
    for (const [k, v] of Object.entries(config.departmentBuildingOverrides)) {
      const lk = k.toLowerCase().trim()
      if ((slugKey && lk === slugKey) || (nameKey && lk === nameKey)) return v
    }
  }
  if (nameKey) {
    const hit = config.buildings.find((b) =>
      b.enabled &&
      (b.departmentConfigs.some((d) => d.nameEn.toLowerCase() === nameKey && d.enabled) ||
        b.departments.some((d) => d.toLowerCase() === nameKey))
    )
    if (hit) return hit.code
  }
  return config.defaultBuildingCode || 'R-6'
}
