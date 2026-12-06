/**
 * Raazi Hospital — Clinical Triage & Intent Resolution Engine
 * 
 * Medical safety mandate: If a user searches for red-flag emergency symptoms,
 * the platform MUST NEVER show generic search results or a 404 page.
 * It must intercept the query and render an immediate Emergency Triage banner.
 */

import { HOSPITAL_CONFIG } from './hospital-config'

export type TriageUrgency = 'critical' | 'urgent' | 'routine'

export interface TriageResult {
  isEmergency: boolean
  urgency: TriageUrgency
  symptomDetectedEn?: string
  symptomDetectedUr?: string
  guidanceEn?: string
  guidanceUr?: string
  callNumber: string
  dialNumber: string
  emergencyEntranceEn: string
  emergencyEntranceUr: string
  recommendedDepartmentSlug?: string
  recommendedDepartmentEn?: string
  recommendedDepartmentUr?: string
}

export interface IntentMapping {
  keywords: string[] // English, Urdu, Roman Urdu
  departmentSlug: string
  departmentNameEn: string
  departmentNameUr: string
  serviceSlug?: string
  serviceNameEn?: string
  serviceNameUr?: string
}

// ─── RED-FLAG SYMPTOM DICTIONARY ──────────────────────────────────────────────
interface RedFlagRule {
  category: string
  urgency: TriageUrgency
  keywords: string[]
  symptomNameEn: string
  symptomNameUr: string
  guidanceEn: string
  guidanceUr: string
}

