export interface LicenseItem {
  id: string
  titleEn: string
  titleUr: string
  issuingAuthorityEn: string
  issuingAuthorityUr: string
  licenseNumber: string
  categoryEn: string
  categoryUr: string
  validityEn: string
  validityUr: string
  addressEn: string
  addressUr: string
  pdfDownloadUrl?: string
  status: 'active' | 'certified' | 'regular'
  descriptionEn: string
  descriptionUr: string
}

export const ACCREDITATIONS_DATA: LicenseItem[] = [
  {
    id: 'phc-regular-cat1',
    titleEn: 'Punjab Healthcare Commission — Regular License Category I',
    titleUr: 'پنجاب ہیلتھ کیئر کمیشن — ریگولر لائسنس کیٹیگری ۱',
    issuingAuthorityEn: 'Punjab Healthcare Commission (PHC) Act 2010',
    issuingAuthorityUr: 'پنجاب ہیلتھ کیئر کمیشن ایکٹ ۲۰۱۰',
    licenseNumber: 'License # 39521',
    categoryEn: 'Category I Tertiary Healthcare Facility',
    categoryUr: 'کیٹیگری ۱ جامع ہسپتال نگہداشت',
    validityEn: 'Regular Certified License (Valid)',
    validityUr: 'مستند و فعال ریگولر لائسنس',
    addressEn: 'Main Hospital, 25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: 'مرکزی ہسپتال، ۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/Regulatr License 39521____2025_Jun_26.pdf',
    status: 'regular',
    descriptionEn: 'Official regulatory certification authorizing 250-bed inpatient operations, major surgical complexes, 24/7 medical and pediatric emergency resuscitation, intensive care units, and clinical governance protocols.',
    descriptionUr: '۲۵۰ بیڈز، آپریشن تھیٹرز، چوبیس گھنٹے ایمرجنسی، آئی سی یو اور کلینیکل پروٹوکولز کے لیے باضابطہ قانونی لائسنس۔'
  },
  {
    id: 'phc-dental-clinic',
    titleEn: 'PHC Dental Healthcare Establishment License',
    titleUr: 'پی ایچ سی ڈینٹل ہیلتھ کیئر لائسنس',
    issuingAuthorityEn: 'Punjab Healthcare Commission (Licensing & Accreditation)',
    issuingAuthorityUr: 'پنجاب ہیلتھ کیئر کمیشن',
    licenseNumber: 'No. PHC/L&A/2024/PL-83755',
    categoryEn: 'Specialized Dental & Maxillofacial Clinic',
    categoryUr: 'خصوصی ڈینٹل و میکسیلو فیشل کلینک',
    validityEn: 'Licensed & Audited (2024)',
    validityUr: 'منظور شدہ و فعال لائسنس',
    addressEn: '24-B-1, Satellite Town, Rawalpindi',
    addressUr: '۲۴-بی-۱، سیٹلائٹ ٹاؤن، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/AKRH Dental Clinic.pdf',
    status: 'active',
    descriptionEn: 'Certification for sterile dental operatory suites, automated autoclave sterilization, digital orthopantomogram (OPG) dental X-rays, and advanced dental implantology.',
    descriptionUr: 'سٹرائل ڈینٹل یونٹس، او پی جی ایکسرے اور ڈینٹل امپلانٹس کی محفوظ خدمات کے لیے لائسنس۔'
  },
  {
    id: 'phc-raazi-9-polyclinic',
    titleEn: 'PHC Polyclinic License — Raazi 9 Daniyal Plaza',
    titleUr: 'پی ایچ سی پولی کلینک لائسنس — رازی ۹ دانیال پلازہ',
    issuingAuthorityEn: 'Punjab Healthcare Commission (Licensing & Accreditation)',
    issuingAuthorityUr: 'پنجاب ہیلتھ کیئر کمیشن',
    licenseNumber: 'PHC Licensed, Regular Category-I License 2025',
    categoryEn: 'Multi-Specialty Polyclinic & Collection Center',
    categoryUr: 'ملٹی سپیشلٹی پولی کلینک و سیمپل کلیکشن سینٹر',
    validityEn: 'Licensed (2025)',
    validityUr: 'فعال لائسنس ۲۰۲۵',
    addressEn: 'Rh9 Daniyal Plaza, Chandni Chowk, Rawalpindi',
    addressUr: 'آر ایچ ۹، دانیال پلازہ، چاندنی چوک، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/Alkhidmat Poly clinical Raazi 9 PL License.pdf',
    status: 'active',
    descriptionEn: 'Licensed multi-specialty consultant OPD suites and computerized clinical diagnostic sample collection point.',
    descriptionUr: 'ماہر کنسلٹنٹس او پی ڈی کلینکس اور جدید کمپیوٹرائزڈ کلیکشن سینٹر کا لائسنس۔'
  },
  {
    id: 'phc-eye-dialysis-center',
    titleEn: 'PHC Certificate — Eye Clinic & Renal Dialysis Center',
    titleUr: 'پی ایچ سی تصدیق نامہ — آئی کلینک و رینل ڈائیلاسز سینٹر',
    issuingAuthorityEn: 'Punjab Healthcare Commission Act 2010',
    issuingAuthorityUr: 'پنجاب ہیلتھ کیئر کمیشن',
    licenseNumber: 'No. PHC/L&A/2024/85629',
    categoryEn: 'Specialized Ophthalmology & Dialysis Center',
    categoryUr: 'خصوصی شعبہ امراض چشم و گردہ ڈائیلاسز',
    validityEn: 'Registered & Certified (2024)',
    validityUr: 'رجسٹرڈ و تصدیق شدہ',
    addressEn: '9-B/1, Satellite Town, Rawalpindi',
    addressUr: '۹-بی/۱، سیٹلائٹ ٹاؤن، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/Eye _ Dialysis Center_PHC Certificate_R-85629_2024_07_26.pdf',
    status: 'certified',
    descriptionEn: 'Accreditation for phacoemulsification eye surgery, laser retinography, and high-flux hemodialysis machines with dedicated water treatment plant.',
    descriptionUr: 'فیکو آئی سرجری، لیزر اور سنٹرلائزڈ آر او پلانٹ سے لیس ڈائیلاسز یونٹ کی منظوری۔'
  },
  {
    id: 'phc-diagnostic-collection',
    titleEn: 'PHC Registration — Diagnostic Collection Center',
    titleUr: 'پی ایچ سی رجسٹریشن — تشخیصی کلیکشن سینٹر',
    issuingAuthorityEn: 'Punjab Healthcare Commission',
    issuingAuthorityUr: 'پنجاب ہیلتھ کیئر کمیشن',
    licenseNumber: 'No. PHC/L&A/2025/90735',
    categoryEn: 'Standard Diagnostic Collection Center',
    categoryUr: 'تشخیصی کلیکشن سینٹر',
    validityEn: 'Registered (2025)',
    validityUr: 'رجسٹرڈ ۲۰۲۵',
    addressEn: 'House 127-B, Street 7, Chaman Zaar Colony, Near RMC, Rawalpindi',
    addressUr: 'مکان ۱۲۷-بی، گلی ۷، چمن زار کالونی، نزد آر ایم سی، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/Collection Center.pdf',
    status: 'active',
    descriptionEn: 'Official diagnostic sample collection facility meeting strict bio-safety, cold-chain preservation, and barcode traceability protocols.',
    descriptionUr: 'بائیو سیفٹی، کولڈ چین اور بار کوڈ سسٹم کے مطابق تشخیصی سیمپلز کی وصولی کا سینٹر۔'
  },
  {
    id: 'iso-9001-certification',
    titleEn: 'ISO 9001:2015 International Quality Management System',
    titleUr: 'آئی ایس او ۹۰۰۱:۲۰۱۵ بین الاقوامی کوالٹی مینجمنٹ سرٹیفیکیشن',
    issuingAuthorityEn: 'International Organization for Standardization (ISO)',
    issuingAuthorityUr: 'انٹرنیشنل آرگنائزیشن فار اسٹینڈرڈائزیشن',
    licenseNumber: 'ISO 9001:2015 Certified',
    categoryEn: 'Hospital Management & Clinical Laboratory Services',
    categoryUr: 'ہسپتال مینجمنٹ و کلینیکل لیبارٹری سروسز',
    validityEn: 'Active Certified Standard',
    validityUr: 'فعال تصدیق شدہ معیار',
    addressEn: 'Al-Khidmat Raazi Hospital, Chandni Chowk, Rawalpindi',
    addressUr: 'الخدمت رازی ہسپتال، چاندنی چوک، راولپنڈی',
    pdfDownloadUrl: '/documents/licenses/Main Lab PHC Provisional License.pdf',
    status: 'certified',
    descriptionEn: 'International certification validating standardized patient care processes, automated analytical precision in pathology, and institutional quality governance.',
    descriptionUr: 'بین الاقوامی معیار کے مطابق مریضوں کے علاج اور لیب ٹیسٹوں کی شفافیت و درستگی کا تصدیق نامہ۔'
  },
  {
    id: 'cpsp-accreditation',
    titleEn: 'College of Physicians and Surgeons Pakistan (CPSP) — PG Training',
    titleUr: 'کالج آف فزیشنز اینڈ سرجنز پاکستان (سی پی ایس پی) — پوسٹ گریجویٹ ٹریننگ',
    issuingAuthorityEn: 'College of Physicians and Surgeons Pakistan (CPSP)',
    issuingAuthorityUr: 'کالج آف فزیشنز اینڈ سرجنز پاکستان',
    licenseNumber: 'CPSP Recognized Post-Graduate Institute',
    categoryEn: 'FCPS Post-Graduate Residency Training',
    categoryUr: 'ایف سی پی ایس ریزیڈنسی ٹریننگ انسٹیٹیوٹ',
    validityEn: 'Recognized Residency Institute',
    validityUr: 'تسلیم شدہ تدریسی ہسپتال',
    addressEn: 'Al-Khidmat Raazi Hospital, Rawalpindi',
    addressUr: 'الخدمت رازی ہسپتال، راولپنڈی',
    status: 'certified',
    descriptionEn: 'Accredited post-graduate residency center for FCPS in Paediatrics and FCPS in Obstetrics & Gynaecology with PM&DC recognized faculty.',
    descriptionUr: 'شعبہ امراض اطفال (پیڈیاٹرکس) اور شعبہ گائنی و زچگی میں ایف سی پی ایس پوسٹ گریجویٹ ٹریننگ کی باقاعدہ منظوری۔'
  }
]
