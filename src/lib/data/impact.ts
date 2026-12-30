export interface ImpactMetric {
  id: string
  labelEn: string
  labelUr: string
  value: string
  numericValue: number
  symbolInlineEn?: string
  symbolInlineUr?: string
  symbolAboveEn?: string
  symbolAboveUr?: string
  suffixEn: string
  suffixUr: string
  descEn: string
  descUr: string
  highlight?: boolean
}

export interface TimelineMilestone {
  year: string
  titleEn: string
  titleUr: string
  descEn: string
  descUr: string
}

export const IMPACT_METRICS: ImpactMetric[] = [
  {
    id: 'safe-births',
    labelEn: 'Safe deliveries',
    labelUr: 'محفوظ ولادتیں',
    value: '90,027',
    numericValue: 90027,
    symbolInlineEn: '+',
    symbolInlineUr: '+',
    suffixEn: '',
    suffixUr: '',
    descEn: 'Total safe deliveries conducted by consultant obstetricians since inception with zero financial barriers.',
    descUr: 'ہسپتال کے آغاز سے اب تک ماہر گائناکالوجسٹس کی زیر نگرانی محفوظ زچگی کی مجموعی تعداد۔',
    highlight: true
  },
  {
    id: 'healthcare-subsidy',
    labelEn: 'Subsidy',
    labelUr: 'سبسڈی',
    value: '11,838.5M',
    numericValue: 11838.5,
    symbolInlineEn: 'PKR',
    symbolInlineUr: 'PKR',
    suffixEn: '',
    suffixUr: '',
    descEn: 'Cost-difference subsidy provided to patients compared to commercial private healthcare tariffs.',
    descUr: 'کمرشل ہسپتالوں کے مقابلے میں ضرورت مند اور عام شہریوں کو فراہم کردہ براہ راست سبسڈی۔',
    highlight: true
  },
  {
    id: 'annual-services',
    labelEn: 'Annual clinical services',
    labelUr: 'سالانہ طبی خدمات',
    value: '702,690',
    numericValue: 702690,
    symbolInlineEn: '+',
    symbolInlineUr: '+',
    suffixEn: '',
    suffixUr: '',
    descEn: 'Medical consultations, surgeries, diagnostic tests, and emergency interventions in 2024-2025.',
    descUr: 'سال ۲۰۲۴-۲۰۲۵ میں فراہم کردہ او پی ڈی، سرجریز، لیب اور ایمرجنسی سروسز کا مجموعہ۔'
  },
  {
    id: 'monthly-opd',
    labelEn: 'Monthly Consultations',
    labelUr: 'ماہانہ او پی ڈی معائنے',
    value: '43,580',
    numericValue: 43580,
    suffixEn: '',
    suffixUr: '',
    descEn: 'Specialist consultations conducted across clinical departments and specialized OPD suites',
    descUr: 'مختلف کلینیکل شعبہ جات میں کنسلٹنٹ ڈاکٹرز کے زیر نگرانی طبی معائنے۔'
  },
  {
    id: 'monthly-lab',
    labelEn: 'Diagnostic Lab Tests / Month',
    labelUr: 'ماہانہ لیبارٹری ٹیسٹ',
    value: '20,514',
    numericValue: 20514,
    suffixEn: '+ / mo',
    suffixUr: '+ ماہانہ',
    descEn: 'Automated 5-part hematology, chemistry, PCR, and bacteriology investigations.',
    descUr: 'خودکار مشینوں پر شفاف اور معیاری تشخیصی لیبارٹری ٹیسٹ۔'
  },
  {
    id: 'monthly-imaging',
    labelEn: 'Ultrasound & X-Ray / Month',
    labelUr: 'ماہانہ الٹراساؤنڈ و ایکسرے',
    value: '9,743',
    numericValue: 9743,
    suffixEn: '+ / mo',
    suffixUr: '+ ماہانہ',
    descEn: 'High-resolution Doppler sonography, 4D obstetric scans, and digital radiographic imaging.',
    descUr: 'جدید ڈوپلر الٹراساؤنڈ اور ڈیجیٹل ایکسرے معائنے۔'
  },
  {
    id: 'pwf-beneficiaries',
    labelEn: 'PWF Free / Subsidized Patients',
    labelUr: 'مفت یا رعایتی علاج کے مستحقین',
    value: '17,017',
    numericValue: 17017,
    suffixEn: ' Patients',
    suffixUr: ' مستحق مریض',
    descEn: 'Financially constrained patients provided complete or partial treatment Fi Sabeelillah via Zakat & Sadaqah.',
    descUr: 'زکوٰۃ و صدقات ویلفیئر فنڈ کے تحت فی سبیل اللہ یا بھاری رعایت کے ساتھ علاج پانے والے مریض۔',
    highlight: true
  },
  {
    id: 'pwf-direct-spend',
    labelEn: 'Patient Welfare Direct Subsidy',
    labelUr: 'براہ راست مریض ویلفیئر اخراجات',
    value: '30.9M',
    numericValue: 30.9,
    suffixEn: 'PKR',
    suffixUr: 'ملین روپے',
    descEn: 'Direct non-repayable medical subsidies dispersed through the Shariah-compliant Patient Welfare Fund.',
    descUr: 'مستحق مریضوں کے ادویات، ٹیسٹ اور سرجری پر براہ راست خرچ کی گئی رقم۔'
  }
]

