/**
 * AL-KHIDMAT RAAZI HOSPITAL RAWALPINDI
 * UNIFIED SEARCH & DISCOVERY ENGINE (HIGH-RELEVANCE MULTI-SOURCE INDEX)
 *
 * Sourced 1:1 from verified hospital platforms:
 * - Master Doctors (153 consultants)
 * - Campus Blocks (R-1 to R-10)
 * - Clinical Departments & Services
 * - Platform Navigation Pages
 */

import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import {
  matchesDoctorSearch,
  getDoctorSearchRelevanceTier,
  getDoctorNameMatchPosition,
  tokenizeDoctorSearchQuery,
} from '@/lib/data/doctor-card-map'
import { getDoctorDistinctionScore } from '@/lib/data/specialty-filter'
import { CAMPUS_BLOCKS, type CampusBlock } from '@/lib/data/locations'
import { DEPARTMENTS_DATA, type Department } from '@/lib/data/departments'
import { SERVICES_DATA, type ClinicalService } from '@/lib/data/services'

export type SearchItemType =
  | 'page'
  | 'location'
  | 'doctor'
  | 'specialty'
  | 'service'
  | 'diagnostic'
  | 'emergency'

export interface SearchResultItem {
  id: string
  titleEn: string
  titleUr: string
  subtitleEn: string
  subtitleUr: string
  type: SearchItemType
  url: string
  tags: string[]
  badgeEn?: string
  badgeUr?: string
  isExternal?: boolean
  score?: number
}

