export interface FAQItem {
  id: string
  category: 'appointments' | 'visiting' | 'locations' | 'services' | 'payments' | 'general'
  questionEn: string
  questionUr: string
  answerEn: string
  answerUr: string
}

export const FAQS_DATA: FAQItem[] = [
  {
    id: 'faq-opd-hours',
    category: 'appointments',
    questionEn: 'What are the Outpatient Clinic (OPD) hours?',
    questionUr: 'او پی ڈی کلینکس کے اوقات کیا ہیں؟',
    answerEn: 'OPD specialist clinics operate Monday through Saturday from 8:00 AM to 10:00 PM (plus Sunday Clinic). Emergency services and casualty care operate 24 hours a day, 7 days a week.',
    answerUr: 'او پی ڈی کلینکس پیر تا ہفتہ صبح ۸:۰۰ بجے سے رات ۱۰:۰۰ بجے تک کھلے رہتے ہیں (مع اتوار کلینک)۔ ایمرجنسی سروسز چوبیس گھنٹے ہر دن فعال رہتی ہیں۔',
  },
  {
    id: 'faq-appointment-walkin',
    category: 'appointments',
    questionEn: 'Do I need to book an appointment before visiting a doctor?',
    questionUr: 'کیا ڈاکٹر کو دکھانے کے لیے پیشگی اپائنٹمنٹ ضروری ہے؟',
    answerEn: 'Most specialist clinics accommodate walk-in patients on a token system upon arrival. For specific specialist consultations, you may call our UAN helpline at 051-111-122-333 or WhatsApp 0300-5551943 to verify consultant timings.',
    answerUr: 'زیادہ تر ڈاکٹرز ہسپتال آمد پر ٹوکن کے ذریعے مریضوں کا معائنہ کرتے ہیں۔ مخصوص کنسلٹنٹ کے اوقات جاننے کے لیے یو اے این ہیلپ لائن 051-111-122-333 یا واٹس ایپ 0300-5551943 پر رابطہ کر سکتے ہیں۔',
  },
  {
    id: 'faq-visiting-hours',
    category: 'visiting',
    questionEn: 'What are the inpatient ward visiting hours for families?',
    questionUr: 'داخل مریضوں کی عیادت کے اوقات کیا ہیں؟',
    answerEn: 'General ward visiting hours are daily from 4:00 PM to 7:00 PM. To protect patient recovery and infection control, a maximum of two visitors are permitted at the bedside at a time.',
    answerUr: 'وارڈ میں عیادت کے اوقات روزانہ شام ۴:۰۰ سے شام ۷:۰۰ بجے تک ہیں۔ مریضوں کے آرام اور انفیکشن سے بچاؤ کے لیے ایک وقت میں دو تیمارداروں کی اجازت ہے۔',
  },
  {
    id: 'faq-icu-visiting',
    category: 'visiting',
    questionEn: 'Can family members visit patients in ICU and NICU?',
    questionUr: 'کیا آئی سی یو اور این آئی سی یو میں مریض سے ملنے کی اجازت ہے؟',
    answerEn: 'ICU and NICU visits are strictly regulated. Only one immediate family member is permitted for 10 minutes during designated consultant review rounds.',
    answerUr: 'آئی سی یو اور این آئی سی یو میں مریض کے قریبی لواحقین میں سے صرف ایک فرد کو محدود وقت کے لیے جانے کی اجازت دی جاتی ہے۔',
  },
  {
    id: 'faq-chandni-chowk-location',
    category: 'locations',
    questionEn: 'Where is the main hospital located and how do I reach it?',
    questionUr: 'مرکزی ہسپتال کہاں واقع ہے اور وہاں کیسے پہنچا جائے؟',
    answerEn: 'Al-Khidmat Raazi Hospital is situated at 25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi. It is conveniently accessible via Murree Road and the Chandni Chowk Metro Bus Station.',
    answerUr: 'الخدمت رازی ہسپتال ۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی میں واقع ہے۔ یہ مری روڈ اور چاندنی چوک میٹرو بس اسٹیشن سے بالکل قریب ہے۔',
  },
  {
    id: 'faq-parking',
    category: 'locations',
    questionEn: 'Is parking available at the hospital?',
    questionUr: 'کیا ہسپتال میں گاڑی یا موٹر سائیکل پارکنگ دستیاب ہے؟',
    answerEn: 'Yes, designated parking space is provided for patients and attendants adjacent to Gate 2 entrance with security assistance.',
    answerUr: 'جی ہاں، گیٹ ۲ کے ساتھ مریضوں اور زائرین کی گاڑیوں اور موٹر سائیکلوں کے لیے مخصوص پارکنگ موجود ہے۔',
  },
  {
    id: 'faq-zakat-welfare',
    category: 'payments',
    questionEn: 'How can deserving patients apply for financial assistance or Zakat?',
    questionUr: 'مستحق اور نادار مریض مالی امداد یا زکوٰۃ کیسے حاصل کر سکتے ہیں؟',
    answerEn: 'Patients can visit the Alkhidmat Patient Welfare Desk located in the Main Lobby with their CNIC. Following a brief compassionate verification, full or subsidized medical support is approved.',
    answerUr: 'مریض اپنے شناختی کارڈ کے ہمراہ مین لابی میں قائم الخدمت مریض ویلفیئر ڈیسک پر تشریف لائیں جہاں مختصر تصدیق کے بعد مفت یا رعایتی علاج منظور کیا جاتا ہے۔',
  },
  {
    id: 'faq-lab-reports',
    category: 'services',
    questionEn: 'How long do lab test reports take to be issued?',
    questionUr: 'لیبارٹری ٹیسٹ کی رپورٹ کتنی دیر میں ملتی ہے؟',
    answerEn: 'Routine blood tests (CBC, Glucose, Liver & Renal Function) are issued on the same day. Specialized cultures or hormonal assays take 24 to 48 hours. Digital notifications are sent via SMS.',
    answerUr: 'خون اور پیشاب کے عام ٹیسٹس کی رپورٹس اسی روز مل جاتی ہیں۔ خصوصی کلچرز میں ۲۴ سے ۴۸ گھنٹے لگتے ہیں۔ رپورٹ تیار ہونے پر موبائل ایس ایم ایس بھیجا جاتا ہے۔',
  },
]

export function getFAQsByCategory(category: FAQItem['category']): FAQItem[] {
  return FAQS_DATA.filter((faq) => faq.category === category)
}
