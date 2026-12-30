'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Stethoscope, Clock, MapPin, Phone, ShieldCheck,
  CheckCircle2, ChevronRight, GraduationCap, Building2, ExternalLink
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { WHATSAPP_TIMINGS_CHANNEL_URL } from '@/lib/business-logic/hospital-config'
import type { Doctor } from '@/lib/data/doctors'
import type { Department } from '@/lib/data/departments'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { resolveDoctorScheduleForDate } from '@/lib/business-logic/doctor-schedule-resolver'

interface DoctorProfileClientProps {
  locale: string
  initialDoctor: Doctor
  department?: Department | null
  relatedDoctors: Doctor[]
}

export function DoctorProfileClient({
  locale,
  initialDoctor,
  department,
  relatedDoctors,
}: DoctorProfileClientProps) {
  const [doctor, setDoctor] = useState<Doctor>(initialDoctor)

  useEffect(() => {
    let cancelled = false
    const slug = initialDoctor.slug
    if (!slug) return
    fetch(`/api/public/doctors?slug=${encodeURIComponent(slug)}&t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.doctor) return
        setDoctor((prev) => mergeLiveApiDoctor(prev, data.doctor))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [initialDoctor.slug])

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const displayName = isUrdu ? (doctor.nameUr || doctor.displayNameUr || doctor.name) : (doctor.displayNameEn || doctor.nameEn || doctor.name)

  const isFemale =
    doctor.gender === 'female' ||
    Boolean(
      displayName &&
        /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i.test(
          displayName
        )
    ) ||
    Boolean(doctor.slug && /misbah|ramlah/i.test(doctor.slug))

  const defaultDemi = isFemale
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'

  const profilePortraitUrl = doctor.portraitUrl || doctor.imageUrl || defaultDemi
  const schedule = resolveDoctorScheduleForDate(doctor, new Date(), isUrdu)
  const pmdcDisplay = doctor.pmdcNumber || (doctor as any).pmdc || ''
  const contactPhone = doctor.contactPhone || '051-111-122-333'
  const locationText = isUrdu
    ? doctor.locationUr || doctor.displayLocationNameUr || 'الخدمت رازی ہسپتال'
    : doctor.locationEn || doctor.displayLocationName || 'Al-Khidmat Raazi Hospital'
  const blockRoomText =
    schedule.todayLocationCode ||
    (doctor.displayLocationCode && doctor.displayLocationCode !== 'OPD' ? doctor.displayLocationCode : '') ||
    doctor.clinicRoom ||
    ''

  return (
    <div className="bg-paper dark:bg-[#09090C] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-line dark:border-zinc-800 text-neutral-900 dark:text-zinc-100">
      <div className="container-site">
        <nav
          aria-label="Breadcrumb"
          className="mb-2.5 sm:mb-3.5 flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 font-medium flex-wrap"
        >
          <Link href={localizedHref('/')} className="hover:text-brand-blue-900 dark:hover:text-sky-400 transition-colors">
            {isUrdu ? 'ہوم' : 'Home'}
          </Link>
          <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400 dark:text-zinc-500', isRTL && 'rotate-180')} />
          <Link href={localizedHref('/doctors')} className="hover:text-brand-blue-900 dark:hover:text-sky-400 transition-colors">
            {isUrdu ? 'ڈاکٹرز' : 'Doctors'}
          </Link>
          {department && (
            <>
              <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400 dark:text-zinc-500', isRTL && 'rotate-180')} />
              <Link href={localizedHref(`/departments/${department.slug}`)} className="hover:text-brand-blue-900 dark:hover:text-sky-400 transition-colors">
                {isUrdu ? department.nameUr : department.nameEn}
              </Link>
            </>
          )}
          <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400 dark:text-zinc-500', isRTL && 'rotate-180')} />
          <span className="text-neutral-900 dark:text-white font-bold truncate">{displayName}</span>
        </nav>

        <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 sm:p-10 shadow-xs mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 flex flex-col items-center sm:items-start">
              <div className="relative w-44 h-56 sm:w-52 sm:h-64 rounded-3xl bg-gradient-to-b from-blue-50/70 via-slate-100/60 to-white dark:from-sky-950/30 dark:via-zinc-900/80 dark:to-zinc-900 flex items-end justify-center overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-md">
                <Image
                  src={profilePortraitUrl}
                  alt={displayName}
                  width={280}
                  height={360}
                  priority
                  className="h-full w-auto max-w-[95%] object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.15)]"
                />
                {blockRoomText && (
                  <div className="absolute top-3 start-3 py-0.5 px-2.5 rounded-full bg-white/95 dark:bg-black/85 backdrop-blur-md border border-line/80 dark:border-zinc-800 text-[10px] font-bold text-brand-blue-900 dark:text-sky-300">
                    {isUrdu ? `کمرہ ${blockRoomText}` : `Room ${blockRoomText}`}
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-3.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {pmdcDisplay
                    ? (isUrdu ? `پی ایم ڈی سی رجسٹریشن: #${pmdcDisplay}` : `PM&DC Verified: #${pmdcDisplay}`)
                    : (isUrdu ? 'پی ایم ڈی سی رجسٹرڈ کنسلٹنٹ' : 'PM&DC Registered Specialist')}
                </span>
              </div>
            </div>

            <div className={cn('lg:col-span-8 flex flex-col justify-between h-full', isRTL && 'text-right')}>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue-50 dark:bg-sky-950/80 text-brand-blue-900 dark:text-sky-300 border border-brand-blue-200 dark:border-sky-800/80">
                    {isUrdu ? doctor.specialtyUr : (doctor.displaySpecialtyEn || doctor.specialtyEn)}
                  </span>
                  {doctor.academicRank && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80">
                      {isUrdu ? (doctor.academicRankUr || doctor.academicRank) : doctor.academicRank}
                    </span>
                  )}
                  {doctor.isFertilitySpecialist && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-pink-50 dark:bg-pink-950/80 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800/80">
                      {isUrdu ? 'فرٹیلیٹی اسپیشلسٹ' : 'Fertility Specialist'}
                    </span>
                  )}
                  {doctor.isMedicalSuperintendent && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/80 text-sky-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800/80">
                      {isUrdu ? 'میڈیکل سپرنٹنڈنٹ' : 'Medical Superintendent'}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{isUrdu ? 'تصدیق شدہ کنسلٹنٹ' : 'Verified Specialist'}</span>
                  </span>
                </div>

                <h1 className={cn('text-2xl sm:text-3xl lg:text-4xl font-bold text-ink dark:text-white leading-tight', isUrdu && 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]')}>
                  {displayName}
                </h1>

                <p className={cn('text-sm sm:text-base font-semibold text-brand-blue-900 dark:text-sky-400 mt-1', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? doctor.designationUr : (doctor.designationEn || doctor.designation)}
                </p>

                {doctor.qualifications && (
                  <div className="mt-4 flex items-center gap-2 text-xs sm:text-sm text-neutral-700 dark:text-zinc-300">
                    <GraduationCap className="h-4 w-4 text-brand-blue-900 dark:text-sky-400 shrink-0" />
                    <span className="font-medium font-mono">{doctor.qualifications}</span>
                  </div>
                )}

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-mist/60 dark:bg-zinc-900/60 border border-line dark:border-zinc-800 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-brand-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className={cn('block font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                        {isUrdu ? 'او پی ڈی شیڈول و اوقات:' : 'OPD Consultation Schedule:'}
                      </span>
                      {schedule.hasScheduleToday && schedule.todaySlotItems && schedule.todaySlotItems.length > 0 ? (
                        <div className="mt-1 space-y-1">
                          {schedule.todaySlotItems.map((slot, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 flex-wrap text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              <span>{slot.fullText}</span>
                              {slot.location && (
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  {slot.location}
                                </span>
                              )}
                            </div>
                          ))}
                          {schedule.operatingDaysDisplay && (
                            <div className="text-[11px] font-medium text-neutral-500 dark:text-zinc-400">
                              {isUrdu ? `کلینک کے دن: ${schedule.operatingDaysDisplay}` : `Operating Days: ${schedule.operatingDaysDisplay}`}
                            </div>
                          )}
                        </div>
                      ) : schedule.hasScheduleToday && schedule.todayTimingDisplay ? (
                        <div className="mt-1 space-y-1">
                          <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                            {schedule.todayTimingDisplay}
                          </div>
                          {schedule.operatingDaysDisplay && (
                            <div className="text-[11px] font-medium text-neutral-500 dark:text-zinc-400">
                              {isUrdu ? `کلینک کے دن: ${schedule.operatingDaysDisplay}` : `Operating Days: ${schedule.operatingDaysDisplay}`}
                            </div>
                          )}
                        </div>
                      ) : schedule.hasAnyConfiguredSchedule && schedule.fullScheduleSummary ? (
                        <div className="mt-1 space-y-1">
                          <div className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                            {schedule.fullScheduleSummary}
                          </div>
                          <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            {isUrdu ? 'آج کلینک مقرر نہیں ہے۔' : 'No clinic scheduled for today.'}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 font-semibold text-xs text-neutral-700 dark:text-zinc-300 leading-relaxed">
                          {isUrdu
                            ? 'او پی ڈی ٹوکنز، معائنہ شیڈول اور معلومات کے لیے ہسپتال ہیلپ لائن یا واٹس ایپ چینل سے رابطہ کریں۔'
                            : 'For OPD tokens, consultation schedules, and desk inquiries, please connect directly with the hospital reception.'}
                        </div>
                      )}
                      <a
                        href={WHATSAPP_TIMINGS_CHANNEL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 hover:underline font-semibold mt-2 text-xs group/link"
                      >
                        <span>{isUrdu ? 'واٹس ایپ چینل پر لائیو معلومات حاصل کریں' : 'Official WhatsApp Channel Updates'}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover/link:opacity-100 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <span className={cn('block font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                        {isUrdu ? 'کلینک کا مقام:' : 'Clinic Location:'}
                      </span>
                      <span className={cn('text-neutral-600 dark:text-zinc-400', isUrdu && 'font-urdu text-xs')}>
                        {locationText}
                      </span>
                      {doctor.blockCode === 'R-11' && (
                        <a
                          href="https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn('inline-flex items-center gap-1 text-[11px] text-[#0B4F9E] dark:text-sky-400 font-semibold mt-1 hover:underline', isUrdu && 'font-urdu text-[11px]')}
                        >
                          <span>{isUrdu ? 'گوگل میپس پر الخدمت رازی آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ دیکھیں' : 'Open Al-Khidmat Raazi Oncology Department and General Ward in Google Maps'}</span>
                          <ChevronRight className={cn('h-3 w-3', isRTL && 'rotate-180')} />
                        </a>
                      )}
                      {blockRoomText && (
                        <div className="mt-1">
                          <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-neutral-200 dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 border border-neutral-300 dark:border-zinc-700">
                            {isUrdu ? `کمرہ / بلاک ${blockRoomText}` : `Block / Room: ${blockRoomText}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-line dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className={cn('text-xs text-neutral-500 dark:text-zinc-400 block', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu ? 'او پی ڈی معلومات اور وقت کے لیے رابطہ کریں:' : 'Consultation Inquiries & OPD Tokens:'}
                  </span>
                  <a
                    href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                    className="font-mono text-lg font-bold text-brand-blue-900 dark:text-sky-400 hover:underline flex items-center gap-2 mt-0.5"
                  >
                    <Phone className="h-4 w-4" />
                    <span>{contactPhone}</span>
                  </a>
                </div>

                <a
                  href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                  className={cn(
                    'px-6 py-3 rounded-xl btn-blue text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer active:scale-95',
                    isUrdu && 'font-urdu text-xs'
                  )}
                >
                  <Phone className="h-4 w-4" />
                  <span>{isUrdu ? 'کلینک سے رابطہ کریں' : 'Contact Clinic for Appointments'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
          <div className={cn('lg:col-span-8 space-y-8', isRTL && 'text-right')}>
            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 sm:p-8">
              <h2 className={cn('text-lg sm:text-xl font-bold text-ink dark:text-white mb-4', isUrdu && 'font-urdu text-base sm:text-lg')}>
                {isUrdu ? 'ماہر معالج کا تعارف' : 'About the Consultant'}
              </h2>
              <p className={cn('text-sm text-neutral-700 dark:text-zinc-300 leading-relaxed', isUrdu ? 'font-urdu text-xs sm:text-sm leading-[2.4]' : 'leading-relaxed')}>
                {isUrdu ? (doctor.bioUr || '') : (doctor.bioEn || '')}
              </p>
            </div>

            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 sm:p-8">
              <h2 className={cn('text-lg sm:text-xl font-bold text-ink dark:text-white mb-4', isUrdu && 'font-urdu text-base sm:text-lg')}>
                {isUrdu ? 'طبی مہارت اور خصوصی شعبہ جات' : 'Clinical Focus & Procedures'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isUrdu ? (doctor.clinicalInterestsUr || []) : (doctor.clinicalInterestsEn || [])).map((interest: string, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-mist/50 dark:bg-zinc-900/60 border border-line dark:border-zinc-800 text-xs font-semibold text-neutral-800 dark:text-zinc-200"
                  >
                    <CheckCircle2 className="h-4 w-4 text-brand-blue-900 dark:text-sky-400 shrink-0" />
                    <span>{interest}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={cn('lg:col-span-4 space-y-6', isRTL && 'text-right')}>
            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 space-y-4 shadow-xs">
              <span className={cn('text-xs font-bold text-neutral-400 dark:text-zinc-400 uppercase tracking-wider block', isUrdu && 'font-urdu')}>
                {isUrdu ? 'او پی ڈی رہنمائی و رابطہ' : 'OPD Consultation Desk'}
              </span>

              <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-sky-950/40 border border-blue-200/60 dark:border-sky-800/60 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-blue-900 dark:text-sky-300">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{isUrdu ? 'او پی ڈی ڈیسک و ٹوکن رہنمائی' : 'OPD Consultation & Inquiries'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-700 dark:text-zinc-300">
                  <MapPin className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{locationText}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <a
                  href="tel:051111122333"
                  className="w-full py-3 px-4 rounded-xl bg-brand-blue-900 hover:bg-brand-blue-800 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <Phone className="w-4 h-4" />
                  <span>{isUrdu ? 'کال کریں: 051-111-122-333' : 'Call Helpline: (051) 111-122-333'}</span>
                </a>

                <a
                  href="https://wa.me/923005551943"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <span>{isUrdu ? 'واٹس ایپ پر رابطہ کریں' : 'WhatsApp Consultation Desk'}</span>
                </a>
              </div>

              <div className="pt-3 border-t border-line dark:border-zinc-800 text-[11px] text-neutral-500 dark:text-zinc-400 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p className={cn('leading-relaxed', isUrdu && 'font-urdu text-[11px]')}>
                  {isUrdu
                    ? 'مستحق مریضوں کے لیے زکوٰۃ فنڈ کے تحت مفت و رعایتی علاج کی سہولت میسر ہے۔'
                    : 'Deserving patients receive full/partial financial support through our transparent Patient Welfare Fund.'}
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 space-y-4 shadow-xs">
              <span className={cn('text-xs font-bold text-neutral-400 dark:text-zinc-400 uppercase tracking-wider block', isUrdu && 'font-urdu')}>
                {isUrdu ? 'وابستہ کیمپس و شعبہ' : 'Campus Block & Department'}
              </span>

              <div className="p-3.5 rounded-2xl bg-mist/60 dark:bg-zinc-900/60 border border-line dark:border-zinc-800 space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand-blue-600 dark:text-sky-400 shrink-0" />
                  <span className={cn('font-bold text-xs text-neutral-900 dark:text-white', isUrdu && 'font-urdu')}>
                    {locationText}
                  </span>
                </div>
                {doctor.blockCode === 'R-11' && (
                  <a
                    href="https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn('text-[11px] text-[#0B4F9E] dark:text-sky-400 font-semibold hover:underline inline-flex items-center gap-1', isUrdu && 'font-urdu text-[11px]')}
                  >
                    <span>{isUrdu ? 'گوگل میپس پر الخدمت رازی آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ کا راستہ دیکھیں' : 'Open Al-Khidmat Raazi Oncology Department and General Ward on Google Maps'}</span>
                    <ChevronRight className={cn('h-3 w-3', isRTL && 'rotate-180')} />
                  </a>
                )}
                <Link
                  href={localizedHref('/locations')}
                  className={cn('text-[11px] font-bold text-brand-blue-900 dark:text-sky-400 hover:underline inline-flex items-center gap-1', isUrdu && 'font-urdu text-[11px]')}
                >
                  <span>{isUrdu ? 'ہسپتال کا نقشہ دیکھیں' : 'View Campus Maps & Directions'}</span>
                  <ChevronRight className={cn('h-3 w-3', isRTL && 'rotate-180')} />
                </Link>
              </div>

              {department && (
                <div className="p-3.5 rounded-2xl bg-mist/60 dark:bg-zinc-900/60 border border-line dark:border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-brand-blue-600 dark:text-sky-400 shrink-0" />
                    <span className={cn('font-bold text-xs text-neutral-900 dark:text-white', isUrdu && 'font-urdu')}>
                      {isUrdu ? department.nameUr : department.nameEn}
                    </span>
                  </div>
                  <Link
                    href={localizedHref(`/departments/${department.slug}`)}
                    className={cn('text-[11px] font-bold text-brand-blue-900 dark:text-sky-400 hover:underline inline-flex items-center gap-1', isUrdu && 'font-urdu text-[11px]')}
                  >
                    <span>{isUrdu ? 'شعبے کی تمام معلومات' : 'View Full Department Overview'}</span>
                    <ChevronRight className={cn('h-3 w-3', isRTL && 'rotate-180')} />
                  </Link>
                </div>
              )}

              <div className="pt-3 border-t border-line dark:border-zinc-800">
                <span className={cn('text-xs font-bold text-neutral-900 dark:text-white block mb-2', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? 'بولی جانے والی زبانیں:' : 'Languages Spoken:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(isUrdu ? (doctor.languagesUr || ['اردو', 'انگریزی']) : (doctor.languagesEn || ['English', 'Urdu'])).map((lang: string) => (
                    <span key={lang} className="px-2.5 py-1 rounded-full bg-mist dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 text-xs font-medium border border-line dark:border-zinc-700">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {relatedDoctors.length > 0 && (
              <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 shadow-xs">
                <h3 className={cn('text-sm font-bold text-ink dark:text-white mb-3', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? 'اسی شعبے کے دیگر معالجین' : 'Department Colleagues'}
                </h3>
                <div className="space-y-3">
                  {relatedDoctors.map((relDoc: Doctor) => (
                    <Link
                      key={relDoc.id}
                      href={localizedHref(`/doctors/${relDoc.slug}`)}
                      className="p-3 rounded-2xl bg-mist/40 dark:bg-zinc-900/50 hover:bg-brand-blue-50/60 dark:hover:bg-sky-950/50 border border-line dark:border-zinc-800 transition-colors flex items-center gap-3 group"
                    >
                      <div className="w-11 h-12 rounded-xl bg-blue-50 dark:bg-zinc-800 overflow-hidden shrink-0 border border-line dark:border-zinc-700 flex items-end justify-center">
                        <Image
                          src={relDoc.portraitUrl || relDoc.imageUrl || (relDoc.gender === 'female' ? '/media/doctors/portraits-normalized/female-demi.webp' : '/media/doctors/portraits-normalized/male-demi.webp')}
                          alt={isUrdu ? relDoc.nameUr : relDoc.nameEn}
                          width={50}
                          height={60}
                          sizes="50px"
                          loading="lazy"
                          className="h-full w-auto object-contain object-bottom"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className={cn('font-bold text-xs text-neutral-900 dark:text-white group-hover:text-brand-blue-900 dark:group-hover:text-sky-300 block truncate', isUrdu && 'font-urdu text-xs')}>
                          {isUrdu ? relDoc.nameUr : relDoc.nameEn}
                        </span>
                        <span className={cn('text-[11px] text-neutral-500 dark:text-zinc-400 block truncate', isUrdu && 'font-urdu text-[10px]')}>
                          {isUrdu ? relDoc.specialtyUr : relDoc.specialtyEn}
                        </span>
                      </div>
                      <ChevronRight className={cn('w-4 h-4 text-neutral-400 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 shrink-0', isRTL && 'rotate-180')} />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
