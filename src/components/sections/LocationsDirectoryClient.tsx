'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  MapPin, Navigation, Phone, Search, ExternalLink,
  Building2, Stethoscope, Clock, ShieldAlert, Check,
  X, Compass, Filter
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { CAMPUS_BLOCKS, MAIN_HOSPITAL_FACILITY, type CampusBlock } from '@/lib/data/locations'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'

interface LocationsDirectoryClientProps {
  locale: string
}

export function LocationsDirectoryClient({ locale }: LocationsDirectoryClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const initialQ = searchParams?.get('q') || ''
  const initialBlock = searchParams?.get('block') || 'all'

  const [query, setQuery] = useState(initialQ)
  const [selectedBlock, setSelectedBlock] = useState(initialBlock)

  // Sync state with URL params if changed externally
  useEffect(() => {
    const qParam = searchParams?.get('q') || ''
    const bParam = searchParams?.get('block') || 'all'
    setQuery(qParam)
    setSelectedBlock(bParam)
  }, [searchParams])

  // Update URL params on state change
  const updateFilters = (newQ: string, newB: string) => {
    setQuery(newQ)
    setSelectedBlock(newB)
    const params = new URLSearchParams()
    if (newQ.trim()) params.set('q', newQ.trim())
    if (newB !== 'all') params.set('block', newB)
    const queryString = params.toString()
    router.replace(localizedHref(`/locations${queryString ? `?${queryString}` : ''}`), { scroll: false })
  }

  // Pre-calculate doctors grouped by block code from DOCTORS_DATA
  const doctorsByBlock = useMemo(() => {
    const map: Record<string, Doctor[]> = {}
    CAMPUS_BLOCKS.forEach((b) => {
      map[b.code] = DOCTORS_DATA.filter((d) => d.blockCode?.toUpperCase() === b.code.toUpperCase())
    })
    return map
  }, [])

  // Filtered blocks based on query and selected block
  const filteredBlocks = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CAMPUS_BLOCKS.filter((block) => {
      // Filter by selected block pill
      if (selectedBlock !== 'all' && block.code.toUpperCase() !== selectedBlock.toUpperCase()) {
        return false
      }

      if (!q) return true

      // Match block code or name
      const matchBlockCode = block.code.toLowerCase().includes(q)
      const matchBlockNameEn = block.nameEn.toLowerCase().includes(q)
      const matchBlockNameUr = block.nameUr.includes(q)
      const matchCategoryEn = block.categoryEn.toLowerCase().includes(q)
      const matchCategoryUr = block.categoryUr.includes(q)

      // Match consultants at this block
      const blockDocs = doctorsByBlock[block.code] || []
      const matchDoctor = blockDocs.some((d) =>
        d.nameEn.toLowerCase().includes(q) ||
        d.nameUr.includes(q) ||
        d.specialtyEn.toLowerCase().includes(q) ||
        d.specialtyUr.includes(q) ||
        d.departmentEn.toLowerCase().includes(q)
      )

      return matchBlockCode || matchBlockNameEn || matchBlockNameUr || matchCategoryEn || matchCategoryUr || matchDoctor
    })
  }, [query, selectedBlock, doctorsByBlock])

  return (
    <div className="bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-[#E4E8EE] dark:border-zinc-800">
      <div className="container-site">
        
        {/* Main Campus Hero Banner (Simplified per GG.4) */}
        <div className="mb-6 sm:mb-8 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#052E5C] via-[#0B4F9E] to-[#052E5C] text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <h1 className={cn('text-2xl sm:text-4xl font-extrabold tracking-tight', isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.6]' : 'font-heading')}>
              {isUrdu ? 'الخدمت راضی ہسپتال (مرکزی کیمپس)' : 'Alkhidmat Raazi Hospital (Main Campus)'}
            </h1>
          </div>
        </div>

        {/* Search & Filter Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E4E8EE] dark:border-zinc-800">
            <div>
              <span className={cn('text-[11px] font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400 block mb-1', isUrdu && 'font-urdu tracking-normal')}>
                {isUrdu ? 'راضی ہسپتال کیمپس ڈائریکٹری' : 'Official Hospital Campus Blocks'}
              </span>
              <h2 className={cn('text-xl sm:text-2xl font-bold text-slate-900 dark:text-white', isUrdu ? 'font-urdu-heading text-xl leading-[1.6]' : 'font-heading')}>
                {isUrdu ? 'تمام کیمپس بلاکس اور نقشہ جات' : 'All Campus Blocks (R-1 to R-10)'}
              </h2>
            </div>

            {/* Live Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => updateFilters(e.target.value, selectedBlock)}
                placeholder={isUrdu ? 'بلاک کوڈ، سروس یا ڈاکٹر تلاش کریں…' : 'Search block, service, or doctor…'}
                className={cn(
                  'w-full py-2.5 ps-11 pe-9 rounded-xl bg-white dark:bg-zinc-900 border border-[#E4E8EE] dark:border-zinc-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-[#0B4F9E] dark:focus:border-sky-500 shadow-xs',
                  isUrdu && 'font-urdu text-xs'
                )}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => updateFilters('', selectedBlock)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Block Code Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pt-4 pb-2 scrollbar-none">
            <button
              type="button"
              onClick={() => updateFilters(query, 'all')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 border cursor-pointer',
                selectedBlock === 'all'
                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                  : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0B4F9E]'
              )}
            >
              {isUrdu ? 'تمام بلاکس' : 'All Blocks'}
            </button>
            {CAMPUS_BLOCKS.map((b) => (
              <button
                key={b.code}
                type="button"
                onClick={() => updateFilters(query, b.code)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 border cursor-pointer flex items-center gap-1.5',
                  selectedBlock.toUpperCase() === b.code.toUpperCase()
                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                    : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0B4F9E]'
                )}
              >
                <span className="font-mono">{b.code}</span>
                <span className="hidden sm:inline text-[11px] opacity-80">
                  {isUrdu ? b.nameUr.split(' ')[2] || b.code : b.nameEn.replace('Alkhidmat Raazi ', '').replace('Al-Khidmat Raazi ', '')}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Campus Block Cards Grid */}
        {filteredBlocks.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-zinc-900/60 rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-8">
            <MapPin className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-bold text-base text-slate-800 dark:text-white">
              {isUrdu ? 'کوئی بلاک نہیں ملا' : 'No matching block or location found'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {isUrdu
                ? 'براہ کرم دوسرا بلاک کوڈ (جیسے R-6، R-10) یا ڈاکٹر کا نام درج کریں۔'
                : 'Try searching by block code (e.g. R-6, R-10), department, or doctor name.'}
            </p>
            <button
              type="button"
              onClick={() => updateFilters('', 'all')}
              className="mt-4 px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083e7a]"
            >
              {isUrdu ? 'فلٹرز ختم کریں' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBlocks.map((block) => {
              const blockDocs = doctorsByBlock[block.code] || []
              return (
                <div
                  key={block.code}
                  className={cn(
                    'bg-white dark:bg-zinc-900 rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow relative overflow-hidden',
                    !block.isConfirmed && 'opacity-90 border-dashed border-amber-300 dark:border-amber-800/60'
                  )}
                >
                  {/* Building Photo Header (Patch X.2) */}
                  {block.imageUrl && (
                    <div className="relative w-full aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-zinc-800 border-b border-[#E4E8EE] dark:border-zinc-800">
                      <img
                        src={block.imageUrl}
                        alt={isUrdu ? block.nameUr : block.nameEn}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Header: Block Code & Category */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#0B4F9E]/10 dark:bg-sky-950/60 text-[#0B4F9E] dark:text-sky-300 border border-[#0B4F9E]/20">
                        {block.code}
                      </span>
                      {block.hasEmergency247 && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-red-700 dark:text-rose-400 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded-full border border-red-200">
                          <ShieldAlert className="w-3 h-3" />
                          <span>24/7</span>
                        </span>
                      )}
                      {!block.isConfirmed && (
                        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200">
                          {isUrdu ? 'تصدیق طلب' : 'Pending Verification'}
                        </span>
                      )}
                    </div>

                    {/* Block Name */}
                    <h3 className={cn('text-base font-bold text-slate-900 dark:text-white leading-snug', isUrdu && 'font-urdu-heading text-base leading-[1.6]')}>
                      {isUrdu ? block.nameUr : block.nameEn}
                    </h3>

                    {/* Description */}
                    <p className={cn('text-xs text-slate-600 dark:text-zinc-400 mt-2 leading-relaxed', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                      {isUrdu ? block.descUr : block.descEn}
                    </p>

                    {/* Address & Phone */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 space-y-1.5 text-xs text-slate-600 dark:text-zinc-400">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                        <span className={cn('text-[11px]', isUrdu && 'font-urdu text-[11px]')}>
                          {isUrdu ? block.addressUr : block.addressEn}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-[11px] font-mono">{block.phone}</span>
                      </div>
                    </div>

                    {/* Dynamic Consultants at this Block (Derived programmatically, not hardcoded) */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-2">
                        <span className="flex items-center gap-1.5">
                          <Stethoscope className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400" />
                          <span>{isUrdu ? 'اس بلاک کے کنسلٹنٹس' : 'Consultants at this Block'}</span>
                        </span>
                        <span className="text-[#0B4F9E] dark:text-sky-400 font-mono">
                          {blockDocs.length} {isUrdu ? 'ماہرین' : 'Doctors'}
                        </span>
                      </div>

                      {blockDocs.length > 0 ? (
                        <div className="space-y-1 max-h-36 overflow-y-auto pr-1 text-[11px] text-slate-600 dark:text-zinc-400 divide-y divide-slate-100 dark:divide-zinc-800/60">
                          {blockDocs.slice(0, 5).map((doc) => (
                            <Link
                              key={doc.id}
                              href={localizedHref(`/doctors/${doc.slug}`)}
                              className="py-1 flex items-center justify-between hover:text-[#0B4F9E] dark:hover:text-sky-300 transition-colors group"
                            >
                              <span className="font-medium truncate pe-2 group-hover:underline">
                                {isUrdu ? doc.nameUr : doc.nameEn}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {isUrdu ? doc.specialtyUr : doc.specialtyEn}
                              </span>
                            </Link>
                          ))}
                          {blockDocs.length > 5 && (
                            <Link
                              href={localizedHref(`/doctors?block=${block.code}`)}
                              className="pt-1.5 block text-center text-[10px] text-[#0B4F9E] dark:text-sky-400 font-bold hover:underline"
                            >
                              {isUrdu ? 'تمام کنسلٹنٹس دیکھیں ←' : 'View all consultants →'}
                            </Link>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          {isUrdu ? 'کنسلٹنٹ شیڈول زیرِ تصدیق ہے' : 'Consultant roster verification in progress'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions: Get Directions Button */}
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800">
                    {block.isConfirmed && block.mapsUrl ? (
                      <a
                        href={block.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-xl bg-[#0B4F9E] hover:bg-[#083e7a] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xs cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-white" />
                        <span>{isUrdu ? 'راستہ دیکھیں (گوگل میپس)' : 'Get Directions'}</span>
                        <ExternalLink className="w-3 h-3 text-white/70" />
                      </a>
                    ) : (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 text-xs font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>{isUrdu ? 'گوگل میپس لسٹنگ زیر تکمیل' : 'Google Maps listing pending'}</span>
                        </button>
                        <p className={cn('text-[11px] text-amber-600 dark:text-amber-400 text-center font-medium italic', isUrdu && 'font-urdu text-[11px]')}>
                          {isUrdu ? 'آر ۱۱ الخدمت راضی ہسپتال کی بلڈنگ ہے۔ گوگل میپس لسٹنگ کا عمل جاری ہے۔' : 'R-11 is a Raazi Hospital building. Google Maps listing pending.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          </div>
        )}
      </div>
    </div>
  )
}