export function resolveImpactMetricsFromStudio(studio: any): ImpactMetric[] {
  if (!studio || typeof studio !== 'object') return IMPACT_METRICS
  return IMPACT_METRICS.map((base, idx) => {
    const num = idx + 1
    const rawVal = studio[`metric${num}Value`]
    const labelEn = studio[`metric${num}LabelEn`]
    const labelUr = studio[`metric${num}LabelUr`]
    const descEn = studio[`metric${num}DescEn`]
    const descUr = studio[`metric${num}DescUr`]

    if (rawVal === undefined && !labelEn) return base

    let val = rawVal !== undefined ? String(rawVal).trim() : base.value
    let suffixEn = base.suffixEn
    let suffixUr = base.suffixUr
    let symbolInlineEn = base.symbolInlineEn
    let symbolInlineUr = base.symbolInlineUr

    // Format Cards 1-4 (Hero Cards: Big Number + Styled Inline Symbol)
    if (idx < 4) {
      if (val.endsWith('+')) {
        val = val.replace(/\+$/, '').trim()
        symbolInlineEn = '+'
        symbolInlineUr = '+'
      } else if (val.toUpperCase().endsWith('PKR')) {
        val = val.replace(/PKR$/i, '').trim()
        symbolInlineEn = 'PKR'
        symbolInlineUr = 'PKR'
      }
    }

    // Format Cards 5-8 (Secondary Metrics Bar: Value + Badge Pill)
    if (rawVal !== undefined && idx >= 4) {
      if (val.includes('+ / mo') || val.includes('+ /mo') || val.includes('/ mo') || val.includes('/mo')) {
        val = val.replace(/\+?\s*\/\s*mo/i, '').trim()
        suffixEn = '+ / mo'
        suffixUr = '+ ماہانہ'
      } else if (val.toLowerCase().includes('patients')) {
        val = val.replace(/patients/i, '').trim()
        suffixEn = 'Patients'
        suffixUr = 'مستحق مریض'
      } else if (val.toLowerCase().includes('pkr / year') || val.toLowerCase().includes('pkr/year')) {
        val = val.replace(/pkr\s*\/\s*year/i, '').trim()
        suffixEn = 'PKR / Year'
        suffixUr = 'ملین روپے سالانہ'
      } else if (val.toLowerCase().includes('pkr')) {
        val = val.replace(/pkr/i, '').trim()
        suffixEn = 'PKR'
        suffixUr = 'ملین روپے'
      } else {
        // If the user entered a raw value like "9,743+", keep it as-is and empty the pill suffix
        suffixEn = ''
        suffixUr = ''
      }
    }

    return {
      ...base,
      value: val,
      labelEn: labelEn || base.labelEn,
      labelUr: labelUr || base.labelUr,
      descEn: descEn || base.descEn,
      descUr: descUr || base.descUr,
      suffixEn,
      suffixUr,
      symbolInlineEn,
      symbolInlineUr,
    }
  })
}

