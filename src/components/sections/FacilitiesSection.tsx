'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { MapPin, Phone, Clock, AlertCircle, ChevronRight, ExternalLink, ShieldCheck, Activity } from 'lucide-react'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { getFacilityLiveStatus, type FacilityLiveStatus } from '@/lib/business-logic/hospital-status'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'


interface FacilitiesSectionProps {
  locale: string
}

export function FacilitiesSection({ locale }: FacilitiesSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <section
      className="section bg-white"
      aria-labelledby="facilities-heading"
    >
      <div className="container-site">
        <div className={cn('mb-10 sm:mb-12', isRTL && 'text-right')}>
          <p className={cn('section-eyebrow', isUrdu && 'font-urdu tracking-normal normal-case text-urdu-sm mb-2')}>
            {isUrdu ? 'ہماری سہولتیں' : 'Our Facilities'}
          </p>
          <h2
            id="facilities-heading"
            className={cn(
              'heading-section text-neutral-900',
              isUrdu && 'font-urdu text-urdu-2xl md:text-urdu-3xl leading-[3]'
            )}
          >
            {isUrdu ? 'راضی کی سہولتیں تلاش کریں' : 'Find your nearest Raazi facility'}
          </h2>
          <p className={cn(
            'mt-3 max-w-xl text-neutral-500',
            isUrdu ? 'font-urdu text-urdu-base leading-[2.4]' : 'text-base'
          )}>
            {isUrdu
              ? 'راضی نیٹ ورک میں متعدد سہولتیں راولپنڈی کی خدمت کر رہی ہیں، جہاں او پی ڈی اور چوبیس گھنٹے ایمرجنسی سروسز میسر ہیں۔'
              : 'Multiple specialized Raazi facilities serve Rawalpindi with integrated OPD clinics and round-the-clock emergency support.'
            }
          </p>
        </div>

        <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {HOSPITAL_CONFIG.facilities.map((facility) => {
            const status: FacilityLiveStatus = getFacilityLiveStatus(facility)
            const isEmerg = facility.emergencyAvailable

            return (
              <InteractiveTiltCard
                key={facility.id}
                maxTilt={6}
                glowColor={isEmerg ? 'rgba(200, 16, 46, 0.22)' : 'rgba(11, 79, 158, 0.22)'}
                borderGlowColor={isEmerg ? 'rgba(244, 63, 94, 0.75)' : 'rgba(56, 189, 248, 0.75)'}
                className={cn(
                  'group relative card rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all duration-300',
                  isEmerg
                    ? 'border-brand-red-200 dark:border-red-900/40 bg-brand-red-50/40 dark:bg-red-950/20'
                    : 'border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/50'
                )}
              >
                {/* Card top bar */}
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-neutral-100 dark:border-zinc-800 bg-white/70 dark:bg-[#121215]/80">
                    <span className={cn(
                      'inline-flex items-center px-2.5 py-1 rounded-full text-white text-xs font-semibold',
                      isEmerg ? 'bg-brand-red-700' : 'bg-neutral-800 dark:bg-zinc-700',
                      isUrdu && 'font-urdu text-[11px]'
                    )}>
                      {isUrdu ? facility.typeUr : facility.typeEn}
                    </span>

                    {/* Live OPD status pill */}
                    <div className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border',
                      status.isOpdOpen
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                    )}>
                      {status.isOpdOpen ? (
                        <Activity className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <span className={cn(isUrdu && 'font-urdu text-[10px]')}>
                        {isUrdu ? status.statusBadgeUr : status.statusBadgeEn}
                      </span>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="px-5 pb-5 pt-4 bg-white dark:bg-[#121216] flex-1">
                    <h3 className={cn(
                      'font-bold text-neutral-900 dark:text-white group-hover:text-brand-blue-700 dark:group-hover:text-sky-400 transition-colors',
                      isUrdu ? 'font-urdu text-base sm:text-lg font-bold leading-snug text-right' : 'text-lg leading-tight'
                    )}>
                      {isUrdu ? facility.nameUr : facility.nameEn}
                    </h3>

                    {/* 24/7 Emergency indicator */}
                    {isEmerg && (
                      <div className="mt-2 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400 font-semibold">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        <span className={cn(isUrdu && 'font-urdu text-[11px]')}>
                          {isUrdu ? 'چوبیس گھنٹے ایمرجنسی فعال' : '24/7 Emergency & Trauma Active'}
                        </span>
                      </div>
                    )}

                    {/* Address */}
                    <div className="mt-3 flex items-start gap-2.5 text-neutral-600 dark:text-zinc-300">
                      <MapPin className="h-4 w-4 text-neutral-400 dark:text-zinc-500 mt-0.5 shrink-0" aria-hidden />
                      <span className={cn(
                        isUrdu ? 'font-urdu text-xs sm:text-sm leading-[1.8]' : 'text-sm leading-relaxed'
                      )}>
                        {isUrdu ? facility.addressUr : facility.addressEn}
                      </span>
                    </div>

                    {/* Dynamic Hours & Next Open/Close Context */}
                    <div className="mt-2.5 flex items-start gap-2.5 text-neutral-600 dark:text-zinc-300">
                      <Clock className="h-4 w-4 text-neutral-400 dark:text-zinc-500 mt-0.5 shrink-0" aria-hidden />
                      <div className="min-w-0">
                        <span className={cn('text-sm block font-medium text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs sm:text-sm leading-snug')}>
                          {isUrdu ? status.statusDetailUr : status.statusDetailEn}
                        </span>
                        <span className={cn('text-xs text-neutral-400 dark:text-zinc-500 block mt-0.5', isUrdu && 'font-urdu text-[11px] leading-normal')}>
                          {isUrdu
                            ? `او پی ڈی اوقات: پیر تا ہفتہ، صبح ${facility.opdSchedule.openHour} تا شام ${facility.opdSchedule.closeHour % 12 || 12}`
                            : `OPD Clinic Hours: Mon–Sat, ${facility.opdSchedule.openHour}:00 AM – ${facility.opdSchedule.closeHour % 12 || 12}:00 PM PKT`}
                        </span>
                      </div>
                    </div>

                    {/* Primary Contact */}
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <Phone className="h-4 w-4 text-neutral-400 dark:text-zinc-500 shrink-0" aria-hidden />
                      <a
                        href={`tel:${facility.primaryContact.dialableNumber}`}
                        className="text-brand-red-700 dark:text-red-400 font-bold hover:text-brand-red-800 dark:hover:text-red-300 transition-colors inline-flex items-center"
                      >
                        <span dir="ltr" className="font-sans font-bold inline-block">
                          {facility.primaryContact.displayNumber}
                        </span>
                      </a>
                      <span className={cn('text-xs text-neutral-400 dark:text-zinc-500', isUrdu && 'font-urdu text-[10px]')}>
                        ({isUrdu ? facility.primaryContact.labelUr : facility.primaryContact.labelEn})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card footer actions */}
                <div className="px-5 pb-5 pt-2 bg-white dark:bg-[#121216] border-t border-neutral-100 dark:border-zinc-800 relative z-10">
                  <div className="flex items-center gap-3">
                    <Link
                      href={locale === 'ur' ? `/ur/locations/${facility.slug}` : `/locations/${facility.slug}`}
                      className={cn(
                        'btn btn-sm btn-primary flex-1 justify-center rounded-xl transition-all duration-300 hover:shadow-[0_4px_16px_rgba(11,79,158,0.3)] hover:-translate-y-0.5 active:translate-y-0',
                        isUrdu && 'font-urdu text-urdu-sm py-2.5'
                      )}
                    >
                      <span>{isUrdu ? 'سہولت کی تفصیل' : 'View Facility'}</span>
                      <ChevronRight className={cn('h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5', isRTL && 'rotate-180 group-hover:-translate-x-0.5')} aria-hidden />
                    </Link>

                    {'mapsUrl' in facility && Boolean(facility.mapsUrl) && (
                      <a
                        href={facility.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          'btn btn-sm btn-secondary rounded-xl transition-all duration-300 hover:border-[#0B4F9E]/50 hover:shadow-[0_2px_10px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 active:translate-y-0',
                          isUrdu && 'font-urdu text-urdu-sm py-2.5'
                        )}
                        aria-label={`${isUrdu ? 'راستہ دیکھیں' : 'Get directions'} (opens in new window)`}
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        <span className="hidden sm:inline">
                          {isUrdu ? 'گوگل میپ' : 'Directions'}
                        </span>
                        <ExternalLink className="h-3 w-3 opacity-50" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              </InteractiveTiltCard>
            )
          })}
        </div>

        <div className={cn('mt-8 flex', isRTL ? 'justify-start' : 'justify-end')}>
          <Link
            href={locale === 'ur' ? '/ur/locations' : '/locations'}
            className={cn('btn btn-md btn-secondary rounded-xl', isUrdu && 'font-urdu text-urdu-sm py-3 flex-row-reverse')}
          >
            {isUrdu ? 'تمام سہولتیں دیکھیں' : 'View all facilities'}
            <span className={cn('ml-1', isRTL && 'rotate-180 mr-1 ml-0')} aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
