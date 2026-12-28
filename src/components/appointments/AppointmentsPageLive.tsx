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
  AlertTriangle,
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
    isUrdu ? 'آن لائن اپوائنٹمنٹ سروس' : 'Outpatient Appointment Coordination'
  )
  const heroSubtitle = pickStudioString(
    studio,
    'appointmentHeroSubtitleEn',
    'appointmentHeroSubtitleUr',
    isUrdu,
    isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی میں ماہر معالجین سے معائنہ کے لیے آن لائن وقت حاصل کریں۔ محفوظ، شفاف اور آسان طریقہ کار۔'
      : 'Coordinate an outpatient consultation with verified PMDC specialists. Book directly online as a guest or contact our 24/7 reception desk.'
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
      {/* Page Header */}
      <div className="bg-[#052E5C] dark:bg-[#06182E] text-white pt-6 pb-12 sm:pt-10 sm:pb-16 border-b border-[#0B4F9E]/30 dark:border-zinc-800">
        <div className="container-site">
          <div className={cn('max-w-3xl', isRTL ? 'text-right' : 'text-left')}>
            <div className="flex items-center gap-2 mb-3">
              <Link href={lh('/')} className="text-white/60 hover:text-white text-xs transition-colors">
                {isUrdu ? 'ہوم' : 'Home'}
              </Link>
              <ChevronRight className={cn('h-3 w-3 text-white/30', isRTL && 'rotate-180')} />
              <span className="text-white/90 text-xs font-semibold">{breadcrumbText}</span>
            </div>
            <h1
              className={cn(
                'font-bold text-white tracking-tight mb-4',
                isUrdu ? 'font-urdu text-3xl sm:text-4xl lg:text-5xl leading-snug' : 'text-3xl sm:text-4xl lg:text-5xl'
              )}
            >
              {heroTitle}
            </h1>
            <p
              className={cn(
                'text-white/80 leading-relaxed text-sm sm:text-base max-w-2xl',
                isUrdu && 'font-urdu text-sm leading-[2]'
              )}
            >
              {heroSubtitle}
            </p>

            <div className="flex items-center gap-3.5 mt-6 flex-wrap">
              <a
                href={formatTelHref(helpline)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#052E5C] font-bold text-sm rounded-xl hover:bg-neutral-100 transition-colors shadow-sm"
              >
                <Phone className="h-4 w-4" />
                <span className={cn(isUrdu && 'font-mono text-sm')} dir="ltr">
                  {helpline}
                </span>
              </a>
              {whatsappRaw && (
                <a
                  href={formatWhatsAppHref(whatsappRaw)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors shadow-sm border border-emerald-400/30"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span className={isUrdu ? 'font-urdu text-xs' : ''}>
                    {isUrdu ? 'واٹس ایپ رہنمائی' : 'WhatsApp Desk'}
                  </span>
                </a>
              )}
              <div className="flex items-center gap-2 text-white/80 text-xs">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span className={isUrdu ? 'font-urdu text-xs leading-loose' : ''}>{heroHoursBadge}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container-site py-10 sm:py-14">
        {/* Emergency Red-Flag Diversion Banner (International Hospital Safety Standard) */}
        {controls.sectionToggles.showEmergencyStrip && (
          <div className={cn('mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3', isRTL && 'text-right')}>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#C8102E] dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className={cn('text-xs sm:text-sm font-bold text-rose-950 dark:text-rose-100', isUrdu && 'font-urdu leading-loose')}>
                  {isUrdu ? 'شدید ہنگامی حالت میں آن لائن ٹوکن کا انتظار نہ کریں' : 'Emergency Symptoms? Do Not Wait for an OPD Slot'}
                </div>
                <p className={cn('text-[11px] sm:text-xs text-rose-800/90 dark:text-rose-200/90', isUrdu && 'font-urdu leading-loose')}>
                  {isUrdu
                    ? 'سینے میں درد، فالج کی علامات، سانس کی شدید تکلیف یا زیادہ خون بہنے کی صورت میں فوراً ۲۴/۷ ایمرجنسی تشریف لائیں۔'
                    : 'Chest pain, stroke signs, severe bleeding, unconsciousness, or breathing difficulty → walk straight into our 24/7 Emergency.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={formatTelHref('051-111-122-333')}
                className="px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Phone className="h-3.5 w-3.5" />
                <span dir="ltr">051-111-122-333</span>
              </a>
              <Link
                href={lh('/emergency')}
                className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-bold hover:bg-rose-100/60"
              >
                {isUrdu ? 'ایمرجنسی گائیڈ' : '24/7 ER Info'}
              </Link>
            </div>
          </div>
        )}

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
        <section className="mb-10">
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
                        <span className="px-2 py-0.5 rounded-md bg-[#052E5C] text-white font-mono text-[11px] font-bold">{b.code}</span>
                        <div className="flex items-center gap-1.5">
                          {b.hasEmergency247 && <span dir="ltr" className="px-1.5 py-0.5 rounded bg-rose-500/15 text-[#C8102E] dark:text-rose-300 text-[9px] font-bold">24/7 ER</span>}
                          {b.bookingPaused && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-bold">{isUrdu ? 'عارضی بند' : 'Walk-In Only'}</span>}
                          {b.wheelchairAccess && <Accessibility className="h-3.5 w-3.5 text-emerald-600" aria-label="Wheelchair Accessible" />}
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
                  className="px-5 py-2 rounded-full border border-[#D4DAE3] dark:border-zinc-700 bg-white dark:bg-[#121215] text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:border-[#0B4F9E] hover:bg-[#0B4F9E]/5 transition-colors cursor-pointer tabular-nums"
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
                      className="px-4 py-1.5 rounded-full border border-[#D4DAE3] dark:border-zinc-700 bg-white dark:bg-[#121215] text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:border-[#0B4F9E] transition-colors cursor-pointer"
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