// ── 1. PLATFORM PAGES CATALOG ────────────────────────────────────────────────
const PLATFORM_PAGES: SearchResultItem[] = [
  {
    id: 'page-locations',
    titleEn: 'Campus & Locations Directory (All 10 Blocks R-1 to R-10)',
    titleUr: 'کیمپس اور مقامات کی مکمل ڈائریکٹری (تمام ۱۰ بلاکس)',
    subtitleEn: 'Chandni Chowk Rawalpindi · Google Maps GPS Directions · Campus Blocks R-1 to R-10',
    subtitleUr: 'چاندنی چوک راولپنڈی · گوگل میپس نیویگیشن، بلاکس رہنمائی اور نقشہ جات',
    type: 'location',
    url: '/locations',
    badgeEn: 'Campus Directory',
    badgeUr: 'کیمپس ڈائریکٹری',
    tags: [
      'location', 'locations', 'map', 'maps', 'campus', 'address', 'directions', 'where',
      'blocks', 'find', 'building', 'buildings', 'block', 'r1', 'r2', 'r3', 'r4', 'r5',
      'r6', 'r7', 'r8', 'r9', 'r10', 'chandni chowk', 'satellite town', 'rawalpindi', 'route',
      'مقام', 'مقامات', 'نقشہ', 'کیمپس', 'راستہ', 'پتہ', 'بلاک', 'چاندنی چوک', 'سیٹلائٹ ٹاؤن'
    ],
  },
  {
    id: 'page-portal',
    titleEn: 'Patient Portal & Online Lab Reports',
    titleUr: 'آن لائن پیشنٹ پورٹل و لیب ٹیسٹ رپورٹس',
    subtitleEn: 'Download verified pathology reports online using your MR Number & invoice token',
    subtitleUr: 'ایم آر نمبر یا ٹوکن درج کر کے تصدیق شدہ تشخیصی ٹیسٹ رپورٹ ڈاؤن لوڈ کریں',
    type: 'page',
    url: '/portal',
    badgeEn: 'Online Portal',
    badgeUr: 'آن لائن پورٹل',
    tags: [
      'portal', 'lab', 'report', 'reports', 'online reports', 'test results', 'blood test',
      'download', 'token', 'mr number', 'pathology', 'cbc', 'xray', 'ultrasound', 'results',
      'پورٹل', 'رپورٹ', 'لیب', 'ٹیسٹ', 'خون کا ٹیسٹ', 'نتائج'
    ],
  },
  {
    id: 'page-doctors',
    titleEn: 'Find Doctors & Medical Specialists Directory',
    titleUr: 'ڈاکٹرز اور ماہر معالجین کی ڈائریکٹری',
    subtitleEn: 'Verified Consultants & Specialists · OPD Clinic Schedules & Rooms',
    subtitleUr: 'تصدیق شدہ کنسلٹنٹس و ماہر معالجین اور او پی ڈی کلینکس کے اوقات',
    type: 'page',
    url: '/doctors',
    badgeEn: 'Consultants',
    badgeUr: 'کنسلٹنٹس',
    tags: [
      'doctor', 'doctors', 'consultant', 'consultants', 'specialist', 'specialists', 'physician',
      'surgeon', 'opd', 'appointment', 'roster', 'timings', 'qualifications', 'fcps', 'mbbs',
      'ڈاکٹر', 'معالج', 'کنسلٹنٹ', 'طبیب', 'ماہر امراض', 'او پی ڈی'
    ],
  },
  {
    id: 'page-services',
    titleEn: 'Clinical Services & Diagnostic Facilities',
    titleUr: 'طبی سہولیات و تشخیصی شعبہ جات',
    subtitleEn: '24/7 Emergency, Inpatient Wards, Automated Pathology, ICU, NICU & Modern OTs',
    subtitleUr: 'چوبیس گھنٹے ایمرجنسی، داخل مریض وارڈز، خودکار لیبارٹری، آئی سی یو اور آپریشن تھیٹرز',
    type: 'service',
    url: '/services',
    badgeEn: 'Hospital Services',
    badgeUr: 'ہسپتال سہولیات',
    tags: [
      'services', 'facilities', 'treatment', 'inpatient', 'wards', 'icu', 'ot', 'clinical',
      'surgery', 'care', 'nursing', 'pharmacy', 'ambulance', 'resuscitation',
      'سہولیات', 'علاج', 'خدمات', 'وارڈز', 'آئی سی یو', 'تھیٹر'
    ],
  },
  {
    id: 'page-departments',
    titleEn: 'Specialties & Clinical Departments',
    titleUr: 'طبی شعبہ جات و مراکز',
    subtitleEn: 'Cardiology, Paediatrics, Gynae/Obs, Orthopaedics, General Surgery, Eye, Dental',
    subtitleUr: 'امراض قلب، اطفال، خواتین و زچگی، ہڈی جوڑ، جنرل سرجری، آنکھ اور دانت',
    type: 'specialty',
    url: '/departments',
    badgeEn: 'Specialties',
    badgeUr: 'شعبہ جات',
    tags: [
      'departments', 'specialties', 'clinics', 'medicine', 'surgery', 'pediatrics', 'gynae',
      'ortho', 'cardio', 'urology', 'eye', 'dental', 'derma', 'ent',
      'شعبہ جات', 'اسپیشلٹی', 'کلینک', 'امراض'
    ],
  },
  {
    id: 'page-emergency',
    titleEn: '24/7 Emergency & Acute Trauma Center',
    titleUr: 'چوبیس گھنٹے ایمرجنسی و ایکیوٹ ٹراما',
    subtitleEn: 'Immediate resuscitation, acute trauma team, 24/7 ICU ambulance: (051) 111-122-333',
    subtitleUr: 'فوری لائف سپورٹ، ایمرجنسی بیڈز، ایمبولینس اور ہنگامی سروس: ۰۵۱ ۱۱۱ ۱۲۲ ۳۳۳',
    type: 'emergency',
    url: '/emergency',
    badgeEn: '24/7 Active',
    badgeUr: '۲۴/۷ فعال',
    tags: [
      'emergency', 'trauma', 'ambulance', 'accident', 'urgent', 'hotline', 'resuscitation',
      'immediate', 'bleeding', 'chest pain', 'heart attack', 'burns', 'acute',
      'ایمرجنسی', 'حادثہ', 'ایمبولینس', 'ہنگامی', 'خون', 'دل کا دورہ'
    ],
  },
  {
    id: 'page-management',
    titleEn: 'Our Management & Hospital Leadership',
    titleUr: 'ہماری انتظامیہ اور ہسپتال کی قیادت',
    subtitleEn: 'Chairman Abu Umair Zahid, M.S. Usman Zafar & Management Committee',
    subtitleUr: 'چیئرمین ابو عمیر زاہد، ایم ایس عثمان ظفر اور اراکینِ انتظامیہ',
    type: 'page',
    url: '/management',
    badgeEn: 'Leadership',
    badgeUr: 'انتظامیہ',
    tags: [
      'management', 'leadership', 'chairman', 'zahid', 'abu umair zahid', 'medical superintendent', 'ms', 'director',
      'usman zafar', 'arshad farooq', 'zia ullah chohan', 'governance',
      'انتظامیہ', 'قیادت', 'چیئرمین', 'زاہد', 'میڈیکل سپرنٹنڈنٹ', 'اراکین انتظامیہ'
    ],
  },
  {
    id: 'page-donate',
    titleEn: 'Welfare & Zakat Donations',
    titleUr: 'عطیات، صدقات و زکوٰۃ پورٹل',
    subtitleEn: 'Support needy patients, hospital development, and medical equipment',
    subtitleUr: 'مستحق و نادار مریضوں کے لیے ۱۰۰٪ شرعی طبی ریلیف، ہسپتال ترقی اور طبی آلات',
    type: 'page',
    url: '/donate',
    badgeEn: 'Zakat & Welfare',
    badgeUr: 'زکوٰۃ و ریلیف',
    tags: [
      'donate', 'donation', 'zakat', 'sadaqah', 'welfare', 'bank', 'meezan', 'help',
      'subsidy', 'relief', 'poor', 'needy', 'account', 'charity', 'pwf',
      'زکوٰۃ', 'صدقہ', 'عطیہ', 'امداد', 'بینک', 'میزان', 'فلاحی'
    ],
  },
  {
    id: 'page-appointments',
    titleEn: 'OPD Consultation Timings & Appointments',
    titleUr: 'او پی ڈی اوقات و اپوائنٹمنٹ رہنمائی',
    subtitleEn: 'Consultant clinic timings: Mon–Sat 8:00 AM – 10:00 PM · UAN: (051) 111-122-333',
    subtitleUr: 'کنسلٹنٹ کلینکس کے اوقات: پیر تا ہفتہ صبح ۸ تا رات ۱۰ بجے · ہیلپ لائن رہنمائی',
    type: 'page',
    url: '/appointments',
    badgeEn: 'OPD Hours',
    badgeUr: 'او پی ڈی اوقات',
    tags: [
      'appointment', 'booking', 'opd', 'timings', 'hours', 'schedule', 'visit',
      'token', 'consultation', 'doctor timing', 'desk',
      'اپوائنٹمنٹ', 'بکنگ', 'اوقات', 'معائنہ', 'ڈاکٹر ٹائمنگ'
    ],
  },
  {
    id: 'page-contact',
    titleEn: 'Contact Us & Official Helpline Directory',
    titleUr: 'رابطہ کریں اور ہسپتال ہیلپ لائن',
    subtitleEn: 'UAN: (051) 111-122-333 · WhatsApp: 0300-5551943 · Chandni Chowk Rawalpindi',
    subtitleUr: 'یو اے این: ۰۵۱ ۱۱۱ ۱۲۲ ۳۳۳ · واٹس ایپ: ۰۳۰۰ ۵۵۵۱۹۴۳ · چاندنی چوک راولپنڈی',
    type: 'page',
    url: '/contact',
    badgeEn: 'Helpline',
    badgeUr: 'ہیلپ لائن',
    tags: [
      'contact', 'phone', 'helpline', 'uan', 'whatsapp', 'call', 'number', 'address',
      'telephone', 'mobile', 'email', 'inquiry',
      'رابطہ', 'فون', 'ہیلپ لائن', 'نمبر', 'پتہ', 'واٹس ایپ'
    ],
  },
  {
    id: 'page-guide',
    titleEn: 'Patient & Attendant Guide (Visiting & Fees)',
    titleUr: 'مریض و تیماردار رہنمائی گائیڈ (فیس و اوقات)',
    subtitleEn: 'Non-profit consultation fees, hospital admission workflow & ward visiting hours',
    subtitleUr: 'او پی ڈی فیس، ہسپتال میں داخلے کا طریقہ کار اور تیمارداری کے اوقات',
    type: 'page',
    url: '/patient-guide',
    badgeEn: 'Patient Guide',
    badgeUr: 'مریض رہنمائی',
    tags: [
      'patient guide', 'guide', 'fees', 'cost', 'visiting hours', 'procedure',
      'admission', 'discharge', 'visitors', 'charges', 'rules',
      'رہنمائی', 'فیس', 'اوقات', 'تیمارداری', 'داخلہ'
    ],
  },
  {
    id: 'page-about',
    titleEn: 'About Al-Khidmat Raazi Hospital',
    titleUr: 'الخدمت رازی ہسپتال کا تعارف و تاریخ',
    subtitleEn: '250-Bed Non-Profit Tertiary Care Hospital · Mission, History & Foundation Leadership',
    subtitleUr: '۲۵۰ بستروں پر مشتمل فلاحی تدریسی و تشخیصی ہسپتال کا قیام و تاریخ',
    type: 'page',
    url: '/about',
    badgeEn: 'About Us',
    badgeUr: 'ہمارا تعارف',
    tags: [
      'about', 'history', 'mission', 'board', 'alkhidmat foundation', 'leadership',
      'overview', 'trust', 'governance', '250 bed',
      'تعارف', 'تاریخ', 'الخدمت', 'ہسپتال', 'مشن'
    ],
  },
  {
    id: 'page-gallery',
    titleEn: 'Clinical Facilities & Photo Gallery',
    titleUr: 'طبی سہولیات و تصویری گیلری',
    subtitleEn: 'Original photographs of modular OTs, NICU incubators, and campus buildings',
    subtitleUr: 'آپریشن تھیٹرز، نرسری انکیوبیٹرز اور کیمپس عمارات کی تصاویر',
    type: 'page',
    url: '/gallery',
    badgeEn: 'Gallery',
    badgeUr: 'گیلری',
    tags: [
      'gallery', 'photos', 'pictures', 'facilities', 'images', 'blocks', 'ot',
      'nicu', 'incubator', 'rooms', 'hospital photos',
      'گیلری', 'تصاویر', 'فوٹو'
    ],
  },
  {
    id: 'page-impact',
    titleEn: 'Annual Impact & Subsidy Report 2025',
    titleUr: 'سالانہ کارکردگی و امپیکٹ رپورٹ',
    subtitleEn: 'PKR 11.8B+ cumulative healthcare subsidy, 90,027 safe births delivered',
    subtitleUr: '۱۱.۸ ارب روپے سے زائد کا مفت و رعایتی علاج اور ۹۰ ہزار سے زائد محفوظ ولادتیں',
    type: 'page',
    url: '/impact',
    badgeEn: 'Impact 2025',
    badgeUr: 'امپیکٹ رپورٹ',
    tags: [
      'impact', 'report', 'statistics', 'welfare', 'audit', 'births', 'surgeries',
      'subsidy', 'numbers', 'annual report',
      'امپیکٹ', 'رپورٹ', 'اعداد و شمار', 'کارکردگی'
    ],
  },
  {
    id: 'page-licenses',
    titleEn: 'PHC Licenses & Regulatory Accreditations',
    titleUr: 'پنجاب ہیلتھ کیئر کمیشن باضابطہ لائسنسز',
    subtitleEn: 'PHC Licensed Regular Category-I License 2025 · ISO 9001:2015 Aligned Quality',
    subtitleUr: 'پی ایچ سی کیٹیگری ۱ باضابطہ لائسنس اور قانونی سرٹیفیکیشن',
    type: 'page',
    url: '/licenses',
    badgeEn: 'PHC Category-I',
    badgeUr: 'پی ایچ سی لائسنس',
    tags: [
      'license', 'licenses', 'phc', 'accreditation', 'iso', 'regulation', 'quality',
      'compliance', 'punjab healthcare commission',
      'لائسنس', 'قانونی', 'سرٹیفکیٹ'
    ],
  },
  {
    id: 'page-complaints',
    titleEn: 'Patient Complaints & Grievance Redressal',
    titleUr: 'مریضوں کی شکایات و تجاویز کا پورٹل',
    subtitleEn: 'Direct feedback form, patient satisfaction desk, and prompt administrative redressal',
    subtitleUr: 'براہ راست شکایات کا فوری ازالہ، تجاویز اور مریضوں کی رائے',
    type: 'page',
    url: '/complaints',
    badgeEn: 'Complaints',
    badgeUr: 'شکایات',
    tags: [
      'complaints', 'feedback', 'grievance', 'support', 'help', 'dispute', 'care',
      'issue', 'problem',
      'شکایت', 'رائے', 'مسئلہ', 'تجاویز'
    ],
  },
]

