'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MapPin, Navigation, Phone, Clock, ArrowRight, Building2, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FACILITIES_DATA, CAMPUS_BLOCKS, type FacilityData, type CampusBlock } from '@/lib/data/locations'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface RaaziLocationsSectionProps {
  locale: string
}

export function RaaziLocationsSection({ locale }: RaaziLocationsSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const [selectedFacilityId, setSelectedFacilityId] = useState<string>(FACILITIES_DATA[0]?.id ?? 'main-hospital')
  const currentFacility = FACILITIES_DATA.find((f) => f.id === selectedFacilityId) ?? FACILITIES_DATA[0]!

  const verifiedEntrances = isUrdu
    ? [
        'مرکزی ایمرجنسی ریمپ و ایمبولینس انٹرینس (چوبیس گھنٹے کھلا)',
        'مرکزی او پی ڈی، ایڈمشن و کاؤنٹر استقبالیہ',
        'تشخیصی لیب و ریڈیالوجی کلیکشن استقبالیہ',
      ]
    : [
        'Primary Emergency Ramp & 24/7 Ambulance Bay',
        'Main OPD Registration & Inpatient Admissions',
        'Diagnostic Laboratory & Imaging Sample Reception',
      ]

  return (
    <section
      className="py-10 sm:py-16 bg-[#FAFAF7] dark:bg-[#09090C] border-b border-[#E4E8EE] dark:border-zinc-800 transition-colors"
      aria-label={isUrdu ? 'ہسپتال کے مقامات' : 'Raazi Locations'}
    >
      <div className="container-site">
        {/* Header */}
        <div className={cn('mb-8 sm:mb-10 max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
          <span className={cn('text-[10px] font-bold uppercase tracking-[0.12em] text-[#0B4F9E] dark:text-sky-400 block mb-2', isUrdu && 'font-urdu tracking-normal')}>
            {isUrdu ? 'سہولیات کا نیٹ ورک' : 'Verified Facility Network'}
          </span>
          <h2
            className={cn(
              'text-2xl sm:text-3xl font-bold text-[#0E1626] dark:text-white tracking-tight',
              isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
            )}
          >
            {isUrdu ? 'ہمارے کیمپس اور کلینکس تلاش کریں' : 'Find Where You Need to Go'}
          </h2>
          <p className={cn('text-sm text-neutral-600 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
            {isUrdu
              ? 'راولپنڈی میں راضی ہسپتال کے تصدیق شدہ کیمپس، بلاکس، داخلی راستے اور نقشہ جات۔'
              : 'Verified hospital campuses and clinical blocks in Rawalpindi with exact landmarks and map navigation.'}
          </p>
        </div>

        {/* Facility Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {FACILITIES_DATA.map((fac) => {
            const isSelected = fac.id === selectedFacilityId
            return (
              <button
                key={fac.id}
                type="button"
                onClick={() => setSelectedFacilityId(fac.id)}
                className={cn(
                  'px-4 py-2.5 rounded-2xl text-xs font-bold transition-all duration-150 border cursor-pointer',
                  isSelected
                    ? 'bg-[#052E5C] dark:bg-sky-500 text-white dark:text-neutral-950 border-[#052E5C] dark:border-sky-500 shadow-xs'
                    : 'bg-white dark:bg-zinc-900 border-[#E4E8EE] dark:border-zinc-800 text-neutral-700 dark:text-zinc-300 hover:border-[#0B4F9E] dark:hover:border-sky-500 hover:text-[#052E5C] dark:hover:text-white hover:bg-[#F0F4F8] dark:hover:bg-zinc-800',
                  isUrdu && 'font-urdu text-xs'
                )}
              >
                <span>{isUrdu ? fac.nameUr : fac.nameEn}</span>
              </button>
            )
          })}
        </div>

        {/* Asymmetrical Layout: Map / Clinical Schematic Left (60%), Details Right (40%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Left: Clean Clinical Vector Wayfinding Map */}
          <div className="lg:col-span-7 bg-[#F0F4F8] dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-6 flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
                  <span className={cn('text-xs font-bold text-neutral-800 dark:text-zinc-200', isUrdu && 'font-urdu')}>
                    {isUrdu ? currentFacility.nameUr : currentFacility.nameEn}
                  </span>
                </div>
                {currentFacility.hasEmergency247 && (
                  <span className={cn(
                    'px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950/60 text-[#C8102E] dark:text-rose-400 border border-red-200/70 dark:border-rose-900/60 flex items-center gap-1',
                    isUrdu && 'font-urdu text-[10px]'
                  )}>
                    <ShieldAlert className="h-3 w-3" />
                    <span>{isUrdu ? '۲۴/۷ ایمرجنسی فعال' : '24/7 Emergency Active'}</span>
                  </span>
                )}
              </div>

              {/* Schematic Campus Representation */}
              <div className="bg-white dark:bg-zinc-900/90 rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 p-6 shadow-xs">
                <div className="flex items-center justify-between text-xs text-neutral-400 dark:text-zinc-500 mb-4 font-mono">
                  <span>CAMPUS SCHEMATIC</span>
                  <span>LAT: {currentFacility.coordinates.lat} / LNG: {currentFacility.coordinates.lng}</span>
                </div>

                <div className="space-y-3">
                  {CAMPUS_BLOCKS.slice(0, 4).map((b) => (
                    <div key={b.id} className="p-4 rounded-xl bg-[#FAFAF7] dark:bg-zinc-800/60 border border-[#E4E8EE] dark:border-zinc-700/80 hover:bg-white dark:hover:bg-zinc-800 hover:border-[#0B4F9E]/40 dark:hover:border-sky-500/40 hover:shadow-md hover-spring-lift transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="py-0.5 px-2 rounded-md bg-[#052E5C] text-white font-mono font-bold text-[11px]">
                            {b.code}
                          </span>
                          <span className={cn('font-bold text-xs text-neutral-900 dark:text-white', isUrdu && 'font-urdu')}>
                            {isUrdu ? b.nameUr : b.nameEn}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#0B4F9E] dark:text-sky-400 font-bold">
                          {isUrdu ? b.categoryUr : b.categoryEn}
                        </span>
                      </div>
                      <p className={cn('text-[11px] text-neutral-500 dark:text-zinc-400 mt-2 line-clamp-1', isUrdu && 'font-urdu text-[11px]')}>
                        {isUrdu ? b.descUr : b.descEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Entrances info */}
            <div className="mt-6 pt-4 border-t border-[#E4E8EE] dark:border-zinc-800 text-xs text-neutral-600 dark:text-zinc-400 space-y-1.5">
              <span className={cn('font-bold text-neutral-900 dark:text-white block', isUrdu && 'font-urdu text-xs')}>
                {isUrdu ? 'مجوزہ داخلی راستے:' : 'Designated Entrances:'}
              </span>
              <ul className="space-y-1">
                {verifiedEntrances.map((ent, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0B4F9E] dark:bg-sky-400 shrink-0" />
                    <span>{ent}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Facility Profile & Direction Actions */}
          <div className="lg:col-span-5 bg-white dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-6 sm:p-8 flex flex-col justify-between shadow-xs">
            <div>
              <div className="h-12 w-12 rounded-2xl bg-[#052E5C] dark:bg-sky-950/80 border border-transparent dark:border-sky-800/80 text-white dark:text-sky-300 flex items-center justify-center font-bold mb-4 shadow-xs">
                <Building2 className="h-6 w-6" />
              </div>

              <h3 className={cn('text-xl font-bold text-[#0E1626] dark:text-white', isUrdu ? 'font-urdu-heading text-lg leading-[1.7]' : 'font-heading')}>
                {isUrdu ? currentFacility.nameUr : currentFacility.nameEn}
              </h3>
              <p className={cn('text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                {isUrdu ? currentFacility.typeUr : currentFacility.typeEn}
              </p>

              <div className="mt-5 space-y-3.5 text-xs text-neutral-700 dark:text-zinc-300">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className={cn('block font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'پتہ و مقام:' : 'Address:'}
                    </span>
                    <span className={cn('text-neutral-600 dark:text-zinc-400', isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? currentFacility.addressUr : currentFacility.addressEn}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className={cn('block font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'اوقات کار:' : 'Hours of Operation:'}
                    </span>
                    <span className={cn('text-neutral-600 dark:text-zinc-400', isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? currentFacility.hoursUr : currentFacility.hoursEn}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className={cn('block font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'ٹیلی فون رابطہ:' : 'Contact Numbers:'}
                    </span>
                    <div className="space-y-0.5 font-mono">
                      <div>UAN: <a href={`tel:${currentFacility.phone.replace(/[-\s]+/g, '')}`} className="font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline">{currentFacility.phone}</a></div>
                      <div>Emergency: <a href={`tel:${currentFacility.emergencyPhone.replace(/[-\s]+/g, '')}`} className="font-semibold text-[#C8102E] dark:text-rose-400 hover:underline">{currentFacility.emergencyPhone}</a></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions: Directions and View All Locations */}
            <div className="mt-8 pt-6 border-t border-[#E4E8EE] dark:border-zinc-800 space-y-3">
              <a
                href={currentFacility.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'group relative w-full py-3 px-4 rounded-xl bg-[#052E5C] dark:bg-sky-500 hover:bg-[#0B4F9E] dark:hover:bg-sky-400 text-white dark:text-neutral-950 font-bold text-xs',
                  'flex items-center justify-center gap-2 shadow-xs transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer',
                  isUrdu && 'font-urdu text-xs py-3'
                )}
              >
                <Navigation className="h-4 w-4 relative z-10 group-hover:scale-105 transition-transform" />
                <span className="relative z-10">{isUrdu ? 'گوگل میپس پر راستہ دیکھیں' : 'Get Directions via Maps'}</span>
              </a>

              <Link
                href={localizedHref('/locations')}
                className={cn(
                  'group w-full py-2.5 px-4 rounded-xl bg-[#F0F4F8] dark:bg-zinc-800 hover:bg-white dark:hover:bg-zinc-700 border border-[#E4E8EE] dark:border-zinc-700 hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/50 text-[#0E1626] dark:text-white',
                  'font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all duration-300 hover:shadow-[0_4px_16px_rgba(5,46,92,0.1)] hover:-translate-y-0.5',
                  isUrdu && 'font-urdu text-xs'
                )}
              >
                <span>{isUrdu ? 'تمام کیمپس بلاکس اور نقشہ جات' : 'View All Campus Blocks & Maps'}</span>
                <ArrowRight className={cn('h-3.5 w-3.5 text-[#0B4F9E] dark:text-sky-400 group-hover:translate-x-1 transition-transform', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
              </Link>
            </div>
          </div>
        </div>

        {/* 10 Official Campus Blocks Grid (From Master DRD Document) */}
        <div className="mt-14 pt-10 border-t border-[#E4E8EE] dark:border-zinc-800">
          <div className={cn('mb-6', isRTL ? 'text-right' : 'text-left')}>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B4F9E] dark:text-sky-400 block mb-1">
              {isUrdu ? 'کیمپس بلاکس کی ڈائریکٹری' : 'Campus Units & Buildings'}
            </span>
            <h3 className={cn('text-xl sm:text-2xl font-bold text-[#0E1626] dark:text-white', isUrdu && 'font-urdu')}>
              {isUrdu ? 'راضی ہسپتال کے تمام بلاکس (R-1 تا R-10)' : 'Official Campus Blocks (R-1 to R-10)'}
            </h3>
            <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
              {isUrdu
                ? 'ہر بلاک کے لیے براہ راست تصدیق شدہ گوگل میپس نیویگیشن، رابطہ اور سہولیات کی تفصیلات۔'
                : 'Direct verified Google Maps navigation and service details for all hospital campus blocks.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAMPUS_BLOCKS.map((block) => (
              <InteractiveTiltCard
                key={block.code}
                maxTilt={6}
                glowColor="rgba(11, 79, 158, 0.20)"
                borderGlowColor="rgba(56, 189, 248, 0.5)"
                className="group relative overflow-hidden p-5 rounded-2xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/50 shadow-2xs hover:shadow-xl transition-all flex flex-col justify-between h-full"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="py-0.5 px-2 rounded-md bg-[#052E5C] text-white font-mono font-bold text-xs shadow-2xs">
                      {block.code}
                    </span>
                    <span className="text-[10px] font-bold text-[#0B4F9E] dark:text-sky-300 bg-blue-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-full border border-blue-100 dark:border-sky-800/80">
                      {isUrdu ? block.categoryUr : block.categoryEn}
                    </span>
                  </div>

                  <h4 className={cn('font-bold text-sm text-[#0E1626] dark:text-white leading-snug group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors', isUrdu && 'font-urdu')}>
                    {isUrdu ? block.nameUr : block.nameEn}
                  </h4>

                  <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu ? block.descUr : block.descEn}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#F0F4F8] dark:border-zinc-800 flex items-center justify-between relative z-10">
                  <span className="text-[11px] text-neutral-400 dark:text-zinc-500 font-medium font-mono">
                    {block.phone}
                  </span>
                  <a
                    href={block.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:underline"
                  >
                    <span>{isUrdu ? 'راستہ' : 'Maps'}</span>
                    <Navigation className="h-3 w-3" />
                  </a>
                </div>
              </InteractiveTiltCard>
            ))}
          </div>
        </div>

      </div>
    </section>
  )
}
