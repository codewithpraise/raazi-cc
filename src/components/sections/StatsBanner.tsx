'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Stethoscope, FlaskConical, Clock, ShieldCheck, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ClinicalTelemetryBadge } from '@/components/ui/ClinicalTelemetryBadge'

interface StatsBannerProps {
  locale: string
}

const STATS = [
  {
    icon: Stethoscope,
    numEn: '150+',
    numUr: '۱۵۰+',
    labelEn: 'Specialist Doctors',
    labelUr: 'ماہر معالجین',
    subEn: 'PM&DC Verified Faculty',
    subUr: 'پی ایم ڈی سی تصدیق شدہ',
    actionEn: 'Find Doctor',
    actionUr: 'ڈاکٹر تلاش کریں',
    href: '/doctors',
  },
  {
    icon: FlaskConical,
    numEn: '24/7',
    numUr: '۲۴/۷',
    labelEn: 'Diagnostic Pathology',
    labelUr: 'تشخیصی لیبارٹری',
    subEn: 'Automated 2-Hr Reports',
    subUr: 'اسی روز خودکار نتائج',
    actionEn: 'Order Test',
    actionUr: 'ٹیسٹ بک کریں',
    href: '/services/diagnostic-centre',
  },
  {
    icon: ShieldCheck,
    numEn: '28+',
    numUr: '۲۸+',
    labelEn: 'Clinical Departments',
    labelUr: 'طبی شعبہ جات',
    subEn: 'Comprehensive Inpatient Care',
    subUr: 'جامع نگہداشت کے شعبے',
    actionEn: 'Explore Wards',
    actionUr: 'شعبہ جات دیکھیں',
    href: '/services',
  },
  {
    icon: Clock,
    numEn: '24/7',
    numUr: '۲۴/۷',
    labelEn: 'Emergency & Trauma',
    labelUr: 'ایمرجنسی و ٹراما',
    subEn: 'Immediate Emergency Care',
    subUr: 'فوری طبی ردعمل و لائف سپورٹ',
    actionEn: 'Immediate ER',
    actionUr: 'فوری ایمرجنسی',
    href: '/emergency',
    isEmergency: true,
  },
]