// ── 2. CAMPUS BLOCKS CATALOG ─────────────────────────────────────────────────
const CAMPUS_BLOCK_ITEMS: SearchResultItem[] = CAMPUS_BLOCKS.map((b) => ({
  id: `loc-${b.code.toLowerCase()}`,
  titleEn: b.nameEn.startsWith(b.code) ? b.nameEn : `${b.code} — ${b.nameEn}`,
  titleUr: b.nameUr.includes(b.code) ? b.nameUr : `${b.code} — ${b.nameUr}`,
  subtitleEn: `${b.categoryEn} · ${b.addressEn} · UAN: ${b.phone}`,
  subtitleUr: `${b.categoryUr} · ${b.addressUr} · رابطہ: ${b.phone}`,
  type: 'location',
  url: `/locations#${b.code.toLowerCase()}`,
  badgeEn: `${b.code} · Location`,
  badgeUr: `${b.code} · کیمپس`,
  tags: [
    'location', 'locations', 'map', 'maps', 'block', 'blocks', 'campus', 'building',
    b.code.toLowerCase(),
    b.nameEn.toLowerCase(),
    b.categoryEn.toLowerCase(),
    b.addressEn.toLowerCase(),
    'chandni chowk', 'satellite town', 'rawalpindi', 'directions', 'gps', 'where',
    'مقام', 'مقامات', 'بلاک', 'نقشہ', 'کیمپس', 'راستہ', 'پتہ'
  ],
}))