const RED_FLAG_RULES: RedFlagRule[] = [
  {
    category: 'cardiac',
    urgency: 'critical',
    keywords: [
      'chest pain', 'heart attack', 'angina', 'chest pressure', 'cardiac arrest',
      'دل کا دورہ', 'سینے میں درد', 'سینے کا درد', 'دل میں درد',
      'dil ka daura', 'seenay mein dard', 'dil dard', 'heart pain',
    ],
    symptomNameEn: 'Chest Pain / Possible Cardiac Event',
    symptomNameUr: 'سینے میں درد / ممکنہ دل کا دورہ',
    guidanceEn: 'Immediate medical evaluation required. Do not drive yourself. Call emergency now or proceed directly to Raazi Emergency.',
    guidanceUr: 'فوری طبی معائنہ لازمی ہے۔ خود گاڑی نہ چلائیں۔ ابھی ایمرجنسی ملائیں یا فوراً راضی ایمرجنسی تشریف لائیں۔',
  },
  {
    category: 'respiratory',
    urgency: 'critical',
    keywords: [
      'shortness of breath', 'cannot breathe', 'difficulty breathing', 'asthma attack', 'choking', 'suffocation',
      'سانس کی تکلیف', 'سانس پھولنا', 'دم گھٹنا', 'دمے کا دورہ',
      'saans ki takleef', 'saans nahi aa rahi', 'dum ghutna', 'choking',
    ],
    symptomNameEn: 'Severe Respiratory Distress',
    symptomNameUr: 'سانس میں شدید رکاوٹ',
    guidanceEn: 'Severe breathing difficulty is a medical emergency. Oxygenation and immediate medical stabilization required.',
    guidanceUr: 'سانس کی شدید تکلیف ایک میڈیکل ایمرجنسی ہے۔ آکسیجن اور فوری طبی نگہداشت کی ضرورت ہے۔',
  },
  {
    category: 'neurological',
    urgency: 'critical',
    keywords: [
      'stroke', 'paralysis', 'facial droop', 'slurred speech', 'arm weakness', 'seizure', 'fits', 'unconscious', 'fainted',
      'فالج', 'بے ہوش', 'غش', 'جھٹکے', 'مرگی کا دورہ', 'لقوہ',
      'falij', 'behosh', 'mirgi', 'jhatkay', 'stroke', 'unconscious',
    ],
    symptomNameEn: 'Suspected Stroke / Acute Neurological Emergency',
    symptomNameUr: 'فالج کی علامات / اعصابی ایمرجنسی',
    guidanceEn: 'Time is critical in suspected stroke or seizures. Rapid evaluation at our 24/7 Emergency is essential.',
    guidanceUr: 'فالج یا دوروں کی صورت میں وقت انتہائی اہم ہے۔ ہماری چوبیس گھنٹے ایمرجنسی میں فوری پہنچنا ضروری ہے۔',
  },
  {
    category: 'trauma',
    urgency: 'critical',
    keywords: [
      'bleeding', 'heavy bleeding', 'severe bleeding', 'wound', 'accident', 'road accident', 'fall from height', 'fracture bone sticking out',
      'خون بہہ رہا ہے', 'شدید خون', 'حادثہ', 'زخم', 'روڈ ایکسیڈنٹ', 'ہڈی ٹوٹ گئی',
      'khoon nikal raha hai', 'hadeesah', 'accident', 'shadeed khoon', 'haddi toot gayi',
    ],
    symptomNameEn: 'Acute Trauma / Uncontrolled Bleeding',
    symptomNameUr: 'شدید چوٹ / خون کا زیادہ بہاؤ',
    guidanceEn: 'Apply direct pressure to bleeding with clean cloth. Proceed immediately to Raazi Trauma & Emergency unit.',
    guidanceUr: 'صاف کپڑے سے خون کے مقام پر دباؤ ڈالیں۔ راضی ٹراما و ایمرجنسی یونٹ میں فوری پہنچیں۔',
  },
  {
    category: 'pediatric',
    urgency: 'urgent',
    keywords: [
      'child fever', 'baby blue', 'infant seizure', 'infant vomiting', 'child dehydrated',
      'بچے کو تیز بخار', 'بچہ نیلا پڑ گیا', 'بچے کو جھٹکے', 'بچے کا الٹی کرنا',
      'bachay ko bukhar', 'baby fever', 'bacha behosh',
    ],
    symptomNameEn: 'Acute Pediatric Emergency',
    symptomNameUr: 'بچوں کی ہنگامی طبی حالت',
    guidanceEn: 'Children deteriorate rapidly when severely unwell. Raazi Children’s Emergency provides 24/7 specialized pediatric emergency care.',
    guidanceUr: 'بچے تیزی سے نڈھال ہو سکتے ہیں۔ راضی چلڈرن ایمرجنسی چوبیس گھنٹے بچوں کے ماہر ڈاکٹروں کے ساتھ تیار ہے۔',
  },
  {
    category: 'toxicology',
    urgency: 'critical',
    keywords: [
      'poison', 'swallowed chemical', 'acid ingestion', 'snake bite', 'dog bite', 'rabies',
      'زہر', 'کیمیکل پی لیا', 'سانپ کا کاٹنا', 'کتے کا کاٹنا',
      'zehar', 'snake bite', 'dog bite', 'poison',
    ],
    symptomNameEn: 'Poisoning / Envenomation / Animal Bite',
    symptomNameUr: 'زہر خورانی / سانپ یا کتے کا کاٹنا',
    guidanceEn: 'Immediate anti-venom or anti-rabies treatment required. Bring the substance container or snake photo if safely possible.',
    guidanceUr: 'فوری علاج اور ویکسینیشن ضروری ہے۔ اگر ممکن ہو تو مادے کا ڈبہ ساتھ لائیں لیکن تاخیر نہ کریں۔',
  },
]

