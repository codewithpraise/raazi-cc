import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Clock,
  Calendar,
  Phone,
  MapPin,
  Stethoscope,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Building2,
  AlertCircle
} from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { cn } from '@/lib/utils'
import { getCmsDoctors } from '@/lib/cms'
import { DoctorTimingsRoster } from '@/components/sections/DoctorTimingsRoster'
import { setRequestLocale } from 'next-intl/server'

export const revalidate = 60

interface DoctorTimingsPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: DoctorTimingsPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'ڈاکٹرز کے اوقات کار و او پی ڈی شیڈول — الخدمت رازی ہسپتال راولپنڈی'
      : 'Doctor Timings & OPD Schedule — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی میں او پی ڈی کلینکس، کنسلٹنٹس کے اوقات اور شفٹ کا شیڈول۔'
      : 'Official OPD timings, consultant clinic schedules, and 2-shift roster at Al-Khidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function DoctorTimingsPage({ params }: DoctorTimingsPageProps) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  const doctors = await getCmsDoctors()

  const shifts = [
    {
      nameEn: 'Morning OPD Shift',
      nameUr: 'مارننگ او پی ڈی شفٹ',
      timeEn: '8:00 AM – 2:00 PM',
      timeUr: 'صبح ۸:۰۰ تا دوپہر ۲:۰۰',
      daysEn: 'Monday – Saturday',
      daysUr: 'پیر تا ہفتہ',
      descEn: 'General & Specialist OPD clinics, maternal health, pediatrics, and diagnostic sampling.',
      descUr: 'جنرل و اسپیشلسٹ او پی ڈی کلینکس، زچگی و بچہ، اطفال اور لیب سیمپلنگ۔',
      badgeColor: 'bg-blue-50 text-[#0061af] border-blue-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    },
    {
      nameEn: 'Evening OPD Shift',
      nameUr: 'ایوننگ او پی ڈی شفٹ',
      timeEn: '2:00 PM – 10:00 PM',
      timeUr: 'دوپہر ۲:۰۰ تا رات ۱۰:۰۰',
      daysEn: 'Monday – Saturday',
      daysUr: 'پیر تا ہفتہ',
      descEn: 'Senior Consultant clinics, cardiology, orthopedics, neurology, urology, and surgery.',
      descUr: 'سینئر کنسلٹنٹ کلینکس، امراض قلب، ہڈی و جوڑ، نیورولوجی، یورالوجی اور سرجری۔',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    },
    {
      nameEn: '24/7 Emergency & Critical Services',
      nameUr: '۲۴/۷ ایمرجنسی و لائف سپورٹ',
      timeEn: 'Round the Clock (24 Hours)',
      timeUr: 'چوبیس گھنٹے (بلا تعطل)',
      daysEn: 'Every Day (Including Sundays & Public Holidays)',
      daysUr: 'ہفتے کے تمام دن (بشمول اتوار و تعطیلات)',
      descEn: 'Emergency Trauma Centre, Inpatient Admission, NICU, Emergency Labor Room, 24/7 Pharmacy & Labs.',
      descUr: 'ایمرجنسی ٹراما، ان پیشنٹ داخلہ، این آئی سی یو، لیبر روم، چوبیس گھنٹے فارمیسی اور لیب۔',
      badgeColor: 'bg-red-50 text-[#C8102E] border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    },
  ]

  return (
    <PageLayout>
      <div className="min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 bg-neutral-50 dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100">
        <div className="container-site max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className={cn('max-w-3xl mb-6 sm:mb-8', isRTL ? 'text-right' : 'text-left')}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-sky-950/60 border border-blue-200 dark:border-sky-800 text-xs font-bold text-[#0061af] dark:text-sky-300 mb-4 select-none">
              <Clock className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'او پی ڈی و کلینک اوقات' : 'Official Hospital Schedule'}</span>
            </div>
            
            <h1 className={cn('text-3xl sm:text-4xl font-extrabold text-[#0E1626] dark:text-white tracking-tight', isUrdu && 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]')}>
              {isUrdu ? 'ڈاکٹرز کے اوقات کار و شیڈول' : 'Doctor Timings & Clinical Schedule'}
            </h1>
            <p className={cn('text-neutral-600 dark:text-zinc-400 text-sm sm:text-base mt-3 leading-relaxed', isUrdu && 'font-urdu text-sm leading-relaxed')}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال راولپنڈی میں او پی ڈی کلینکس دو شفٹوں میں منعقد ہوتے ہیں۔ پیر تا ہفتہ صبح ۸:۰۰ تا رات ۱۰:۰۰ بجے تک کنسلٹنٹس دستیاب ہیں۔'
                : 'Outpatient clinics at Al-Khidmat Raazi Hospital Rawalpindi operate across two structured daily shifts: Morning (8:00 AM – 2:00 PM) and Evening (2:00 PM – 10:00 PM), Monday to Saturday.'}
            </p>
          </div>

          {/* Shifts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {shifts.map((s, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-zinc-900/80 rounded-2xl p-6 border border-[#E4E8EE] dark:border-zinc-800 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span className={cn('inline-block text-[11px] font-bold px-2.5 py-1 rounded-full border mb-4', s.badgeColor, isUrdu && 'font-urdu')}>
                    {isUrdu ? s.nameUr : s.nameEn}
                  </span>
                  
                  <div className="text-xl font-extrabold text-[#0E1626] dark:text-white mb-1">
                    {isUrdu ? s.timeUr : s.timeEn}
                  </div>
                  <div className="text-xs font-semibold text-[#0061af] dark:text-sky-400 mb-4 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className={isUrdu ? 'font-urdu text-xs' : ''}>{isUrdu ? s.daysUr : s.daysEn}</span>
                  </div>

                  <p className={cn('text-xs text-neutral-600 dark:text-zinc-400 leading-relaxed', isUrdu && 'font-urdu')}>
                    {isUrdu ? s.descUr : s.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Searchable Consultant Timings Roster */}
          <DoctorTimingsRoster doctors={doctors} locale={locale} />

          {/* Direct CTA to Directory */}
          <div className="mt-12 bg-[#f0f7ff] dark:bg-zinc-900/60 rounded-2xl p-8 border border-[#E4E8EE] dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className={cn('space-y-1', isRTL && 'text-right')}>
              <h3 className={cn('text-lg font-bold text-[#0E1626] dark:text-white', isUrdu && 'font-urdu-heading')}>
                {isUrdu ? 'انفرادی ڈاکٹر کا شیڈول تلاش کریں' : 'Need a Specific Consultant\'s Exact Slot?'}
              </h3>
              <p className={cn('text-xs sm:text-sm text-neutral-600 dark:text-zinc-400', isUrdu && 'font-urdu')}>
                {isUrdu
                  ? 'ہمارے مستند کنسلٹنٹس کے کلینک کے دن اور اوقات چیک کرنے کے لیے ڈاکٹر ڈائریکٹری دیکھیں۔'
                  : 'Search our directory to view exact clinic days, room locations, and consult hours for our consultants.'}
              </p>
            </div>

            <Link
              href={isUrdu ? '/ur/doctors' : '/doctors'}
              className={cn(
                'inline-flex items-center gap-2 px-6 py-3 rounded-xl shrink-0',
                'bg-[#0061af] hover:bg-[#052E5C] text-white font-bold text-sm shadow-sm transition-all',
                isUrdu && 'font-urdu'
              )}
            >
              <Stethoscope className="w-4 h-4" />
              <span>{isUrdu ? 'کنسلٹنٹس ڈائریکٹری دیکھیں' : 'View Consultants Directory'}</span>
              <Arrow className="w-4 h-4" />
            </Link>
          </div>

          {/* Quick UAN note */}
          <div className="mt-8 text-center text-xs text-neutral-500 dark:text-zinc-500">
            <span>{isUrdu ? 'معلومات یا ہنگامی رہنمائی کے لیے: ' : 'For telephone inquiries & token desk: '}</span>
            <a href="tel:051111122333" className="font-bold text-[#0061af] dark:text-sky-400 hover:underline">
              UAN: 051-111-122-333
            </a>
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
