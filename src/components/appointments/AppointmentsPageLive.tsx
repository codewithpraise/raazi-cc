'use client'

import React, { useEffect, useState } from 'react'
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
  MessageCircle,
  Building2,
  Navigation,
  Accessibility,
  Tv,
} from 'lucide-react'
import { BookingWizard } from '@/components/appointments/BookingWizard'
import { cn } from '@/lib/utils'
import { safeApiFetch } from '@/lib/api-client'
import {
  useLiveStudioContent,
  pickStudioString,
  formatTelHref,
  formatWhatsAppHref,
} from '@/lib/cms/live-studio-client'
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'

export interface ApptStepItem {
  num: string
  en: string
  ur: string
  descEn: string
  descUr: string
}

export interface ApptSpecialtyItem {
  en: string
  ur: string
  floorEn: string
  floorUr: string
}

export interface ApptTimingRow {
  dayEn: string
  dayUr: string
  timeEn: string
  timeUr: string
}

export const DEFAULT_APPT_STEPS: ApptStepItem[] = [
  {
    num: '01',
    en: 'Select doctor & time inline',
    ur: 'ڈاکٹر اور وقت منتخب کریں',
    descEn: 'Choose a verified consultant and pick an available day and time slot directly below their card.',
    descUr: 'متعلقہ معالج کا انتخاب کریں اور ان کے کارڈ کے نیچے ہی دستیاب دن اور وقت منتخب کریں۔',
  },
  {
    num: '02',
    en: 'Submit patient details',
    ur: 'مریض کی تفصیلات درج کریں',
    descEn: 'Complete the essential patient details and submit your outpatient booking request. No account needed.',
    descUr: 'ضروری معلومات درج کر کے اپنی او پی ڈی درخواست جمع کروائیں۔ کسی اکاؤنٹ کی ضرورت نہیں۔',
  },
  {
    num: '03',
    en: 'Hospital review & token',
    ur: 'ہسپتال تصدیق اور ٹوکن',
    descEn: 'Reception reviews doctor availability and issues your official Token #. Check back on the tracking page in a few minutes.',
    descUr: 'استقبالیہ دستیابی کا جائزہ لے کر آپ کا باقاعدہ ٹوکن جاری کرتا ہے۔ چند منٹ بعد ٹریکنگ صفحے پر چیک کریں۔',
  },
  {
    num: '04',
    en: 'Arrive & consult specialist',
    ur: 'تشریف لائیں اور معائنہ کروائیں',
    descEn: 'Once accepted, bring your issued Token # / QR receipt to the listed building counter at least 15 minutes early.',
    descUr: 'منظوری کے بعد اپنا ٹوکن نمبر / رسید مقررہ وقت سے ۱۵ منٹ پہلے متعلقہ بلڈنگ کاؤنٹر پر دکھائیں۔',
  },
]

export const DEFAULT_APPT_SPECIALTIES: ApptSpecialtyItem[] = [
  { en: 'Cardiology', ur: 'امراض قلب', floorEn: 'Floor 1 · Suite 104', floorUr: 'پہلی منزل · سوٹ ۱۰۴' },
  { en: 'Pediatrics', ur: 'بچوں کے امراض', floorEn: 'Floor 2 · Room 205', floorUr: 'دوسری منزل · روم ۲۰۵' },
  { en: 'Orthopedics', ur: 'ہڈی و جوڑ', floorEn: 'Floor 1 · Clinic 108', floorUr: 'پہلی منزل · کلینک ۱۰۸' },
  { en: 'Gynecology', ur: 'امراض نسواں', floorEn: 'Floor 2 · Women Complex', floorUr: 'دوسری منزل' },
  { en: 'Neurology', ur: 'اعصاب و دماغ', floorEn: 'Floor 1 · Clinic 110', floorUr: 'پہلی منزل · کلینک ۱۱۰' },
  { en: 'General Surgery', ur: 'جنرل سرجری', floorEn: 'Floor 1 · Suite 102', floorUr: 'پہلی منزل · سوٹ ۱۰۲' },
  { en: 'Ophthalmology', ur: 'امراض چشم', floorEn: 'Raazi Medical Centre', floorUr: 'رازی میڈیکل سینٹر' },
  { en: 'Dermatology', ur: 'امراض جلد', floorEn: 'Floor 2 · Clinic 207', floorUr: 'دوسری منزل · کلینک ۲۰۷' },
]

