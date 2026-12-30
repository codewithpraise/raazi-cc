export interface GuideStep {
  stepNumber: string
  titleEn: string
  titleUr: string
  subtitleEn: string
  subtitleUr: string
  pointsEn: string[]
  pointsUr: string[]
  importantNoteEn?: string
  importantNoteUr?: string
}

export const PATIENT_GUIDE_STEPS: GuideStep[] = [
  {
    stepNumber: '01',
    titleEn: 'Before You Leave Home',
    titleUr: 'ہسپتال روانگی سے قبل',
    subtitleEn: 'What to prepare and documents to bring',
    subtitleUr: 'ضروری دستاویزات اور تیاری کی تفصیل',
    pointsEn: [
      'Original CNIC or B-Form (mandatory for hospital MR Registration and prescriptions)',
      'Previous doctor prescription slips, recent discharge summaries, and medical records',
      'Recent diagnostic test reports, X-ray films, MRI/CT scans, and ultrasound sheets',
      'List of all current medications, insulin dosages, and known drug allergies',
      'For fasting blood tests (Lipid, Blood Sugar), ensure 8 to 12 hours of fasting (water allowed)'
    ],
    pointsUr: [
      'مریض کا اصل شناختی کارڈ یا نادرا ب فارم (ہسپتال رجسٹریشن کے لیے لازمی)',
      'ڈاکٹر کے پرانے نسخہ جات اور ہسپتال سے چھٹی کی تفصیلات',
      'پرانے لیب ٹیسٹس، ایکسرے فلمیں اور الٹراساؤنڈ کی رپورٹس',
      'روزانہ استعمال ہونے والی تمام ادویات یا الرجی کی تفصیل',
      'خون کے ٹیسٹس کے لیے ۸ تا ۱۲ گھنٹے کا فاقہ (سادہ پانی پیا جا سکتا ہے)'
    ],
    importantNoteEn: 'For acute emergencies (chest pain, trauma, difficulty breathing), do not delay departure for documents. Proceed immediately to Emergency Gate 1.',
    importantNoteUr: 'ہنگامی حالت میں کاغذات اکٹھے کرنے میں تاخیر مت کریں۔ فوری طور پر ایمرجنسی تشریف لائیں۔',
  },
  {
    stepNumber: '02',
    titleEn: 'When You Arrive at Raazi',
    titleUr: 'ہسپتال آمد پر',
    subtitleEn: 'Entrances, parking, and security check',
    subtitleUr: 'داخلہ دروازے، پارکنگ اور سیکیورٹی',
    pointsEn: [
      'Emergency & Ambulance Arrivals: Enter via Gate 1 on Chandni Chowk main road',
      'Outpatient Clinics & General Visitors: Enter via Gate 2 to the Main Lobby',
      'Wheelchairs and porter assistance are available immediately inside Gate 2 reception',
      'Parking for patient attendants is available along the designated hospital lot at Gate 2'
    ],
    pointsUr: [
      'ایمرجنسی مریض: چاندنی چوک روڈ پر واقع گیٹ ۱ سے براہ راست داخل ہوں',
      'او پی ڈی اور عام زائرین: گیٹ ۲ سے مرکزی لابی میں تشریف لائیں',
      'وہیل چیئر کی ضرورت ہو تو استقبالیہ سیکیورٹی ڈیسک سے فوری حاصل کریں',
      'گاڑیوں کی پارکنگ گیٹ ۲ کے ساتھ مخصوص ہسپتال احاطے میں دستیاب ہے'
    ],
  },
  {
    stepNumber: '03',
    titleEn: 'Registration & Finding Your Department',
    titleUr: 'رجسٹریشن اور متعلقہ شعبے کی تلاش',
    subtitleEn: 'OPD token system and floor navigation',
    subtitleUr: 'ٹوکن کاؤنٹر اور منزل کا تعین',
    pointsEn: [
      'Approach the central reception counters in the Main Lobby to receive your OPD token',
      'First-time visitors will receive a permanent Medical Record (MR) card for all future visits',
      'Take the elevator or stairs: Ground Floor for Lab/X-Ray, Floor 1 for Specialists, Floor 2 for Mother & Child',
      'Follow color-coded hallway directional signage or ask at the floor nurse stations'
    ],
    pointsUr: [
      'مرکزی لابی میں استقبالیہ کاؤنٹر سے مطلوبہ ڈاکٹر کا ٹوکن بنوائیں',
      'پہلی بار آنے والے مریض کو مستقل ایم آر کارڈ جاری کیا جاتا ہے',
      'لفٹ یا سیڑھیوں سے جائیں: گراؤنڈ فلور لیب، پہلی منزل او پی ڈی، دوسری منزل زچگی وارڈ',
      'راہداریوں میں لگے بورڈز اور نرسنگ کاؤنٹر سے رہنمائی حاصل کریں'
    ],
  },
  {
    stepNumber: '04',
    titleEn: 'Getting Help & Financial Welfare Support',
    titleUr: 'مدد اور زکوٰۃ ویلفیئر فنڈ کی سہولت',
    subtitleEn: 'Alkhidmat Patient Welfare Desk',
    subtitleUr: 'الخدمت مریض فلاحی شعبہ',
    pointsEn: [
      'Al-Khidmat Raazi operates a dedicated Patient Welfare Desk in the Main Lobby',
      'Deserving patients unable to afford treatment, medicines, or surgery receive verified Zakat subsidy',
      'Please present CNIC and proof of income/hardship to the Welfare Officer',
      'Welfare approvals are processed with strict privacy, compassion, and dignity'
    ],
    pointsUr: [
      'مرکزی لابی میں الخدمت مریض ویلفیئر ڈیسک قائم ہے',
      'علاج، آپریشن یا ادویات کے اخراجات ادا نہ کر سکنے والے مستحقین کو زکوٰۃ فنڈ سے امداد دی جاتی ہے',
      'شناختی کارڈ اور ضروری کوائف ویلفیئر آفیسر کو پیش کریں',
      'مستحق مریضوں کے وقار اور رازداری کا مکمل احترام کیا جاتا ہے'
    ],
    importantNoteEn: 'Zakat funds are Shariah-compliant and dedicated exclusively to direct medical treatment.',
    importantNoteUr: 'زکوٰۃ فنڈ شرعی اصولوں کے مطابق نادار مریضوں کے علاج پر خرچ ہوتا ہے۔',
  },
  {
    stepNumber: '05',
    titleEn: 'Finishing Your Visit & Follow-Up',
    titleUr: 'معائنے کے بعد واپسی و رہنمائی',
    subtitleEn: 'Medicines, lab reports, and doctor instructions',
    subtitleUr: 'ادویات کا حصول، رپورٹس اور اگلی تاریخ',
    pointsEn: [
      'Collect prescribed medications at the 24/7 Ground Floor Hospital Pharmacy',
      'For diagnostic tests, verify report collection date and time stamped on your receipt',
      'Digital reports can be checked online or sent via SMS/WhatsApp',
      'Keep your prescription slip safe for your follow-up review visit with the doctor'
    ],
    pointsUr: [
      'گراؤنڈ فلور فارمیسی سے تجویز کردہ ادویات حاصل کریں اور خوراک کا طریقہ سمجھیں',
      'ٹیسٹ کروائے ہوں تو رسید پر رپورٹ ملنے کا وقت ضرور چیک کریں',
      'رپورٹس موبائل ایس ایم ایس یا واٹس ایپ پر بھی منگوائی جا سکتی ہیں',
      'ڈاکٹر کا نسخہ محفوظ رکھیں تاکہ آئندہ چیک اپ کے وقت ساتھ لا سکیں'
    ],
  },
]