// ─── CLINICAL INTENT RESOLUTION (Mapping lay terms to OPD departments) ────────
const INTENT_MAPPINGS: IntentMapping[] = [
  {
    keywords: ['heart', 'cardiologist', 'blood pressure', 'ecg', 'echo', 'hypertension', 'دل', 'بلڈ پریشر', 'کارڈیالوجی', 'dil', 'bp'],
    departmentSlug: 'cardiology',
    departmentNameEn: 'Cardiology Department',
    departmentNameUr: 'شعبہ امراض قلب',
    serviceSlug: 'ecg-echo',
    serviceNameEn: 'ECG & Echocardiography',
    serviceNameUr: 'ای سی جی اور ایکو کارڈیوگرافی',
  },
  {
    keywords: ['bone', 'fracture', 'joint', 'knee', 'back pain', 'orthopedic', 'ہڈی', 'جوڑ', 'کمر درد', 'گھٹنا', 'haddi', 'jor', 'kamar dard'],
    departmentSlug: 'orthopedics',
    departmentNameEn: 'Orthopedics & Joint Clinic',
    departmentNameUr: 'شعبہ ہڈیوں اور جوڑوں کے امراض',
    serviceSlug: 'radiology',
    serviceNameEn: 'Digital X-Ray & Imaging',
    serviceNameUr: 'ڈیجیٹل ایکس ریے و امیجنگ',
  },
  {
    keywords: ['child', 'baby', 'pediatrician', 'vaccination', 'newborn', 'بچہ', 'بچوں کا ڈاکٹر', 'ویکسینیشن', 'ٹیکے', 'bacha', 'children'],
    departmentSlug: 'pediatrics',
    departmentNameEn: "Pediatrics & Children's Health",
    departmentNameUr: 'شعبہ اطفال و صحت اطفال',
    serviceSlug: 'vaccination',
    serviceNameEn: 'Child Immunization Clinic',
    serviceNameUr: 'بچوں کی حفاظتی ٹیکہ جات کلینک',
  },
  {
    keywords: ['pregnancy', 'delivery', 'gynecologist', 'maternity', 'ultrasound pregnancy', 'حمل', 'زچگی', 'گائنی', 'لیڈی ڈاکٹر', 'hamal', 'delivery'],
    departmentSlug: 'obs-gynae',
    departmentNameEn: 'Obstetrics & Gynaecology',
    departmentNameUr: 'شعبہ امراض نسواں و زچگی',
    serviceSlug: 'maternity',
    serviceNameEn: 'Comprehensive Maternity Services',
    serviceNameUr: 'جامع زچگی سہولیات',
  },
  {
    keywords: ['eye', 'vision', 'cataract', 'glasses', 'ophthalmologist', 'آنکھ', 'بینائی', 'موتیا', 'نظر', 'چشمہ', 'aankh', 'nazar', 'motia'],
    departmentSlug: 'ophthalmology',
    departmentNameEn: 'Ophthalmology (Eye Care)',
    departmentNameUr: 'شعبہ امراض چشم',
  },
  {
    keywords: ['skin', 'rash', 'acne', 'itching', 'dermatologist', 'جلد', 'خارش', 'دانے', 'کیل مہاسے', 'jild', 'kharish', 'skin'],
    departmentSlug: 'dermatology',
    departmentNameEn: 'Dermatology & Skin Clinic',
    departmentNameUr: 'شعبہ امراض جلد',
  },
  {
    keywords: ['dental', 'tooth', 'teeth', 'dentist', 'filling', 'braces', 'دانت', 'مسوڑھے', 'دندان ساز', 'daant', 'dental'],
    departmentSlug: 'dental',
    departmentNameEn: 'Dental Surgery & Oral Care',
    departmentNameUr: 'شعبہ دندان و جراحی دہن',
  },
  {
    keywords: ['blood test', 'lab', 'cbc', 'sugar test', 'urine test', 'cholesterol', 'لیب', 'خون کا ٹیسٹ', 'شوگر ٹیسٹ', 'پیتھالوجی', 'lab', 'khoon test'],
    departmentSlug: 'diagnostic-centre',
    departmentNameEn: 'Diagnostic Centre & Pathology',
    departmentNameUr: 'تشخیصی مرکز و لیبارٹری',
    serviceSlug: 'diagnostic-centre',
    serviceNameEn: 'Clinical Laboratory Services',
    serviceNameUr: 'طبی لیبارٹری خدمات',
  },
  {
    keywords: ['xray', 'x-ray', 'ct scan', 'mri', 'ultrasound', 'imaging', 'ایکس رے', 'ایکس ریے', 'الٹراساؤنڈ', 'سی ٹی اسکین', 'xray'],
    departmentSlug: 'radiology',
    departmentNameEn: 'Radiology & Imaging',
    departmentNameUr: 'شعبہ ریڈیالوجی و امیجنگ',
    serviceSlug: 'radiology',
    serviceNameEn: 'Digital Diagnostic Imaging',
    serviceNameUr: 'ڈیجیٹل تشخیصی امیجنگ',
  },
  {
    keywords: ['brain', 'nerve', 'migraine', 'neurologist', 'headache', 'دماغ', 'اعصاب', 'سر درد', 'آدھے سر کا درد', 'dimagh', 'sar dard'],
    departmentSlug: 'neurology',
    departmentNameEn: 'Neurology Department',
    departmentNameUr: 'شعبہ اعصابی امراض',
  },
  {
    keywords: ['ear', 'nose', 'throat', 'ent', 'tonsils', 'hearing', 'کان', 'ناک', 'گلا', 'ٹانسلز', 'kaan', 'naak', 'gala'],
    departmentSlug: 'ent',
    departmentNameEn: 'ENT (Ear, Nose & Throat)',
    departmentNameUr: 'شعبہ کان، ناک و گلا',
  },
  {
    keywords: ['depression', 'anxiety', 'psychiatrist', 'stress', 'mental health', 'ڈپریشن', 'ذہنی دباؤ', 'بے چینی', 'نفسیات', 'zehni dabao'],
    departmentSlug: 'psychiatry',
    departmentNameEn: 'Psychiatry & Mental Health',
    departmentNameUr: 'شعبہ نفسیات و ذہنی صحت',
  },
]