// ── 3. CLINICAL DEPARTMENTS CATALOG ──────────────────────────────────────────
const DEPARTMENT_ITEMS: SearchResultItem[] = DEPARTMENTS_DATA.map((dept) => ({
  id: `dept-${dept.slug}`,
  titleEn: dept.nameEn,
  titleUr: dept.nameUr,
  subtitleEn: `${dept.subEn} · ${dept.locationEn} · ${dept.timingEn}`,
  subtitleUr: `${dept.subUr} · ${dept.locationUr} · ${dept.timingUr}`,
  type: 'specialty',
  url: `/departments/${dept.slug}`,
  badgeEn: 'Specialty',
  badgeUr: 'شعبہ',
  tags: [
    'department', 'specialty', 'clinic', 'doctor',
    dept.nameEn.toLowerCase(),
    dept.subEn.toLowerCase(),
    dept.nameUr,
    dept.subUr,
    ...dept.clinicalServicesEn.map((s) => s.toLowerCase()),
    'شعبہ', 'علاج', 'اسپیشلٹی'
  ],
}))

// ── 4. CLINICAL SERVICES CATALOG ─────────────────────────────────────────────
const SERVICE_ITEMS: SearchResultItem[] = SERVICES_DATA.map((srv) => ({
  id: `srv-${srv.slug}`,
  titleEn: srv.nameEn,
  titleUr: srv.nameUr,
  subtitleEn: `${srv.categoryEn} · ${srv.timingEn} · ${srv.locationEn}`,
  subtitleUr: `${srv.categoryUr} · ${srv.timingUr} · ${srv.locationUr}`,
  type: srv.slug.includes('diagnostic') ? 'diagnostic' : 'service',
  url: `/services/${srv.slug}`,
  badgeEn: srv.categoryEn,
  badgeUr: srv.categoryUr,
  tags: [
    'service', 'facility', 'test',
    srv.nameEn.toLowerCase(),
    srv.categoryEn.toLowerCase(),
    srv.nameUr,
    srv.categoryUr,
    ...(srv.highlightsEn || []).map((f) => f.toLowerCase()),
    'سہولت', 'ٹیسٹ', 'لیب'
  ],
}))

export const DOCTOR_MAP = new Map<string, Doctor>(DOCTORS_DATA.map((d) => [d.id, d]))

