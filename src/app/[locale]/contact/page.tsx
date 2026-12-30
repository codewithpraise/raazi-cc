import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { ContactInquiryForm } from '@/components/forms/ContactInquiryForm'
import { LiveStudioText, LiveStudioPhoneLink, LiveStudioMapLink, LiveContactDepartmentsGrid } from '@/components/cms/LiveStudioWidgets'
import { setRequestLocale } from 'next-intl/server'
import {
  Phone, Mail, MapPin, Clock, AlertCircle,
  Building2, MessageSquare
} from 'lucide-react'

type Props = {
  params: Promise<{ locale: string }>
}

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)
  return {
    title: `${isUrdu ? 'رابطہ و معلومات' : 'Contact & Helpline'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی سے رابطہ کریں۔ ۲۴ گھنٹے ایمرجنسی ہیلپ لائن، او پی ڈی تقرری اور ہسپتال کا پتہ۔'
      : 'Contact Al-Khidmat Raazi Hospital Rawalpindi. 24/7 Emergency Helpline, OPD appointments, telephone extensions, and location map.',
  }
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const contactDepartments = [
    {
      key: 'emergency' as const,
      nameEn: '24/7 Acute Emergency & Trauma',
      nameUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما سینٹر',
      phone: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
      timingEn: 'Open 24 Hours • 7 Days a Week',
      timingUr: 'چوبیس گھنٹے، ہفتے کے ساتوں دن',
      descEn: 'Immediate ambulance dispatch, trauma resuscitation, and acute emergency care.',
      descUr: 'فوری ایمبولینس، حادثاتی نگہداشت اور لائف سپورٹ سسٹم۔',
      isEmergency: true,
    },
    {
      key: 'reception' as const,
      nameEn: 'Main Reception & UAN Inquiries',
      nameUr: 'مرکزی استقبالیہ و یو اے این ہیلپ لائن',
      phone: HOSPITAL_CONFIG.contacts.reception.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.reception.dialableNumber,
      timingEn: 'Mon – Sat: 8:00 AM – 10:00 PM (+ Sunday)',
      timingUr: 'پیر تا ہفتہ: صبح ۸ تا رات ۱۰ (مع اتوار کلینک)',
      descEn: 'Consultant schedules, OPD tokens, and general patient care inquiries.',
      descUr: 'ڈاکٹروں کے اوقات کار، ٹوکن اور او پی ڈی کلینک معلومات۔',
      isEmergency: false,
    },
    {
      key: 'whatsapp' as const,
      nameEn: 'WhatsApp Patient Desk & Schedules',
      nameUr: 'واٹس ایپ مریض رہنمائی و شیڈول',
      phone: HOSPITAL_CONFIG.contacts.whatsapp.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.whatsapp.dialableNumber,
      timingEn: 'Online • Fast Response 24/7',
      timingUr: 'آن لائن • فوری جواب ۲۴ گھنٹے',
      descEn: 'Instant OPD schedules, consultant shifts, and test guidance via WhatsApp.',
      descUr: 'او پی ڈی معلومات، ڈاکٹرز کے شیڈول اور رہنمائی بذریعہ واٹس ایپ۔',
      isEmergency: false,
    },
    {
      key: 'diagnostics' as const,
      nameEn: 'Raazi Diagnostic Center Desk',
      nameUr: 'رازی تشخیصی مرکز ڈیسک',
      phone: HOSPITAL_CONFIG.contacts.diagnostics.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.diagnostics.dialableNumber,
      timingEn: 'Lab Sampling: 24/7 • Imaging: 8 AM - 10 PM',
      timingUr: 'خون کے نمونے: ۲۴ گھنٹے • ایکسرے: صبح ۸ تا رات ۱۰',
      descEn: 'Automated 349 lab test reports, ultrasound bookings, and digital X-Rays.',
      descUr: 'ٹیسٹ رپورٹس کی وصولی اور الٹراساؤنڈ ٹائم ٹیبل۔',
      isEmergency: false,
    },
    {
      key: 'elab' as const,
      nameEn: 'Raazi E-Lab & E-Pharmacy',
      nameUr: 'رازی ای لیب و ای فارمیسی',
      phone: HOSPITAL_CONFIG.contacts.eLabPharmacy.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.eLabPharmacy.dialableNumber,
      timingEn: 'Home Sampling & Medicine Delivery: 24/7',
      timingUr: 'گھر پر سیمپل کلیکشن و ادویات فراہمی: ۲۴ گھنٹے',
      descEn: 'Doorstep blood sample collection and home delivery of verified medications.',
      descUr: 'گھر پر لیب سیمپل کلیکشن اور مستند ادویات کی فوری ترسیل۔',
      isEmergency: false,
    },
    {
      key: 'welfare' as const,
      nameEn: 'Raazi Mareez Fund (Zakat & Welfare)',
      nameUr: 'رازی مریض فنڈ (زکوٰۃ و ویلفیئر ڈیسک)',
      phone: HOSPITAL_CONFIG.contacts.reception.displayNumber,
      dial: HOSPITAL_CONFIG.contacts.reception.dialableNumber,
      timingEn: 'Mon – Sat: 8:00 AM – 4:00 PM',
      timingUr: 'پیر تا ہفتہ: صبح ۸:۰۰ تا شام ۴:۰۰',
      descEn: 'Shariah-compliant free treatment assessment for deserving patients.',
      descUr: 'مستحق اور نادار مریضوں کے مفت علاج کی تصدیق و رہنمائی۔',
      isEmergency: false,
    },
  ]

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site max-w-6xl">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 mb-2.5 sm:mb-3" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-red-700 dark:hover:text-rose-400 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 dark:text-white font-medium">{isUrdu ? 'رابطہ' : 'Contact'}</span>
          </nav>

          {/* Hero Header */}
          <div className="bg-white dark:bg-[#121215] rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] border border-neutral-200/80 dark:border-zinc-800 mb-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-red-50 dark:bg-rose-950/60 border border-brand-red-100/60 dark:border-rose-900/60 text-brand-red-700 dark:text-rose-300 mb-3">
                <Phone className="h-3 w-3" />
                {isUrdu ? 'ہسپتال ہیلپ لائنز' : 'Direct Hospital Communications'}
              </span>
              <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-5xl font-bold text-neutral-900 dark:text-white mb-4' : 'text-3xl sm:text-5xl font-bold text-neutral-900 dark:text-white mb-4'}>
                {isUrdu ? 'ہمہ وقت آپ کی خدمت میں حاضر' : 'We are here to help you.'}
              </h1>
              <p className={isUrdu ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-base sm:text-lg text-neutral-600 dark:text-zinc-300 leading-relaxed'}>
                {isUrdu
                  ? 'الخدمت رازی ہسپتال راولپنڈی سے فوری رابطہ کریں۔ ایمرجنسی، ڈاکٹرز کے اوقات، لیب رپورٹس یا زکوٰۃ ویلفیئر فنڈ سے متعلق ہماری ٹیم چوبیس گھنٹے رہنمائی کے لیے تیار ہے۔'
                  : 'Connect with Al-Khidmat Raazi Hospital Rawalpindi. Round-the-clock emergency desk, OPD schedule desk, laboratory reporting, and welfare admissions.'}
              </p>
            </div>

            {/* Fast Emergency Banner */}
            <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-red-600 to-brand-red-800 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <AlertCircle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className={isUrdu ? 'font-urdu text-lg font-bold' : 'text-lg font-bold'}>
                    {isUrdu ? 'ہنگامی طبی ایمرجنسی ہیلپ لائن' : '24/7 Critical Emergency Desk'}
                  </h3>
                  <p className={isUrdu ? 'font-urdu text-xs text-red-100' : 'text-xs text-red-100'}>
                    {isUrdu ? 'ایمبولینس اور فوری طبی امداد کے لیے ابھی کال کریں۔' : 'Immediate trauma triage and acute ambulance dispatch.'}
                  </p>
                </div>
              </div>
              <LiveStudioPhoneLink
                mode="tel"
                studioKey="emergencyPhone"
                fallbackDisplay={HOSPITAL_CONFIG.contacts.emergency.displayNumber}
                dir="ltr"
                iconKind="phone"
                iconClassName="h-4 w-4"
                className={isUrdu
                  ? 'font-urdu text-sm font-bold bg-white text-brand-red-700 hover:bg-neutral-100 px-6 py-3 rounded-xl transition-all shadow-md shrink-0 inline-flex items-center gap-2'
                  : 'text-sm font-bold bg-white text-brand-red-700 hover:bg-neutral-100 px-6 py-3 rounded-xl transition-all shadow-md shrink-0 inline-flex items-center gap-2'}
              />
            </div>

            {/* Patient Feedback & Complaints Banner */}
            <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-500/15 dark:bg-amber-400/10 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className={isUrdu ? 'font-urdu text-base font-bold text-slate-900 dark:text-white' : 'text-base font-bold text-slate-900 dark:text-white'}>
                    {isUrdu ? 'کوالٹی ایشورنس اور شکایات سیل' : 'Patient Feedback & Complaints Cell'}
                  </h3>
                  <p className={isUrdu ? 'font-urdu text-xs text-slate-600 dark:text-zinc-400' : 'text-xs text-slate-600 dark:text-zinc-400'}>
                    {isUrdu ? 'علاج یا سروس سے متعلق شکایت میڈیکل ایڈمنسٹریشن کو براہ راست بھیجیں۔' : 'Submit clinical grievances, service issues, or suggestions directly to Hospital Management.'}
                  </p>
                </div>
              </div>
              <Link
                href={locale === 'ur' ? '/ur/feedback' : '/feedback'}
                className={isUrdu
                  ? 'font-urdu text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl transition-all shadow-xs shrink-0 inline-flex items-center active:scale-95'
                  : 'text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl transition-all shadow-xs shrink-0 inline-flex items-center active:scale-95'}
              >
                <span>{isUrdu ? 'فیڈبیک' : 'Feedback'}</span>
              </Link>
            </div>
          </div>

          {/* Department Directory Grid */}
          <div className="mb-12">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 dark:text-white mb-6' : 'text-2xl font-bold text-neutral-900 dark:text-white mb-6'}>
              {isUrdu ? 'شعبہ جاتی ٹیلی فون ایکسٹینشنز' : 'Departmental Telephone Extensions'}
            </h2>
            <LiveContactDepartmentsGrid isUrdu={isUrdu} initialDepartments={contactDepartments} />
          </div>

          {/* Locations & Facilities Map Card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            {/* Campus Info */}
            <div className="bg-white dark:bg-[#121215] rounded-3xl p-6 sm:p-8 border border-neutral-200/80 dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 mb-3">
                  <Building2 className="h-3 w-3" />
                  {isUrdu ? 'مرکزی ہسپتال مقام' : 'Main Hospital Campus'}
                </span>
                <h3 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 dark:text-white mb-3' : 'text-2xl font-bold text-neutral-900 dark:text-white mb-3'}>
                  {isUrdu ? 'الخدمت رازی ہسپتال — چاندنی چوک' : 'Al-Khidmat Raazi Hospital — Chandni Chowk'}
                </h3>
                <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 dark:text-zinc-300 mb-6' : 'text-sm text-neutral-600 dark:text-zinc-300 mb-6'}>
                  <LiveStudioText
                    enKey="contactAddressEn"
                    urKey="contactAddressUr"
                    isUrdu={isUrdu}
                    fallback={isUrdu
                      ? '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی، پنجاب، پاکستان۔ میٹرو بس اسٹیشن سے چند قدم کے فاصلے پر واقع ہے۔'
                      : '25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi, Punjab, Pakistan. Walking distance from Chandni Chowk Metro Station.'}
                  />
                </p>

                <div className="space-y-3 text-xs text-neutral-600 dark:text-zinc-300 mb-6">
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-4 w-4 text-brand-red-600 dark:text-rose-400 shrink-0" />
                    <span>{isUrdu ? 'مرکزی ایمرجنسی گیٹ ۱: چاندنی چوک روڈ' : 'Emergency Gate 1: Chandni Chowk Main Road'}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-neutral-500 dark:text-zinc-400 shrink-0" />
                    <span>
                      <LiveStudioText
                        enKey="contactOpdHoursEn"
                        urKey="contactOpdHoursUr"
                        isUrdu={isUrdu}
                        fallback={isUrdu ? 'او پی ڈی اوقات: صبح ۸:۰۰ تا رات ۱۰:۰۰ (مع اتوار کلینک)' : 'OPD Consultation: Mon - Sat 8:00 AM - 10:00 PM (+ Sunday)'}
                      />
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-neutral-500 dark:text-zinc-400 shrink-0" />
                    <span>
                      <LiveStudioText
                        enKey="contactEmail"
                        isUrdu={false}
                        fallback={HOSPITAL_CONFIG.contacts.email.general}
                      />
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-neutral-100 dark:border-zinc-800">
                <LiveStudioMapLink
                  studioKey="blockR6MapsUrl"
                  fallbackUrl={HOSPITAL_CONFIG.facilities[0].mapsUrl}
                  label={isUrdu ? 'گوگل میپس پر راستہ دیکھیں' : 'Get Directions on Google Maps'}
                  className={isUrdu
                    ? 'font-urdu text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white px-5 py-3 rounded-xl transition-colors inline-flex items-center gap-2'
                    : 'text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white px-5 py-3 rounded-xl transition-colors inline-flex items-center gap-2'}
                />
                <Link
                  href={lHref('/locations')}
                  className={isUrdu
                    ? 'font-urdu text-xs font-semibold px-4 py-3 rounded-xl border border-neutral-200 dark:border-zinc-800 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                    : 'text-xs font-semibold px-4 py-3 rounded-xl border border-neutral-200 dark:border-zinc-800 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800'}
                >
                  {isUrdu ? 'فلور ڈائریکٹری' : 'Floor Directory'}
                </Link>
              </div>
            </div>

            {/* Quick Inquiry Form */}
            <div className="bg-white dark:bg-[#121215] rounded-3xl p-6 sm:p-8 border border-neutral-200/80 dark:border-zinc-800 shadow-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 mb-3">
                <MessageSquare className="h-3 w-3" />
                {isUrdu ? 'آن لائن پیغام' : 'Patient Inquiry Desk'}
              </span>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold text-neutral-900 dark:text-white mb-2' : 'text-xl font-bold text-neutral-900 dark:text-white mb-2'}>
                {isUrdu ? 'کوئی سوال یا رہنمائی درکار ہے؟' : 'Have a Question or Need Guidance?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-500 dark:text-zinc-400 mb-6' : 'text-xs text-neutral-500 dark:text-zinc-400 mb-6'}>
                {isUrdu ? 'ہماری کوارڈینیشن ٹیم جلد از جلد آپ سے رابطہ کرے گی۔' : 'Send a message to our patient relations desk and we will assist promptly.'}
              </p>

              <ContactInquiryForm locale={locale} />
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

