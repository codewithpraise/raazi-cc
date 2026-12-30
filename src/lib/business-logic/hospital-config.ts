/**
 * Raazi Hospital — Central Operational & Contact Configuration
 * Single source of truth for hospital contact points, emergency channels, and facility parameters.
 */

export interface ContactChannel {
  readonly labelEn: string
  readonly labelUr: string
  readonly displayNumber: string
  readonly dialableNumber: string
  readonly isEmergency: boolean
  readonly available247: boolean
  readonly descriptionEn: string
  readonly descriptionUr: string
}

export interface FacilityOperationalConfig {
  readonly id: string
  readonly slug: string
  readonly nameEn: string
  readonly nameUr: string
  readonly typeEn: string
  readonly typeUr: string
  readonly addressEn: string
  readonly addressUr: string
  readonly mapsUrl?: string
  readonly emergencyAvailable: boolean
  readonly opdSchedule: {
    readonly days: readonly number[] // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    readonly openHour: number // 24-hour format (e.g. 8 for 8:00 AM)
    readonly openMinute: number
    readonly closeHour: number // 24-hour format (e.g. 18 for 6:00 PM)
    readonly closeMinute: number
  }
  readonly primaryContact: ContactChannel
}

export const HOSPITAL_CONFIG = {
  institution: {
    nameEn: 'Al-Khidmat Raazi Hospital',
    nameUr: 'الخدمت رازی ہسپتال',
    networkEn: 'Alkhidmat Foundation Pakistan',
    networkUr: 'الخدمت فاؤنڈیشن پاکستان',
    taglineEn: 'Quality Healthcare at Affordable Cost — Not for Profit',
    taglineUr: 'اصولِ اسلام کے عین مطابق معیاری اور غیر منافع بخش طبی خدمات',
    establishedYear: 2006,
    capacityBeds: 250,
    specialistCount: 150,
    phcRegistration: 'PHC Regular License Category I (#39521)',
    addressEn: '25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    mapsUrl: 'https://maps.app.goo.gl/wELZFatPjQkPDC1j9',
  },

  contacts: {
    emergency: {
      labelEn: '24/7 Emergency Helpline',
      labelUr: 'چوبیس گھنٹے ایمرجنسی ہیلپ لائن',
      displayNumber: '051 111 122 333',
      dialableNumber: '051111122333',
      isEmergency: true,
      available247: true,
      descriptionEn: 'Round-the-clock emergency, ambulance, and trauma resuscitation.',
      descriptionUr: 'چوبیس گھنٹے ایمرجنسی، ایمبولینس اور فوری طبی امداد۔',
    },
    whatsapp: {
      labelEn: 'WhatsApp Patient Support',
      labelUr: 'واٹس ایپ مریض رہنمائی',
      displayNumber: '0300-5551943',
      dialableNumber: '+923005551943',
      chatUrl: 'https://wa.me/923005551943?text=Assalam-o-Alaikum%20Alkhidmat%20Raazi%20Hospital',
      channelUrl: 'https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w',
      available247: true,
      descriptionEn: 'Instant OPD guidance, consultant schedules, and inquiries via WhatsApp.',
      descriptionUr: 'او پی ڈی معلومات اور رہنمائی بذریعہ واٹس ایپ۔',
    },
    reception: {
      labelEn: 'UAN Main Desk & Inquiries',
      labelUr: 'یو اے این مرکزی استقبالیہ',
      displayNumber: '051 111 122 333',
      dialableNumber: '051111122333',
      isEmergency: false,
      available247: true,
      descriptionEn: 'Specialist OPD appointments and admission information.',
      descriptionUr: 'او پی ڈی معلومات، ڈاکٹروں کے اوقات اور داخلے۔',
    },
    diagnostics: {
      labelEn: 'Raazi Diagnostic Center Desk',
      labelUr: 'رازی تشخیصی مرکز ڈیسک',
      displayNumber: '03111 1100330',
      dialableNumber: '031111100330',
      isEmergency: false,
      available247: true,
      descriptionEn: '24/7 automated pathology lab and digital imaging helpdesk.',
      descriptionUr: 'چوبیس گھنٹے پیتھالوجی اور الٹراساؤنڈ ہیلپ ڈیسک۔',
    },
    eLabPharmacy: {
      labelEn: 'Raazi E-Lab & E-Pharmacy',
      labelUr: 'رازی ای لیب و ای فارمیسی',
      displayNumber: '0301-1106666',
      dialableNumber: '03011106666',
      whatsappUrl: 'https://wa.me/923011106666',
      isEmergency: false,
      available247: true,
      descriptionEn: 'Home sample collection and door-to-door medicine delivery.',
      descriptionUr: 'گھر پر لیب سیمپل کلیکشن اور ادویات کی فراہمی۔',
    },
    email: {
      general: 'info@alkhidmatraazi.com',
      donations: 'donations@alkhidmatraazi.com',
      quality: 'info@alkhidmatraazi.com',
    },
  },

  socialLinks: {
    facebook: 'https://www.facebook.com/AlkhidmatRaaziHospitalrwp',
    facebookDiagnostic: 'https://www.facebook.com/AlkhidmatRaazidiagnostic',
    instagram: 'https://www.instagram.com/alkhidmatraazi',
    youtube: 'https://www.youtube.com/@AlkhidmatRaaziRWP',
    tiktok: 'https://www.tiktok.com/@alkhidmatraazi',
    linkedin: 'https://www.linkedin.com/in/alkhidmat-raazi-hospital-rawalpindi-51849133b',
  },

  donationAccounts: {
    bankName: 'Meezan Bank Ltd',
    sadaqah: {
      title: 'RAAZI HOSPITAL 1',
      accountNumber: '08030100271285',
      purposeEn: 'Sadaqah-e-Jariyah & Hospital Infrastructure Fund',
      purposeUr: 'صدقہ جاریہ و ہسپتال تعمیراتی فنڈ',
    },
    zakat: {
      title: 'RAAZI HOSPITAL 2',
      accountNumber: '08030100271278',
      purposeEn: 'Shariah-Compliant Zakat & Patient Welfare Fund (PWF)',
      purposeUr: 'شرعی زکوٰۃ و مریض ویلفیئر فنڈ (مفت علاج مستحقین)',
    },
  },

  campusBlocks: [
    {
      code: 'R-1',
      nameEn: 'Al-Khidmat Raazi Admin Block',
      nameUr: 'الخدمت رازی ایڈمن بلاک',
      descEn: 'Hospital executive administration, human resources, donor relations, and medical directorate.',
      descUr: 'ہسپتال انتظامیہ، ہیومن ریسورس، اور میڈیکل ڈائریکٹوریٹ۔',
      mapsUrl: 'https://maps.app.goo.gl/WBGone1R8hA2ZFCJ7',
    },
    {
      code: 'R-2',
      nameEn: 'Al-Khidmat Raazi Polyclinic II',
      nameUr: 'الخدمت رازی پولی کلینک ۲',
      descEn: 'Consultant outpatient clinics across medicine, cardiology, dermatology, dental, and allied specialties.',
      descUr: 'کارڈیالوجی، میڈیسن، ڈرماتولوجی اور ڈینٹل سپیشلسٹ او پی ڈی کلینکس۔',
      mapsUrl: 'https://maps.app.goo.gl/DWWbaXn71ARS9cET6',
    },
    {
      code: 'R-3',
      nameEn: 'Al-Khidmat Raazi Eye & Dialysis Clinic',
      nameUr: 'الخدمت رازی آئی کلینک و ڈائیلاسز سنٹر',
      descEn: 'Specialized ophthalmic surgical diagnostics, phacoemulsification, and renal dialysis center.',
      descUr: 'آنکھوں کی فیکو سرجری، لیزر اور سنٹرلائزڈ ڈائیلاسز یونٹ۔',
      mapsUrl: 'https://maps.app.goo.gl/AaBzR4J8hvcwEkup9',
    },
    {
      code: 'R-4',
      nameEn: 'Al-Khidmat Raazi Diagnostic Center',
      nameUr: 'الخدمت رازی تشخیصی مرکز',
      descEn: '24/7 automated pathology laboratory, digital X-Ray, ultrasound sonography, and molecular diagnostics.',
      descUr: 'چوبیس گھنٹے خودکار پیتھالوجی لیب، الٹراساؤنڈ اور ڈیجیٹل ایکسرے۔',
      mapsUrl: 'https://maps.app.goo.gl/MRR3fybKRixMeDNf6',
    },
    {
      code: 'R-5',
      nameEn: 'Al-Khidmat Raazi Gyne Block',
      nameUr: 'الخدمت رازی گائنی بلاک',
      descEn: 'Dedicated maternal health facility with labor suites, high-risk delivery wards, and antenatal clinics.',
      descUr: 'مخصوص زچگی بلاک، لیبر روم، اور ۲۴ گھنٹے گائنی ایمرجنسی۔',
      mapsUrl: 'https://maps.app.goo.gl/6p3aNUvxty5GaCPUA',
    },
    {
      code: 'R-6',
      nameEn: 'Al-Khidmat Raazi Hospital Surgical Block',
      nameUr: 'الخدمت رازی سرجیکل بلاک',
      descEn: 'Modern operating theatres, laparoscopy towers, surgical ICU, and urology/orthopedics recovery suites.',
      descUr: 'جدید لیمینار فلو آپریشن تھیٹرز، سرجیکل آئی سی یو اور ریکوری وارڈز۔',
      mapsUrl: 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27',
    },
    {
      code: 'R-9',
      nameEn: 'Al-Khidmat Raazi Polyclinic & Collection Center',
      nameUr: 'الخدمت رازی پولی کلینک و کلیکشن سنٹر',
      descEn: 'Outpatient consultant chambers and computerized blood collection point at Daniyal Plaza.',
      descUr: 'دانیال پلازہ میں سپیشلسٹ او پی ڈی کلینکس اور لیب کلیکشن پوائنٹ۔',
      mapsUrl: 'https://maps.app.goo.gl/Lkq2Vwf9GNY4zKgH9',
    },
    {
      code: 'R-10',
      nameEn: 'Al-Khidmat Raazi Children Hospital',
      nameUr: 'الخدمت رازی اطفال ہسپتال',
      descEn: 'All types of peadiatric emergencies managed, 24/7 under care of dedicated peadiatric doctors',
      descUr: 'چوبیس گھنٹے اطفال ایمرجنسی، ماہر چائلڈ سپیشلسٹ ڈاکٹرز کی زیر نگرانی تمام ایمرجنسیز کا مکمل علاج۔',
      mapsUrl: 'https://maps.app.goo.gl/LjqDb9KhNEmRjM377',
    },
  ],

  facilities: [
    {
      id: 'main-hospital',
      slug: 'main-hospital',
      nameEn: 'Al-Khidmat Raazi Hospital (Main Campus)',
      nameUr: 'الخدمت رازی ہسپتال (مرکزی کیمپس)',
      typeEn: 'Tertiary Care Hospital & 24/7 Emergency',
      typeUr: 'جامع نگہداشت ہسپتال و ۲۴/۷ ایمرجنسی',
      addressEn: '25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi',
      addressUr: '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
      mapsUrl: 'https://maps.app.goo.gl/wELZFatPjQkPDC1j9',
      emergencyAvailable: true,
      opdSchedule: {
        days: [1, 2, 3, 4, 5, 6],
        openHour: 8,
        openMinute: 0,
        closeHour: 22,
        closeMinute: 0,
      },
      primaryContact: {
        labelEn: 'Main Hospital Hotline',
        labelUr: 'مرکزی ہسپتال ہاٹ لائن',
        displayNumber: '051 111 122 333',
        dialableNumber: '051111122333',
        isEmergency: true,
        available247: true,
        descriptionEn: '24/7 Emergency, Inpatient, and Trauma Resuscitation',
        descriptionUr: 'چوبیس گھنٹے ایمرجنسی اور داخلہ سہولیات',
      },
    },
  ],
} as const

export const WHATSAPP_TIMINGS_CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w'

export const LAB_REPORTS_URL = 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx'
