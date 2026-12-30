/**
 * Al-Khidmat Raazi Hospital — Shared Patient Intake Schema & Validation
 * Used by Patient Booking Wizard, Reception Walk-In Form, and API validation routes.
 * Mirrors exact rules enforced server-side in public/api/proxy.php.
 */

export const PATIENT_TITLES = ['Mr.', 'Mrs.', 'Ms.', 'Master', 'Baby'] as const
export type PatientTitle = (typeof PATIENT_TITLES)[number]

export const GUARDIAN_RELATIONS = ['S/O', 'D/O', 'W/O'] as const
export type GuardianRelation = (typeof GUARDIAN_RELATIONS)[number]

export const PATIENT_GENDERS = ['Male', 'Female', 'Other'] as const
export type PatientGender = (typeof PATIENT_GENDERS)[number]

export const PATIENT_TYPES = [
  { id: 'General', labelEn: 'General', labelUr: 'جنرل', noteEn: 'Standard OPD consultation fee at counter.' },
  { id: 'Follow-Up', labelEn: 'Follow-Up', labelUr: 'فالو اپ', noteEn: 'Bring your previous prescription / test slip.' },
  { id: 'Panel / Corporate', labelEn: 'Panel / Corporate', labelUr: 'پینل / کارپوریٹ', noteEn: 'Bring your company / panel card & CNIC.' },
  { id: 'Zakat / Welfare', labelEn: 'Zakat / Welfare', labelUr: 'زکوٰۃ / ویلفیئر', noteEn: 'Subject to counter welfare verification & CNIC.' },
  { id: 'Staff', labelEn: 'Staff', labelUr: 'اسٹاف', noteEn: 'Bring your hospital employee ID card.' },
] as const
export type PatientType = (typeof PATIENT_TYPES)[number]['id']

export interface PatientIntakeFields {
  title: PatientTitle
  patientName: string
  guardianRelation: GuardianRelation
  guardianName: string
  ageMode: 'dob' | 'age'
  dob: string // YYYY-MM-DD (optional if ageMode === 'age')
  ageYears: string
  ageMonths: string
  ageDays: string
  gender: PatientGender | ''
  phone: string
  email: string
  cnic: string
  isGuardianCnic: boolean
  hasMrNumber: boolean
  mrNumber: string
  patientType: PatientType
  address: string
  requestorName: string
  consentGiven: boolean
}

export interface PatientValidationRules {
  requireCnicForAdults: boolean
  requireAddress: boolean
  requireGuardianForAdults: boolean
  showEmailField: boolean
  showMrnLookup: boolean
  showAddressField: boolean
  showRequestorField: boolean
  showPatientType: boolean
  requireConsent: boolean
}

export const DEFAULT_VALIDATION_RULES: PatientValidationRules = {
  requireCnicForAdults: true,
  requireAddress: false,
  requireGuardianForAdults: false,
  showEmailField: true,
  showMrnLookup: true,
  showAddressField: true,
  showRequestorField: true,
  showPatientType: true,
  requireConsent: true,
}

export interface AgeYmd {
  years: number
  months: number
  days: number
  display: string
  isMinor: boolean
  valid: boolean
}