export function StatsBanner({ locale }: StatsBannerProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  return (
    <section
      className="bg-gradient-to-r from-[#041D3A] via-[#052E5C] to-[#0A2544] dark:from-[#09090B] dark:via-[#121215] dark:to-[#09090B] text-white border-y border-[#0B4F9E]/30 dark:border-zinc-800 relative z-10 overflow-hidden shadow-[0_4px_30px_rgba(5,46,92,0.25)] dark:shadow-[0_4px_30px_rgba(0,0,0,0.6)]"
      aria-label={isUrdu ? 'ہسپتال کے اہم اعداد و شمار' : 'Hospital Key Statistics'}
    >
      {/* Dynamic ambient grid background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden
      />

      {/* Subtle radial spotlight */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-gradient-to-b from-sky-500/15 via-[#0B4F9E]/10 to-transparent dark:from-zinc-700/10 dark:via-zinc-800/10 blur-2xl pointer-events-none"
        aria-hidden
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
        {/* Daily clinical operations status ticker */}
        <div className="pt-1 pb-3 flex flex-wrap items-center justify-between gap-3 text-[10px] sm:text-[11px] font-mono tracking-wider uppercase text-sky-200/80 dark:text-zinc-400 border-b border-white/[0.08] dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <ClinicalTelemetryBadge
              status="live"
              code={isUrdu ? 'لائیو' : '24/7 LIVE'}
              variant="capsule"
              className="bg-sky-950/70 border-sky-400/35 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.15)]"
            />
            <span className="font-bold tracking-wide text-white text-xs sm:text-[12px]">
              {isUrdu ? 'ہسپتال کی تمام سروسز فعال' : 'Hospital Services Active'}
            </span>
            <span className="hidden md:inline text-white/30">|</span>
            <span className="hidden md:inline text-slate-300 dark:text-zinc-400 font-normal">
              {isUrdu ? 'ایمرجنسی و تمام شعبہ جات کھلے ہیں' : 'Emergency & OPD Open 24/7'}
            </span>
          </div>

          <div className="flex items-center gap-2 font-semibold">
            <span className="hidden sm:inline text-emerald-300 dark:text-emerald-400">
              {isUrdu ? 'پی ایم ڈی سی رجسٹرڈ فیکلٹی' : 'PM&DC Verified Faculty'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 dark:bg-zinc-800 border border-white/15 dark:border-zinc-700 text-white text-[9px] font-mono">
              <ShieldCheck className="w-2.5 h-2.5 text-sky-300" />
              24/7 ACTIVE
            </span>
          </div>
        </div>

        {/* High-Tech Tactical Glass Console Matrix with InteractiveTiltCard */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 my-2.5 sm:my-4">
          {STATS.map((item) => {
            const Icon = item.icon
            const isEmerg = item.isEmergency
            return (
              <Link
                key={item.href}
                href={lh(item.href)}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl"
              >
                <div className="stats-buffer-card h-full">
                  <div className="stats-buffer-card-inner p-3.5 sm:p-5">
                    {/* Accent top highlight line on hover */}
                    <div
                      className={cn(
                        'absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-sky-400 to-transparent scale-x-0 group-hover:scale-x-100 group-[.touch-hover]:scale-x-100 group-[[data-touch-hover="true"]]:scale-x-100 transition-transform duration-300 ease-out z-20',
                        isEmerg && 'via-rose-500'
                      )}
                    />

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-1.5 sm:gap-3 mb-2 sm:mb-3">
                        {/* Icon container with calm hover lift */}
                        <div
                          className={cn(
                            'h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl bg-white/10 dark:bg-zinc-800/90 border border-white/20 dark:border-zinc-700/80 flex items-center justify-center text-sky-200 dark:text-sky-300 shrink-0 group-hover:scale-110 group-[.touch-hover]:scale-110 group-[[data-touch-hover="true"]]:scale-110 transition-all duration-300',
                            isEmerg
                              ? 'group-hover:bg-[#C8102E] group-[.touch-hover]:bg-[#C8102E] group-hover:text-white group-[.touch-hover]:text-white group-hover:border-red-400/50 group-hover:shadow-[0_0_15px_rgba(200,16,46,0.6)]'
                              : 'group-hover:bg-[#0B4F9E] group-[.touch-hover]:bg-[#0B4F9E] dark:group-hover:bg-sky-600 dark:group-[.touch-hover]:bg-sky-600 group-hover:text-white group-[.touch-hover]:text-white group-hover:border-sky-400/50 group-hover:shadow-[0_0_15px_rgba(0,145,255,0.5)]'
                          )}
                        >
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>

                        {/* Interactive Action Pill with slide & glow */}
                        <div className="hidden xs:flex items-center gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-white/10 dark:bg-zinc-800/80 border border-white/10 dark:border-zinc-700/60 text-[9px] sm:text-[10px] font-medium text-sky-200/90 dark:text-zinc-300 group-hover:text-white group-[.touch-hover]:text-white group-hover:bg-white/25 group-[.touch-hover]:bg-white/25 dark:group-hover:bg-zinc-700 group-hover:shadow-[0_0_12px_rgba(255,255,255,0.25)] transition-all duration-300">
                          <span className={cn('truncate', isUrdu && 'font-urdu text-[10px]')}>
                            {isUrdu ? item.actionUr : item.actionEn}
                          </span>
                          <ArrowRight className={cn('h-3 w-3 text-sky-300 group-hover:translate-x-1 group-[.touch-hover]:translate-x-1 transition-transform duration-300 shrink-0', isRTL && 'rotate-180 group-hover:-translate-x-1 group-[.touch-hover]:-translate-x-1')} />
                        </div>
                      </div>

                      {/* Stat Number */}
                      <div className="font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-none font-sans group-hover:text-sky-100 group-[.touch-hover]:text-sky-100 transition-colors duration-200">
                        {isUrdu ? item.numUr : item.numEn}
                      </div>
                    </div>

                    <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-white/[0.08] dark:border-zinc-800 relative z-10">
                      <div className={cn('text-xs sm:text-sm font-bold text-slate-100 group-hover:text-sky-300 group-[.touch-hover]:text-sky-300 transition-colors leading-tight truncate', isUrdu && 'font-urdu text-xs sm:text-sm')}>
                        {isUrdu ? item.labelUr : item.labelEn}
                      </div>

                      <div className={cn('text-[10px] sm:text-[11px] text-sky-200/70 dark:text-zinc-400 group-hover:text-white group-[.touch-hover]:text-white mt-0.5 sm:mt-1 leading-snug transition-colors line-clamp-1', isUrdu && 'font-urdu text-[10px]')}>
                        {isUrdu ? item.subUr : item.subEn}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

