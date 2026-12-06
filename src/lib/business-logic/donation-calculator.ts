/**
 * Raazi Hospital — Dynamic Donation Impact & Zakat Business Logic Engine
 * 
 * Provides real-time calculation of tangible patient care deliverables
 * based on selected cause and arbitrary or preset PKR amounts.
 */

export interface DonationCause {
  id: string
  labelEn: string
  labelUr: string
  taglineEn: string
  taglineUr: string
  descriptionEn: string
  descriptionUr: string
  isZakatEligible: boolean
  alkhidmatFundCode: string
}

export interface DonationImpact {
  amountPkr: number
  patientsSupported: number
  deliverablesEn: string
  deliverablesUr: string
  categoryEn: string
  categoryUr: string
  isZakatEligible: boolean
}

export const DONATION_CAUSES: DonationCause[] = [
  {
    id: 'zakat',
    labelEn: 'Zakat Patient Welfare Fund',
    labelUr: 'زکوٰۃ برائے نادار مریض فنڈ',
    taglineEn: 'Zakat Compliant • Zero Admin Deduction',
    taglineUr: 'شرعی تقاضوں کے مطابق • صفر دفتری کٹوتی',
    descriptionEn: 'Direct medical relief and surgical sponsorship for verified Mustahiq patients who cannot afford life-saving treatment.',
    descriptionUr: 'مستحق اور نادار مریضوں کے مکمل علاج اور جراحی کی مفت فراہمی برائے مستحقین زکوٰۃ۔',
    isZakatEligible: true,
    alkhidmatFundCode: 'ZAKAT-MED-RWP',
  },
  {
    id: 'general',
    labelEn: 'General Hospital Operations & Subsidy',
    labelUr: 'عمومی ہسپتال فنڈ و رعایتی علاج',
    taglineEn: 'Sustaining high-quality 250-bed non-profit healthcare',
    taglineUr: '۲۵۰ بستروں کے ہسپتال میں رعایتی نگہداشت کی فراہمی',
    descriptionEn: 'Subsidizes operational costs, utilities, clean sterilisation, and affordable healthcare access for thousands of families.',
    descriptionUr: 'ہسپتال کے روزمرہ اخراجات اور ہزاروں خاندانوں کو انتہائی کم نرخوں پر علاج کی فراہمی۔',
    isZakatEligible: false,
    alkhidmatFundCode: 'GEN-HOSP-RWP',
  },
  {
    id: 'medicines',
    labelEn: 'Life-Saving Medicines & Pharmacy',
    labelUr: 'مریضوں کے لیے مفت ادویات',
    taglineEn: 'Essential pharmaceuticals for underprivileged inpatients',
    taglineUr: 'غریب اور داخل مریضوں کے لیے ضروری ادویات کی فراہمی',
    descriptionEn: 'Provides critical antibiotics, cardiac drugs, pain management, and surgical consumables to needy patients.',
    descriptionUr: 'جان بچانے والی اینٹی بائیوٹکس، دل کی دوائیں اور جراحی کا سامان نادار مریضوں کو بلا معاوضہ فراہم کرنا۔',
    isZakatEligible: true,
    alkhidmatFundCode: 'MED-PHARM-RWP',
  },
  {
    id: 'emergency',
    labelEn: '24/7 Emergency & Trauma Relief',
    labelUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما فنڈ',
    taglineEn: 'Immediate emergency care, oxygen support & stabilization',
    taglineUr: 'فوری ابتدائی طبی امداد، آکسیجن اور ہنگامی نگہداشت',
    descriptionEn: 'Funds round-the-clock emergency room preparedness, rapid trauma resuscitation, and life-saving oxygen support.',
    descriptionUr: 'چوبیس گھنٹے حادثات کے شکار افراد کی فوری جان بچانے اور آکسیجن کی مسلسل فراہمی۔',
    isZakatEligible: true,
    alkhidmatFundCode: 'EMERG-TRAUMA-RWP',
  },
  {
    id: 'pediatric',
    labelEn: "Children's Health & Incubator Fund",
    labelUr: 'بچوں کی صحت اور انکیوبیٹر فنڈ',
    taglineEn: 'Neonatal intensive care and pediatric specialist treatment',
    taglineUr: 'نوزائیدہ بچوں کے لیے انکیوبیٹر اور بچوں کی نگہداشت',
    descriptionEn: 'Sponsors incubators, phototherapy, and specialized pediatric care for premature and critically ill infants.',
    descriptionUr: 'قبل از وقت پیدا ہونے والے نوزائیدہ بچوں کے لیے انکیوبیٹرز اور خصوصی علاج کی کفالت۔',
    isZakatEligible: true,
    alkhidmatFundCode: 'PEDIATRIC-ICU-RWP',
  },
]

