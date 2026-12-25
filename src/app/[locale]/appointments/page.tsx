import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Phone,
  Clock,
  Calendar,
  MapPin,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  Stethoscope,
  Shield,
  Search,
} from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { BookingWizard } from '@/components/appointments/BookingWizard'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

interface Props {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'اپوائنٹمنٹ بک کریں | الخدمت رازی ہسپتال راولپنڈی'
      : 'Book OPD Appointment | Alkhidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی میں ماہر معالجین سے او پی ڈی اپوائنٹمنٹ آن لائن حاصل کریں۔ محفوظ اور تیز رفتار سروس۔'
      : 'Schedule an OPD consultation with verified specialist consultants at Alkhidmat Raazi Hospital, Rawalpindi. Real-time capacity and safe request coordination.',
  }
}

export default async function AppointmentsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const specialties = [
    { en: 'Cardiology', ur: 'امراض قلب', floorEn: 'Floor 1 · Suite 104', floorUr: 'پہلی منزل · سوٹ ۱۰۴' },
    { en: 'Pediatrics', ur: 'بچوں کے امراض', floorEn: 'Floor 2 · Room 205', floorUr: 'دوسری منزل · روم ۲۰۵' },
    { en: 'Orthopedics', ur: 'ہڈی و جوڑ', floorEn: 'Floor 1 · Clinic 108', floorUr: 'پہلی منزل · کلینک ۱۰۸' },
    { en: 'Gynecology', ur: 'امراض نسواں', floorEn: 'Floor 2 · Women Complex', floorUr: 'دوسری منزل' },
    { en: 'Neurology', ur: 'اعصاب و دماغ', floorEn: 'Floor 1 · Clinic 110', floorUr: 'پہلی منزل · کلینک ۱۱۰' },
    { en: 'General Surgery', ur: 'جنرل سرجری', floorEn: 'Floor 1 · Suite 102', floorUr: 'پہلی منزل · سوٹ ۱۰۲' },
    { en: 'Ophthalmology', ur: 'امراض چشم', floorEn: 'Raazi Medical Centre', floorUr: 'رازی میڈیکل سینٹر' },
    { en: 'Dermatology', ur: 'امراض جلد', floorEn: 'Floor 2 · Clinic 207', floorUr: 'دوسری منزل · کلینک ۲۰۷' },
  ]

  const steps = [
    {
      num: '01',
      en: 'Submit online request',
      ur: 'آن لائن درخواست دیں',
      descEn: 'Select an approved specialist clinic and preferred time slot above. No password or account required.',
      descUr: 'اوپر موجود فارم سے متعلقہ کلینک اور وقت منتخب کریں۔ کسی پاس ورڈ یا اکاؤنٹ کی ضرورت نہیں۔',
    },
    {
      num: '02',
      en: 'Hospital review & confirmation',
      ur: 'ہسپتال تصدیق و جائزہ',
      descEn: 'Reception reconciles doctor availability with walk-in quotas and confirms your consultation slot via SMS/Call.',
      descUr: 'استقبالیہ ڈاکٹر کی دستیابی دیکھ کر ایس ایم ایس یا فون کال کے ذریعے آپ کے وقت کی تصدیق کرے گا۔',
    },
    {
      num: '03',
      en: 'Arrive at OPD reception',
      ur: 'او پی ڈی استقبالیہ پر تشریف لائیں',
      descEn: 'Show your booking reference at Counter 1 (Gate 2). Token issued within 5 minutes.',
      descUr: 'گیٹ ۲ پر کاؤنٹر ۱ پر اپنا ریفرنس نمبر دکھائیں۔ ۵ منٹ کے اندر ٹوکن جاری کر دیا جائے گا۔',
    },
    {
      num: '04',
      en: 'Consult specialist',
      ur: 'ڈاکٹر سے معائنہ',
      descEn: 'Proceed to the specialist suite. In-house pharmacy and lab diagnostics are available 24/7 on-site.',
      descUr: 'متعلقہ کلینک میں ڈاکٹر سے معائنہ کروائیں۔ ہسپتال کے اندر فارمیسی اور لیبارٹری ۲۴ گھنٹے فعال ہیں۔',
    },
  ]

  return (
    <PageLayout>
      <div className="min-h-screen bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100">
        {/* Page Header */}
        <div className="bg-[#052E5C] dark:bg-[#06182E] text-white pt-6 pb-12 sm:pt-10 sm:pb-16 border-b border-[#0B4F9E]/30 dark:border-zinc-800">
          <div className="container-site">
            <div className={cn('max-w-3xl', isRTL ? 'text-right' : 'text-left')}>
              <div className="flex items-center gap-2 mb-3">
                <Link
                  href={lh('/')}
                  className="text-white/60 hover:text-white text-xs transition-colors"
                >
                  {isUrdu ? 'ہوم' : 'Home'}
                </Link>
                <ChevronRight className={cn('h-3 w-3 text-white/30', isRTL && 'rotate-180')} />
                <span className="text-white/90 text-xs font-semibold">
                  {isUrdu ? 'او پی ڈی اپوائنٹمنٹس' : 'Outpatient Appointments'}
                </span>
              </div>
              <h1
                className={cn(
                  'font-bold text-white tracking-tight mb-4',
                  isUrdu
                    ? 'font-urdu text-3xl sm:text-4xl lg:text-5xl leading-snug'
                    : 'text-3xl sm:text-4xl lg:text-5xl'
                )}
              >
                {isUrdu ? 'آن لائن اپوائنٹمنٹ سروس' : 'Outpatient Appointment Coordination'}
              </h1>
              <p
                className={cn(
                  'text-white/80 leading-relaxed text-sm sm:text-base max-w-2xl',
                  isUrdu ? 'font-urdu text-sm leading-[2]' : ''
                )}
              >
                {isUrdu
                  ? 'الخدمت رازی ہسپتال راولپنڈی میں ماہر معالجین سے معائنہ کے لیے آن لائن وقت حاصل کریں۔ محفوظ، شفاف اور آسان طریقہ کار۔'
                  : 'Coordinate an outpatient consultation with verified PMDC specialists. Book directly online as a guest or contact our 24/7 reception desk.'}
              </p>

              <div className="flex items-center gap-4 mt-6 flex-wrap">
                <a
                  href="tel:051111122333"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#052E5C] font-bold text-sm rounded-xl hover:bg-neutral-100 transition-colors shadow-sm"
                >
                  <Phone className="h-4 w-4" />
                  <span className={isUrdu ? 'font-urdu text-sm' : ''}>051-111-122-333</span>
                </a>
                <div className="flex items-center gap-2 text-white/80 text-xs">
                  <Clock className="h-3.5 w-3.5" />
                  <span className={isUrdu ? 'font-urdu text-xs' : ''}>
                    {isUrdu
                      ? 'پیر تا ہفتہ · صبح ۸ تا رات ۱۰ (مع اتوار کلینک)'
                      : 'Mon – Sat · 8:00 AM – 10:00 PM (+ Sunday)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="container-site py-10 sm:py-14">
          {/* Section 1: Interactive Booking Wizard */}
          <section className="mb-14">
            <BookingWizard locale={locale} />
          </section>

          {/* Section 2: Instructions, Directory, and Hospital Information */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: How it works steps */}
            <div className={cn('lg:col-span-5', isRTL && 'text-right')}>
              <h2
                className={cn(
                  'text-xl font-bold text-[#0E1626] dark:text-white mb-5',
                  isUrdu && 'font-urdu text-lg leading-snug'
                )}
              >
                {isUrdu ? 'اپوائنٹمنٹ کے مراحل' : 'How the Process Works'}
              </h2>

              <div className="space-y-4">
                {steps.map((s) => (
                  <div
                    key={s.num}
                    className="flex gap-4 p-5 bg-white dark:bg-[#121215] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 shadow-sm"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[#052E5C] dark:bg-sky-950 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-white/10 dark:border-sky-800/40">
                      {s.num}
                    </div>
                    <div className={isRTL ? 'text-right' : ''}>
                      <h3
                        className={cn(
                          'font-bold text-sm text-[#0E1626] dark:text-white',
                          isUrdu && 'font-urdu text-xs'
                        )}
                      >
                        {isUrdu ? s.ur : s.en}
                      </h3>
                      <p
                        className={cn(
                          'text-xs text-neutral-500 dark:text-zinc-400 mt-1 leading-relaxed',
                          isUrdu && 'font-urdu text-[11px]'
                        )}
                      >
                        {isUrdu ? s.descUr : s.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Patient Guidelines Notice */}
              <div
                className={cn(
                  'mt-6 p-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-2xl',
                  isRTL && 'text-right'
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h3
                    className={cn(
                      'font-bold text-sm text-amber-900 dark:text-amber-300',
                      isUrdu && 'font-urdu text-xs'
                    )}
                  >
                    {isUrdu ? 'ضروری ہدایات برائے مریض' : 'Essential Patient Guidelines'}
                  </h3>
                </div>
                <p
                  className={cn(
                    'text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed',
                    isUrdu && 'font-urdu text-[11px]'
                  )}
                >
                  {isUrdu
                    ? 'او پی ڈی رجسٹریشن شام ۵:۳۰ بجے بند ہو جاتی ہے۔ معائنے کے وقت پچھلے نسخہ جات، رپورٹس اور شناختی کارڈ ساتھ لانا ضروری ہے۔'
                    : 'OPD registration counters close at 5:30 PM. Please bring all past medical files, diagnostic imaging, and an official identity document (CNIC / B-Form).'}
                </p>
              </div>
            </div>

            {/* Right: Specialty Directory & Operating Hours */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between mb-5">
                <h2
                  className={cn(
                    'text-xl font-bold text-[#0E1626] dark:text-white',
                    isUrdu && 'font-urdu text-lg leading-snug'
                  )}
                >
                  {isUrdu ? 'دستیاب طبی شعبہ جات' : 'Hospital Clinical Departments'}
                </h2>
                <Link
                  href={lh('/doctors')}
                  className={cn(
                    'text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:underline flex items-center gap-1',
                    isUrdu && 'font-urdu text-xs'
                  )}
                >
                  <span>{isUrdu ? 'تمام ڈاکٹرز دیکھیں' : 'View All Doctors'}</span>
                  <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {specialties.map((s) => (
                  <Link
                    key={s.en}
                    href={lh(`/doctors?specialty=${encodeURIComponent(s.en)}`)}
                    className={cn(
                      'group flex items-start gap-3.5 p-4 bg-white dark:bg-[#121215] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0B4F9E]/40 dark:hover:border-sky-500/40 hover:shadow-md transition-all duration-200',
                      isRTL && 'text-right'
                    )}
                  >
                    <div className="h-9 w-9 rounded-xl bg-[#F0F4F8] dark:bg-zinc-800 group-hover:bg-[#052E5C] dark:group-hover:bg-sky-600 flex items-center justify-center shrink-0 transition-colors duration-200">
                      <Stethoscope className="h-4 w-4 text-[#052E5C] dark:text-sky-400 group-hover:text-white transition-colors duration-200" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className={cn(
                          'font-bold text-sm text-[#0E1626] dark:text-white group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors',
                          isUrdu && 'font-urdu text-xs leading-relaxed'
                        )}
                      >
                        {isUrdu ? s.ur : s.en}
                      </h3>
                      <div className="flex items-center gap-1 mt-0.5 text-[10px] text-neutral-400 dark:text-zinc-500">
                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                        <span className="font-mono">{isUrdu ? s.floorUr : s.floorEn}</span>
                      </div>
                    </div>
                    <ChevronRight
                      className={cn(
                        'h-4 w-4 text-neutral-300 dark:text-zinc-600 group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 shrink-0 transition-colors mt-0.5',
                        isRTL && 'rotate-180'
                      )}
                    />
                  </Link>
                ))}
              </div>

              {/* Operating Hours Card */}
              <div
                className={cn(
                  'mt-6 p-6 bg-[#052E5C] rounded-2xl text-white shadow-lg',
                  isRTL && 'text-right'
                )}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="h-4 w-4 text-white/70" />
                  <h3 className={cn('font-bold text-sm', isUrdu && 'font-urdu text-sm leading-loose')}>
                    {isUrdu ? 'او پی ڈی اور تشخیصی اوقات' : 'OPD & Diagnostic Center Timings'}
                  </h3>
                </div>
                <div className={cn('grid grid-cols-1 sm:grid-cols-2 text-xs', isUrdu ? 'gap-4.5' : 'gap-3.5')}>
                  {[
                    {
                      dayEn: 'Consultant OPD',
                      dayUr: 'کنسلٹنٹ او پی ڈی',
                      timeEn: 'Mon – Sat · 8:00 AM – 10:00 PM',
                      timeUr: 'پیر تا ہفتہ · صبح ۸ تا رات ۱۰',
                    },
                    {
                      dayEn: 'Emergency Care',
                      dayUr: 'ایمرجنسی سروسز',
                      timeEn: '24 Hours, 7 Days a Week',
                      timeUr: '۲۴ گھنٹے، ۷ دن بلا تعطل',
                    },
                    {
                      dayEn: 'Diagnostic Lab',
                      dayUr: 'پیتھالوجی لیب',
                      timeEn: '24 Hours (Reports online)',
                      timeUr: '۲۴ گھنٹے (رپورٹ آن لائن دستیاب)',
                    },
                    {
                      dayEn: 'Pharmacy',
                      dayUr: 'ان ہاؤس فارمیسی',
                      timeEn: '24 Hours, In-house Ground Floor',
                      timeUr: '۲۴ گھنٹے، گراؤنڈ فلور',
                    },
                  ].map((row) => (
                    <div key={row.dayEn} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <div className={isRTL ? 'text-right' : ''}>
                        <div
                          className={cn(
                            'font-bold text-white',
                            isUrdu && 'font-urdu text-xs leading-loose'
                          )}
                        >
                          {isUrdu ? row.dayUr : row.dayEn}
                        </div>
                        <div
                          className={cn(
                            'text-white/80',
                            isUrdu && 'font-urdu text-[11px] leading-loose'
                          )}
                        >
                          {isUrdu ? row.timeUr : row.timeEn}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
