import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { Shield, CheckCircle, FileText, Lock, HeartHandshake, AlertCircle } from 'lucide-react'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'مریض کے حقوق و ذمہ داریاں' : 'Patient Rights & Responsibilities'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'پنجاب ہیلتھ کیئر کمیشن کے منظور شدہ مریض کے حقوق اور ذمہ داریوں کا باضابطہ چارٹر۔'
      : 'Official Punjab Healthcare Commission (PHC) Patient Rights & Responsibilities Charter at Raazi Hospital.',
  }
}

export default async function PatientRightsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const rights = [
    {
      titleEn: 'Right to Dignity, Respect & Non-Discrimination',
      titleUr: 'عزت، احترام اور غیر امتیازی سلوک کا حق',
      descEn: 'Every patient is entitled to compassionate, respectful care irrespective of religious beliefs, ethnicity, gender, social status, or financial capability.',
      descUr: 'ہر مریض کو مسلک، نسل، جنس، سماجی یا مالی حیثیت سے بالاتر ہو کر مکمل عزت اور ہمدردانہ دیکھ بھال کا بنیادی حق حاصل ہے۔',
    },
    {
      titleEn: 'Right to Informed Medical Consent & Explanation',
      titleUr: 'باخبر رضامندی اور بیماری کی مکمل وضاحت کا حق',
      descEn: 'You have the right to receive clear, comprehensible explanations regarding your medical diagnosis, proposed treatment options, potential risks, and alternatives before any procedure.',
      descUr: 'کسی بھی علاج یا آپریشن سے پہلے آپ کو اپنی تشخیص، علاج کے طریقوں، خطرات اور متبادل راستوں کے بارے میں سادہ اور واضح معلومات حاصل کرنے کا مکمل حق ہے۔',
    },
    {
      titleEn: 'Right to Privacy & Strict Medical Confidentiality',
      titleUr: 'رازداری اور نجی معلومات کے تحفظ کا حق',
      descEn: 'Your medical records, diagnostic test findings, physical examinations, and consultation discussions are protected under medical secrecy laws and will never be disclosed without your explicit consent.',
      descUr: 'آپ کا طبی ریکارڈ، ٹیسٹ رپورٹس اور ڈاکٹر سے ہونے والی گفتگو مکمل راز میں رکھی جائے گی اور آپ کی اجازت کے بغیر کسی کو نہیں دی جائے گی۔',
    },
    {
      titleEn: 'Right to Financial Transparency & Cost Estimates',
      titleUr: 'مالی شفافیت اور اخراجات کے تخمینے کا حق',
      descEn: 'Patients have the right to itemized hospital bills, clear fee schedules, and prior cost estimates. Needy patients are entitled to assessment under the Raazi Mareez Zakat Fund.',
      descUr: 'ہر مریض کو ہسپتال چارجز کی مکمل رسید اور علاج کے متوقع اخراجات جاننے کا حق ہے۔ نادار مریضوں کو زکوٰۃ ویلفیئر فنڈ سے مدد کا حق حاصل ہے۔',
    },
    {
      titleEn: 'Right to Second Opinion & Refusal of Treatment',
      titleUr: 'دوسری طبی رائے اور علاج سے انکار کا حق',
      descEn: 'You retain the freedom to seek a second clinical opinion from another specialist or refuse a suggested treatment after being informed of the medical consequences.',
      descUr: 'مریض کو کسی دوسرے ماہر معالج سے دوسری رائے لینے یا طبی نتائج جاننے کے بعد تجویز کردہ علاج سے انکار کرنے کا حق حاصل ہے۔',
    },
    {
      titleEn: 'Right to File Grievances & Prompt Resolution',
      titleUr: 'شکایت درج کرانے اور فوری شنوائی کا حق',
      descEn: 'Patients or their guardians can voice concerns or file formal quality complaints to the Hospital Grievance Cell without fear of retaliation or compromised care.',
      descUr: 'مریض یا لواحقین بغیر کسی خوف کے ہسپتال کی کوالٹی ایشورنس کمیٹی کو شکایت درج کرا سکتے ہیں جس پر فوری کارروائی کی جائے گی۔',
    },
    {
      titleEn: 'Right to Digital Autonomy & Local-Only Data Retention',
      titleUr: 'ڈیجیٹل خودمختاری اور مقامی ڈیٹا تحفظ کا حق',
      descEn: 'Patients utilizing online appointment coordination retain the right to complete digital sovereignty: appointment history is retained strictly on your personal device without invasive background fingerprinting, with the right to clear device vaults permanently at will.',
      descUr: 'آن لائن اپوائنٹمنٹ استعمال کرنے والے مریضوں کو مکمل ڈیجیٹل آزادی حاصل ہے کہ ان کا ریکارڈ کسی بیرونی سرور پر پروفائل کیے بغیر صرف ان کی ڈیوائس پر رہے گا اور وہ جب چاہیں اسے مستقل طور پر ڈیلیٹ کر سکتے ہیں۔',
    },
  ]

  const responsibilities = [
    {
      titleEn: 'Accurate Medical History',
      titleUr: 'درست طبی تاریخ اور معلومات فراہم کرنا',
      descEn: 'Provide complete and truthful details regarding past illnesses, allergies, current medications, and family health history.',
      descUr: 'ماضی کی بیماریوں، الرجی، استعمال شدہ ادویات اور خاندانی طبی ہسٹری کے بارے میں ڈاکٹر کو سچ بتائیں۔',
    },
    {
      titleEn: 'Following Clinical Advice & Prescriptions',
      titleUr: 'طبی ہدایات اور دواؤں کی پابندی',
      descEn: 'Strictly follow prescribed medication regimens and notify medical staff immediately if unexpected reactions occur.',
      descUr: 'ڈاکٹر کی تجویز کردہ دوا کے اوقات کی پابندی کریں اور کسی بھی مضر اثر پر فوری اطلاع دیں۔',
    },
    {
      titleEn: 'Respect for Healthcare Staff & Other Patients',
      titleUr: 'طبی عملے اور دیگر مریضوں کا احترام',
      descEn: 'Maintain quietness in wards, respect hospital visiting hours, and treat nurses, doctors, and support staff with mutual courtesy.',
      descUr: 'وارڈز میں خاموشی برقرار رکھیں، ملاقات کے اوقات کا لحاظ رکھیں اور نرسنگ و طبی عملے سے باوقار رویہ رکھیں۔',
    },
  ]

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site max-w-4xl">
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-6" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-red-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? 'مریض کے حقوق' : 'Patient Rights'}</span>
          </nav>

          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 mb-3">
              <Shield className="h-3.5 w-3.5" />
              {isUrdu ? 'پنجاب ہیلتھ کیئر کمیشن چارٹر' : 'Punjab Healthcare Commission Mandate'}
            </span>
            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'مریض کے حقوق اور ذمہ داریاں' : 'Patient Rights & Responsibilities'}
            </h1>
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 leading-relaxed' : 'text-base text-neutral-600 leading-relaxed'}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال میں ہر مریض کی حفاظت، حرمت اور باوقار علاج ہماری اولین ترجیح ہے۔ یہ دستاویز مریض اور ہسپتال کے مابین باہمی اعتماد کا سنگ بنیاد ہے۔'
                : 'At Al-Khidmat Raazi Hospital, every patient is treated with dignity, safety, and utmost medical integrity. This charter delineates the rights you are guaranteed, and the responsibilities required for effective healing.'}
            </p>
          </div>

          {/* Rights Section */}
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <HeartHandshake className="h-6 w-6 text-brand-red-700" />
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900' : 'text-2xl font-bold text-neutral-900'}>
                {isUrdu ? 'مریض کے بنیادی حقوق' : 'Your Rights as a Patient'}
              </h2>
            </div>

            <div className="space-y-4">
              {rights.map((r, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                  <div className="flex items-start gap-3">
                    <span className="h-6 w-6 rounded-full bg-brand-red-100 text-brand-red-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div>
                      <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-1' : 'text-lg font-bold text-neutral-900 mb-1'}>
                        {isUrdu ? r.titleUr : r.titleEn}
                      </h3>
                      <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 leading-relaxed' : 'text-sm text-neutral-600 leading-relaxed'}>
                        {isUrdu ? r.descUr : r.descEn}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Responsibilities Section */}
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle className="h-6 w-6 text-emerald-600" />
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900' : 'text-2xl font-bold text-neutral-900'}>
                {isUrdu ? 'مریض اور لواحقین کی ذمہ داریاں' : 'Patient & Family Responsibilities'}
              </h2>
            </div>

            <div className="space-y-4">
              {responsibilities.map((res, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                  <div className="flex items-start gap-3">
                    <span className="h-6 w-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div>
                      <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-1' : 'text-lg font-bold text-neutral-900 mb-1'}>
                        {isUrdu ? res.titleUr : res.titleEn}
                      </h3>
                      <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 leading-relaxed' : 'text-sm text-neutral-600 leading-relaxed'}>
                        {isUrdu ? res.descUr : res.descEn}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quality & Grievance Contact Box */}
          <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
                {isUrdu ? 'کیا آپ کے حقوق کا خیال نہیں رکھا گیا؟' : 'Have a Concern Regarding Your Care?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
                {isUrdu
                  ? 'ہسپتال کی کوالٹی ایشورنس اور گریونس سیل سے فوری رابطہ کریں۔'
                  : 'Contact our Patient Grievance & Quality Committee directly for rapid redressal.'}
              </p>
            </div>
            <Link
              href={lHref('/legal/complaints')}
              className={isUrdu
                ? 'font-urdu text-xs font-bold bg-brand-red-700 hover:bg-brand-red-800 text-white px-5 py-3 rounded-xl transition-colors shrink-0'
                : 'text-xs font-bold bg-brand-red-700 hover:bg-brand-red-800 text-white px-5 py-3 rounded-xl transition-colors shrink-0'}
            >
              {isUrdu ? 'شکایت یا فیڈبیک درج کریں' : 'File Quality Feedback'}
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
