export interface NewsArticle {
  id: string
  slug: string
  titleEn: string
  titleUr: string
  categoryEn: string
  categoryUr: string
  date: string
  excerptEn: string
  excerptUr: string
  bodyEn: string[]
  bodyUr: string[]
  authorEn: string
  authorUr: string
}

export const NEWS_DATA: NewsArticle[] = [
  {
    id: 'news-diagnostic-upgrade',
    slug: 'diagnostic-laboratory-equipment-upgrade',
    titleEn: 'Installation of Advanced Automated Clinical Chemistry Analyzer at Main Campus',
    titleUr: 'مرکزی کیمپس میں جدید خودکار کلینیکل کیمسٹری اینالائزر کی تنصیب',
    categoryEn: 'Hospital Operations',
    categoryUr: 'ہسپتال اپ ڈیٹس',
    date: 'September 24, 2026',
    excerptEn: 'Al-Khidmat Raazi Hospital has upgraded its central diagnostic laboratory with high-throughput analyzers, reducing reporting turnaround times for acute cardiac and renal profiles.',
    excerptUr: 'الخدمت رازی ہسپتال نے تشخیصی لیبارٹری میں جدید خودکار مشینیں نصب کر دی ہیں جن سے دل اور گردوں کے ہنگامی ٹیسٹس کی رپورٹس مزید تیزی اور درستگی سے فراہم ہوں گی۔',
    bodyEn: [
      'As part of ongoing patient care enhancements, Al-Khidmat Raazi Hospital has completed the installation and validation of advanced automated diagnostic equipment at the Chandni Chowk main campus laboratory.',
      'The newly integrated analytical platform expands testing capacity to over 800 tests per hour while adhering to strict internal quality controls. Routine renal, hepatic, and cardiac biomarker results are now processed within verified same-day turnarounds.',
      'Patients may collect printed reports from the ground floor delivery desk or view verified digital reports through our SMS notification link.'
    ],
    bodyUr: [
      'مریضوں کی سہولت کے پیش نظر الخدمت رازی ہسپتال کے چاندنی چوک کیمپس میں جدید تشخیصی آلات کی تنصیب مکمل کر لی گئی ہے۔',
      'اس نئے سسٹم سے فی گھنٹہ ۸۰۰ سے زائد ٹیسٹ مکمل درستگی اور کوالٹی کنٹرول کے ساتھ ممکن ہو گئے ہیں۔ گردے، جگر اور دل کے ہنگامی ٹیسٹس کی رپورٹس اسی روز دستیاب ہوتی ہیں۔',
      'مریض اپنی پرنٹ شدہ رپورٹس گراؤنڈ فلور کاؤنٹر سے حاصل کر سکتے ہیں یا موبائل ایس ایم ایس کے ذریعے ڈیجیٹل طور پر دیکھ سکتے ہیں۔'
    ],
    authorEn: 'Raazi Hospital Laboratory Services',
    authorUr: 'رازی ہسپتال شعبہ تشخیصی لیبارٹری',
  },
  {
    id: 'news-maternal-child-expansion',
    slug: 'expanded-mother-child-care-wing',
    titleEn: 'Expanded Mother & Child Inpatient Care Wing Commissioned on Floor 2',
    titleUr: 'دوسری منزل پر ماں اور بچے کے انڈور وارڈ کی باضابطہ توسیع',
    categoryEn: 'Facility Expansion',
    categoryUr: 'توسیع سہولیات',
    date: 'August 18, 2026',
    excerptEn: 'The maternal and neonatal healthcare complex on Floor 2 has added dedicated nursery incubators and private post-delivery recovery suites.',
    excerptUr: 'دوسری منزل پر زچگی اور نوزائیدہ بچوں کے لیے مزید انکیوبیٹرز اور پرائیویٹ ریکوری کمروں کا اضافہ کر دیا گیا ہے۔',
    bodyEn: [
      'Alkhidmat Foundation has inaugurated the expanded maternal wing at Raazi Hospital Rawalpindi to meet growing community demand for safe obstetrics care.',
      'The facility features fully sanitized labor rooms, cardiotocography monitoring, and an adjoining Neonatal Intensive Care Unit (NICU) with dedicated phototherapy units and warmers.',
      'All services remain staffed by licensed female obstetricians, pediatricians, and certified mid-wives around the clock.'
    ],
    bodyUr: [
      'الخدمت فاؤنڈیشن کے زیر انتظام رازی ہسپتال راولپنڈی میں زچگی و نومولود نگہداشت کے شعبے کو وسعت دی گئی ہے۔',
      'اس نئے یونٹ میں جدید لیبر رومز، فیٹل مانیٹرنگ اور متصل این آئی سی یو شامل ہیں جہاں نوزائیدہ بچوں کے لیے انکیوبیٹرز میسر ہیں۔',
      'خواتین مریضوں کے لیے لیڈی ڈاکٹرز اور نرسنگ اسٹاف چوبیس گھنٹے تعینات رہتا ہے۔'
    ],
    authorEn: 'Department of Obstetrics & Pediatrics',
    authorUr: 'شعبہ امراض نسواں و اطفال',
  },
  {
    id: 'news-free-medical-camp',
    slug: 'free-specialist-medical-camp-chandni-chowk',
    titleEn: 'Over 1,200 Patients Served at Community Eye & General Health Screening Camp',
    titleUr: 'کمیونٹی فری میڈیکل و آئی کیمپ میں ۱۲۰۰ سے زائد مریضوں کا معائنہ',
    categoryEn: 'Community Health',
    categoryUr: 'عوامی بہبود',
    date: 'July 10, 2026',
    excerptEn: 'Specialist physicians conducted free consultations, blood glucose screenings, and eye pressure examinations for deserving Twin Cities residents.',
    excerptUr: 'راولپنڈی کے مستحق شہریوں کے لیے مفت میڈیکل کیمپ میں ماہر ڈاکٹروں نے معائنہ، شوگر ٹیسٹ اور آنکھوں کی جانچ مفت فراہم کی۔',
    bodyEn: [
      'In line with the mission of accessible healthcare, Raazi Hospital organized a comprehensive one-day free medical camp at the Chandni Chowk facility.',
      'Specialists in Cardiology, Ophthalmology, Pediatrics, and Orthopedics performed clinical evaluations. Free baseline diagnostic tests and subsidized medications were distributed through the hospital welfare department.',
      'Patients requiring advanced surgical care were registered for Zakat welfare fund support.'
    ],
    bodyUr: [
      'سب کے لیے صحت کے مشن کے تحت رازی ہسپتال میں ایک روزہ مفت طبی کیمپ کا انعقاد کیا گیا۔',
      'امراض قلب، آنکھوں، بچوں اور ہڈی و جوڑ کے کنسلٹنٹس نے مریضوں کا معائنہ کیا۔ مفت شوگر ٹیسٹ اور ادویات فراہم کی گئیں۔',
      'آپریشن کے مستحق مریضوں کو رازی زکوٰۃ ویلفیئر فنڈ میں مفت سرجری کے لیے رجسٹر کیا گیا۔'
    ],
    authorEn: 'Alkhidmat Patient Welfare Division',
    authorUr: 'الخدمت مریض فلاحی شعبہ',
  },
]

export function getNewsBySlug(slug: string): NewsArticle | undefined {
  return NEWS_DATA.find((item) => item.slug === slug || item.id === slug)
}