export const TIMELINE_MILESTONES: TimelineMilestone[] = [
  {
    year: '2006',
    titleEn: 'Modest OPD Inception',
    titleUr: 'بنیادی او پی ڈی کا آغاز',
    descEn: 'Initiated as a humble charitable Outpatient Department at Chandni Chowk with 2 consultation rooms and a big dream to serve humanity.',
    descUr: 'چاندنی چوک پر ۲ کمروں کی ایک چھوٹی او پی ڈی سے خلق خدا کی خدمت کا تاریخی آغاز۔'
  },
  {
    year: '2007',
    titleEn: 'Mother & Child Care Center',
    titleUr: 'مدر اینڈ چائلڈ سنٹر کا قیام',
    descEn: 'Expanded into a dedicated maternal clinic with in-house 24/7 cost-only pharmacy and basic delivery facilities.',
    descUr: 'ماں اور بچے کی صحت کے لیے خصوصی کلینک اور چوبیس گھنٹے فارمیسی کا اضافہ۔'
  },
  {
    year: '2011',
    titleEn: 'Dedicated Maternity Hospital Block',
    titleUr: 'خصوصی میٹرنٹی ہسپتال بلاک',
    descEn: 'Constructed an expanded multi-floor block to address skyrocketing demand for safe obstetric care in the Twin Cities.',
    descUr: 'جڑواں شہروں میں زچگی کی بڑھتی ضرورت کے پیش نظر کثیر المنزلہ عمارت کی تعمیر۔'
  },
  {
    year: '2013',
    titleEn: 'Comprehensive Diagnostic Network',
    titleUr: 'جامع تشخیصی نیٹ ورک کا آغاز',
    descEn: 'Inauguration of centralized computerized pathology laboratory and digital radiology suites, enabling same-day clinical reporting.',
    descUr: 'کمپیوٹرائزڈ پیتھالوجی لیب اور جدید ڈیجیٹل ریڈیالوجی کی تنصیب۔'
  },
  {
    year: '2021',
    titleEn: '50-Bed Surgical Complex (R-6)',
    titleUr: '۵۰ بیڈز کا جدید سرجیکل کمپلیکس (آر ۶)',
    descEn: 'Commissioned modern laminar-flow operating theaters for general, urological, orthopedic, and pediatric surgical specialties.',
    descUr: 'لیمینار فلو آپریشن تھیٹرز، جدید آئی سی یو اور سرجیکل ریکوری وارڈز کا اضافہ۔'
  },
  {
    year: '2022',
    titleEn: 'Raazi Polyclinic Network (R-2 & R-9)',
    titleUr: 'رازی پولی کلینک نیٹ ورک (آر ۲ و آر ۹)',
    descEn: 'Expanded outpatient multi-specialty suites across Murree Road, broadening specialist coverage to over 135 senior consultants.',
    descUr: '۱۳۵ سے زائد سینئر کنسلٹنٹس کے لیے وسیع پولی کلینک اور او پی ڈی نیٹ ورک۔'
  },
  {
    year: '2023',
    titleEn: '80-Bed Family Block & NICU Expansion',
    titleUr: '۸۰ بیڈز کا فیملی بلاک و این آئی سی یو',
    descEn: 'Added 80 inpatient beds and high-dependency neonatal incubators as monthly deliveries crossed 900 safe childbirths.',
    descUr: 'ماہانہ ۹۰۰ ولادتوں کے سنگ میل پر جدید فیملی بلاک اور این آئی سی یو انکیوبیٹرز کا اضافہ۔'
  },
  {
    year: '2024-25',
    titleEn: 'Dedicated Children Hospital (R-10) & Category I License',
    titleUr: 'الخدمت اطفال ہسپتال (آر ۱۰) اور کیٹیگری ۱ لائسنس',
    descEn: 'Established Al-Khidmat Raazi Children Hospital with Pediatric ICU (PICU), and secured Punjab Healthcare Commission Category I Regular License.',
    descUr: 'پیڈیاٹرک آئی سی یو سے لیس اطفال ہسپتال اور پنجاب ہیلتھ کیئر کمیشن کا باضابطہ ریگولر لائسنس۔'
  }
]