export function buildDoctorSearchItem(doc: Doctor): SearchResultItem {
  const cleanNameNorm = (doc.cleanName || '').toLowerCase()
  const isDuplicateName = cleanNameNorm === 'abdul manan' || cleanNameNorm === 'qurat ul ain'
  const rawTitle = doc.displayName || doc.nameEn || doc.name || 'Doctor'
  let titleEn = isDuplicateName ? `${rawTitle} (${doc.displaySpecialty || doc.specialty || 'Consultant'})` : rawTitle
  titleEn = titleEn.replace(/^MS\s+/i, 'Ms ')
  const rawTitleUr = doc.displayNameUr || doc.nameUr || titleEn
  const titleUr = isDuplicateName ? `${rawTitleUr} (${doc.displaySpecialtyUr || doc.specialtyUr || ''})` : rawTitleUr

  const badgeEn = doc.isMedicalSuperintendent
    ? 'Medical Superintendent'
    : doc.isHOD
      ? 'HOD'
      : (doc.isFertilitySpecialist || (doc.displaySpecialtyEn && doc.displaySpecialtyEn.toLowerCase().includes('specialist')))
        ? 'Specialist'
        : doc.blockCode
          ? `Block ${doc.blockCode}`
          : 'Consultant'

  const badgeUr = doc.isMedicalSuperintendent
    ? 'میڈیکل سپرنٹنڈنٹ'
    : doc.isHOD
      ? 'سربراہ شعبہ'
      : (doc.isFertilitySpecialist || (doc.displaySpecialtyEn && doc.displaySpecialtyEn.toLowerCase().includes('specialist')))
        ? 'ماہر امراض'
        : doc.blockCode
          ? `بلاک ${doc.blockCode}`
          : 'کنسلٹنٹ'

  return {
    id: doc.id,
    titleEn,
    titleUr,
    subtitleEn: `${doc.designationEn || doc.designation || 'Consultant'} in ${doc.specialtyEn || doc.specialty}${doc.scheduleEn ? ` · ${doc.scheduleEn}` : ''} · Block ${doc.blockCode || doc.displayLocationCode || 'OPD'}`,
    subtitleUr: `${doc.designationUr || 'کنسلٹنٹ'} شعبہ ${doc.specialtyUr || ''}${doc.scheduleUr ? ` · ${doc.scheduleUr}` : ''} · بلاک ${doc.blockCode || doc.displayLocationCode || 'او پی ڈی'}`,
    type: 'doctor',
    url: `/doctors/${doc.slug}`,
    badgeEn,
    badgeUr,
    tags: [
      'doctor', 'consultant', 'specialist', 'physician', 'surgeon',
      (doc.nameEn || doc.name || '').toLowerCase(),
      cleanNameNorm,
      (doc.specialtyEn || doc.specialty || '').toLowerCase(),
      (doc.departmentEn || doc.department || '').toLowerCase(),
      doc.nameUr || '',
      doc.specialtyUr || '',
      doc.departmentUr || '',
      'ڈاکٹر', 'معالج', 'کنسلٹنٹ'
    ],
  }
}

// ── 5. DOCTORS CATALOG (VERIFIED CONSULTANTS) ───────────────────────────
const DOCTOR_ITEMS: SearchResultItem[] = DOCTORS_DATA.map(buildDoctorSearchItem)

// ── 6. CURATED DIAGNOSTIC & EMERGENCY QUICK ACCESS ──────────────────────────
const QUICK_CLINICAL_ITEMS: SearchResultItem[] = [
  {
    id: 'diag-cbc-blood',
    titleEn: 'Complete Blood Count (CBC) & Automated Hematology',
    titleUr: 'مکمل بلڈ ٹیسٹ (CBC) و خودکار ہیماتولوجی',
    subtitleEn: 'Roche & Sysmex 5-part differential analyzer · 2-Hour Reports',
    subtitleUr: 'خودکار ۵ پارٹ جدید تجزیہ کار · ۲ گھنٹے میں تصدیق شدہ رپورٹ',
    type: 'diagnostic',
    url: '/services/diagnostic-centre',
    badgeEn: '2-Hr Reports',
    badgeUr: '۲ گھنٹے میں رپورٹ',
    tags: ['blood', 'cbc', 'platelets', 'hemoglobin', 'test', 'lab', 'خون', 'سی بی سی', 'لیب ٹیسٹ'],
  },
  {
    id: 'diag-digital-xray',
    titleEn: 'Digital Chest & Skeletal X-Ray (DR System)',
    titleUr: 'ڈیجیٹل ایکسرے (سینے، ہڈی اور جوڑ)',
    subtitleEn: 'High-definition digital radiography with consultant radiologist review',
    subtitleUr: 'جدید ڈیجیٹل ایکسرے اور کنسلٹنٹ ریڈیالوجسٹ کی تصدیق',
    type: 'diagnostic',
    url: '/services/diagnostic-centre',
    badgeEn: 'Digital DR',
    badgeUr: 'ڈیجیٹل ایکسرے',
    tags: ['xray', 'chest', 'bone', 'fracture', 'lungs', 'imaging', 'ایکسرے', 'ہڈی'],
  },
  {
    id: 'diag-ultrasound-doppler',
    titleEn: 'Ultrasound Abdomen, Pelvis & Color Doppler',
    titleUr: 'الٹراساؤنڈ پیٹ، مثانہ و کلر ڈوپلر',
    subtitleEn: '4D high-resolution ultrasound by specialist female & male radiologists',
    subtitleUr: 'جدید فور ڈی الٹراساؤنڈ اور ماہر لیڈی و مرد ریڈیالوجسٹ معائنہ',
    type: 'diagnostic',
    url: '/services/diagnostic-centre',
    badgeEn: '4D Ultrasound',
    badgeUr: 'الٹراساؤنڈ',
    tags: ['ultrasound', 'scan', 'doppler', 'pelvis', 'pregnancy', 'abdomen', 'الٹراساؤنڈ', 'پیٹ'],
  },
  {
    id: 'emg-cardiac-hotline',
    titleEn: 'Acute Chest Pain & Cardiac Emergency Protocol',
    titleUr: 'سینے کا شدید درد اور امراض قلب ایمرجنسی',
    subtitleEn: 'Bedside ECG, oxygen therapy, cardiac monitor & direct cardiologist call',
    subtitleUr: 'فوری بیڈ سائیڈ ای سی جی، آکسیجن اور ماہر امراض قلب کی فوری کال',
    type: 'emergency',
    url: '/emergency',
    badgeEn: 'Immediate Care',
    badgeUr: 'فوری نگہداشت',
    tags: ['chest pain', 'cardiac', 'heart attack', 'angina', 'resuscitation', 'سینے کا درد', 'دل کا دورہ'],
  },
  {
    id: 'emg-ambulance-hotline',
    titleEn: '24/7 Mobile ICU Ambulance Dispatch',
    titleUr: 'چوبیس گھنٹے موبائل آئی سی یو ایمبولینس',
    subtitleEn: 'Direct dispatch hotline: (051) 111-122-333 · Oxygen & stretcher ready',
    subtitleUr: 'فوری روانگی ہیلپ لائن: ۰۵۱ ۱۱۱ ۱۲۲ ۳۳۳ · آکسیجن و تربیت یافتہ عملہ',
    type: 'emergency',
    url: '/emergency',
    badgeEn: '24/7 Hotline',
    badgeUr: '۲۴/۷ ہیلپ لائن',
    tags: ['ambulance', 'oxygen', 'transport', 'hotline', 'emergency call', 'ایمبولینس', 'گاڑی'],
  },
]