export const PRESET_AMOUNTS = [1000, 2500, 5000, 10000, 25000, 50000]
export const DEFAULT_DONATION_CAUSE: DonationCause = DONATION_CAUSES[0] as DonationCause

/**
 * Official Patient Welfare Fund (PWF) and Historical Subsidy Statistics (Source: Impact Report 2025)
 */
export const PWF_OFFICIAL_STATS_2025 = {
  year: 2025,
  patientsServed: 17017,
  pwfSpentPkr: 30909339,
  totalPwfAndExtensionWorkPkr: 130803588,
  cumulative20YearSubsidyPkr: '11,838.5 Million',
  cumulative20YearSubsidyFormatted: 'PKR 11.8+ Billion',
  cumulative19YearSubsidyPkr: '11,838.5 Million',
  cumulative19YearSubsidyFormatted: 'PKR 11.8+ Billion',
  safeChildBirths: 90027,
}

/**
 * Calculates tangible patient care deliverables for any given PKR donation amount.
 */
export function calculateDonationImpact(amountPkr: number, causeId: string): DonationImpact {
  const cause = DONATION_CAUSES.find((c) => c.id === causeId) ?? DEFAULT_DONATION_CAUSE
  const validAmount = Math.max(100, Math.floor(amountPkr || 0))

  let patientsSupported = 1
  let deliverablesEn = ''
  let deliverablesUr = ''
  let categoryEn = 'Primary Care'
  let categoryUr = 'بنیادی دیکھ بھال'

  if (validAmount < 2500) {
    patientsSupported = Math.max(1, Math.floor(validAmount / 800))
    deliverablesEn = `Sponsors comprehensive OPD physician consultation and essential 7-day oral medication course for ${patientsSupported} patient${patientsSupported > 1 ? 's' : ''}.`
    deliverablesUr = `${patientsSupported} نادار مریضوں کے لیے ماہر ڈاکٹر کا معائنہ اور ۷ دن کی ضروری ادویات کی فراہمی۔`
    categoryEn = 'Outpatient & Medicines'
    categoryUr = 'او پی ڈی اور ادویات'
  } else if (validAmount < 5000) {
    patientsSupported = Math.max(1, Math.floor(validAmount / 1500))
    deliverablesEn = `Covers complete diagnostic laboratory workup (CBC, Blood Sugar, LFT, RFT) and emergency intravenous fluids for ${patientsSupported} patient${patientsSupported > 1 ? 's' : ''}.`
    deliverablesUr = `${patientsSupported} مریضوں کے لیے مکمل لیب ٹیسٹ (خون، شوگر، جگر، گردے) اور ایمرجنسی ڈرپ کی فراہمی۔`
    categoryEn = 'Diagnostic Workup'
    categoryUr = 'لیب و تشخیصی تحقیقات'
  } else if (validAmount < 15000) {
    patientsSupported = Math.max(1, Math.floor(validAmount / 4000))
    deliverablesEn = `Funds specialized emergency trauma stabilization, digital X-Ray imaging, and orthopedic plaster immobilization for ${patientsSupported} patient${patientsSupported > 1 ? 's' : ''}.`
    deliverablesUr = `${patientsSupported} مریضوں کے لیے ہنگامی ٹراما امداد، ڈیجیٹل ایکس ریے اور ہڈیوں کی پلاسٹر بینڈیج کی کفالت۔`
    categoryEn = 'Trauma & Emergency Care'
    categoryUr = 'ایمرجنسی و ٹراما نگہداشت'
  } else if (validAmount < 35000) {
    patientsSupported = Math.max(1, Math.floor(validAmount / 12000))
    deliverablesEn = `Sponsors 3 full hemodialysis sessions or 4 days of specialized neonatal incubator care for critically ill infants.`
    deliverablesUr = `گردوں کے مریضوں کے لیے ۳ ڈائیلاسز سیشنز یا نوزائیدہ بچوں کے لیے ۴ دن انکیوبیٹر نگہداشت کی فراہمی۔`
    categoryEn = 'Specialized Inpatient Care'
    categoryUr = 'خصوصی داخلہ نگہداشت'
  } else if (validAmount < 80000) {
    patientsSupported = Math.max(1, Math.floor(validAmount / 30000))
    deliverablesEn = `Fully funds a safe subsidized maternal delivery package or sight-restoring phaco cataract eye surgery with premium intraocular lens.`
    deliverablesUr = `محفوظ زچگی کی مکمل نگہداشت یا جدید فیکو تکنیک سے موتیا کا آپریشن مع انٹرا اوکولر لینز۔`
    categoryEn = 'Surgical & Maternal Care'
    categoryUr = 'جراحی اور زچگی کی نگہداشت'
  } else {
    patientsSupported = Math.max(1, Math.floor(validAmount / 50000))
    deliverablesEn = `Underwrites major life-saving emergency surgery, comprehensive ICU hospitalization, and postoperative rehabilitative medications.`
    deliverablesUr = `بڑے اور پیچیدہ آپریشن، آئی سی یو میں داخلہ اور بحالی کے تمام اخراجات کی مکمل کفالت۔`
    categoryEn = 'Major ICU & Surgical Relief'
    categoryUr = 'آئی سی یو اور بڑی جراحی'
  }

  return {
    amountPkr: validAmount,
    patientsSupported,
    deliverablesEn,
    deliverablesUr,
    categoryEn,
    categoryUr,
    isZakatEligible: cause.isZakatEligible,
  }
}

