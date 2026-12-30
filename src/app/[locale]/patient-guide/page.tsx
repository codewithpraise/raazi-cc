import { getLocale, setRequestLocale } from 'next-intl/server'
import Link from 'next/link'
import {
  FileText,
  Clock,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Users,
  CreditCard,
  Heart,
  PhoneCall,
  ArrowRight,
  ArrowLeft,
  Building2,
  HelpCircle
} from 'lucide-react'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveStudioText, LiveStudioPhoneLink } from '@/components/cms/LiveStudioWidgets'
import { getCmsFAQs } from '@/lib/cms'
import { cn } from '@/lib/utils'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'مریض رہنما و ہدایات — الخدمت رازی ہسپتال راولپنڈی'
      : 'Patient & Visitor Guide — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'ہسپتال آمد سے قبل ضروری ہدایات، دستاویزات کی فہرست، داخلہ و ڈسچارج کا طریقہ کار اور مستحقین کے لیے زکوٰۃ فنڈ۔'
      : 'Everything patients and families need to know before visiting Al-Khidmat Raazi Hospital: OPD tokens, admissions, and welfare support.',
  }
}

export default async function PatientGuidePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  const activeLocale = isUrdu ? 'ur' : 'en'
  const cmsFaqs = await getCmsFAQs(undefined, activeLocale)

  const steps = [
    {
      num: '01',
      titleEn: 'Before Your Visit',
      titleUr: 'ہسپتال آمد سے قبل',
      descEn: 'Check OPD schedule for your specialist. For fasting blood tests (Lipid, Sugar), ensure 8-10 hours fasting.',
      descUr: 'مطلوبہ کنسلٹنٹ کے اوقات کار چیک کر لیں۔ خون کے مخصوص ٹیسٹ کے لیے ۸ تا ۱۰ گھنٹے نہار منہ ہونا ضروری ہے۔',
    },
    {
      num: '02',
      titleEn: 'Essential Documents',
      titleUr: 'ضروری دستاویزات',
      descEn: 'Original CNIC/B-Form, previous medical prescriptions, recent lab reports, and imaging scans.',
      descUr: 'مریض کا اصل شناختی کارڈ یا ب فارم، سابقہ نسخہ جات اور پرانی ٹیسٹ رپورٹس ساتھ لائیں۔',
    },
    {
      num: '03',
      titleEn: 'Registration & Token',
      titleUr: 'رجسٹریشن و ٹوکن',
      descEn: 'Arrive at Ground Floor reception. Get an automated token and proceed to the designated clinic room.',
      descUr: 'مرکزی استقبالیہ پر پرچی بنوائیں اور ٹوکن نمبر لے کر متعلقہ فلور اور کمرے میں تشریف لے جائیں۔',
    },
    {
      num: '04',
      titleEn: 'Pharmacy & Tests',
      titleUr: 'فارمیسی اور ٹیسٹ',
      descEn: 'Collect prescribed medications at our subsidized pharmacy. Diagnostic samples are barcoded on-site.',
      descUr: 'کنسلٹنٹ کا نسخہ ہسپتال کی رعایتی فارمیسی سے حاصل کریں، تمام لیب ٹیسٹ اسی عمارت میں دستیاب ہیں۔',
    },
  ]

  const welfareItems = [
    {
      en: 'No patient is turned away due to lack of financial resources.',
      ur: 'کسی بھی غریب یا نادار مریض کو فنڈز کی کمی کی وجہ سے علاج سے محروم نہیں رکھا جاتا۔',
    },
    {
      en: 'Shariah-compliant Zakat fund directly covers surgeries and intensive care.',
      ur: 'شریعت کے مطابق زکوٰۃ فنڈ کے ذریعے آپریشن، داخلہ اور ادویات کی امداد فراہم کی جاتی ہے۔',
    },
    {
      en: 'Immediate desk verification: Bring your CNIC and utility bill copy to Welfare Desk (Room 105).',
      ur: 'فوری تصدیق: شناختی کارڈ اور بجلی کے بل کی کاپی لے کر ہسپتال کے ویلفیئر ڈیسک پر تشریف لائیں۔',
    },
  ]

  return (
    <PageLayout>
      <div className={cn('min-h-screen bg-neutral-50/50 dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 pb-20', isRTL && 'text-right')}>
      {/* Header section */}
      <section className="bg-white dark:bg-[#121215] border-b border-neutral-200/80 dark:border-zinc-800 pt-3 pb-8 sm:pt-4">
        <div className="container-site">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-2.5 sm:mb-3 flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 font-medium">
            <Link href={lHref('/')} className="hover:text-brand-red-700 dark:hover:text-rose-400 transition-colors">
              {isUrdu ? 'ہوم' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 dark:text-white font-semibold">{isUrdu ? 'مریض رہنما' : 'Patient Guide'}</span>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-sky-950/60 border border-blue-100 dark:border-sky-900/60 text-brand-blue-700 dark:text-sky-300 text-xs font-semibold mb-4">
              <FileText className="h-3.5 w-3.5" aria-hidden />
              <span>{isUrdu ? 'مریضوں اور تیمارداروں کے لیے ہدایات' : 'Hospital Visiting & Care Guidelines'}</span>
            </div>

            <h1 className={cn(
              'font-bold text-neutral-950 dark:text-white tracking-tight',
              isUrdu ? 'font-urdu text-3xl sm:text-4xl leading-[1.8]' : 'heading-display text-4xl sm:text-5xl'
            )}>
              {isUrdu ? (
                <>
                  مریض رہنما اور <span className="text-brand-red-700 dark:text-rose-400">ہسپتال گائیڈ</span>
                </>
              ) : (
                <>
                  Patient & Family <span className="text-brand-red-700 dark:text-rose-400">Care Guide</span>
                </>
              )}
            </h1>

            <p className={cn(
              'mt-4 text-neutral-600 dark:text-zinc-300 text-base sm:text-lg leading-relaxed',
              isUrdu && 'font-urdu text-base sm:text-lg leading-[2.1]'
            )}>
              {isUrdu
                ? 'رازی ہسپتال راولپنڈی آمد پر آپ کی آسانی کے لیے او پی ڈی پرچی، داخلہ، ٹیسٹ اور نادار مریضوں کے لیے زکوٰۃ فنڈ سے متعلق تمام ضروری ہدایات یہاں یکجا ہیں۔'
                : 'Clear, compassionate guidelines to help patients and families navigate outpatient clinics, hospital admissions, diagnostic tests, and welfare support.'}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Step Patient Consultation Guide */}
      <section className="container-site py-12">
        <h2 className={cn('text-2xl font-bold text-neutral-950 dark:text-white mb-8', isUrdu && 'font-urdu text-urdu-xl')}>
          {isUrdu ? 'معائنہ اور علاج کا مرحلہ وار طریقہ کار' : 'Outpatient Consultation Steps'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((st, i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#121215] rounded-2xl border border-neutral-200/90 dark:border-zinc-800 p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
            >
              <div className="text-3xl font-extrabold text-neutral-200 dark:text-zinc-800 font-mono mb-3">
                {st.num}
              </div>
              <h3 className={cn('font-bold text-neutral-900 dark:text-white text-lg', isUrdu && 'font-urdu text-urdu-base')}>
                {isUrdu ? st.titleUr : st.titleEn}
              </h3>
              <p className={cn('text-xs text-neutral-600 dark:text-zinc-300 mt-2 leading-relaxed', isUrdu && 'font-urdu text-urdu-xs leading-[1.8]')}>
                {isUrdu ? st.descUr : st.descEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Inpatient Admission & Visiting Hours */}
      <section className="container-site py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Card 1: Visiting Hours & Rules */}
          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-neutral-200/90 dark:border-zinc-800 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Clock className="h-6 w-6 text-brand-red-700 dark:text-rose-400" />
              <h3 className={cn('font-bold text-neutral-900 dark:text-white text-xl', isUrdu && 'font-urdu text-urdu-lg')}>
                {isUrdu ? 'ملاقات کے اوقات اور قواعد' : 'Visiting Hours & Attendant Rules'}
              </h3>
            </div>

            <div className="space-y-4 text-sm text-neutral-700 dark:text-zinc-300">
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200/70 dark:border-zinc-800">
                <strong className={cn('block font-bold text-neutral-900 dark:text-white mb-1', isUrdu && 'font-urdu text-urdu-sm')}>
                  {isUrdu ? 'عام وارڈز میں عیادت کے اوقات:' : 'General Ward Visiting:'}
                </strong>
                <span className={cn(isUrdu && 'font-urdu text-urdu-xs')}>
                  <LiveStudioText
                    enKey="patientGuideVisitingEn"
                    urKey="patientGuideVisitingUr"
                    isUrdu={isUrdu}
                    fallback={isUrdu ? 'شام ۴:۰۰ بجے سے شام ۷:۰۰ بجے تک روزانہ' : '4:00 PM – 7:00 PM Daily'}
                  />
                </span>
              </div>

              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200/70 dark:border-zinc-800">
                <strong className={cn('block font-bold text-neutral-900 dark:text-white mb-1', isUrdu && 'font-urdu text-urdu-sm')}>
                  {isUrdu ? 'آئی سی یو اور انتہائی نگہداشت:' : 'ICU & CCU Patient Policy:'}
                </strong>
                <span className={cn(isUrdu && 'font-urdu text-urdu-xs')}>
                  {isUrdu ? 'انفیکشن کنٹرول کی خاطر صرف ایک مخصوص تیماردار' : 'Strictly 1 designated attendant with sanitary pass'}
                </span>
              </div>

              <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 leading-relaxed', isUrdu && 'font-urdu text-[11px] leading-[1.7]')}>
                {isUrdu
                  ? 'مریضوں کے آرام اور جراثیم سے پاک ماحول کے پیش نظر براہ کرم بچوں کو عیادت کے لیے نہ لائیں اور خاموشی کا خاص خیال رکھیں۔'
                  : 'To protect patient healing and maintain sterile standards, young children are not permitted inside intensive inpatient areas.'}
              </p>
            </div>
          </div>

          {/* Card 2: Patient Welfare & Zakat Support */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-8 shadow-sm border-l-4 border-l-brand-red-700">
            <div className="flex items-center gap-3 mb-6">
              <Heart className="h-6 w-6 text-brand-red-700" />
              <h3 className={cn('font-bold text-neutral-900 text-xl', isUrdu && 'font-urdu text-urdu-lg')}>
                {isUrdu ? 'الخدمت زکوٰۃ و ویلفیئر فنڈ' : 'Patient Welfare & Zakat Support'}
              </h3>
            </div>

            <p className={cn('text-sm text-neutral-600 mb-6 leading-relaxed', isUrdu && 'font-urdu text-urdu-sm leading-[1.8]')}>
              {isUrdu
                ? 'الخدمت فاؤنڈیشن پاکستان کے تعاون سے رازی ہسپتال میں نادار اور سفید پوش مریضوں کا مکمل یا جزوی علاج بلا معاوضہ کیا جاتا ہے۔'
                : 'Through the Alkhidmat Foundation Healthcare Welfare Program, deserving patients receive subsidized or fully covered medical care.'}
            </p>

            <ul className="space-y-3 mb-6">
              {welfareItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-neutral-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className={cn(isUrdu && 'font-urdu text-[11px] leading-[1.7]')}>
                    {isUrdu ? item.ur : item.en}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
              <span className={cn('text-xs text-neutral-500', isUrdu && 'font-urdu text-[11px]')}>
                {isUrdu ? 'ویلفیئر ڈیسک: پہلی منزل، کمرہ ۱۰۵' : 'Welfare Office: Room 105, 1st Floor'}
              </span>
              <LiveStudioPhoneLink
                mode="tel"
                studioKey="contactUan"
                fallbackDisplay={HOSPITAL_CONFIG.contacts.reception.displayNumber}
                displayText={isUrdu ? 'معلومات لیں' : 'Inquire'}
                className="btn btn-secondary btn-sm rounded-xl font-bold"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic FAQs from CMS */}
      {cmsFaqs && cmsFaqs.length > 0 && (
        <section className="container-site mt-12">
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <HelpCircle className="h-6 w-6 text-[#0061af]" />
              <h3 className={cn('font-bold text-neutral-900 text-xl', isUrdu && 'font-urdu text-urdu-lg')}>
                {isUrdu ? 'اکثر پوچھے جانے والے سوالات' : 'Frequently Asked Questions'}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cmsFaqs.map((faq) => (
                <div key={faq.id} className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/70">
                  <h4 className={cn('font-bold text-neutral-900 text-sm mb-2', isUrdu && 'font-urdu text-urdu-sm')}>
                    {faq.question}
                  </h4>
                  <div className={cn('text-xs text-neutral-600 leading-relaxed', isUrdu && 'font-urdu text-[11px]')}>
                    {typeof faq.answer === 'string'
                      ? faq.answer
                      : (faq.answer?.root?.children?.[0]?.children?.[0]?.text || '')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Emergency Assistance Strip */}
      <section className="container-site mt-10">
        <div className="p-6 rounded-2xl bg-red-50 border border-red-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-brand-red-700 shrink-0" />
            <div>
              <h4 className={cn('font-bold text-neutral-900 text-sm sm:text-base', isUrdu && 'font-urdu text-urdu-sm')}>
                {isUrdu ? 'کیا مریض کو فوری ایمرجنسی امداد کی ضرورت ہے؟' : 'Does the patient require immediate emergency medical care?'}
              </h4>
              <p className={cn('text-xs text-neutral-600 mt-0.5', isUrdu && 'font-urdu text-[11px]')}>
                {isUrdu ? 'چوبیس گھنٹے ایمبولینس اور ٹراما سنٹر ہمہ وقت الرٹ ہے۔' : 'Our 24/7 trauma response and ambulance dispatch is active round the clock.'}
              </p>
            </div>
          </div>

          <LiveStudioPhoneLink
            mode="tel"
            studioKey="emergencyPhone"
            fallbackDisplay="051 111 122 333"
            dir="ltr"
            iconKind="phone"
            iconClassName="h-3.5 w-3.5"
            className="btn btn-primary btn-sm rounded-xl font-bold shrink-0 inline-flex items-center gap-2 bg-brand-red-700 hover:bg-brand-red-800"
          />
        </div>
      </section>
      </div>
    </PageLayout>
  )
}