// Consolidated non-doctor catalog & master static search registry
const NON_DOCTOR_SEARCH_ITEMS: SearchResultItem[] = [
  ...PLATFORM_PAGES,
  ...CAMPUS_BLOCK_ITEMS,
  ...DEPARTMENT_ITEMS,
  ...SERVICE_ITEMS,
  ...QUICK_CLINICAL_ITEMS,
]

export const MASTER_SEARCH_CATALOG: SearchResultItem[] = [
  ...NON_DOCTOR_SEARCH_ITEMS,
  ...DOCTOR_ITEMS,
]

// ── SEARCH QUERY EXPANSION & SYNONYMS ────────────────────────────────────────
const SEARCH_SYNONYMS: Record<string, string[]> = {
  location: ['locations', 'map', 'maps', 'campus', 'address', 'directions', 'where', 'blocks', 'find', 'building', 'r1', 'r2', 'r3', 'مقام', 'مقامات', 'نقشہ', 'کیمپس', 'راستہ', 'پتہ'],
  locations: ['location', 'map', 'maps', 'campus', 'address', 'directions', 'where', 'blocks', 'find', 'building', 'مقام', 'مقامات', 'نقشہ', 'کیمپس', 'راستہ', 'پتہ'],
  map: ['maps', 'location', 'locations', 'directions', 'address', 'campus', 'blocks', 'نقشہ', 'راستہ', 'مقام'],
  maps: ['map', 'location', 'locations', 'directions', 'address', 'campus', 'blocks', 'نقشہ', 'راستہ', 'مقام'],
  campus: ['location', 'locations', 'map', 'maps', 'blocks', 'building', 'کیمپس', 'ہسپتال'],
  address: ['location', 'locations', 'map', 'maps', 'chandni chowk', 'پتہ', 'راستہ'],
  block: ['blocks', 'location', 'locations', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'بلاک'],
  blocks: ['block', 'location', 'locations', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'بلاک'],
  doctor: ['doctors', 'consultant', 'consultants', 'specialist', 'physician', 'ڈاکٹر', 'معالج'],
  doctors: ['doctor', 'consultant', 'consultants', 'specialist', 'physician', 'ڈاکٹر', 'معالج'],
  specialist: ['doctor', 'doctors', 'consultant', 'specialty', 'department', 'ماہر'],
  portal: ['lab report', 'reports', 'test results', 'download', 'پورٹل', 'رپورٹ'],
  report: ['reports', 'lab', 'portal', 'test', 'blood', 'رپورٹ', 'لیب'],
  reports: ['report', 'lab', 'portal', 'test', 'blood', 'رپورٹ', 'لیب'],
  lab: ['laboratory', 'pathology', 'test', 'blood', 'cbc', 'لیب', 'لیبارٹری'],
  test: ['tests', 'lab', 'pathology', 'xray', 'ultrasound', 'blood', 'ٹیسٹ'],
  donate: ['donation', 'zakat', 'sadaqah', 'welfare', 'bank', 'meezan', 'زکوٰۃ', 'صدقہ', 'عطیہ'],
  donation: ['donate', 'zakat', 'sadaqah', 'welfare', 'bank', 'meezan', 'زکوٰۃ', 'صدقہ', 'عطیہ'],
  zakat: ['donate', 'donation', 'sadaqah', 'welfare', 'meezan', 'زکوٰۃ'],
  emergency: ['trauma', 'ambulance', 'accident', 'urgent', 'hotline', 'ایمرجنسی'],
  contact: ['phone', 'helpline', 'uan', 'whatsapp', 'call', 'number', 'رابطہ', 'فون'],
  phone: ['contact', 'helpline', 'uan', 'whatsapp', 'call', 'فون', 'رابطہ'],
  timing: ['timings', 'hours', 'schedule', 'opd', 'appointments', 'اوقات'],
  timings: ['timing', 'hours', 'schedule', 'opd', 'appointments', 'اوقات'],
  appointment: ['appointments', 'booking', 'opd', 'timings', 'اپوائنٹمنٹ'],
  heart: ['cardiology', 'cardiologist', 'chest pain', 'cardiac', 'ecg', 'دل', 'امراض قلب'],
  bone: ['orthopedics', 'joint', 'fracture', 'trauma', 'spine', 'ہڈی', 'جوڑ'],
  child: ['pediatrics', 'children', 'infant', 'baby', 'nicu', 'بچے', 'اطفال'],
  women: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  gynae: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  gynecology: ['obs & gyane', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  obstetrics: ['obs & gyane', 'gynecology', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  diabetes: ['diabetology', 'sugar', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  sugar: ['diabetology', 'diabetes', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  skin: ['dermatology', 'dermatologist', 'derma', 'جلد', 'چمڑی'],
  eye: ['ophthalmology', 'ophthalmologist', 'vision', 'cataract', 'نظر', 'آنکھ', 'موتیا'],
  teeth: ['dentistry', 'dental', 'dentist', 'دانت'],
  dentist: ['dentistry', 'dental', 'teeth', 'دانت'],
  dental: ['dentistry', 'dentist', 'teeth', 'دانت'],
  kidney: ['nephrology', 'urology', 'dialysis', 'renal', 'گردہ', 'گردے'],
  renal: ['nephrology', 'urology', 'dialysis', 'kidney', 'گردہ'],
  urine: ['urology', 'urologist', 'پیشاب'],
  stomach: ['gastroenterology', 'gastro', 'liver', 'معدہ', 'جگر'],
  liver: ['gastroenterology', 'hepatology', 'hepatitis', 'جگر'],
  lungs: ['pulmonology', 'chest', 'asthma', 'پھیپھڑے'],
  chest: ['pulmonology', 'lungs', 'cardiology', 'سینہ'],
  cough: ['pulmonology', 'chest', 'asthma', 'کھانسی', 'دمہ'],
  ear: ['ent', 'throat', 'nose', 'کان'],
  ent: ['ear', 'nose', 'throat', 'کان', 'ناک', 'گلا'],
  brain: ['neurology', 'neuro', 'stroke', 'دماغ'],
  neuro: ['neurology', 'brain', 'spine', 'دماغ'],
  stroke: ['neurology', 'brain', 'فالج'],
  spine: ['orthopedics', 'neurosurgery', 'neurology', 'ریڑھ کی ہڈی'],
  mental: ['psychiatry', 'psychology', 'ذہنی'],
  cancer: ['oncology', 'tumor', 'کینسر'],
  physio: ['physiotherapy', 'فزیوتھراپی'],
  nutrition: ['diet', 'dietitian', 'غذائیت'],
  diet: ['nutrition', 'dietitian', 'غذائیت'],
  medicine: ['internal medicine', 'medical specialist', 'diabetology', 'میڈیسن', 'طبی معالج'],
  surgery: ['general surgery', 'laparoscopic', 'surgeon', 'سرجری', 'آپریشن'],
  operation: ['surgery', 'general surgery', 'surgeon', 'آپریشن'],
}

// ── 7. HIGH-RELEVANCE SEARCH SCORING ENGINE (PATCH K.5 OVERHAUL) ────────────
export interface SearchOptions {
  limit?: number
  locale?: 'en' | 'ur'
  typeFilter?: SearchItemType
  doctors?: Doctor[]
}

export function searchCatalog(query: string, options: SearchOptions = {}): SearchResultItem[] {
  const { limit = 8, locale = 'en', typeFilter, doctors: customDoctors } = options
  const isUrdu = locale === 'ur'
  const cleanQ = query.trim().toLowerCase()

  // If query is empty, return top essential platform hubs
  if (!cleanQ) {
    const defaultHubs = [
      PLATFORM_PAGES[0], // Locations & Map
      PLATFORM_PAGES[2], // Doctors
      PLATFORM_PAGES[5], // 24/7 Emergency
      PLATFORM_PAGES[1], // Patient Portal & Lab Reports
      PLATFORM_PAGES[3], // Clinical Services
      PLATFORM_PAGES[7], // OPD Consultation Timings
      PLATFORM_PAGES[6], // Welfare & Zakat
      PLATFORM_PAGES[8], // Contact & Helpline
    ].filter(Boolean) as SearchResultItem[]

    return defaultHubs.slice(0, limit)
  }

  // Expand query terms for clinical layman synonyms
  const expandedTerms = new Set<string>([cleanQ])
  for (const [key, syns] of Object.entries(SEARCH_SYNONYMS)) {
    if (cleanQ === key || cleanQ.includes(key) || key.includes(cleanQ)) {
      expandedTerms.add(key)
      syns.forEach((s) => expandedTerms.add(s.toLowerCase()))
    }
  }

  const termsArray = Array.from(expandedTerms)

  const isLocationSearch =
    cleanQ === 'location' ||
    cleanQ === 'locations' ||
    cleanQ === 'map' ||
    cleanQ === 'maps' ||
    cleanQ === 'campus' ||
    cleanQ === 'address' ||
    cleanQ === 'block' ||
    cleanQ === 'blocks' ||
    cleanQ.startsWith('r-') ||
    (cleanQ.startsWith('r') && cleanQ.length <= 4) ||
    cleanQ.includes('مقام') ||
    cleanQ.includes('نقشہ') ||
    cleanQ.includes('بلاک')

  const isDoctorSearch =
    cleanQ === 'doctor' ||
    cleanQ === 'doctors' ||
    cleanQ === 'dr' ||
    cleanQ === 'consultant' ||
    cleanQ.includes('ڈاکٹر')

  const isPortalSearch =
    cleanQ === 'portal' ||
    cleanQ === 'report' ||
    cleanQ === 'reports' ||
    cleanQ === 'lab report' ||
    cleanQ.includes('پورٹل') ||
    cleanQ.includes('رپورٹ')

  const isDonateSearch =
    cleanQ === 'donate' ||
    cleanQ === 'donation' ||
    cleanQ === 'zakat' ||
    cleanQ === 'sadaqah' ||
    cleanQ.includes('زکوٰۃ')

  const activeDoctorList = customDoctors && customDoctors.length > 0 ? customDoctors : DOCTORS_DATA
  const activeDoctorMap = customDoctors && customDoctors.length > 0
    ? new Map<string, Doctor>(activeDoctorList.map((d) => [d.id, d]))
    : DOCTOR_MAP
  const activeDoctorItems = customDoctors && customDoctors.length > 0
    ? activeDoctorList.map(buildDoctorSearchItem)
    : DOCTOR_ITEMS
  const activeCatalog: SearchResultItem[] = [
    ...NON_DOCTOR_SEARCH_ITEMS,
    ...activeDoctorItems,
  ]

  // Score each item in the catalog
  const scoredItems: { item: SearchResultItem; score: number }[] = []

  for (const item of activeCatalog) {
    if (typeFilter && item.type !== typeFilter) continue

    let score = 0
    const title = (isUrdu ? item.titleUr : item.titleEn) || item.titleEn || item.titleUr || ''
    const titleAlt = (isUrdu ? item.titleEn : item.titleUr) || ''
    const titleLower = title.toLowerCase()
    const titleAltLower = titleAlt.toLowerCase()
    const subLower = ((isUrdu ? item.subtitleUr : item.subtitleEn) || item.subtitleEn || '').toLowerCase()
    const urlLower = (item.url || '').toLowerCase()

    // ── CANONICAL SHARED MATCHING & RELEVANCE SCORING FOR DOCTOR ITEMS ──────
    if (item.type === 'doctor') {
      const docObj = activeDoctorMap.get(item.id)
      const { isGenericDoctorQuery } = tokenizeDoctorSearchQuery(cleanQ)
      if (isGenericDoctorQuery) {
        score = 160 + (docObj ? getDoctorDistinctionScore(docObj) * 4 : 0)
      } else if (docObj && matchesDoctorSearch(docObj, cleanQ)) {
        const tier = getDoctorSearchRelevanceTier(docObj, cleanQ)
        const pos = getDoctorNameMatchPosition(docObj, cleanQ)
        const tierBase = tier === 0 ? 300 : tier === 1 ? 240 : tier === 2 ? 180 : 90
        const posBonus = tier <= 2 && pos < 999 ? Math.max(0, 40 - Math.min(20, pos) * 2) : 0
        score = tierBase + posBonus + getDoctorDistinctionScore(docObj) * 4
      }
    } else {
      // ── NON-DOCTOR ITEMS (PAGES, LOCATIONS, SERVICES, DIAGNOSTICS) ─────────
      // 1. Exact title match
      if (titleLower === cleanQ || titleAltLower === cleanQ) {
        score += 150
      }
      // 2. Title starts with query
      else if (titleLower.startsWith(cleanQ) || titleAltLower.startsWith(cleanQ)) {
        score += 90
      }
      // 3. Query contained in title (requires >= 3 chars, or word boundary for short queries)
      else if (cleanQ.length >= 3 && (titleLower.includes(cleanQ) || titleAltLower.includes(cleanQ))) {
        score += 60
      } else if (cleanQ.length < 3 && (new RegExp(`\\b${cleanQ}`, 'i').test(titleLower) || new RegExp(`\\b${cleanQ}`, 'i').test(titleAltLower))) {
        score += 50
      }

      // 4. Exact tag match (short queries must be exact or at least 2 chars to match prefix)
      for (const tag of item.tags) {
        const tagLower = tag.toLowerCase()
        if (tagLower === cleanQ) {
          score += 55
          break
        } else if (cleanQ.length >= 2 && tagLower.startsWith(cleanQ)) {
          score += 35
          break
        } else if (cleanQ.length >= 4 && tagLower.includes(cleanQ)) {
          score += 20
          break
        }
      }

      // 5. Clinical synonyms (only if query >= 4 chars to prevent short false positives)
      if (cleanQ.length >= 4) {
        for (const term of termsArray) {
          if (term === cleanQ) continue
          if (titleLower.includes(term) || titleAltLower.includes(term)) {
            score += 30
            break
          }
        }
      }

      // 6. Subtitle match
      if (cleanQ.length >= 4 && subLower.includes(cleanQ)) {
        score += 20
      }

      // 7. URL match
      if (cleanQ.length >= 3 && urlLower.includes(cleanQ)) {
        score += 25
      }

      // Category boosts
      if (isLocationSearch) {
        if (item.id === 'page-locations') score += 120
        else if (item.type === 'location') score += 70
      }
      if (isDoctorSearch && item.id === 'page-doctors') score += 110
      if (isPortalSearch && (item.id === 'page-portal' || item.url.includes('lab-report'))) score += 120
      if (isDonateSearch && item.id === 'page-donate') score += 120
    }

    if (score > 0) {
      scoredItems.push({ item: { ...item, score }, score })
    }
  }

  // Sort descending by score, tie-breaking by doctor distinction score then title
  scoredItems.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const docA = activeDoctorMap.get(a.item.id)
    const docB = activeDoctorMap.get(b.item.id)
    if (docA && docB) {
      const diff = getDoctorDistinctionScore(docB) - getDoctorDistinctionScore(docA)
      if (diff !== 0) return diff
    }
    return a.item.titleEn.localeCompare(b.item.titleEn)
  })

  return scoredItems.slice(0, limit).map((s) => s.item)
}