/** Auto-formats Pakistani CNIC digits as XXXXX-XXXXXXX-X while typing. */
export function formatCnicInput(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 13)
  if (digits.length <= 5) return digits
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`
}

/** Validates NADRA 13-digit CNIC/B-Form format and rejects obviously fake repeated digits. */
export function validateCnic(
  raw: string,
  gender?: string
): { valid: boolean; digits: string; formatted: string; errorEn?: string; errorUr?: string; genderHintEn?: string; genderHintUr?: string } {
  const digits = String(raw || '').replace(/\D/g, '')
  const formatted = formatCnicInput(digits)
  if (digits.length !== 13) {
    return {
      valid: false,
      digits,
      formatted,
      errorEn: 'Enter a valid 13-digit CNIC / B-Form (XXXXX-XXXXXXX-X).',
      errorUr: 'درست ۱۳ ہندسوں کا شناختی کارڈ یا ب فارم نمبر درج کریں۔',
    }
  }
  const firstDigit = digits[0]!
  if (!['1', '2', '3', '4', '5', '6', '7'].includes(firstDigit)) {
    return {
      valid: false,
      digits,
      formatted,
      errorEn: 'Invalid NADRA region code (first digit must be 1–7).',
      errorUr: 'شناختی کارڈ کا پہلا ہندسہ درست نہیں (۱ تا ۷ ہونا چاہیے)۔',
    }
  }
  if (/^(\d)\1{12}$/.test(digits)) {
    return {
      valid: false,
      digits,
      formatted,
      errorEn: 'CNIC cannot contain all identical digits.',
      errorUr: 'شناختی کارڈ نمبر تمام ایک جیسے ہندسوں پر مشتمل نہیں ہو سکتا۔',
    }
  }
  // Check trailing 7+ identical digits inside the middle block
  if (/(\d)\1{6,}/.test(digits)) {
    return {
      valid: false,
      digits,
      formatted,
      errorEn: 'Please verify your CNIC — repeated digit sequence looks invalid.',
      errorUr: 'براہ کرم اپنا شناختی کارڈ نمبر دوبارہ چیک کریں۔',
    }
  }

  let genderHintEn: string | undefined
  let genderHintUr: string | undefined
  const lastDigit = parseInt(digits[12]!, 10)
  if (gender === 'Male' && lastDigit % 2 === 0) {
    genderHintEn = 'Note: On standard NADRA CNICs, Male cards end in an odd digit. Please double-check.'
    genderHintUr = 'نوٹ: عام طور پر مردوں کا شناختی کارڈ طاق ہندسے پر ختم ہوتا ہے۔'
  } else if (gender === 'Female' && lastDigit % 2 === 1) {
    genderHintEn = 'Note: On standard NADRA CNICs, Female cards end in an even digit. Please double-check.'
    genderHintUr = 'نوٹ: عام طور پر خواتین کا شناختی کارڈ جفت ہندسے پر ختم ہوتا ہے۔'
  }

  return { valid: true, digits, formatted, genderHintEn, genderHintUr }
}

/** Auto-formats Pakistani mobile numbers cleanly (03XX-XXXXXXX) without breaking +92 paste. */
export function formatPakMobileInput(raw: string): string {
  const s = String(raw || '').trim()
  if (s.startsWith('+')) {
    const plusDigits = '+' + s.slice(1).replace(/\D/g, '').slice(0, 14)
    return plusDigits
  }
  const digits = s.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 4) return digits
  return `${digits.slice(0, 4)}-${digits.slice(4)}`
}

/** Validates & normalizes Pakistani mobile number to E.164 (+923XXXXXXXXX). */
export function validatePakMobile(raw: string): {
  valid: boolean
  e164: string
  errorEn?: string
  errorUr?: string
} {
  let cleaned = String(raw || '').trim().replace(/[^\d+]/g, '')
  if (cleaned.startsWith('0092')) cleaned = '+92' + cleaned.slice(4)
  else if (cleaned.startsWith('92') && !cleaned.startsWith('+92')) cleaned = '+' + cleaned
  else if (cleaned.startsWith('03')) cleaned = '+92' + cleaned.slice(1)
  else if (cleaned.startsWith('3') && cleaned.length === 10) cleaned = '+92' + cleaned

  if (!/^\+923\d{9}$/.test(cleaned)) {
    return {
      valid: false,
      e164: '',
      errorEn: 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).',
      errorUr: 'درست پاکستانی موبائل نمبر درج کریں (مثال: 0300-1234567)۔',
    }
  }
  const subscriber = cleaned.slice(3) // 3XXXXXXXXX
  if (/^3(\d)\1{8}$/.test(subscriber) || /^3\d(\d)\1{7}$/.test(subscriber)) {
    return {
      valid: false,
      e164: '',
      errorEn: 'Please enter a real active mobile number (repeated digits rejected).',
      errorUr: 'براہ کرم اپنا درست فعال موبائل نمبر درج کریں۔',
    }
  }
  // Reject invalid PK mobile network prefixes (030x..034x, 0355, 036x..037x) — allow 0300-0359, 0360-0379
  const prefix = subscriber.slice(0, 2)
  const pNum = parseInt(prefix, 10)
  if (pNum < 30 || pNum > 37) {
    return {
      valid: false,
      e164: '',
      errorEn: 'Invalid Pakistani mobile operator prefix (must start with 030–037).',
      errorUr: 'موبائل نمبر کا کوڈ درست نہیں ہے (030 تا 037 سے شروع ہونا چاہیے)۔',
    }
  }
  return { valid: true, e164: cleaned }
}

/** Validates optional returning patient MR # (e.g. AKRH-123456-26 or 4..24 alphanumeric/hyphen chars). */
export function validateMrNumber(raw: string): { valid: boolean; normalized: string; errorEn?: string; errorUr?: string } {
  const norm = String(raw || '').trim().toUpperCase().replace(/\s+/g, '')
  if (!norm) return { valid: true, normalized: '' }
  if (!/^[A-Z0-9-]{4,24}$/.test(norm) || !/\d/.test(norm)) {
    return {
      valid: false,
      normalized: norm,
      errorEn: 'Enter a valid MR # (e.g. AKRH-000000-26) or select "No".',
      errorUr: 'درست ایم آر نمبر درج کریں یا "نہیں" منتخب کریں۔',
    }
  }
  return { valid: true, normalized: norm }
}

/** Computes exact Y / M / D age from either DOB (YYYY-MM-DD) or explicit Y/M/D numbers. */
export function computeAgeYmd(input: {
  ageMode: 'dob' | 'age'
  dob?: string
  ageYears?: string | number
  ageMonths?: string | number
  ageDays?: string | number
}): AgeYmd {
  if (input.ageMode === 'dob') {
    const dStr = String(input.dob || '').trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
      return { years: 0, months: 0, days: 0, display: '', isMinor: false, valid: false }
    }
    const [y, m, d] = dStr.split('-').map(Number)
    const dobDate = new Date(y!, m! - 1, d!)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (isNaN(dobDate.getTime()) || dobDate > today || dobDate.getFullYear() < today.getFullYear() - 125) {
      return { years: 0, months: 0, days: 0, display: '', isMinor: false, valid: false }
    }
    let years = today.getFullYear() - dobDate.getFullYear()
    let months = today.getMonth() - dobDate.getMonth()
    let days = today.getDate() - dobDate.getDate()
    if (days < 0) {
      months -= 1
      const prevMonthLastDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate()
      days += prevMonthLastDay
    }
    if (months < 0) {
      years -= 1
      months += 12
    }
    if (years < 0 || years > 125) {
      return { years: 0, months: 0, days: 0, display: '', isMinor: false, valid: false }
    }
    return {
      years,
      months,
      days,
      display: `${years} Y ${months} M ${days} D`,
      isMinor: years < 18,
      valid: true,
    }
  }

  const yRaw = String(input.ageYears ?? '').trim()
  const mRaw = String(input.ageMonths ?? '').trim()
  const dRaw = String(input.ageDays ?? '').trim()
  if (yRaw === '' && mRaw === '' && dRaw === '') {
    return { years: 0, months: 0, days: 0, display: '', isMinor: false, valid: false }
  }
  const years = yRaw === '' ? 0 : Number(yRaw)
  const months = mRaw === '' ? 0 : Number(mRaw)
  const days = dRaw === '' ? 0 : Number(dRaw)
  if (
    !Number.isInteger(years) ||
    !Number.isInteger(months) ||
    !Number.isInteger(days) ||
    years < 0 ||
    years > 125 ||
    months < 0 ||
    months > 11 ||
    days < 0 ||
    days > 31 ||
    (years === 0 && months === 0 && days === 0)
  ) {
    return { years: 0, months: 0, days: 0, display: '', isMinor: false, valid: false }
  }
  return {
    years,
    months,
    days,
    display: `${years} Y ${months} M ${days} D`,
    isMinor: years < 18,
    valid: true,
  }
}

export function isValidPersonName(raw: string): boolean {
  const s = String(raw || '').trim()
  if (s.length < 2 || s.length > 80) return false
  // Allow English letters, Arabic/Urdu script, spaces, dots, hyphens, apostrophes
  if (!/^[A-Za-z\u0600-\u06FF\s.'-]+$/.test(s)) return false
  // Must contain at least 2 letter characters
  const letters = s.match(/[A-Za-z\u0600-\u06FF]/g) || []
  if (letters.length < 2) return false
  // Reject 5+ identical consecutive letters
  if (/([A-Za-z])\1{4,}/i.test(s)) return false
  return true
}

export function formatPatientFullName(title: string, name: string): string {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ')
  if (!cleanName) return ''
  const cleanTitle = String(title || '').trim()
  if (!cleanTitle) return cleanName
  if (cleanName.toLowerCase().startsWith(cleanTitle.toLowerCase())) return cleanName
  return `${cleanTitle} ${cleanName}`
}

export interface ValidationResult {
  valid: boolean
  errors: Record<string, { en: string; ur: string }>
  warnings: Record<string, { en: string; ur: string }>
  age: AgeYmd
  normalizedPhone: string
  formattedCnic: string
  firstErrorFieldId: string | null
}

export function validatePatientIntake(
  form: PatientIntakeFields,
  rules: PatientValidationRules = DEFAULT_VALIDATION_RULES
): ValidationResult {
  const errors: Record<string, { en: string; ur: string }> = {}
  const warnings: Record<string, { en: string; ur: string }> = {}

  if (!isValidPersonName(form.patientName)) {
    errors.patientName = {
      en: 'Enter patient full name (letters only, at least 2 characters).',
      ur: 'مریض کا مکمل درست نام درج کریں (کم از کم ۲ حروف)۔',
    }
  }

  const age = computeAgeYmd({
    ageMode: form.ageMode,
    dob: form.dob,
    ageYears: form.ageYears,
    ageMonths: form.ageMonths,
    ageDays: form.ageDays,
  })
  if (!age.valid) {
    errors.age = {
      en:
        form.ageMode === 'dob'
          ? 'Enter a valid Date of Birth (cannot be in the future or over 125 years).'
          : 'Enter valid Age (Years 0–125, Months 0–11, Days 0–31).',
      ur:
        form.ageMode === 'dob'
          ? 'درست تاریخِ پیدائش درج کریں۔'
          : 'درست عمر درج کریں (سال ۰–۱۲۵، ماہ ۰–۱۱، دن ۰–۳۱)۔',
    }
  }

  if (!form.gender) {
    errors.gender = {
      en: 'Select patient gender.',
      ur: 'مریض کی جنس منتخب کریں۔',
    }
  }

  const mobileCheck = validatePakMobile(form.phone)
  if (!mobileCheck.valid) {
    errors.phone = {
      en: mobileCheck.errorEn || 'Enter a valid Pakistani mobile number.',
      ur: mobileCheck.errorUr || 'درست موبائل نمبر درج کریں۔',
    }
  }

  if (age.valid && age.isMinor) {
    if (!isValidPersonName(form.guardianName)) {
      errors.guardianName = {
        en: 'Father / Guardian name is required for patients under 18.',
        ur: '۱۸ سال سے کم عمر مریض کے لیے والد/سرپرست کا نام لازمی ہے۔',
      }
    }
  } else if (rules.requireGuardianForAdults && !isValidPersonName(form.guardianName)) {
    errors.guardianName = {
      en: 'Father / Husband / Guardian name is required.',
      ur: 'والد / شوہر / سرپرست کا نام لازمی ہے۔',
    }
  } else if (form.guardianName.trim() !== '' && !isValidPersonName(form.guardianName)) {
    errors.guardianName = {
      en: 'Guardian name must contain letters only.',
      ur: 'والد / سرپرست کے نام میں صرف حروف درج کریں۔',
    }
  }

  const cnicTrim = String(form.cnic || '').trim()
  const cnicRequired = age.valid && age.isMinor ? rules.requireCnicForAdults : rules.requireCnicForAdults
  let formattedCnic = formatCnicInput(cnicTrim)
  if (cnicTrim !== '') {
    const cnicCheck = validateCnic(cnicTrim, form.isGuardianCnic ? undefined : form.gender)
    formattedCnic = cnicCheck.formatted
    if (!cnicCheck.valid) {
      errors.cnic = {
        en: cnicCheck.errorEn || 'Invalid CNIC / B-Form number.',
        ur: cnicCheck.errorUr || 'درست شناختی کارڈ / ب فارم نمبر درج کریں۔',
      }
    } else if (cnicCheck.genderHintEn) {
      warnings.cnic = { en: cnicCheck.genderHintEn, ur: cnicCheck.genderHintUr || cnicCheck.genderHintEn }
    }
  } else if (cnicRequired) {
    errors.cnic = {
      en:
        age.valid && age.isMinor
          ? 'Enter patient B-Form or Parent/Guardian CNIC (XXXXX-XXXXXXX-X).'
          : 'CNIC is required (XXXXX-XXXXXXX-X).',
      ur:
        age.valid && age.isMinor
          ? 'ب فارم یا والد/سرپرست کا شناختی کارڈ نمبر لازمی ہے۔'
          : 'شناختی کارڈ نمبر درج کرنا لازمی ہے۔',
    }
  }

  if (rules.showMrnLookup && form.hasMrNumber) {
    if (!form.mrNumber.trim()) {
      errors.mrNumber = {
        en: 'Enter your MR # or toggle "Have an MR#?" to No.',
        ur: 'اپنا ایم آر نمبر درج کریں یا "نہیں" منتخب کریں۔',
      }
    } else {
      const mrCheck = validateMrNumber(form.mrNumber)
      if (!mrCheck.valid) {
        errors.mrNumber = {
          en: mrCheck.errorEn || 'Invalid MR #.',
          ur: mrCheck.errorUr || 'غلط ایم آر نمبر۔',
        }
      }
    }
  }

  if (rules.showEmailField && form.email.trim() !== '') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errors.email = {
        en: 'Enter a valid email address or leave blank.',
        ur: 'درست ای میل ایڈریس درج کریں یا خالی چھوڑ دیں۔',
      }
    }
  }

  if (rules.showAddressField) {
    const addr = form.address.trim()
    if (rules.requireAddress && addr.length < 5) {
      errors.address = {
        en: 'Enter complete residential address (at least 5 characters).',
        ur: 'مکمل رہائشی پتہ درج کریں (کم از کم ۵ حروف)۔',
      }
    } else if (addr !== '' && (addr.length < 4 || !/[A-Za-z\u0600-\u06FF0-9]/.test(addr))) {
      errors.address = {
        en: 'Enter a meaningful address or leave blank.',
        ur: 'درست پتہ درج کریں یا خالی چھوڑ دیں۔',
      }
    }
  }

  if (rules.showRequestorField && form.requestorName.trim() !== '' && !isValidPersonName(form.requestorName)) {
    errors.requestorName = {
      en: 'Booked-by name must contain letters only.',
      ur: 'بک کرنے والے کا درست نام درج کریں۔',
    }
  }

  if (rules.requireConsent && !form.consentGiven) {
    errors.consentGiven = {
      en: 'Please confirm accuracy and consent to proceed.',
      ur: 'آگے بڑھنے کے لیے معلومات کی درستگی کی تصدیق کریں۔',
    }
  }

  const fieldOrder: Array<[string, string]> = [
    ['patientName', 'patient-name-input'],
    ['guardianName', 'guardian-name-input'],
    ['age', 'patient-age-input'],
    ['gender', 'patient-gender-input'],
    ['phone', 'patient-phone-input'],
    ['cnic', 'patient-cnic-input'],
    ['mrNumber', 'patient-mrn-input'],
    ['email', 'patient-email-input'],
    ['address', 'patient-address-input'],
    ['requestorName', 'patient-requestor-input'],
    ['consentGiven', 'patient-consent-input'],
  ]

  let firstErrorFieldId: string | null = null
  for (const [key, domId] of fieldOrder) {
    if (errors[key]) {
      firstErrorFieldId = domId
      break
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
    age,
    normalizedPhone: mobileCheck.e164,
    formattedCnic,
    firstErrorFieldId,
  }
}
