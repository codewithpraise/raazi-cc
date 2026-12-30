export interface ClinicalService {
  id: string
  slug: string
  nameEn: string
  nameUr: string
  categoryEn: string
  categoryUr: string
  plainDescriptionEn: string
  plainDescriptionUr: string
  fullDescriptionEn: string
  fullDescriptionUr: string
  highlightsEn: string[]
  highlightsUr: string[]
  whatToExpectEn: string[]
  whatToExpectUr: string[]
  preparationEn: string
  preparationUr: string
  locationEn: string
  locationUr: string
  facilitySlug: string
  buildingSlug: string
  floorSlug: string
  roomInfoEn: string
  roomInfoUr: string
  timingEn: string
  timingUr: string
  departmentSlug?: string
  doctorSlugs: string[]
  phone: string
  walkIn: boolean
  is247: boolean
  faqs: {
    qEn: string
    qUr: string
    aEn: string
    aUr: string
  }[]
}

export const SERVICES_DATA: ClinicalService[] = [
  {
    id: 'emergency',
    slug: 'emergency',
    nameEn: '24/7 Emergency & Acute Trauma Resuscitation',
    nameUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما نگہداشت',
    categoryEn: 'Acute Critical Care',
    categoryUr: 'فوری ہنگامی نگہداشت',
    plainDescriptionEn: 'Immediate, round-the-clock medical care for critical accidents, severe injuries, and sudden health crises.',
    plainDescriptionUr: 'شدید حادثات، دل کے دورے اور اچانک بیماری کے لیے چوبیس گھنٹے فوری طبی امداد۔',
    fullDescriptionEn: 'The Emergency Department at Raazi Hospital operates 24 hours a day, 7 days a week, providing rapid emergency response, bedside stabilization, and 24/7 on-call specialist surgical care.',
    fullDescriptionUr: 'الخدمت رازی ہسپتال کا ایمرجنسی وارڈ چوبیس گھنٹے کھلا رہتا ہے، جہاں تربیت یافتہ ڈاکٹرز اور نرسنگ اسٹاف فوری زندگی بچانے والی نگہداشت فراہم کرتے ہیں۔',
    highlightsEn: [
      'Direct ground-level ambulance ramp and stretcher access',
      'Immediate bedside digital ECG, ultrasound, and vitals monitoring',
      'Dedicated resuscitation and acute stabilization bays',
      'On-call specialist surgeons and physicians 24 hours a day'
    ],
    highlightsUr: [
      'براہ راست ایمبولینس ریمپ اور اسٹریچر داخلہ',
      'فوری بیڈ سائیڈ ڈیجیٹل ای سی جی اور الٹراساؤنڈ',
      'ہنگامی نگہداشت اور ٹراما بیڈز',
      'چوبیس گھنٹے آن کال ماہر سرجنز اور فزیشنز'
    ],
    whatToExpectEn: [
      'Arrive directly through Gate 1 without pre-booking or waiting for appointments',
      'An emergency medical officer evaluates your vitals within seconds of arrival',
      'Immediate stabilization, oxygen therapy, or IV medications are administered',
      'Senior specialist consultant is dispatched for acute medical or surgical requirements'
    ],
    whatToExpectUr: [
      'گیٹ ۱ سے براہ راست تشریف لائیں، کسی پیشگی اپائنٹمنٹ کی ضرورت نہیں',
      'آمد کے فوراً بعد میڈیکل آفیسر نبض اور بلڈ پریشر چیک کرتا ہے',
      'ضرورت پڑنے پر فوری آکسیجن یا ڈرپ لگائی جاتی ہے',
      'پیچیدہ صورتحال میں سینیئر ماہر ڈاکٹر کو طلب کیا جاتا ہے'
    ],
    preparationEn: 'No prior preparation or appointment needed. Bring any existing prescription or CNIC if readily available, but do not delay arrival for documents.',
    preparationUr: 'کسی پیشگی تیاری کی ضرورت نہیں۔ شناختی کارڈ یا پرانے نسخہ جات اگر آسانی سے دستیاب ہوں تو لے آئیں ورنہ تاخیر مت کریں۔',
    locationEn: 'Main Hospital · Ground Floor · Emergency Wing (Gate 1)',
    locationUr: 'مرکزی ہسپتال · گراؤنڈ فلور · ایمرجنسی ونگ (گیٹ ۱)',
    facilitySlug: 'main-hospital',
    buildingSlug: 'main-block',
    floorSlug: 'ground',
    roomInfoEn: 'Ground Floor, Direct Access through Gate 1',
    roomInfoUr: 'گراؤنڈ فلور، گیٹ ۱ سے براہ راست داخلہ',
    timingEn: '24 Hours · 7 Days a Week (Always Open)',
    timingUr: 'چوبیس گھنٹے، ہفتے کے ساتوں دن',
    departmentSlug: 'cardiology',
    doctorSlugs: ['dr-muhammad-tariq', 'dr-bilal-raza'],
    phone: '051-111-122-333',
    walkIn: true,
    is247: true,
    faqs: [
      {
        qEn: 'Do I need to make an appointment before coming to Emergency?',
        qUr: 'کیا ایمرجنسی آنے کے لیے پہلے کال یا اپائنٹمنٹ ضروری ہے؟',
        aEn: 'No. Walk-in and ambulance arrivals are received immediately 24 hours a day.',
        aUr: 'نہیں۔ ایمرجنسی میں بغیر کسی پیشگی اطلاع کے مریض کا فوری معائنہ شروع کیا جاتا ہے۔',
      },
    ],
  },
  {
    id: 'outpatient-clinics',
    slug: 'outpatient-clinics',
    nameEn: 'Specialist Outpatient Clinics (OPD)',
    nameUr: 'ماہر معالجین او پی ڈی کلینکس',
    categoryEn: 'Consultations',
    categoryUr: 'معائنہ و کلینکس',
    plainDescriptionEn: 'Consultations with certified senior physicians and surgeons across clinical specialties and departments.',
    plainDescriptionUr: 'طبی و سرجیکل شعبہ جات کے سینئر ڈاکٹرز اور سرجنز سے تفصیلی طبی مشورہ اور معائنہ۔',
    fullDescriptionEn: 'The Outpatient Department (OPD) hosts clinical sessions from 8:00 AM to 10:00 PM Monday through Saturday, covering cardiology, pediatrics, orthopedics, gynaecology, internal medicine, neurology, and surgery.',
    fullDescriptionUr: 'صبح ۸ سے رات ۱۰ بجے تک تمام بڑے شعبوں کے ڈاکٹرز مریضوں کا تسلی بخش معائنہ کرتے ہیں۔',
    highlightsEn: [
      'Over 150 specialist doctors and consultants across all disciplines',
      'Organized token and queue management to respect patient time',
      'Accessible wheelchair elevators and dedicated waiting lounges',
      'Affordable consultation fees with full Zakat coverage for eligible patients'
    ],
    highlightsUr: [
      '۱۵۰ سے زائد تصدیق شدہ ماہر معالجین',
      'منظم ٹوکن سسٹم اور بیٹھنے کا صاف ستھرا انتظار گاہ',
      'وہیل چیئر اور لفٹ کی سہولت',
      'مناسب فیس اور مستحق افراد کا مفت علاج'
    ],
    whatToExpectEn: [
      'Take an OPD token at the central registration desk at Main Hospital Block R-2',
      'Proceed to the designated clinic room in Block R-2 / Block R-3',
      'Consult with the specialist doctor who conducts physical examination and prescribes management plan'
    ],
    whatToExpectUr: [
      'مرکزی رجسٹریشن کاؤنٹر سے ٹوکن اور پرچی بنوائیں',
      'متعلقہ بلاک میں کلینک روم کے باہر تشریف رکھیں',
      'ڈاکٹر تفصیلی معائنہ کر کے ادویات اور رہنمائی فراہم کرے گا'
    ],
    preparationEn: '',
    preparationUr: '',
    locationEn: 'Block R-2 (OPD Complex) & Block R-3 (Ambulatory)',
    locationUr: 'بلاک R-2 (او پی ڈی کمپلیکس) و بلاک R-3 (ایمبولیٹری)',
    facilitySlug: 'main-hospital',
    buildingSlug: 'block-r2',
    floorSlug: 'opd-clinics',
    roomInfoEn: 'Block R-2 & R-3 Specialist Clinics',
    roomInfoUr: 'بلاک R-2 اور R-3 سپیشلسٹ کلینکس',
    timingEn: 'Mon – Sat: 8:00 AM – 10:00 PM (plus Sunday Clinic)',
    timingUr: 'پیر تا ہفتہ: صبح ۸ تا رات ۱۰ بجے (مع اتوار کلینک)',
    departmentSlug: 'medicine',
    doctorSlugs: ['dr-usman-zafar', 'dr-naveed-butt', 'dr-hassaan-zia', 'dr-raffia-shahid'],
    phone: '051-111-122-333',
    walkIn: true,
    is247: false,
    faqs: [
      {
        qEn: 'Can I see a doctor without prior appointment?',
        qUr: 'کیا بغیر وقت طے کیے بھی ڈاکٹر کو دکھایا جا سکتا ہے؟',
        aEn: 'Yes, OPD registration issues walk-in tokens on a first-come, first-served basis during clinic hours.',
        aUr: 'جی ہاں، ہسپتال آمد پر ٹوکن لے کر اسی وقت معائنہ کروایا جا سکتا ہے۔',
      },
    ],
  },
  {
    id: 'diagnostic-centre',
    slug: 'diagnostic-centre',
    nameEn: 'Al-Khidmat Raazi Diagnostic & Blood Bank',
    nameUr: 'الخدمت رازی ڈائگنوسٹک و بلڈ بینک',
    categoryEn: 'Diagnostics',
    categoryUr: 'تشخیص و لیب',
    plainDescriptionEn: 'Comprehensive 349 verified blood, urine, hormone, and culture tests with official 2026 TAT reporting speeds and subsidized non-profit rates.',
    plainDescriptionUr: 'خون، پیشاب، ہارمونز اور کلچر کے ۳۴۹ مصدقہ ٹیسٹ جن کی مستند رپورٹس جدید ترین خودکار مشینوں سے اسی روز فراہم کی جاتی ہیں۔',
    fullDescriptionEn: 'Equipped with advanced automated diagnostic analyzers and an integrated blood bank, Al-Khidmat Raazi Diagnostics delivers comprehensive diagnostic testing with barcode tracking and accurate turnaround times.',
    fullDescriptionUr: 'جدید ترین خودکار تشخیصی اینالائزرز اور بلڈ بینک کی سہولیات سے لیس، الخدمت رازی ڈائگنوسٹکس بارکوڈ ٹریکنگ کے تحت بروقت اور مستند ٹیسٹنگ کی خدمات فراہم کرتا ہے۔',
    highlightsEn: [
      'Advanced automated diagnostic analyzers and fully integrated blood bank',
      '349 verified diagnostic tests with published 2026 turnaround times (TAT)',
      'Automated sample barcode tracking to prevent sample mix-ups',
      'Immediate stat reporting (1–2 hrs) for critical cardiac and emergency panels',
      'Direct online report retrieval via official Alkhidmat lab portal',
      'Subsidized non-profit rates with Alkhidmat Foundation Zakat assistance'
    ],
    highlightsUr: [
      'جدید خودکار تشخیصی اینالائزرز اور مکمل بلڈ بینک کی سہولت',
      '۳۴۹ مصدقہ پیتھالوجی ٹیسٹ اور آفیشل ۲۰۲۶ رپورٹنگ اوقات (TAT)',
      'نمونہ جات کی خودکار بارکوڈ ٹریکنگ تاکہ غلطی کا امکان صفر ہو',
      'ایمرجنسی و کارڈیک ٹیسٹس کی فوری ۱ تا ۲ گھنٹے میں رپورٹنگ',
      'الخدمت کے آفیشل پورٹل سے فوری آن لائن رپورٹ ڈاؤن لوڈ',
      'مستحقین کے لیے زکوٰۃ ویلفیئر فنڈ سے رعایتی علاج'
    ],
    whatToExpectEn: [
      'Obtain laboratory token at the central phlebotomy reception',
      'Proceed to Phlebotomy Desk where sample is drawn and barcoded instantly',
      'Receive an official computerized receipt with unique MR Number and exact reporting TAT',
      'Download your verified report online or collect printed report at the delivery desk'
    ],
    whatToExpectUr: [
      'استقبالیہ سے لیب ٹوکن حاصل کریں اور بارکوڈ سلپ بنوائیں',
      'سیمپلنگ کاؤنٹر پر ماہر عملہ خون کا نمونہ لے کر فوری بارکوڈ چسپاں کرے گا',
      'رپورٹ حاصل کرنے کا مقررہ وقت (TAT) اور کمپیوٹرائزڈ رسید حاصل کریں',
      'ہسپتال سے رپورٹ وصول کریں یا گھر بیٹھے ویب سائٹ سے آن لائن ڈاؤن لوڈ کریں'
    ],
    preparationEn: 'Fasting tests (Fasting Blood Sugar, Lipid Profile, Uric Acid, Fasting Insulin) require 8 to 12 hours of fasting. Plain water is permitted. For routine CBC, ESR, or emergency enzymes, fasting is not required.',
    preparationUr: 'شوگر اور لپڈ پروفائل کے لیے ۸ تا ۱۲ گھنٹے کا فاقہ لازمی ہے۔ سادہ پانی پیا جا سکتا ہے۔ سی بی سی یا ہنگامی ٹیسٹس کے لیے فاقہ ضروری نہیں۔',
    locationEn: 'Al-Khidmat Raazi Diagnostics · 9-B-1 Satellite Town Rawalpindi',
    locationUr: 'الخدمت رازی ڈائگنوسٹکس · ۹-بی-۱ سیٹلائٹ ٹاؤن راولپنڈی',
    facilitySlug: 'main-hospital',
    buildingSlug: 'main-block',
    floorSlug: 'ground',
    roomInfoEn: 'Al-Khidmat Raazi Diagnostics, 9-B-1 Satellite Town (Ground Floor)',
    roomInfoUr: 'الخدمت رازی ڈائگنوسٹکس، ۹-بی-۱ سیٹلائٹ ٹاؤن (گراؤنڈ فلور)',
    timingEn: 'Sampling: 24/7 Round the Clock · Reporting: 8:00 AM – 10:00 PM',
    timingUr: 'سیمپل کلیکشن: چوبیس گھنٹے · رپورٹس فراہمی: صبح ۸ تا رات ۱۰',
    doctorSlugs: [],
    phone: '051-111-122-333',
    walkIn: true,
    is247: true,
    faqs: [
      {
        qEn: 'Can I view or download my lab report online?',
        qUr: 'کیا میں اپنی لیب رپورٹ آن لائن دیکھ اور ڈاؤن لوڈ کر سکتا ہوں؟',
        aEn: 'Yes! Enter your MR number and receipt token on our official Lab Report Portal to retrieve certified digital PDF reports anytime.',
        aUr: 'جی ہاں، آپ اپنے بل یا پرچی کے ٹوکن نمبر کے ذریعے الخدمت کی سرکاری ویب سائٹ سے رپورٹ فوری ڈاؤن لوڈ کر سکتے ہیں۔',
      },
      {
        qEn: 'Can I get lab sample taken at night?',
        qUr: 'کیا رات کے وقت لیب ٹیسٹ کا سیمپل دیا جا سکتا ہے؟',
        aEn: 'Yes, emergency and routine sample collection counters operate 24 hours a day with round-the-clock phlebotomists.',
        aUr: 'جی ہاں، ایمرجنسی اور روٹین نمونہ جات کے لیے کاؤنٹر چوبیس گھنٹے کھلا رہتا ہے۔',
      },
      {
        qEn: 'What diagnostic facilities and technologies are available?',
        qUr: 'تشخیص کے لیے کیا سہولیات اور ٹیکنالوجی دستیاب ہیں؟',
        aEn: 'Our diagnostic wing operates fully automated clinical pathology analyzers, blood banking services, and barcode-tracked sample processing for accurate, rapid reporting.',
        aUr: 'ہماری تشخیصی لیبارٹری جدید خودکار کلینیکل اینالائزرز، بلڈ بینک اور بارکوڈ ٹریکنگ کے ساتھ درست اور تیز رفتار نتائج فراہم کرتی ہے۔',
      },
    ],
  },
  {
    id: 'radiology',
    slug: 'radiology',
    nameEn: 'Radiology & Medical Imaging Suite',
    nameUr: 'شعبہ ریڈیالوجی و میڈیکل امیجنگ',
    categoryEn: 'Imaging & Scans',
    categoryUr: 'تشخیص و ایکسرے',
    plainDescriptionEn: 'High-resolution digital X-rays and color Doppler ultrasound scans performed by licensed radiologists.',
    plainDescriptionUr: 'جدید ڈیجیٹل ایکسرے اور الٹراساؤنڈ کی سہولت، مستند ریڈیالوجسٹ کی نگرانی میں۔',
    fullDescriptionEn: 'The Radiology Department delivers computerized digital radiography (CR/DR) with low radiation dose, obstetric color ultrasound, abdominal imaging, and echocardiography.',
    fullDescriptionUr: 'کم تابکاری والے جدید ڈیجیٹل ایکسرے، پیٹ اور گردوں کا الٹراساؤنڈ، اور دوران حمل بچے کی سلامتی کا معائنہ۔',
    highlightsEn: [
      'High-resolution digital flat-panel detector X-rays',
      'Obstetric and abdominal color Doppler ultrasound machines',
      'Immediate films and digital image archiving',
      'Female sonographers available for female patient comfort'
    ],
    highlightsUr: [
      'ہائی ریزولوشن جدید ڈیجیٹل ایکسرے',
      'کلر ڈوپلر الٹراساؤنڈ مشینیں',
      'فوری رپورٹ اور فلم کی فراہمی',
      'خواتین مریضوں کے لیے لیڈی سونوگرافر کی موجودگی'
    ],
    whatToExpectEn: [
      'Register at the radiology desk on the Ground Floor',
      'For ultrasound, follow preparatory fluid instructions given by staff',
      'Procedure takes 10 to 20 minutes in a private examination room',
      'Radiologist reviews scan and issues printed report within 30–60 minutes'
    ],
    whatToExpectUr: [
      'گراؤنڈ فلور پر ریڈیالوجی کاؤنٹر پر پرچی بنوائیں',
      'الٹراساؤنڈ کے لیے عملے کی ہدایات کے مطابق پانی پئیں',
      'معائنے میں ۱۰ سے ۲۰ منٹ لگتے ہیں',
      'مستند ڈاکٹر رپورٹ تیار کر کے پرنٹ فراہم کرتا ہے'
    ],
    preparationEn: 'Pelvic and urinary bladder ultrasound requires a full bladder (drink 3-4 glasses of water 45 minutes prior). Upper abdominal ultrasound requires 6 hours fasting. Routine chest X-rays require removing metal ornaments.',
    preparationUr: 'مثانے اور پیٹ کے الٹراساؤنڈ کے لیے پیشاب کی حاجت اور پانی پینا ضروری ہے۔ چھاتی کے ایکسرے کے لیے گلے سے زیورات ہٹائیں۔',
    locationEn: 'Blocks R-4, R-5 & R-6 · Satellite Town, Rawalpindi',
    locationUr: 'بلاک R-4، R-5 اور R-6 · سیٹلائٹ ٹاؤن راولپنڈی',
    facilitySlug: 'main-hospital',
    buildingSlug: 'main-block',
    floorSlug: 'ground',
    roomInfoEn: 'Diagnostic Center (R-4), Gyne Block (R-5), Surgical Block (R-6)',
    roomInfoUr: 'تشخیصی مرکز (R-4)، گائنی بلاک (R-5)، سرجیکل بلاک (R-6)',
    timingEn: 'Mon – Sat: 8:00 AM – 10:00 PM (Emergency X-ray 24/7)',
    timingUr: 'پیر تا ہفتہ: صبح ۸ تا رات ۱۰ (ایمرجنسی ایکسرے ۲۴ گھنٹے)',
    departmentSlug: '',
    doctorSlugs: [],
    phone: '051-111-122-333',
    walkIn: true,
    is247: false,
    faqs: [
      {
        qEn: 'Are female patients examined by a female ultrasound doctor?',
        qUr: 'کیا خواتین کے الٹراساؤنڈ کے لیے لیڈی ڈاکٹر موجود ہیں؟',
        aEn: 'Yes, female sonologists and female medical chaperones are present during female scans.',
        aUr: 'جی ہاں، خواتین مریضوں کے الٹراساؤنڈ کے لیے لیڈی ڈاکٹر اور نرس موجود ہوتی ہیں۔',
      },
    ],
  },
  {
    id: 'pharmacy',
    slug: 'pharmacy',
    nameEn: 'Al-Khidmat Raazi Pharmacy',
    nameUr: 'الخدمت رازی فارمیسی',
    categoryEn: 'Medicines & Supplies',
    categoryUr: 'ادویات و ڈسپنسری',
    plainDescriptionEn: 'Genuine, temperature-controlled medicines, surgical disposables, and pediatric formulations at subsidized prices.',
    plainDescriptionUr: 'مستند اور معیاری ادویات، سرجیکل سامان اور ویکسین مناسب رعایتی نرخوں پر چوبیس گھنٹے دستیاب۔',
    fullDescriptionEn: 'Raazi Hospital Pharmacy maintains direct pharmaceutical sourcing with strict temperature and cold-chain compliance. Medicines prescribed in emergency and OPD are available on-site immediately.',
    fullDescriptionUr: 'ادویات کا کولڈ چین سسٹم، انسولین اور ویکسین کے لیے مخصوص ریفریجریٹر اور مستند ادویات کی فوری فراہمی۔',
    highlightsEn: [
      'Strict cold-chain monitoring for insulins and vaccines',
      'Authentic registered pharmaceutical brands only',
      'Zakat and patient welfare subsidy counter integration',
      'Open 24 hours a day, 365 days a year'
    ],
    highlightsUr: [
      'ویکسین اور انسولین کے لیے معیاری کولڈ چین',
      'سو فیصد اصل اور رجسٹرڈ ادویات',
      'مستحق مریضوں کے لیے ویلفیئر فنڈ کی سہولت',
      'چوبیس گھنٹے ہر دن کھلی فارمیسی'
    ],
    whatToExpectEn: [
      'Present original prescription from Raazi consultant or outside licensed doctor',
      'Pharmacist verifies dosage, strength, and administration guidance',
      'Receive properly labeled medicines with timing and cautionary instructions'
    ],
    whatToExpectUr: [
      'ڈاکٹر کا اصل نسخہ پیش کریں',
      'فارماسسٹ دوا کے استعمال اور خوراک کی تصدیق کرے گا',
      'دوا کے استعمال کا طریقہ سمجھا کر مہر شدہ رسید دی جائے گی'
    ],
    preparationEn: '',
    preparationUr: '',
    locationEn: 'Main Hospital · Ground Floor · Main Entrance Lobby',
    locationUr: 'مرکزی ہسپتال · گراؤنڈ فلور · مین لابی',
    facilitySlug: 'main-hospital',
    buildingSlug: 'main-block',
    floorSlug: 'ground',
    roomInfoEn: 'Ground Floor Lobby, immediately left of Main Entrance',
    roomInfoUr: 'گراؤنڈ فلور لابی، مرکزی دروازے کے فوراً بائیں طرف',
    timingEn: '24 Hours · 7 Days a Week',
    timingUr: 'چوبیس گھنٹے، ہفتے کے ساتوں دن',
    doctorSlugs: [],
    phone: '051-111-122-333',
    walkIn: true,
    is247: true,
    faqs: [
      {
        qEn: 'Are outside prescriptions accepted at the pharmacy?',
        qUr: 'کیا باہر کے ڈاکٹر کا نسخہ بھی قبول کیا جاتا ہے؟',
        aEn: 'Yes, valid prescriptions from any PMDC-registered physician are dispensed.',
        aUr: 'جی ہاں، کسی بھی رجسٹرڈ ڈاکٹر کے نسخے پر ادویات دی جاتی ہیں۔',
      },
    ],
  },
]

export function getServiceBySlug(slug: string): ClinicalService | undefined {
  return SERVICES_DATA.find((srv) => srv.slug === slug || srv.id === slug)
}