/**
 * Evaluates any search string to see if it triggers an emergency triage red-flag rule.
 */
export function evaluateMedicalTriage(query: string): TriageResult {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return {
      isEmergency: false,
      urgency: 'routine',
      callNumber: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
      dialNumber: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
      emergencyEntranceEn: 'Ground Floor, Main Entrance — 24-B-1 Chandni Chowk',
      emergencyEntranceUr: 'گراؤنڈ فلور، مرکزی داخلی دروازہ — ۲۴-بی-۱ چاندنی چوک',
    }
  }

  // Check red flag rules
  for (const rule of RED_FLAG_RULES) {
    for (const kw of rule.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        return {
          isEmergency: true,
          urgency: rule.urgency,
          symptomDetectedEn: rule.symptomNameEn,
          symptomDetectedUr: rule.symptomNameUr,
          guidanceEn: rule.guidanceEn,
          guidanceUr: rule.guidanceUr,
          callNumber: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
          dialNumber: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
          emergencyEntranceEn: 'Ground Floor, Main Entrance — 24-B-1 Chandni Chowk, Rawalpindi',
          emergencyEntranceUr: 'گراؤنڈ فلور، مرکزی داخلی دروازہ — ۲۴-بی-۱ چاندنی چوک، راولپنڈی',
        }
      }
    }
  }

  // Check intent mappings
  for (const mapping of INTENT_MAPPINGS) {
    for (const kw of mapping.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        return {
          isEmergency: false,
          urgency: 'routine',
          recommendedDepartmentSlug: mapping.departmentSlug,
          recommendedDepartmentEn: mapping.departmentNameEn,
          recommendedDepartmentUr: mapping.departmentNameUr,
          callNumber: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
          dialNumber: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
          emergencyEntranceEn: 'Ground Floor, Main Entrance',
          emergencyEntranceUr: 'گراؤنڈ فلور، مرکزی داخلی دروازہ',
        }
      }
    }
  }

  return {
    isEmergency: false,
    urgency: 'routine',
    callNumber: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
    dialNumber: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
    emergencyEntranceEn: 'Ground Floor, Main Entrance',
    emergencyEntranceUr: 'گراؤنڈ فلور، مرکزی داخلی دروازہ',
  }
}
