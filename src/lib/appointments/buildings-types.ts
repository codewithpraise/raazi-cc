/**
 * Alkhidmat Raazi Hospital Rawalpindi — Multi-Building Token & Queue Configuration
 *
 * All 9 buildings and department mappings below are sourced directly from:
 *  - src/lib/data/locations.ts (official R-# block codes & names)
 *  - public/api/data/default_public_doctors_seed.json (151/151 doctors mapped, 0 unassigned)
 *
 * Admins can freely toggle Option A (Combined) vs Option B (Separate per Building),
 * customize prefixes, padding, reset cycles, and override department/doctor assignments live.
 */

export type TokenMode = 'combined' | 'per_building'

export type TokenScope =
  | 'per_doctor_date'
  | 'hospital_date'
  | 'per_building_date'
  | 'per_building_doctor_date'
  | 'per_building_dept_date'

export type TokenResetCycle = 'daily' | 'per_shift' | 'never'

export interface BuildingTokenConfig {
  code: string
  prefix: string
  nameEn: string
  nameUr: string
  categoryEn: string
  enabled: boolean
  startNumber: number
  counterLabel: string
  hasEmergency247: boolean
  isConfirmed: boolean
  doctorCountSeed: number
  departments: string[]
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
  buildings: BuildingTokenConfig[]
}

/**
 * Authoritative default campus buildings grounded in locations.ts + live 151-doctor seed audit.
 * Note: R-11 Google Maps listing is pending verification per locations.ts.
 */
export const DEFAULT_BUILDINGS: BuildingTokenConfig[] = [
  {
    code: 'R-1',
    prefix: 'R1',
    nameEn: 'Alkhidmat Raazi Admin Block',
    nameUr: 'الخدمت رازی ایڈمن بلاک',
    categoryEn: 'Administration & Executive OPD',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-1 Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 1,
    departments: ['General Medicine & Allied'],
  },
  {
    code: 'R-2',
    prefix: 'R2',
    nameEn: 'Alkhidmat Raazi Polyclinic II (Raazi 2)',
    nameUr: 'الخدمت رازی پولی کلینک ۲ (رازی ۲)',
    categoryEn: 'Outpatient Polyclinic',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-2 Counter',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 9,
    departments: ['Dental Surgery & Maxillofacial', 'Pediatrics & Neonatal Intensive Care (NICU)', 'General Medicine & Allied'],
  },
  {
    code: 'R-3',
    prefix: 'R3',
    nameEn: 'Al-Khidmat Raazi Eye Clinic',
    nameUr: 'الخدمت رازی آئی کلینک',
    categoryEn: 'Ophthalmology & Eye Surgery',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-3 Eye Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 7,
    departments: ['Ophthalmology (Eye Care)'],
  },
  {
    code: 'R-4',
    prefix: 'R4',
    nameEn: 'Al Khidmat Raazi Diagnostic Center',
    nameUr: 'الخدمت رازی تشخیصی مرکز',
    categoryEn: 'Diagnostics (24/7 Lab & Imaging)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-4 Lab Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 0,
    departments: ['Pathology & Diagnostic Lab', 'Digital X-Ray & Ultrasound'],
  },
  {
    code: 'R-5',
    prefix: 'R5',
    nameEn: 'Alkhidmat Raazi Gyne Block',
    nameUr: 'الخدمت رازی گائنی بلاک',
    categoryEn: 'Maternal Care (24/7)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-5 Gynae Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 30,
    departments: [
      'Obstetrics & Gynaecology (Maternity Complex)',
      'Radiology & Diagnostic Imaging',
      'Clinical Psychology & Behavioral Sciences',
      'Anaesthesiology & Pain Medicine',
      'Clinical Nutrition & Dietetics',
      'Haematology & Clinical Pathology',
      'Pediatrics & Neonatal Intensive Care (NICU)',
    ],
  },
  {
    code: 'R-6',
    prefix: 'R6',
    nameEn: 'Al-Khidmat Raazi Hospital Surgical Block',
    nameUr: 'الخدمت رازی ہسپتال سرجیکل بلاک',
    categoryEn: 'Surgical Complex (50-Bed)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-6 Surgical Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 38,
    departments: [
      'General & Laparoscopic Surgery',
      'Cardiology & Interventional Cardiology',
      'Orthopaedics & Trauma Surgery',
      'Ear, Nose & Throat (ENT) Surgery',
      'Radiology & Diagnostic Imaging',
      'Emergency & Outpatient Services',
    ],
  },
  {
    code: 'R-9',
    prefix: 'R9',
    nameEn: 'Poly Clinic & Diagnostic Collection Center',
    nameUr: 'پولی کلینک و تشخیصی کلیکشن سینٹر',
    categoryEn: 'Polyclinic & Lab Collection (Daniyal Plaza)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-9 Polyclinic Desk',
    hasEmergency247: false,
    isConfirmed: true,
    doctorCountSeed: 39,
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
  },
  {
    code: 'R-10',
    prefix: 'R10',
    nameEn: 'Alkhidmat Raazi Children Hospital',
    nameUr: 'الخدمت رازی اطفال ہسپتال',
    categoryEn: 'Children Hospital (24/7)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-10 Peads Desk',
    hasEmergency247: true,
    isConfirmed: true,
    doctorCountSeed: 28,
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
  },
  {
    code: 'R-11',
    prefix: 'R11',
    nameEn: 'R-11 Building',
    nameUr: 'آر ۱۱ بلڈنگ',
    categoryEn: 'Hospital Building (Maps Pending)',
    enabled: true,
    startNumber: 1,
    counterLabel: 'R-11 Desk',
    hasEmergency247: false,
    isConfirmed: false,
    doctorCountSeed: 3,
    departments: ['Audiology & Speech Therapy', 'Nephrology & Dialysis Unit', 'Medical Oncology & Cancer Care'],
  },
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
  buildings: DEFAULT_BUILDINGS.map((b) => ({ ...b, departments: [...b.departments] })),
}

