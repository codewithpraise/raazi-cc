/**
 * ALKHIDMAT RAAZI HOSPITAL RAWALPINDI
 * CAMPUS LOCATIONS & WAYFINDING DIRECTORY
 *
 * Sourced directly from official client documents:
 * - Data_information.docx / Data_information.txt
 * - All Google Maps URLs are verbatim from official client specifications.
 *
 * HARD RULES COMPLIANCE:
 * - No invented room numbers, suites, or floor schemas.
 * - Only official R-# campus block codes with verified Google Maps URLs.
 */

export interface CampusBlock {
  id: string
  code: string
  nameEn: string
  nameUr: string
  descEn: string
  descUr: string
  mapsUrl: string
  addressEn: string
  addressUr: string
  phone: string
  categoryEn: string
  categoryUr: string
  isConfirmed: boolean
  hasEmergency247?: boolean
  imageUrl?: string | null
}

export interface FacilityData {
  id: string
  slug: string
  nameEn: string
  nameUr: string
  typeEn: string
  typeUr: string
  addressEn: string
  addressUr: string
  descEn: string
  descUr: string
  phone: string
  emergencyPhone: string
  hoursEn: string
  hoursUr: string
  hasEmergency247: boolean
  mapsUrl: string
  imageUrl?: string | null
  coordinates: {
    lat: number
    lng: number
  }
}

export const MAIN_HOSPITAL_FACILITY: FacilityData = {
  id: 'main-hospital',
  slug: 'main-hospital',
  nameEn: 'Alkhidmat Raazi Hospital (Main Campus)',
  nameUr: 'الخدمت رازی ہسپتال (مرکزی کیمپس)',
  typeEn: '250-Bed Tertiary Care Hospital & 24/7 Emergency',
  typeUr: '۲۵۰ بستروں پر مشتمل ہسپتال و ۲۴/۷ ایمرجنسی',
  addressEn: '25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi',
  addressUr: '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
  descEn: 'The flagship 250-bed healthcare facility of Alkhidmat Foundation in Rawalpindi, offering multi-specialty clinical care, acute trauma, ICU, NICU, PICU, automated pathology, and digital imaging.',
  descUr: 'الخدمت فاؤنڈیشن راولپنڈی کا مرکزی ۲۵۰ بستروں کا ہسپتال جہاں چوبیس گھنٹے ایمرجنسی، آئی سی یو، این آئی سی یو، آپریشن تھیٹرز اور تمام بڑے شعبہ جات کے ماہرین دستیاب ہیں۔',
  phone: '051-111-122-333',
  emergencyPhone: '051-111-122-333',
  hoursEn: 'Emergency: 24/7 · OPD: Mon–Sat 8:00 AM – 10:00 PM · Sunday Clinic',
  hoursUr: 'ایمرجنسی: ۲۴ گھنٹے · او پی ڈی: پیر تا ہفتہ صبح ۸ تا رات ۱۰ بجے · سنڈے کلینک',
  hasEmergency247: true,
  mapsUrl: 'https://maps.app.goo.gl/wELZFatPjQkPDC1j9',
  imageUrl: '/media/building/raazi-hospital-exterior-front-facade.jpg',
  coordinates: {
    lat: 33.6331,
    lng: 73.0768,
  },
}

export const FACILITIES_DATA: FacilityData[] = [MAIN_HOSPITAL_FACILITY]