/**
 * Calculates 2.5% Zakat obligation on wealth.
 */
export function calculateZakatObligation(wealthPkr: number): {
  zakatPkr: number
  nisabThresholdPkr: number
  isAboveNisab: boolean
} {
  // Approximate silver Nisab threshold in Pakistan (52.5 tolas of silver ~ 180,000 PKR as of 2025/2026)
  const nisabThresholdPkr = 180000
  const isAboveNisab = wealthPkr >= nisabThresholdPkr
  const zakatPkr = isAboveNisab ? Math.round(wealthPkr * 0.025) : 0

  return {
    zakatPkr,
    nisabThresholdPkr,
    isAboveNisab,
  }
}

/**
 * Generates an official tracked donation redirection URL to Alkhidmat Foundation.
 */
export function buildAlkhidmatDonationUrl(params: {
  amountPkr: number
  causeId: string
  locale: string
}): string {
  const cause = DONATION_CAUSES.find((c) => c.id === params.causeId) ?? DEFAULT_DONATION_CAUSE
  const baseUrl = 'https://alkhidmat.org/donations/ways-of-giving'
  
  const searchParams = new URLSearchParams({
    utm_source: 'raazi_hospital_web',
    utm_medium: 'donate_widget',
    utm_campaign: cause.alkhidmatFundCode,
    amount: params.amountPkr.toString(),
    cause: cause.id,
    hospital: 'raazi_rawalpindi',
    lang: params.locale === 'ur' ? 'ur' : 'en',
  })

  return `${baseUrl}?${searchParams.toString()}`
}