const DEPT_CODE_MAP: Array<[string, string]> = [
  ['cardio', 'CAR'],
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
    const code = String(rb.code || '').trim().toUpperCase()
    if (!code || seen.has(code)) continue
    seen.add(code)
    const def = DEFAULT_BUILDINGS.find((d) => d.code === code)
    const cleanPrefix = String(rb.prefix ?? def?.prefix ?? code.replace(/[^A-Za-z0-9]/g, ''))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8)
    const bStart = Number(rb.startNumber)
    buildings.push({
      code,
      prefix: cleanPrefix || code.replace(/[^A-Z0-9]/g, ''),
      nameEn: String(rb.nameEn || def?.nameEn || code).trim(),
      nameUr: String(rb.nameUr || def?.nameUr || code).trim(),
      categoryEn: String(rb.categoryEn || def?.categoryEn || 'Hospital Building').trim(),
      enabled: typeof rb.enabled === 'boolean' ? rb.enabled : true,
      startNumber: Number.isFinite(bStart) && bStart >= 1 && bStart <= 9999 ? Math.floor(bStart) : 1,
      counterLabel: String(rb.counterLabel || def?.counterLabel || `${code} Desk`).trim(),
      hasEmergency247: typeof rb.hasEmergency247 === 'boolean' ? rb.hasEmergency247 : Boolean(def?.hasEmergency247),
      isConfirmed: typeof rb.isConfirmed === 'boolean' ? rb.isConfirmed : Boolean(def?.isConfirmed ?? true),
      doctorCountSeed: typeof rb.doctorCountSeed === 'number' ? rb.doctorCountSeed : def?.doctorCountSeed ?? 0,
      departments: Array.isArray(rb.departments)
        ? rb.departments.map((x: any) => String(x).trim()).filter(Boolean)
        : def
        ? [...def.departments]
        : [],
    })
  }
  for (const def of DEFAULT_BUILDINGS) {
    if (!seen.has(def.code)) {
      buildings.push({ ...def, departments: [...def.departments] })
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
    buildings,
  }
}

export function formatTokenSample(
  config: TokenConfig,
  opts: { buildingCode?: string; seq?: number; deptName?: string; shift?: 'M' | 'E' } = {}
): string {
  const seqNum = opts.seq ?? (config.mode === 'per_building'
    ? (config.buildings.find((b) => b.code === (opts.buildingCode || 'R-5'))?.startNumber ?? config.startNumber)
    : config.startNumber)
  const padded = String(seqNum).padStart(config.padDigits, '0')
  const parts: string[] = []

  if (config.mode === 'per_building') {
    const b = config.buildings.find((x) => x.code === (opts.buildingCode || 'R-5'))
    if (b?.prefix) parts.push(b.prefix)
  } else if (config.combinedPrefix) {
    parts.push(config.combinedPrefix)
  }

  if (config.includeDeptCode && opts.deptName) {
    parts.push(getDeptShortCode(opts.deptName))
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
    const hit = config.buildings.find((b) => b.departments.some((d) => d.toLowerCase() === nameKey))
    if (hit) return hit.code
  }
  return config.defaultBuildingCode || 'R-6'
}