export const CAMPUS_BLOCKS: CampusBlock[] = [
  {
    id: 'block-r1',
    code: 'R-1',
    nameEn: 'Alkhidmat Raazi Admin Block',
    nameUr: 'الخدمت رازی ایڈمن بلاک',
    descEn: 'Hospital executive management, human resources, administration, and medical superintendent offices.',
    descUr: 'ہسپتال انتظامیہ، ہیومن ریسورس، اور میڈیکل سپرنٹنڈنٹ دفاتر۔',
    mapsUrl: 'https://maps.app.goo.gl/WBGone1R8hA2ZFCJ7?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Administration & Executive OPD',
    categoryUr: 'انتظامیہ و ایگزیکٹو او پی ڈی',
    isConfirmed: true,
    imageUrl: '/media/locations/block-r1-admin-block.webp',
  },
  {
    id: 'block-r2',
    code: 'R-2',
    nameEn: 'Alkhidmat Raazi Polyclinic II (Raazi 2)',
    nameUr: 'الخدمت رازی پولی کلینک ۲ (رازی ۲)',
    descEn: 'Consultant outpatient polyclinic suites across medicine, dentistry, physiotherapy, cardiology, and dermatology.',
    descUr: 'میڈیسن، ڈینٹسٹری، فزیوتھراپی، کارڈیالوجی اور ڈرماتولوجی کنسلٹنٹ کلینکس۔',
    mapsUrl: 'https://maps.app.goo.gl/DWWbaXn71ARS9cET6?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Outpatient Polyclinic',
    categoryUr: 'پولی کلینک او پی ڈی',
    isConfirmed: true,
    imageUrl: '/media/locations/block-r2-polyclinic.webp',
  },
  {
    id: 'block-r3',
    code: 'R-3',
    nameEn: 'Al-Khidmat Raazi Eye Clinic',
    nameUr: 'الخدمت رازی آئی کلینک',
    descEn: 'Specialized ophthalmic examination suites, phacoemulsification, and dedicated ophthalmic surgery theatre.',
    descUr: 'آنکھوں کا تشخیصی معائنہ، فیکو سرجری اور مخصوص آئی آپریشن تھیٹر۔',
    mapsUrl: 'https://maps.app.goo.gl/AaBzR4J8hvcwEkup9?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Ophthalmology & Eye Surgery',
    categoryUr: 'امراض چشم و آئی سرجری',
    isConfirmed: true,
    imageUrl: '/media/locations/block-r3-eye-clinic.webp',
  },
  {
    id: 'block-r4',
    code: 'R-4',
    nameEn: 'Al Khidmat Raazi Diagnostic Center',
    nameUr: 'الخدمت رازی تشخیصی مرکز',
    descEn: '24/7 automated clinical pathology, PCR testing, digital X-Ray, high-resolution sonography, and urgent diagnostic tests.',
    descUr: 'چوبیس گھنٹے خودکار لیبارٹری، پی سی آر، ڈیجیٹل ایکسرے اور الٹراساؤنڈ سروسز۔',
    mapsUrl: 'https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '03111-1100330',
    categoryEn: 'Diagnostics (24/7)',
    categoryUr: 'تشخیص (۲۴/۷)',
    isConfirmed: true,
    hasEmergency247: true,
    imageUrl: '/media/locations/block-r4-diagnostic-center.webp',
  },
  {
    id: 'block-r5',
    code: 'R-5',
    nameEn: 'Alkhidmat Raazi Gyne Block',
    nameUr: 'الخدمت رازی گائنی بلاک',
    descEn: 'Comprehensive mother & child healthcare, 24/7 dedicated Gynae emergency, high-risk labor suites, and subfertility clinic.',
    descUr: 'مادر و نوزائیدہ بچہ نگہداشت، ۲۴ گھنٹے گائنی ایمرجنسی، اور لیبر رومز۔',
    mapsUrl: 'https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Maternal Care (24/7)',
    categoryUr: 'زچگی نگہداشت (۲۴/۷)',
    isConfirmed: true,
    hasEmergency247: true,
    imageUrl: '/media/locations/block-r5-gyne-block.webp',
  },
  {
    id: 'block-r6',
    code: 'R-6',
    nameEn: 'Al-Khidmat Raazi Hospital Surgical Block',
    nameUr: 'الخدمت رازی ہسپتال سرجیکل بلاک',
    descEn: '50-bed surgical complex housing laminar airflow operating theatres, laparoscopic surgery towers, and ICU recovery.',
    descUr: '۵۰ بیڈز کا جدید سرجیکل بلاک، لیمینار فلو آپریشن تھیٹرز، اور آئی سی یو۔',
    mapsUrl: 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw',
    addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Surgical Complex',
    categoryUr: 'سرجیکل کمپلیکس',
    isConfirmed: true,
    imageUrl: '/media/locations/block-r6-surgical-block.webp',
  },
  {
    id: 'block-r9',
    code: 'R-9',
    nameEn: 'Al Khidmat Raazi Poly Clinic and Diagnostic Collection Center',
    nameUr: 'الخدمت رازی پولی کلینک و تشخیصی کلیکشن سینٹر',
    descEn: 'Consultant outpatient chambers across medicine, gastroenterology, dermatology, plastic surgery, and computerized pathology specimen collection.',
    descUr: 'میڈیسن، گیسٹروانٹرولوجی، ڈرماتولوجی، پلاسٹک سرجری کلینکس اور لیب سیمپل کلیکشن پوائنٹ۔',
    mapsUrl: 'https://maps.app.goo.gl/Lkq2Vwf9GNY4zKgH9?g_st=aw',
    addressEn: 'Daniyal Plaza, Chandni Chowk, Rawalpindi',
    addressUr: 'دانیال پلازہ، چاندنی چوک، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Polyclinic & Lab Collection',
    categoryUr: 'پولی کلینک و لیب کلیکشن',
    isConfirmed: true,
    imageUrl: '/media/locations/block-r9-polyclinic.webp',
  },
  {
    id: 'block-r10',
    code: 'R-10',
    nameEn: 'Alkhidmat Raazi Children Hospital',
    nameUr: 'الخدمت رازی اطفال ہسپتال',
    descEn: 'All types of peadiatric emergencies managed, 24/7 under care of dedicated peadiatric doctors',
    descUr: 'چوبیس گھنٹے اطفال ایمرجنسی، ماہر چائلڈ سپیشلسٹ ڈاکٹرز کی زیر نگرانی تمام ایمرجنسیز کا مکمل علاج۔',
    mapsUrl: 'https://maps.app.goo.gl/LjqDb9KhNEmRjM377?g_st=aw',
    addressEn: 'Chandni Chowk, Block B, Satellite Town, Rawalpindi',
    addressUr: 'چاندنی چوک، بلاک بی، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Children Hospital (24/7)',
    categoryUr: 'اطفال ہسپتال (۲۴/۷)',
    isConfirmed: true,
    hasEmergency247: true,
    imageUrl: '/media/locations/block-r10-children-hospital.webp',
  },
  {
    id: 'block-r11',
    code: 'R-11',
    nameEn: 'Al-Khidmat Raazi Hospital Raazi 11 — Oncology Department & General Ward',
    nameUr: 'الخدمت رازی ہسپتال رازی ۱۱ — آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ',
    descEn: 'Oncology Department and General Ward at Alkhidmat Raazi Hospital Raazi 11, alongside specialist outpatient clinics.',
    descUr: 'الخدمت رازی ہسپتال رازی ۱۱ میں آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ سمیت ماہرین کی او پی ڈی کلینکس دستیاب ہیں۔',
    mapsUrl: 'https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A',
    addressEn: 'Raazi 11 (Oncology Department & General Ward), Satellite Town, Rawalpindi',
    addressUr: 'رازی ۱۱ (آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ)، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: '051-111-122-333',
    categoryEn: 'Oncology Department & General Ward',
    categoryUr: 'آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ',
    isConfirmed: true,
    imageUrl: null,
  },
]

export function getAllCampusBlocks(): CampusBlock[] {
  return CAMPUS_BLOCKS
}

export function getCampusBlockByCode(code: string): CampusBlock | undefined {
  return CAMPUS_BLOCKS.find((b) => b.code.toUpperCase() === code.toUpperCase())
}

export function getFacilityBySlug(slug: string): FacilityData | undefined {
  return FACILITIES_DATA.find((f) => f.slug === slug || f.id === slug) ?? MAIN_HOSPITAL_FACILITY
}