export const VISION_2030_PROJECTS = [
  {
    titleEn: '500-Bed Tertiary Hub & Multi-Storey Surgical Tower',
    titleUr: '۵۰۰ بستروں پر مشتمل ہسپتال و سرجیکل ٹاور',
    descEn: 'Expansion on 5-kanal land footprint with modern organ transplantation suites, modular OTs, and expanded CCU/ICU capacity.',
    descUr: '۵ کنال اراضی پر جدید سرجیکل ٹاور، ماڈیولر آپریشن تھیٹرز اور اعضاء کی پیوند کاری کا شعبہ۔',
    badge: 'PKR 1,140M Construction'
  },
  {
    titleEn: 'Advanced Diagnostic Imaging Suite (CT Scan & 1.5T MRI)',
    titleUr: 'جدید ترین ریڈیالوجی سوٹ (سی ٹی اسکین و ایم آر آئی)',
    descEn: 'In-house high-slice helical CT and superconducting MRI for rapid neurological, cardiovascular, and oncology imaging.',
    descUr: 'نیورولوجی، کارڈیو اور کینسر کی تشخیص کے لیے ہسپتال میں سی ٹی اسکین اور ایم آر آئی کی تنصیب۔',
    badge: 'PKR 1,000M Technology'
  },
  {
    titleEn: 'Comprehensive Breast Cancer Screening & Clinic',
    titleUr: 'بریسٹ کینسر اسکریننگ و تشخیصی کلینک',
    descEn: 'Dedicated female-led mammography screening, ultrasound-guided core biopsies, and direct linkage to oncology surgery.',
    descUr: 'خواتین کے لیے خصوصی میموگرافی، الٹراساؤنڈ بائیوپسی اور کینسر سرجری کا جامع مرکز۔',
    badge: 'Maternal Welfare'
  },
  {
    titleEn: 'Diabetic Foot Management & Prosthetics Institute',
    titleUr: 'ذیابیطس فٹ مینیجمنٹ و مصنوعی اعضاء کا مرکز',
    descEn: 'Limb salvage protocols, hyperbaric care, advanced wound debridement, and custom orthotic/prosthetic fabrication.',
    descUr: 'ذیابیطس کے زخموں کے علاج، پاؤں کو کٹنے سے بچانے اور مصنوعی اعضاء کی تیاری کی جدید سہولت۔',
    badge: 'Rehabilitation'
  },
  {
    titleEn: 'Institute of Mental Health (All Age Groups)',
    titleUr: 'انسٹیٹیوٹ آف مینٹل ہیلتھ (تمام عمر کے افراد کے لیے)',
    descEn: 'Child behavioral therapy, ADHD management, adolescent counseling, and specialized female mental wellness programs.',
    descUr: 'بچوں کے نفسیاتی امراض، اے ڈی ایچ ڈی، خاندانی مشاورت اور ذہنی صحت کا خصوصی ادارہ۔',
    badge: 'Psychiatric Care'
  },
  {
    titleEn: 'Postgraduate Medical College & Nursing Institute',
    titleUr: 'پوسٹ گریجویٹ میڈیکل کالج و نرسنگ انسٹیٹیوٹ',
    descEn: 'Accredited medical education academy training certified nurses, paramedics, and post-graduate FCPS specialists.',
    descUr: 'نرسنگ، الائیڈ ہیلتھ سائنسز اور ایف سی پی ایس سپیشلسٹ ڈاکٹرز کی پیشہ ورانہ تربیت کا ادارہ۔',
    badge: 'Academic Excellence'
  }
]