export const DEFAULT_APPT_TIMINGS: ApptTimingRow[] = [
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
]

export function AppointmentsPageLive({ locale }: { locale: string }) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (href: string) => (isUrdu ? `/ur${href}` : href)
  const studio = useLiveStudioContent()
  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)
  const [showAllBuildings, setShowAllBuildings] = useState(false)
  const [showAllSpecialties, setShowAllSpecialties] = useState(false)

  useEffect(() => {
    let active = true
    safeApiFetch('/api/appointments/controls')
      .then((res) => {
        if (active && res.ok && res.data?.controls) {
          setControls(normalizeAppointmentControls(res.data.controls))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const breadcrumbText = pickStudioString(
    studio,
    'appointmentHeroBreadcrumbEn',
    'appointmentHeroBreadcrumbUr',
    isUrdu,
    isUrdu ? 'او پی ڈی اپوائنٹمنٹس' : 'Outpatient Appointments'
  )
  const heroTitle = pickStudioString(
    studio,
    'appointmentHeroTitleEn',
    'appointmentHeroTitleUr',
    isUrdu,
    isUrdu ? 'اپنے معالج سے ملاقات کا وقت بک کریں' : "Book Your Doctor's Appointment"
  )
  const heroSubtitle = pickStudioString(
    studio,
    'appointmentHeroSubtitleEn',
    'appointmentHeroSubtitleUr',
    isUrdu,
    isUrdu
      ? 'اپنا معالج منتخب کریں، سہولت کے مطابق وقت چنیں اور چند منٹوں میں درخواست جمع کروائیں۔'
      : 'Choose a specialist, select a convenient time, and submit your visit request in minutes.'
  )
  const heroHoursBadge = pickStudioString(
    studio,
    'appointmentHeroHoursEn',
    'appointmentHeroHoursUr',
    isUrdu,
    isUrdu ? 'پیر تا ہفتہ · صبح ۸ تا رات ۱۰ (مع اتوار کلینک)' : 'Mon – Sat · 8:00 AM – 10:00 PM (+ Sunday)'
  )
  const helpline =
    (typeof studio?.appointmentHelpline === 'string' && studio.appointmentHelpline.trim()) ||
    '051-111-122-333'
  const whatsappRaw =
    (typeof studio?.appointmentWhatsApp === 'string' && studio.appointmentWhatsApp.trim()) || ''
  const policyText = pickStudioString(
    studio,
    'appointmentPolicyEn',
    'appointmentPolicyUr',
    isUrdu,
    isUrdu
      ? 'او پی ڈی اپوائنٹمنٹ کی تصدیق ترجیحی کیو ٹوکن کے ساتھ کی جاتی ہے۔ برائے مہربانی اپنے مقررہ وقت سے ۱۵ منٹ قبل تشریف لائیں۔'
      : 'OPD appointments are confirmed with prioritized queue tokens. Please arrive 15 minutes before your scheduled slot.'
  )
  const guidelinesTitle = pickStudioString(
    studio,
    'appointmentGuidelinesTitleEn',
    'appointmentGuidelinesTitleUr',
    isUrdu,
    isUrdu ? 'ضروری ہدایات برائے مریض' : 'Essential Patient Guidelines'
  )
  const guidelinesBody = pickStudioString(
    studio,
    'appointmentGuidelinesBodyEn',
    'appointmentGuidelinesBodyUr',
    isUrdu,
    isUrdu
      ? 'او پی ڈی رجسٹریشن شام ۵:۳۰ بجے بند ہو جاتی ہے۔ معائنے کے وقت پچھلے نسخہ جات، رپورٹس اور شناختی کارڈ ساتھ لانا ضروری ہے۔'
      : 'OPD registration counters close at 5:30 PM. Please bring all past medical files, diagnostic imaging, and an official identity document (CNIC / B-Form).'
  )
  const arrivalNote = pickStudioString(
    studio,
    'appointmentArrivalNoteEn',
    'appointmentArrivalNoteUr',
    isUrdu,
    ''
  )

  const steps: ApptStepItem[] =
    Array.isArray(studio?.appointmentSteps) && studio.appointmentSteps.length > 0
      ? studio.appointmentSteps
      : DEFAULT_APPT_STEPS

  const specialties: ApptSpecialtyItem[] =
    Array.isArray(studio?.appointmentSpecialties) && studio.appointmentSpecialties.length > 0
      ? studio.appointmentSpecialties
      : DEFAULT_APPT_SPECIALTIES

  const timings: ApptTimingRow[] =
    Array.isArray(studio?.appointmentTimings) && studio.appointmentTimings.length > 0
      ? studio.appointmentTimings
      : DEFAULT_APPT_TIMINGS

  const showHowItWorks = controls.sectionToggles.showHowItWorks !== false
  const showSpecialtyDirectory = controls.sectionToggles.showSpecialtyDirectory !== false

  return (
    <div className="min-h-screen bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100">
      {/* Refined Demure OPD Hero Banner */}
      <div className="relative overflow-hidden bg-[#F2F6FB] dark:bg-[#071526] border-b border-[#DCE5F0] dark:border-zinc-800">
        {/* Desktop seamlessly blended consultation photograph on the trailing side */}
        <div
          className={cn(
            'hidden md:block pointer-events-none absolute inset-y-0 w-[52%] lg:w-[50%] overflow-hidden',
            isRTL ? 'left-0' : 'right-0'
          )}
          aria-hidden="true"
        >
          <img
            src="/media/appointments/opd-hero-consultation.webp"
            alt=""
            className={cn(
              'h-full w-full object-cover object-[center_20%]',
              isRTL && '-scale-x-100'
            )}
          />
          <div
            className={cn(
              'absolute inset-0',
              isRTL
                ? 'bg-gradient-to-l from-[#F2F6FB] from-0% via-[#F2F6FB]/55 via-[13%] to-transparent to-[28%] dark:from-[#071526] dark:via-[#071526]/65'
                : 'bg-gradient-to-r from-[#F2F6FB] from-0% via-[#F2F6FB]/55 via-[13%] to-transparent to-[28%] dark:from-[#071526] dark:via-[#071526]/65'
            )}
          />
        </div>

        <div className="container-site relative z-10 py-8 sm:py-12 lg:py-14">
          <div className={cn('max-w-xl lg:max-w-[560px]', isRTL ? 'text-right md:ms-auto' : 'text-left')}>
            <div className="flex items-center gap-2 mb-3">
              <Link href={lh('/')} className="text-[#052E5C]/65 hover:text-[#0B4F9E] dark:text-white/60 dark:hover:text-white text-xs font-medium transition-colors">
                {isUrdu ? 'ہوم' : 'Home'}
              </Link>
              <ChevronRight className={cn('h-3 w-3 text-[#052E5C]/35 dark:text-white/30', isRTL && 'rotate-180')} />
              <span className="text-[#052E5C]/90 dark:text-white/90 text-xs font-semibold">{breadcrumbText}</span>
            </div>

            <h1
              className={cn(
                'font-bold text-[#052E5C] dark:text-white tracking-tight mb-3.5',
                isUrdu ? 'font-urdu text-3xl sm:text-4xl lg:text-[42px] leading-snug' : 'text-3xl sm:text-4xl lg:text-[44px] leading-[1.12]'
              )}
            >
              {heroTitle}
            </h1>

            <p
              className={cn(
                'text-neutral-600 dark:text-zinc-300 leading-relaxed text-sm sm:text-base max-w-md',
                isUrdu && 'font-urdu text-sm leading-[2]'
              )}
            >
              {heroSubtitle}
            </p>

            <div className="flex items-center gap-3 mt-6 flex-wrap">
              <a
                href="#booking-wizard"
                onClick={(e) => {
                  const target = document.getElementById('booking-wizard')
                  if (target) {
                    e.preventDefault()
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#052E5C] hover:bg-[#0B4F9E] text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
              >
                <Calendar className="h-4 w-4" />
                <span className={isUrdu ? 'font-urdu text-xs' : ''}>
                  {isUrdu ? 'وقت بک کریں' : 'Book Appointment'}
                </span>
                <ArrowRight className={cn('h-4 w-4', isRTL && 'rotate-180')} />
              </a>

              <a
                href={formatTelHref(helpline)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/90 dark:bg-zinc-900/90 hover:bg-white text-[#052E5C] dark:text-white font-semibold text-xs rounded-xl border border-[#DCE5F0] dark:border-zinc-700 transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#0B4F9E] dark:text-sky-400" />
                <span className="tabular-nums" dir="ltr">
                  {helpline}
                </span>
              </a>

              {whatsappRaw && (
                <a
                  href={formatWhatsAppHref(whatsappRaw)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl transition-colors shadow-sm"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className={isUrdu ? 'font-urdu text-xs' : ''}>
                    {isUrdu ? 'واٹس ایپ' : 'WhatsApp'}
                  </span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-2 text-neutral-500 dark:text-zinc-400 text-xs mt-4">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#0B4F9E]/80 dark:text-sky-400" />
              <span className={isUrdu ? 'font-urdu text-xs leading-loose' : ''}>{heroHoursBadge}</span>
            </div>
          </div>

          {/* Mobile cleanly proportioned consultation photo underneath text for perfect readability */}
          <div className="md:hidden mt-6 overflow-hidden rounded-2xl border border-[#DCE5F0] dark:border-zinc-800 shadow-xs aspect-[16/10] bg-white dark:bg-zinc-900">
            <img
              src="/media/appointments/opd-hero-consultation.webp"
              alt={isUrdu ? 'معالج اور مریض کا مشورہ' : 'Doctor consulting with a patient'}
              className="h-full w-full object-cover object-[center_18%]"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container-site py-8 sm:py-12">
        {/* Active Live Building / Delay Alerts */}
        {controls.tokenConfig.clinicDelays.length > 0 && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1 text-xs text-amber-900 dark:text-amber-200">
            {controls.tokenConfig.clinicDelays.map((cd) => (
              <div key={cd.key} className="font-semibold">
                • {isUrdu && cd.messageUr ? cd.messageUr : cd.messageEn}
              </div>
            ))}
          </div>
        )}

        {/* Section 1: Interactive Booking Wizard */}
        <section id="booking-wizard" className="mb-10 scroll-mt-24">
          <BookingWizard locale={locale} />
        </section>

        {/* Live Campus Buildings Quick Wayfinding Strip (Staff-Customizable, Zero Fabricated Data) */}
        {controls.tokenConfig.showBuildingOnBooking && (
          <section className={cn('mb-12', isRTL && 'text-right')}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className={cn('text-lg sm:text-xl font-bold text-[#0E1626] dark:text-white inline-flex items-center gap-2', isUrdu && 'font-urdu')}>
                  <Building2 className="h-5 w-5 text-[#0B4F9E] dark:text-sky-400" />
                  <span>{isUrdu ? 'الخدمت رازی ہسپتال کیمپس بلڈنگز' : 'Campus Buildings & Directions'}</span>
                </h2>
                <p className="text-xs text-neutral-500 dark:text-zinc-400">
                  {isUrdu ? 'اپنی مطلوبہ بلڈنگ کا راستہ، اوقات اور لائیو قطار اسکرین دیکھیں۔' : 'Direct directions, hours, last-token cutoffs, and live waiting-room boards.'}
                </p>
              </div>
              <Link href="/queue-display" target="_blank" className="text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:underline inline-flex items-center gap-1.5">
                <Tv className="h-3.5 w-3.5" />
                <span>{isUrdu ? 'لائیو ٹوکن اسکرین' : 'Live Queue TV Board'}</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(() => {
                const activeBuildings = controls.tokenConfig.buildings.filter((b) => b.enabled)
                const shown = showAllBuildings ? activeBuildings : activeBuildings.slice(0, 6)
                return shown.map((b) => (
                  <div
                    key={b.code}
                    className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-[#E4E8EE] dark:border-zinc-800 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#052E5C] dark:text-sky-400">{b.code}</span>
                        <div className="flex items-center gap-2 text-[11px] font-medium">
                          {b.hasEmergency247 && <span dir="ltr" className="text-[#C8102E] dark:text-rose-400 font-semibold">24/7 ER</span>}
                          {b.bookingPaused && <span className="text-amber-700 dark:text-amber-300">{isUrdu ? 'عارضی بند' : 'Walk-In Only'}</span>}
                          {b.wheelchairAccess && <Accessibility className="h-3.5 w-3.5 text-emerald-700" aria-label="Wheelchair Accessible" />}
                        </div>
                      </div>
                      <h3 className={cn('text-sm font-bold text-[#0E1626] dark:text-white', isUrdu && 'font-urdu leading-loose')}>
                        {isUrdu ? b.nameUr : b.nameEn}
                      </h3>
                      {(b.hoursEn || b.tokenCutoffEn) && (
                        <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
                          {b.hoursEn && <span>{b.hoursEn}</span>}
                          {b.hoursEn && b.tokenCutoffEn && <span> · </span>}
                          {b.tokenCutoffEn && <span className="text-amber-700 dark:text-amber-300 font-semibold">{isUrdu ? 'آخری ٹوکن:' : 'Last Token:'} {b.tokenCutoffEn}</span>}
                        </div>
                      )}
                      {b.alertBannerEn && (
                        <p className="text-[11px] text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/30 rounded-lg px-2 py-1">
                          {isUrdu && b.alertBannerUr ? b.alertBannerUr : b.alertBannerEn}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-zinc-800 text-[11px] font-bold">
                      {b.mapsUrl ? (
                        <a href={b.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-[#0B4F9E] dark:text-sky-400 hover:underline inline-flex items-center gap-1">
                          <Navigation className="h-3 w-3" /> {isUrdu ? 'گوگل میپس' : 'Directions'}
                        </a>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">{isUrdu ? 'لوکیشن جلد شامل ہوگی' : 'Maps Pending'}</span>
                      )}
                      <Link href={`/queue-display?building=${encodeURIComponent(b.code)}`} target="_blank" className="text-neutral-500 hover:text-[#0B4F9E] dark:hover:text-sky-400">
                        {isUrdu ? 'لائیو قطار ←' : 'Live TV →'}
                      </Link>
                    </div>
                  </div>
                ))
              })()}
            </div>
            {controls.tokenConfig.buildings.filter((b) => b.enabled).length > 6 && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  aria-expanded={showAllBuildings}
                  onClick={() => setShowAllBuildings((v) => !v)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#121215] text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:border-[#0B4F9E] transition-colors cursor-pointer tabular-nums"
                >
                  {showAllBuildings
                    ? (isUrdu ? 'کم بلڈنگز دکھائیں' : 'Show fewer buildings')
                    : (isUrdu
                        ? `تمام ${controls.tokenConfig.buildings.filter((b) => b.enabled).length} بلڈنگز دیکھیں`
                        : `View all ${controls.tokenConfig.buildings.filter((b) => b.enabled).length} buildings`)}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Live Appointment Policy Strip */}
        {(policyText || arrivalNote) && (
          <div
            className={cn(
              'mb-12 p-4 sm:p-5 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
              isRTL && 'text-right'
            )}
          >
            <div className="space-y-1">
              <div className={cn('text-xs font-bold text-[#052E5C] dark:text-sky-300', isUrdu && 'font-urdu leading-loose')}>
                {policyText}
              </div>
              {arrivalNote && (
                <div className={cn('text-[11px] text-neutral-600 dark:text-zinc-300', isUrdu && 'font-urdu leading-loose')}>
                  {arrivalNote}
                </div>
              )}
            </div>
            <span className="text-[11px] font-mono font-bold text-[#0B4F9E] dark:text-sky-400 shrink-0">
              {isUrdu
                ? `${controls.arrivalGraceMinutes} منٹ پہلے تشریف لائیں`
                : `Arrive ${controls.arrivalGraceMinutes} min prior`}
            </span>
          </div>
        )}

        {/* Section 2: Instructions, Directory, and Hospital Information */}
        {(showHowItWorks || showSpecialtyDirectory) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: How it works steps */}
            {showHowItWorks && (
              <div className={cn(showSpecialtyDirectory ? 'lg:col-span-5' : 'lg:col-span-12', isRTL && 'text-right')}>
                <h2 className={cn('text-xl font-bold text-[#0E1626] dark:text-white mb-5', isUrdu && 'font-urdu text-lg leading-snug')}>
                  {isUrdu ? 'اپوائنٹمنٹ کے مراحل' : 'How the Process Works'}
                </h2>

                <div className="space-y-4">
                  {steps.map((s, idx) => (
                    <div
                      key={`${s.num}-${idx}`}
                      className="flex gap-4 p-5 bg-white dark:bg-[#121215] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 shadow-sm"
                    >
                      <div className="h-9 w-9 rounded-xl bg-[#052E5C] dark:bg-sky-950 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-white/10 dark:border-sky-800/40">
                        {s.num || String(idx + 1).padStart(2, '0')}
                      </div>
                      <div className={isRTL ? 'text-right' : ''}>
                        <h3 className={cn('font-bold text-sm text-[#0E1626] dark:text-white', isUrdu && 'font-urdu text-xs leading-loose')}>
                          {isUrdu ? s.ur : s.en}
                        </h3>
                        <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-1 leading-relaxed', isUrdu && 'font-urdu text-[11px] leading-loose')}>
                          {isUrdu ? s.descUr : s.descEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Patient Guidelines Notice */}
                <div className={cn('mt-6 p-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-2xl', isRTL && 'text-right')}>
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <h3 className={cn('font-bold text-sm text-amber-900 dark:text-amber-300', isUrdu && 'font-urdu text-xs leading-loose')}>
                      {guidelinesTitle}
                    </h3>
                  </div>
                  <p className={cn('text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed', isUrdu && 'font-urdu text-[11px] leading-loose')}>
                    {guidelinesBody}
                  </p>
                </div>
              </div>
            )}

            {/* Right: Specialty Directory & Operating Hours */}
            {showSpecialtyDirectory && (
              <div className={showHowItWorks ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <div className="flex items-center justify-between mb-5">
                  <h2 className={cn('text-xl font-bold text-[#0E1626] dark:text-white', isUrdu && 'font-urdu text-lg leading-snug')}>
                    {isUrdu ? 'دستیاب طبی شعبہ جات' : 'Hospital Clinical Departments'}
                  </h2>
                  <Link
                    href={lh('/doctors')}
                    className={cn('text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:underline flex items-center gap-1', isUrdu && 'font-urdu text-xs')}
                  >
                    <span>{isUrdu ? 'تمام ڈاکٹرز دیکھیں' : 'View All Doctors'}</span>
                    <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(showAllSpecialties ? specialties : specialties.slice(0, 8)).map((s, idx) => (
                    <Link
                      key={`${s.en}-${idx}`}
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
                        <h3 className={cn('font-bold text-sm text-[#0E1626] dark:text-white group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors', isUrdu && 'font-urdu text-xs leading-loose')}>
                          {isUrdu ? s.ur : s.en}
                        </h3>
                        <div className="flex items-center gap-1 mt-0.5 text-[10px] text-neutral-400 dark:text-zinc-500">
                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                          <span className={isUrdu ? 'font-urdu text-[11px] leading-loose' : 'font-mono'}>{isUrdu ? s.floorUr : s.floorEn}</span>
                        </div>
                      </div>
                      <ChevronRight
                        className={cn('h-4 w-4 text-neutral-300 dark:text-zinc-600 group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 shrink-0 transition-colors mt-0.5', isRTL && 'rotate-180')}
                      />
                    </Link>
                  ))}
                </div>
                {specialties.length > 8 && (
                  <div className="mt-3.5 flex justify-center">
                    <button
                      type="button"
                      aria-expanded={showAllSpecialties}
                      onClick={() => setShowAllSpecialties((v) => !v)}
                      className="px-4 py-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#121215] text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:border-[#0B4F9E] transition-colors cursor-pointer"
                    >
                      {showAllSpecialties
                        ? (isUrdu ? 'کم شعبے دکھائیں' : 'Show fewer departments')
                        : (isUrdu ? `تمام ${specialties.length} شعبے دیکھیں` : `View all ${specialties.length} departments`)}
                    </button>
                  </div>
                )}

                {/* Operating Hours Card */}
                <div className={cn('mt-6 p-6 bg-[#052E5C] rounded-2xl text-white shadow-lg', isRTL && 'text-right')}>
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar className="h-4 w-4 text-white/70" />
                    <h3 className={cn('font-bold text-sm', isUrdu && 'font-urdu text-sm leading-loose')}>
                      {isUrdu ? 'او پی ڈی اور تشخیصی اوقات' : 'OPD & Diagnostic Center Timings'}
                    </h3>
                  </div>
                  <div className={cn('grid grid-cols-1 sm:grid-cols-2 text-xs', isUrdu ? 'gap-4.5' : 'gap-3.5')}>
                    {timings.map((row, idx) => (
                      <div key={`${row.dayEn}-${idx}`} className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <div className={isRTL ? 'text-right' : ''}>
                          <div className={cn('font-bold text-white', isUrdu && 'font-urdu text-xs leading-loose')}>
                            {isUrdu ? row.dayUr : row.dayEn}
                          </div>
                          <div className={cn('text-white/80', isUrdu && 'font-urdu text-[11px] leading-loose')}>
                            {isUrdu ? row.timeUr : row.timeEn}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
