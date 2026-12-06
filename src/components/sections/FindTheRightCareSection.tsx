'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  HeartPulse, Baby, Bone, Activity, Stethoscope,
  Layers, Microscope, Scan, Pill, ArrowRight, ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface FindTheRightCareSectionProps {
  locale: string
}

type TabMode = 'specialty' | 'department' | 'service'

export function FindTheRightCareSection({ locale }: FindTheRightCareSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [tab, setTab] = useState<TabMode>('specialty')

  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const SPECIALTIES = [
    { nameEn: 'Cardiology', nameUr: 'امراض قلب', icon: <HeartPulse className="h-5 w-5 text-brand-blue-900" />, descEn: 'Heart disease, hypertension, and ECG', descUr: 'دل اور بلڈ پریشر کا علاج', href: '/doctors?specialty=Cardiology' },
    { nameEn: 'Pediatrics', nameUr: 'بچوں کے امراض', icon: <Baby className="h-5 w-5 text-brand-blue-900" />, descEn: 'Infant, child health, and NICU', descUr: 'بچوں کی صحت اور حفاظتی ٹیکے', href: '/doctors?specialty=Pediatrics' },
    { nameEn: 'Orthopedics', nameUr: 'ہڈی و جوڑ سرجری', icon: <Bone className="h-5 w-5 text-brand-blue-900" />, descEn: 'Fractures, joints, and spine', descUr: 'فریکچرز اور جوڑوں کا درد', href: '/doctors?specialty=Orthopedics' },
    { nameEn: 'Obstetrics & Gynae', nameUr: 'امراض نسواں و زچگی', icon: <Activity className="h-5 w-5 text-brand-blue-900" />, descEn: 'Maternal health and delivery', descUr: 'زچگی اور محفوظ ولادت', href: '/doctors?specialty=Obs+%26+Gyane' },
    { nameEn: 'Neurology', nameUr: 'اعصاب و دماغ', icon: <Stethoscope className="h-5 w-5 text-brand-blue-900" />, descEn: 'Stroke, migraine, and seizures', descUr: 'فالج، مائیگرین اور مرگی', href: '/doctors?specialty=Neurology' },
    { nameEn: 'General Surgery', nameUr: 'جنرل و لیپروسکوپک', icon: <Layers className="h-5 w-5 text-brand-blue-900" />, descEn: 'Gallbladder, hernia, and appendix', descUr: 'دوربین سے سرجری اور ہرنیا', href: '/doctors?specialty=General+Surgery' },
  ]

  const DEPARTMENTS = [
    { nameEn: 'Cardiology & CCU', nameUr: 'شعبہ امراض قلب و سی سی یو', icon: <HeartPulse className="h-5 w-5 text-brand-blue-900" />, locEn: 'Main Hospital · Floor 1', locUr: 'مرکزی ہسپتال · پہلی منزل', href: '/departments/cardiology' },
    { nameEn: 'Pediatrics & NICU', nameUr: 'شعبہ اطفال و این آئی سی یو', icon: <Baby className="h-5 w-5 text-brand-blue-900" />, locEn: 'Main Hospital · Floor 2', locUr: 'مرکزی ہسپتال · دوسری منزل', href: '/departments/pediatrics' },
    { nameEn: 'Orthopedics & Trauma', nameUr: 'شعبہ ہڈی و جوڑ سرجری', icon: <Bone className="h-5 w-5 text-brand-blue-900" />, locEn: 'Main Hospital · Floor 1', locUr: 'مرکزی ہسپتال · پہلی منزل', href: '/departments/orthopedics' },
    { nameEn: 'Obstetrics & Maternity', nameUr: 'شعبہ امراض نسواں و زچگی', icon: <Activity className="h-5 w-5 text-brand-blue-900" />, locEn: 'Main Hospital · Floor 2', locUr: 'مرکزی ہسپتال · دوسری منزل', href: '/departments/gynecology' },
    { nameEn: 'General Surgery', nameUr: 'شعبہ جنرل سرجری', icon: <Layers className="h-5 w-5 text-brand-blue-900" />, locEn: 'Main Hospital · Floor 1', locUr: 'مرکزی ہسپتال · پہلی منزل', href: '/departments/general-surgery' },
    { nameEn: 'Ophthalmology', nameUr: 'شعبہ امراض چشم', icon: <Stethoscope className="h-5 w-5 text-brand-blue-900" />, locEn: 'Raazi Medical Centre', locUr: 'راضی میڈیکل سینٹر', href: '/departments/ophthalmology' },
  ]

  const SERVICES = [
    { nameEn: '24/7 Emergency & Casualty', nameUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما', icon: <Activity className="h-5 w-5 text-brand-red-500" />, locEn: 'Ground Floor · Gate 1', locUr: 'گراؤنڈ فلور · گیٹ ۱', href: '/services/emergency' },
    { nameEn: 'Diagnostic Pathology Lab', nameUr: 'خودکار تشخیصی لیبارٹری', icon: <Microscope className="h-5 w-5 text-brand-blue-900" />, locEn: 'Ground Floor · Diagnostic Bay', locUr: 'گراؤنڈ فلور · لیب ونگ', href: '/services/diagnostic-centre' },
    { nameEn: 'Radiology & Ultrasound', nameUr: 'ڈیجیٹل ایکسرے و الٹراساؤنڈ', icon: <Scan className="h-5 w-5 text-brand-blue-900" />, locEn: 'Ground Floor · Suite G-06', locUr: 'گراؤنڈ فلور · سوٹ جی-۰۶', href: '/services/radiology' },
    { nameEn: '24/7 In-House Pharmacy', nameUr: 'چوبیس گھنٹے ہسپتال فارمیسی', icon: <Pill className="h-5 w-5 text-brand-blue-900" />, locEn: 'Ground Floor · Main Lobby', locUr: 'گراؤنڈ فلور مین لابی', href: '/services/pharmacy' },
    { nameEn: 'Specialist OPD Clinics', nameUr: 'ماہر معالجین او پی ڈی کلینکس', icon: <Stethoscope className="h-5 w-5 text-brand-blue-900" />, locEn: 'Floors 1 & 2 (8 AM - 6 PM)', locUr: 'پہلی اور دوسری منزل', href: '/services/outpatient-clinics' },
  ]

  return (
    <section
      className="py-10 sm:py-16 bg-[#F0F4F8] border-b border-[#E4E8EE]"
      aria-label={isUrdu ? 'طبی نگہداشت کی تلاش' : 'Find the Right Care'}
    >
      <div className="container-site">
        {/* Header & Filter Tabs */}
        <div className={cn('flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8', isRTL && 'md:flex-row-reverse text-right')}>
          <div className="max-w-xl">
            <span className={cn('text-xs font-bold uppercase tracking-wider text-brand-blue-900 block mb-1', isUrdu && 'font-urdu')}>
              {isUrdu ? 'مطلوبہ علاج کا انتخاب' : 'Browse Care Options'}
            </span>
            <h2 className={cn('text-2xl sm:text-3xl font-bold text-ink tracking-tight', isUrdu && 'font-urdu text-xl sm:text-2xl leading-snug')}>
              {isUrdu ? 'درست شعبہ یا خدمت تلاش کریں' : 'Find the Right Care'}
            </h2>
            <p className={cn('text-sm text-neutral-600 mt-1', isUrdu && 'font-urdu text-xs')}>
              {isUrdu
                ? 'طبی خصوصیت، شعبہ یا سروس کے لحاظ سے منظم طریقے سے تلاش کریں۔'
                : 'Discover clinical expertise organized by medical discipline, hospital department, or diagnostic service.'}
            </p>
          </div>

          {/* Tab Selector */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-zinc-900 border border-line dark:border-zinc-800 shadow-2xs max-w-full overflow-x-auto shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setTab('specialty')}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-bold transition-all',
                tab === 'specialty' ? 'bg-brand-blue-900 text-white shadow-2xs' : 'text-neutral-600 hover:text-neutral-900',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              {isUrdu ? 'طبی خصوصیات' : 'By Specialty'}
            </button>
            <button
              type="button"
              onClick={() => setTab('department')}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-bold transition-all',
                tab === 'department' ? 'bg-brand-blue-900 text-white shadow-2xs' : 'text-neutral-600 hover:text-neutral-900',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              {isUrdu ? 'شعبہ جات' : 'By Department'}
            </button>
            <button
              type="button"
              onClick={() => setTab('service')}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-bold transition-all',
                tab === 'service' ? 'bg-brand-blue-900 text-white shadow-2xs' : 'text-neutral-600 hover:text-neutral-900',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              {isUrdu ? 'طبی خدمات' : 'By Service'}
            </button>
          </div>
        </div>

        {/* Dynamic Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tab === 'specialty' &&
            SPECIALTIES.map((item) => (
              <Link
                key={item.nameEn}
                href={localizedHref(item.href)}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 rounded-2xl"
              >
                <InteractiveTiltCard
                  maxTilt={5}
                  glowColor="rgba(11, 79, 158, 0.25)"
                  borderGlowColor="rgba(56, 189, 248, 0.6)"
                  className={cn(
                    'h-full p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121216] border border-line dark:border-zinc-800 hover:border-brand-blue-300 dark:hover:border-sky-700/60 transition-all flex items-center justify-between overflow-hidden shadow-xs hover:shadow-xl',
                    isRTL && 'text-right'
                  )}
                >
                  <div className={cn('flex items-center gap-3.5 relative z-10 min-w-0', isRTL && 'flex-row-reverse')}>
                    <div className="h-11 w-11 rounded-xl bg-brand-blue-50/80 dark:bg-sky-950/40 border border-brand-blue-100 dark:border-sky-900/40 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-brand-blue-100 dark:group-hover:bg-sky-900/60 transition-all duration-200">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className={cn('font-bold text-sm text-neutral-900 dark:text-zinc-100 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 transition-colors truncate', isUrdu && 'font-urdu text-sm')}>
                        {isUrdu ? item.nameUr : item.nameEn}
                      </h3>
                      <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-0.5 truncate', isUrdu && 'font-urdu text-[11px]')}>
                        {isUrdu ? item.descUr : item.descEn}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={cn('h-4 w-4 text-neutral-400 dark:text-zinc-500 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 group-hover:translate-x-1 shrink-0 transition-all duration-300 relative z-10', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                </InteractiveTiltCard>
              </Link>
            ))}

          {tab === 'department' &&
            DEPARTMENTS.map((item) => (
              <Link
                key={item.nameEn}
                href={localizedHref(item.href)}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 rounded-2xl"
              >
                <InteractiveTiltCard
                  maxTilt={5}
                  glowColor="rgba(11, 79, 158, 0.25)"
                  borderGlowColor="rgba(56, 189, 248, 0.6)"
                  className={cn(
                    'h-full p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121216] border border-line dark:border-zinc-800 hover:border-brand-blue-300 dark:hover:border-sky-700/60 transition-all flex items-center justify-between overflow-hidden shadow-xs hover:shadow-xl',
                    isRTL && 'text-right'
                  )}
                >
                  <div className={cn('flex items-center gap-3.5 relative z-10 min-w-0', isRTL && 'flex-row-reverse')}>
                    <div className="h-11 w-11 rounded-xl bg-brand-blue-50/80 dark:bg-sky-950/40 border border-brand-blue-100 dark:border-sky-900/40 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-brand-blue-100 dark:group-hover:bg-sky-900/60 transition-all duration-200">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className={cn('font-bold text-sm text-neutral-900 dark:text-zinc-100 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 transition-colors truncate', isUrdu && 'font-urdu text-sm')}>
                        {isUrdu ? item.nameUr : item.nameEn}
                      </h3>
                      <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-0.5 truncate', isUrdu && 'font-urdu text-[11px]')}>
                        {isUrdu ? item.locUr : item.locEn}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={cn('h-4 w-4 text-neutral-400 dark:text-zinc-500 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 group-hover:translate-x-1 shrink-0 transition-all duration-300 relative z-10', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                </InteractiveTiltCard>
              </Link>
            ))}

          {tab === 'service' &&
            SERVICES.map((item) => (
              <Link
                key={item.nameEn}
                href={localizedHref(item.href)}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 rounded-2xl"
              >
                <InteractiveTiltCard
                  maxTilt={5}
                  glowColor="rgba(11, 79, 158, 0.25)"
                  borderGlowColor="rgba(56, 189, 248, 0.6)"
                  className={cn(
                    'h-full p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121216] border border-line dark:border-zinc-800 hover:border-brand-blue-300 dark:hover:border-sky-700/60 transition-all flex items-center justify-between overflow-hidden shadow-xs hover:shadow-xl',
                    isRTL && 'text-right'
                  )}
                >
                  <div className={cn('flex items-center gap-3.5 relative z-10 min-w-0', isRTL && 'flex-row-reverse')}>
                    <div className="h-11 w-11 rounded-xl bg-brand-blue-50/80 dark:bg-sky-950/40 border border-brand-blue-100 dark:border-sky-900/40 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-brand-blue-100 dark:group-hover:bg-sky-900/60 transition-all duration-200">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className={cn('font-bold text-sm text-neutral-900 dark:text-zinc-100 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 transition-colors truncate', isUrdu && 'font-urdu text-sm')}>
                        {isUrdu ? item.nameUr : item.nameEn}
                      </h3>
                      <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-0.5 truncate', isUrdu && 'font-urdu text-[11px]')}>
                        {isUrdu ? item.locUr : item.locEn}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={cn('h-4 w-4 text-neutral-400 dark:text-zinc-500 group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 group-hover:translate-x-1 shrink-0 transition-all duration-300 relative z-10', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                </InteractiveTiltCard>
              </Link>
            ))}
        </div>

        {/* Clear "View All" Action */}
        <div className={cn('mt-8 flex items-center justify-center', isRTL && 'text-right')}>
          <Link
            href={localizedHref(
              tab === 'specialty' ? '/doctors' : tab === 'department' ? '/departments' : '/services'
            )}
            className={cn(
              'inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-line hover:border-brand-blue-500',
              'text-xs font-bold text-brand-blue-900 shadow-2xs hover:shadow-xs transition-all',
              isUrdu && 'font-urdu text-xs'
            )}
          >
            <span>
              {isUrdu
                ? tab === 'specialty'
                  ? 'تمام شعبہ جات اور ڈاکٹرز دیکھیں'
                  : tab === 'department'
                  ? 'تمام شعبہ جات دیکھیں'
                  : 'تمام طبی سہولیات دیکھیں'
                : tab === 'specialty'
                ? 'View All Specialties & Doctors'
                : tab === 'department'
                ? 'View All Departments'
                : 'View All Clinical Services'}
            </span>
            <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
          </Link>
        </div>
      </div>
    </section>
  )
}
