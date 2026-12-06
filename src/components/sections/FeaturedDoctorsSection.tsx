'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowLeft, X, ChevronDown, Stethoscope, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { hasDoctorPhoto, hasDoctorCardImage, matchesDoctorSearch } from '@/lib/data/doctor-card-map'
import { matchesSpecialtyFilter, sortDoctorsByDistinction } from '@/lib/data/specialty-filter'
import { DoctorCard } from '@/components/ui/DoctorCard'
import { useHomeDoctorFilter } from '@/lib/context/HomeDoctorFilterContext'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { useLiveStudioContent } from '@/lib/cms/live-studio-client'
import type { Doctor } from '@/lib/data/doctors'
import type { CmsHomepageData } from '@/lib/cms'

interface FeaturedDoctorsSectionProps {
  locale: string
  initialDoctors?: Doctor[]
  cmsData?: CmsHomepageData | null
}

export function FeaturedDoctorsSection({ locale, initialDoctors, cmsData }: FeaturedDoctorsSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const { searchQuery, selectedSpecialty, isFilterActive, clearFilter } = useHomeDoctorFilter()
  const studio = useLiveStudioContent()
  const [showAllMatches, setShowAllMatches] = useState(false)
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | null>(null)
  const [deactivatedSlugs, setDeactivatedSlugs] = useState<string[]>([])
  const [deactivatedIds, setDeactivatedIds] = useState<string[]>([])

  const doctorsPool = useMemo(() => {
    const deactivatedSet = new Set<string>()
    deactivatedSlugs.forEach((s) => {
      const clean = s.toLowerCase().trim()
      deactivatedSet.add(clean)
      deactivatedSet.add(clean.replace(/^dr-/, ''))
      deactivatedSet.add(`dr-${clean.replace(/^dr-/, '')}`)
    })

    const deactivatedIdSet = new Set<string>()
    deactivatedIds.forEach((id) => {
      const clean = String(id).trim()
      deactivatedIdSet.add(clean)
      deactivatedIdSet.add(clean.replace(/^doc-/, ''))
      deactivatedIdSet.add(clean.replace(/^doc-dr-/, ''))
    })

    const filterActive = (d: Doctor) => {
      const slug = (d.slug || '').toLowerCase().trim()
      const cleanSlug = slug.replace(/^dr-/, '')
      const id = String(d.id || '').trim()
      const numId = (d as any).numericId ? String((d as any).numericId).trim() : ''

      if (deactivatedSet.has(slug) || deactivatedSet.has(cleanSlug) || deactivatedSet.has(`dr-${cleanSlug}`)) return false
      if (deactivatedIdSet.has(id) || (numId && deactivatedIdSet.has(numId))) return false
      if ((d as any).isActive === false) return false
      return true
    }

    if (liveDoctors && liveDoctors.length > 0) {
      return liveDoctors.filter(filterActive)
    }
    const base = initialDoctors && initialDoctors.length > 0 ? initialDoctors : DOCTORS_DATA
    return base.filter(filterActive)
  }, [liveDoctors, initialDoctors, deactivatedSlugs, deactivatedIds])

  // Real-time synchronization: fetches latest verified doctor schedules & statuses from CMS
  useEffect(() => {
    let cancelled = false
    const fetchLive = async () => {
      try {
        const res = await fetch(`/api/public/doctors?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data?.success) {
          if (Array.isArray(data.deactivatedSlugs)) {
            setDeactivatedSlugs(data.deactivatedSlugs)
          }
          if (Array.isArray(data.deactivatedIds)) {
            setDeactivatedIds(data.deactivatedIds)
          }
          if (Array.isArray(data.doctors) && data.doctors.length > 0) {
            const baseList = initialDoctors && initialDoctors.length > 0 ? initialDoctors : DOCTORS_DATA
            const baseBySlug = new Map<string, Doctor>()
            const baseById = new Map<string, Doctor>()
            for (const d of baseList as any[]) {
              if (d?.slug) {
                const sl = String(d.slug).toLowerCase().trim()
                baseBySlug.set(sl, d)
                baseBySlug.set(sl.replace(/^dr-/, ''), d)
              }
              if (d?.id) baseById.set(String(d.id).trim(), d)
              if (d?.numericId) baseById.set(String(d.numericId).trim(), d)
            }

            const merged = data.doctors.map((liveDoc: any) => {
              const sl = String(liveDoc?.slug || '').toLowerCase().trim()
              const cleanSl = sl.replace(/^dr-/, '')
              const idStr = String(liveDoc?.id || '').trim()
              const numStr = liveDoc?.numericId ? String(liveDoc.numericId).trim() : ''
              const baseDoc =
                baseBySlug.get(sl) ||
                baseBySlug.get(cleanSl) ||
                baseById.get(idStr) ||
                (numStr ? baseById.get(numStr) : undefined)
              return mergeLiveApiDoctor(baseDoc, liveDoc)
            })
            setLiveDoctors(merged)
          }
        }
      } catch {}
    }
    fetchLive()
    return () => {
      cancelled = true
    }
  }, [])

  // Reset expansion whenever search query or specialty changes
  useEffect(() => {
    setShowAllMatches(false)
  }, [searchQuery, selectedSpecialty])

  // Default Rule: Exactly 8 cards.
  // If specific doctors are chosen via CMS dashboard, honor them and fill the rest to complete the 8 cards.
  // DoctorCard gracefully renders uploaded photo or high-fidelity demi silhouette; removing an image never excludes candidates.
  const cardImageDoctors = useMemo(() => {
    return doctorsPool.filter((d) => !d.isAdditionalConsultant)
  }, [doctorsPool])

  const defaultFeaturedDoctors = useMemo(() => {
    const liveMap = new Map(doctorsPool.map((d) => [d.slug, d]))
    const studioSlugs = Array.isArray(studio?.featuredDoctorSlugs) ? studio.featuredDoctorSlugs : []
    const studioSlugDocs = studioSlugs
      .map((s: any) => liveMap.get(String(s || '').trim()))
      .filter(Boolean) as Doctor[]

    const rawFromCms = cmsData?.featuredDoctors || []
    // Always merge CMS featured doctor entries with live doctorsPool record to guarantee 100% live OPD schedules & photos
    const fromCms = studioSlugDocs.length > 0
      ? studioSlugDocs
      : (rawFromCms
          .map((d) => {
            const live = liveMap.get(d.slug)
            return live ? mergeLiveApiDoctor(d, live) : null
          })
          .filter(Boolean) as Doctor[])

    if (fromCms.length >= 8) {
      return fromCms.slice(0, 8)
    }
    const selectedSlugs = new Set(fromCms.map((d) => d.slug))
    const remainder = sortDoctorsByDistinction(cardImageDoctors.filter((d) => !selectedSlugs.has(d.slug)))
    return [...fromCms, ...remainder].slice(0, 8)
  }, [cmsData?.featuredDoctors, studio?.featuredDoctorSlugs, cardImageDoctors, doctorsPool])

  // Live filtered doctors across full doctorsPool when filter is active
  const matchedDoctors = useMemo(() => {
    if (!isFilterActive) return []
    const raw = searchQuery.trim().toLowerCase()

    const list = doctorsPool.filter((doc) => {
      // 1. Specialty match via canonical parent departments (zero leakage)
      if (selectedSpecialty && selectedSpecialty !== 'all') {
        if (!matchesSpecialtyFilter(doc, selectedSpecialty)) {
          return false
        }
      }

      // 2. Query match (Strict name matching for prefix letters, clinical keywords for symptoms)
      if (raw && !matchesDoctorSearch(doc, raw)) {
        return false
      }

      return true
    })

    return sortDoctorsByDistinction(list, raw)
  }, [isFilterActive, searchQuery, selectedSpecialty, doctorsPool])

  // Display cards: default 8 if no filter; up to 8 if filter active (or all if expanded)
  const displayedDoctors = useMemo(() => {
    if (!isFilterActive) {
      return defaultFeaturedDoctors
    }
    return showAllMatches ? matchedDoctors : matchedDoctors.slice(0, 8)
  }, [isFilterActive, defaultFeaturedDoctors, matchedDoctors, showAllMatches])

  // Filter indicator label
  const filterLabel = useMemo(() => {
    if (!isFilterActive) return null
    if (selectedSpecialty && searchQuery) {
      return `${selectedSpecialty} & "${searchQuery}"`
    }
    if (selectedSpecialty) return selectedSpecialty
    return `"${searchQuery}"`
  }, [isFilterActive, selectedSpecialty, searchQuery])

  return (
    <section
      id="homepage-consultants"
      className="pt-6 pb-12 sm:pt-8 sm:pb-16 bg-transparent transition-colors relative z-1 overflow-hidden scroll-mt-24"
      aria-label={isUrdu ? 'کنسلٹنٹس' : 'Consultants'}
    >
      {/* Subtle ambient medical grid accent (3.5% opacity) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-[0.035] dark:opacity-[0.05] bg-[radial-gradient(#0061af_1.2px,transparent_1.2px)] [background-size:24px_24px]"
      />

      <div className="container-site max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-1">
        
        {/* Section Header: Reflects active filter if applied */}
        <div className={cn(
          'flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10',
          isRTL ? 'text-right' : 'text-left'
        )}>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2
                className={cn(
                  'text-2xl sm:text-3xl font-extrabold text-[#0E1626] dark:text-white tracking-tight',
                  isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.6]' : 'font-heading'
                )}
              >
                {isFilterActive
                  ? (isUrdu
                      ? `کنسلٹنٹس — ${filterLabel} (${matchedDoctors.length} ${matchedDoctors.length === 1 ? 'نتیجہ' : 'نتائج'})`
                      : `Consultants — ${filterLabel} (${matchedDoctors.length} ${matchedDoctors.length === 1 ? 'result' : 'results'})`)
                  : (cmsData?.featuredDoctorsHeading || (isUrdu ? 'کنسلٹنٹس' : 'Consultants'))}
              </h2>

              {isFilterActive && (
                <button
                  type="button"
                  onClick={clearFilter}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer"
                  title={isUrdu ? 'فلٹر ختم کریں' : 'Clear filter'}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'فلٹر ختم کریں' : 'Clear filter'}</span>
                </button>
              )}
            </div>

            <p className={cn(
              'text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium mt-1 max-w-xl',
              isUrdu && 'font-urdu text-xs mt-1.5'
            )}>
              {isFilterActive
                ? (isUrdu
                    ? `آپ کے منتخب کردہ فلٹر کے مطابق نتائج درج ذیل ہیں`
                    : `Filtered clinical specialists matching your search criteria.`)
                : (cmsData?.featuredDoctorsSubheading || (isUrdu
                    ? 'الخدمت راضی ہسپتال راولپنڈی کے مستند کنسلٹنٹس و ماہر معالجین'
                    : 'Verified clinical specialists and consultant physicians at Alkhidmat Raazi Hospital.'))}
            </p>
          </div>

          <Link
            href={lh('/doctors')}
            className={cn(
              'btn-awwwards-glass inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#0061af] dark:text-sky-300 self-start sm:self-auto transition-colors cursor-pointer',
              isUrdu && 'font-urdu flex-row-reverse'
            )}
          >
            <span>{isUrdu ? 'تمام کنسلٹنٹس دیکھیں' : 'View all consultants →'}</span>
            <Arrow className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Empty State when filter yields 0 matches */}
        {isFilterActive && matchedDoctors.length === 0 ? (
          <div className="py-12 sm:py-16 text-center bg-white dark:bg-[#121216] rounded-2xl border border-[rgba(0,97,175,0.12)] dark:border-zinc-800 p-8 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-zinc-800 flex items-center justify-center mx-auto mb-3">
              <Stethoscope className="w-6 h-6 text-[#0061af] dark:text-sky-400" />
            </div>
            <h3 className={cn('text-base font-bold text-neutral-800 dark:text-white mb-1', isUrdu && 'font-urdu')}>
              {isUrdu ? 'کوئی کنسلٹنٹ نہیں ملا' : 'No Consultants Found'}
            </h3>
            <p className={cn('text-xs text-neutral-500 dark:text-zinc-400 max-w-md mx-auto mb-4', isUrdu && 'font-urdu')}>
              {isUrdu
                ? 'آپ کی تلاش کے مطابق کوئی ڈاکٹر موجود نہیں۔ براہ کرم فلٹر ختم کریں یا مختلف نام/شعبہ درج کریں۔'
                : 'No consultants match your current search. Try clearing the filter or checking another specialty.'}
            </p>
            <button
              type="button"
              onClick={clearFilter}
              className="btn-awwwards-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'فلٹر ختم کریں' : 'Clear filter'}</span>
            </button>
          </div>
        ) : (
          /* Doctor Grid: 8 cards default; up to 8 if filter active (or all if expanded) */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-stretch">
            {displayedDoctors.map((doc, idx) => (
              <div key={doc.id} className="w-full h-full flex flex-col" data-homepage-doctor-card>
                <DoctorCard doctor={doc} isUrdu={isUrdu} priority={idx < 4} />
              </div>
            ))}
          </div>
        )}

        {/* See More Button: Visible only when filter active AND matches > 8 */}
        {isFilterActive && matchedDoctors.length > 8 && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllMatches(!showAllMatches)}
              className={cn(
                'btn-awwwards-glass inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#0061af] dark:text-sky-300 border border-[#0061af]/25 hover:border-[#0061af] shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-98',
                isUrdu && 'font-urdu'
              )}
            >
              <span>
                {showAllMatches
                  ? (isUrdu ? 'کم دیکھیں' : 'Show Less')
                  : (isUrdu
                      ? `مزید دیکھیں (${matchedDoctors.length - 8} مزید)`
                      : `See More (${matchedDoctors.length - 8} more)`)}
              </span>
              <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', showAllMatches && 'rotate-180')} />
            </button>
          </div>
        )}

        {/* Bottom CTA Button: Centered "View all consultants →" */}
        <div className="mt-10 sm:mt-12 flex justify-center">
          <Link
            href={lh('/doctors')}
            className={cn(
              'btn-awwwards-primary inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-sm font-bold text-white shadow-sm hover:shadow-md transition-all active:scale-98 cursor-pointer',
              isUrdu && 'font-urdu flex-row-reverse'
            )}
          >
            <span>{isUrdu ? 'تمام کنسلٹنٹس دیکھیں' : 'View all consultants →'}</span>
            <Arrow className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </section>
  )
}

