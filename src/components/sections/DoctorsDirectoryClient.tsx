'use client'

import { useState, useMemo, useEffect, useCallback, Suspense, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, ChevronDown, Stethoscope, X, RotateCcw, UserCheck, Users, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { hasDoctorPhoto, hasDoctorCardImage, getDoctorNameMatchPosition, matchesDoctorSearch } from '@/lib/data/doctor-card-map'
import {
  matchesSpecialtyFilter,
  sortDoctorsByDistinction,
  getSpecialtyFilterDropdownList
} from '@/lib/data/specialty-filter'
import { DoctorCard } from '@/components/ui/DoctorCard'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'

interface DoctorsDirectoryClientProps {
  locale: string
  initialDoctors?: Doctor[]
}

// Layman synonym mappings for robust healthcare discovery
const CLINICAL_SYNONYMS: Record<string, string[]> = {
  diabetes: ['diabetology', 'sugar', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  sugar: ['diabetology', 'diabetes', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  heart: ['cardiology', 'cardiologist', 'cardiac', 'ccu', 'دل', 'امراض قلب'],
  cardio: ['cardiology', 'cardiologist', 'cardiac', 'ccu', 'دل'],
  skin: ['dermatology', 'dermatologist', 'derma', 'جلد', 'چمڑی'],
  eye: ['ophthalmology', 'ophthalmologist', 'vision', 'cataract', 'نظر', 'آنکھ', 'موتیا'],
  bone: ['orthopedics', 'orthopedic', 'joint', 'fracture', 'spine', 'ہڈی', 'جوڑ'],
  child: ['pediatrics', 'children', 'infant', 'baby', 'nicu', 'بچے', 'اطفال'],
  children: ['pediatrics', 'children', 'infant', 'baby', 'nicu', 'بچے', 'اطفال'],
  baby: ['pediatrics', 'children', 'infant', 'nicu', 'بچے', 'اطفال'],
  women: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  lady: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'خواتین'],
  gynae: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  gynecology: ['obs & gyane', 'obstetrics', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  obstetrics: ['obs & gyane', 'gynecology', 'maternity', 'pregnancy', 'خواتین', 'زچگی', 'حمل'],
  teeth: ['dentistry', 'dental', 'dentist', 'دانت'],
  dental: ['dentistry', 'dentist', 'teeth', 'دانت'],
  dentist: ['dentistry', 'dental', 'teeth', 'دانت'],
  kidney: ['nephrology', 'urology', 'dialysis', 'renal', 'گردہ', 'گردے'],
  renal: ['nephrology', 'urology', 'dialysis', 'kidney', 'گردہ'],
  urine: ['urology', 'urologist', 'پیشاب'],
  stomach: ['gastroenterology', 'gastro', 'liver', 'معدہ', 'جگر'],
  liver: ['gastroenterology', 'hepatology', 'hepatitis', 'جگر'],
  lungs: ['pulmonology', 'chest', 'asthma', 'پھیپھڑے'],
  chest: ['pulmonology', 'lungs', 'cardiology', 'سینہ'],
  cough: ['pulmonology', 'chest', 'asthma', 'کھانسی', 'دمہ'],
  ear: ['ent', 'throat', 'nose', 'کان', 'گلا'],
  ent: ['ear', 'nose', 'throat', 'کان', 'ناک', 'گلا'],
  brain: ['neurology', 'neuro', 'stroke', 'دماغ'],
  neuro: ['neurology', 'brain', 'spine', 'دماغ'],
  spine: ['orthopedics', 'neurosurgery', 'neurology', 'ریڑھ کی ہڈی'],
  mental: ['psychiatry', 'psychology', 'ذہنی'],
  cancer: ['oncology', 'tumor', 'کینسر'],
  physio: ['physiotherapy', 'فزیوتھراپی'],
  nutrition: ['diet', 'dietitian', 'غذائیت'],
  diet: ['nutrition', 'dietitian', 'غذائیت'],
  surgery: ['general surgery', 'laparoscopic', 'surgeon', 'سرجری', 'آپریشن'],
  operation: ['surgery', 'general surgery', 'surgeon', 'آپریشن'],
  rukhsana: ['dr rukhsana afridi', 'rukhsana afridi', 'gynaecology', 'obstetrics', 'رخسانہ'],
}

function SearchParamsSync({
  onParamsChange,
}: {
  onParamsChange: (params: { q: string; specialty: string; sunday?: boolean }) => void
}) {
  const searchParams = useSearchParams()

  useEffect(() => {
    const qParam = searchParams.get('q') || ''
    const specParam = searchParams.get('specialty') || 'all'
    const sunParam = searchParams.get('day') === 'sun' || searchParams.get('sunday') === 'true'
    onParamsChange({ q: qParam, specialty: specParam, sunday: sunParam })
  }, [searchParams, onParamsChange])

  return null
}

export function DoctorsDirectoryClient({ locale, initialDoctors }: DoctorsDirectoryClientProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all')
  const [showSundayOnly, setShowSundayOnly] = useState(false)
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | null>(null)
  const [catalogDepartments, setCatalogDepartments] = useState<Array<{ name?: string; nameUr?: string; nameUrdu?: string; slug?: string }>>([])

  const baseDoctors = useMemo(() => {
    if (liveDoctors && liveDoctors.length > 0) return liveDoctors
    const fallback = initialDoctors && initialDoctors.length > 0 ? initialDoctors : DOCTORS_DATA
    return fallback.filter((d: any) => d.isActive !== false && d.is_active !== false)
  }, [liveDoctors, initialDoctors])

  // Real-time synchronization: seamlessly fetches latest schedules, OT status, and profile updates from CMS
  useEffect(() => {
    let cancelled = false
    const fetchLiveDoctors = async () => {
      try {
        const res = await fetch(`/api/public/doctors?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Accept': 'application/json' },
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data?.success && Array.isArray(data.doctors) && data.doctors.length > 0) {
          const baseList = initialDoctors && initialDoctors.length > 0 ? initialDoctors : DOCTORS_DATA
          const apiBySlug = new Map<string, any>()
          const apiById = new Map<string, any>()
          for (const d of data.doctors) {
            if (d.slug) apiBySlug.set(d.slug.toLowerCase(), d)
            if (d.id) apiById.set(String(d.id), d)
          }

          const deactivatedSet = new Set<string>()
          if (Array.isArray(data.deactivatedSlugs)) {
            data.deactivatedSlugs.forEach((s: string) => {
              const clean = String(s).toLowerCase().trim()
              deactivatedSet.add(clean)
              deactivatedSet.add(clean.replace(/^dr-/, ''))
              deactivatedSet.add(`dr-${clean.replace(/^dr-/, '')}`)
            })
          }

          const deactivatedIdSet = new Set<string>()
          if (Array.isArray(data.deactivatedIds)) {
            data.deactivatedIds.forEach((id: any) => {
              const clean = String(id).trim()
              deactivatedIdSet.add(clean)
              deactivatedIdSet.add(clean.replace(/^doc-/, ''))
              deactivatedIdSet.add(clean.replace(/^doc-dr-/, ''))
            })
          }

          const merged = baseList
            .filter((doc: Doctor) => {
              const slugLower = (doc.slug || '').toLowerCase().trim()
              const cleanSlug = slugLower.replace(/^dr-/, '')
              const idStr = String(doc.id || '').trim()
              const numIdStr = (doc as any).numericId ? String((doc as any).numericId).trim() : ''

              // Exclude if explicitly marked deactivated by slug or ID
              if (deactivatedSet.has(slugLower) || deactivatedSet.has(cleanSlug) || deactivatedSet.has(`dr-${cleanSlug}`)) return false
              if (deactivatedIdSet.has(idStr) || (numIdStr && deactivatedIdSet.has(numIdStr))) return false

              const apiDoc = (slugLower ? apiBySlug.get(slugLower) : null) ||
                             (cleanSlug ? apiBySlug.get(cleanSlug) : null) ||
                             (cleanSlug ? apiBySlug.get(`dr-${cleanSlug}`) : null) ||
                             (idStr ? apiById.get(idStr) : null) ||
                             (numIdStr ? apiById.get(numIdStr) : null)

              // Exclude if apiDoc explicitly says isActive === false
              if (apiDoc && apiDoc.isActive === false) return false

              // If API returned a comprehensive doctor roster (> 20 doctors) and this doctor is omitted, exclude
              if (data.doctors.length > 20 && !apiDoc) return false

              return true
            })
            .map((doc: Doctor) => {
              const slugLower = (doc.slug || '').toLowerCase().trim()
              const cleanSlug = slugLower.replace(/^dr-/, '')
              const idStr = String(doc.id || '').trim()
              const numIdStr = (doc as any).numericId ? String((doc as any).numericId).trim() : ''
              const apiDoc = (slugLower ? apiBySlug.get(slugLower) : null) ||
                             (cleanSlug ? apiBySlug.get(cleanSlug) : null) ||
                             (cleanSlug ? apiBySlug.get(`dr-${cleanSlug}`) : null) ||
                             (idStr ? apiById.get(idStr) : null) ||
                             (numIdStr ? apiById.get(numIdStr) : null)
              if (!apiDoc) return doc
              return mergeLiveApiDoctor(doc, apiDoc)
            })

          // Track all slugs and IDs currently in merged
          const processedSlugs = new Set<string>()
          const processedIds = new Set<string>()
          for (const d of merged) {
            if (d.slug) {
              const sl = d.slug.toLowerCase().trim()
              processedSlugs.add(sl)
              processedSlugs.add(sl.replace(/^dr-/, ''))
            }
            if (d.id) processedIds.add(String(d.id).trim())
            if ((d as any).numericId) processedIds.add(String((d as any).numericId).trim())
          }

          // Append any newly added active doctors from data.doctors (e.g. newly created consultants)
          const newDoctorsToAppend: Doctor[] = []
          for (const apiDoc of data.doctors) {
            const apiSlug = (apiDoc.slug || '').toLowerCase().trim()
            const apiCleanSlug = apiSlug.replace(/^dr-/, '')
            const apiIdStr = String(apiDoc.id || '').trim()
            const apiNumIdStr = apiDoc.numericId ? String(apiDoc.numericId).trim() : ''

            // Skip if already in merged
            if (processedSlugs.has(apiSlug) || processedSlugs.has(apiCleanSlug) || processedIds.has(apiIdStr) || (apiNumIdStr && processedIds.has(apiNumIdStr))) {
              continue
            }

            // Skip if deactivated
            if (deactivatedSet.has(apiSlug) || deactivatedSet.has(apiCleanSlug) || deactivatedSet.has(`dr-${apiCleanSlug}`)) continue
            if (deactivatedIdSet.has(apiIdStr) || (apiNumIdStr && deactivatedIdSet.has(apiNumIdStr))) continue
            if (apiDoc.isActive === false) continue

            newDoctorsToAppend.push(mergeLiveApiDoctor(undefined, apiDoc))
          }

          setLiveDoctors([...merged, ...newDoctorsToAppend])
          if (Array.isArray(data.departments)) {
            setCatalogDepartments(data.departments)
          }
        }
      } catch {
        // Retain initialDoctors during offline or network interruptions
      }
    }
    // Immediate synchronization so initial render matches live database
    const timer = setTimeout(fetchLiveDoctors, 50)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [initialDoctors])

  const handleParamsChange = useCallback((params: { q: string; specialty: string; sunday?: boolean }) => {
    setQuery(params.q)
    setSelectedSpecialty(params.specialty)
    if (params.sunday !== undefined) {
      setShowSundayOnly(Boolean(params.sunday))
    }
  }, [])

  // Update browser URL query params dynamically without scroll jump
  const updateUrl = useCallback((newQuery: string, newSpec: string, isSunday = showSundayOnly) => {
    const params = new URLSearchParams()
    if (newQuery.trim()) params.set('q', newQuery.trim())
    if (newSpec && newSpec !== 'all') params.set('specialty', newSpec)
    if (isSunday) params.set('day', 'sun')
    const qs = params.toString()
    const target = isUrdu ? '/ur/doctors' : '/doctors'
    const newUrl = qs ? `${target}?${qs}` : target
    window.history.replaceState(null, '', newUrl)
  }, [isUrdu, showSundayOnly])

  // Canonical Parent Department Specialties + live dynamically created catalog departments
  const filterOptions = useMemo(() => {
    return getSpecialtyFilterDropdownList(locale, baseDoctors, catalogDepartments)
  }, [locale, baseDoctors, catalogDepartments])

  // Precision matching: multi-token AND matching across name, specialty, department, block, qualifications
  const filteredDoctors = useMemo(() => {
    const raw = query.trim().toLowerCase()

    return baseDoctors.filter((doc) => {
      // 1. QUERY MATCH (Strict name matching for prefix letters, clinical keywords for symptoms)
      const matchQuery = matchesDoctorSearch(doc, raw)

      // 2. SPECIALTY MATCH (Canonical parent departments, zero leakage)
      const matchSpecialty = matchesSpecialtyFilter(doc, selectedSpecialty)

      // 3. SUNDAY FILTER — only show doctors with active OPD timings configured for Sunday
      const matchSunday = !showSundayOnly || (() => {
        const schedule = (doc as any).opdSchedule
        if (Array.isArray(schedule)) {
          return schedule.some((s: any) => {
            const hasSun = Array.isArray(s.days) && s.days.some((d: any) =>
              String(d).toLowerCase().trim().startsWith('sun')
            )
            if (!hasSun) return false
            const note = (s.scheduleNote || '').toLowerCase()
            const start = (s.startTime || '').toLowerCase()
            return (
              !note.includes('on_leave') &&
              !note.includes('revised_of') &&
              !note.includes('revised_off') &&
              !note.includes('not_confirmed') &&
              !note.includes('off') &&
              !start.includes('on leave') &&
              !start.includes('off today') &&
              !start.includes('revised') &&
              Boolean(s.startTime?.trim() && s.endTime?.trim())
            )
          })
        }
        // Fallback for unmigrated profiles: check text days field
        const daysText = (doc.days || doc.displayDays || doc.displayDaysEn || '').toLowerCase()
        if (!daysText) return false
        if (daysText.includes('except sun') || daysText.includes('expt sun') || daysText.includes('ex. sun') || daysText.includes('excluding sun')) {
          return false
        }
        return daysText.includes('sun') || daysText === 'daily' || daysText.includes('all days')
      })()

      return matchQuery && matchSpecialty && matchSunday
    })
  }, [baseDoctors, query, selectedSpecialty, showSundayOnly])

  // Unified sorted results when any search/filter is active so partial-name matches (with or without photos) appear together right at the top
  const unifiedFilteredDoctors = useMemo(() => {
    return sortDoctorsByDistinction(filteredDoctors, query)
  }, [filteredDoctors, query])

  // Partition into Sections 1 & 2 for default browsing view:
  // Section 1: Consultants (Doctors with verified photographs and profile cards)
  // Section 2: Other Consultants (Consultants without photographs/cards, or additional consultants)
  // Both sections strictly sorted by Distinction Count (HOD, Professor, Specialist, MS) descending.
  const section1Doctors = useMemo(() => {
    const docs = filteredDoctors.filter((d) => !d.isAdditionalConsultant && (hasDoctorPhoto(d) || hasDoctorCardImage(d)))
    return sortDoctorsByDistinction(docs, query)
  }, [filteredDoctors, query])

  const section2Doctors = useMemo(() => {
    const docs = filteredDoctors.filter((d) => (!hasDoctorPhoto(d) && !hasDoctorCardImage(d)) || Boolean(d.isAdditionalConsultant))
    return sortDoctorsByDistinction(docs, query)
  }, [filteredDoctors, query])

  const activeSpecialtyLabel = useMemo(() => {
    if (!selectedSpecialty || selectedSpecialty === 'all') return ''
    const opt = filterOptions.find((o) => o.id === selectedSpecialty || o.label === selectedSpecialty)
    return opt ? opt.label : selectedSpecialty
  }, [selectedSpecialty, filterOptions])

  const handleQueryChange = (val: string) => {
    setQuery(val)
    updateUrl(val, selectedSpecialty, showSundayOnly)
  }

  const handleSpecialtyChange = (val: string) => {
    setSelectedSpecialty(val)
    updateUrl(query, val, showSundayOnly)
  }

  const handleToggleSunday = () => {
    const next = !showSundayOnly
    setShowSundayOnly(next)
    updateUrl(query, selectedSpecialty, next)
  }

  const handleResetFilters = () => {
    setQuery('')
    setSelectedSpecialty('all')
    setShowSundayOnly(false)
    updateUrl('', 'all', false)
  }

  const hasActiveFilters = Boolean(
    query.trim() ||
    (selectedSpecialty && selectedSpecialty !== 'all') ||
    showSundayOnly
  )

  const totalResults = section1Doctors.length + section2Doctors.length

  return (
    <div className="bg-[#f0f7ff] dark:bg-[#0B101D] text-neutral-900 dark:text-zinc-100 min-h-screen pt-6 pb-16 sm:pt-8 sm:pb-20 transition-colors">
      <Suspense fallback={null}>
        <SearchParamsSync onParamsChange={handleParamsChange} />
      </Suspense>
      <div className="container-site max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── HEADING & INTRO (COUNTS REMOVED PER CLIENT MANDATE) ── */}
        <div className={cn('mb-6 sm:mb-8', isRTL ? 'text-right' : 'text-left')}>
          <h1 className={cn(
            'text-3xl sm:text-4xl font-extrabold text-[#0E1626] dark:text-white tracking-tight',
            isUrdu ? 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]' : 'font-heading'
          )}>
            {isUrdu ? 'ہمارے کنسلٹنٹس' : 'Our Consultants'}
          </h1>
          <p className={cn('text-xs sm:text-sm text-neutral-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu')}>
            {isUrdu
              ? 'مستند و تجربہ کار کنسلٹنٹس اور ماہر معالجین'
              : 'Verified PM&DC consultants across clinical specialties'}
          </p>
        </div>

        {/* ── TWO-COLUMN SEARCH & FILTER CONTROLS (PATCH T.4: 60/40 SPLIT) ── */}
        <div className="bg-white dark:bg-[#121216] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 p-4 sm:p-5 mb-8 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
            
            {/* Input 1: Search Doctor by Name (approx 60%: 7 cols on md+) */}
            <div className="md:col-span-7">
              <label
                htmlFor="dir-search-name"
                className={cn('block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1.5', isUrdu && 'font-urdu')}
              >
                {isUrdu ? 'ڈاکٹر کا نام یا شعبہ تلاش کریں' : 'Search Doctor by Name or Symptom'}
              </label>
              <div className="relative flex items-center">
                <div className={cn("absolute inset-y-0 flex items-center pointer-events-none z-10 text-neutral-400 dark:text-zinc-500", isUrdu ? "right-3.5" : "left-3.5")}>
                  <Search className="w-4 h-4" />
                </div>
                <input
                  ref={searchInputRef}
                  id="dir-search-name"
                  type="text"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder={isUrdu ? 'مثال: عثمان ظفر، شوگر، دل کا ڈاکٹر، رخسانہ…' : 'e.g. Usman Zafar, Cardiology, Diabetes, Rukhsana...'}
                  style={isUrdu ? { paddingRight: '2.75rem', paddingLeft: '2.25rem' } : { paddingLeft: '2.75rem', paddingRight: '2.25rem' }}
                  className={cn(
                    'w-full h-11 sm:h-10 rounded-xl bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-300 dark:border-zinc-700 text-neutral-900 dark:text-white text-xs sm:text-sm outline-none focus:border-[#0061af] focus:ring-2 focus:ring-[#0061af]/20 transition-all',
                    isUrdu && 'font-urdu text-right'
                  )}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      handleQueryChange('')
                      searchInputRef.current?.focus()
                    }}
                    aria-label="Clear name search"
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white p-1 text-xs cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Input 2: By Specialty (approx 40%: 5 cols on md+) */}
            <div className="md:col-span-5">
              <label
                htmlFor="dir-search-specialty"
                className={cn('block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1.5', isUrdu && 'font-urdu')}
              >
                {isUrdu ? 'طبی شعبہ منتخب کریں' : 'Filter by Specialty'}
              </label>
              <div className="relative">
                <select
                  id="dir-search-specialty"
                  value={selectedSpecialty}
                  onChange={(e) => handleSpecialtyChange(e.target.value)}
                  className={cn(
                    'w-full h-11 sm:h-10 px-3.5 pe-9 rounded-xl bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-300 dark:border-zinc-700 text-neutral-900 dark:text-white text-xs sm:text-sm outline-none focus:border-[#0061af] focus:ring-2 focus:ring-[#0061af]/20 transition-all cursor-pointer appearance-none',
                    isUrdu && 'font-urdu'
                  )}
                >
                  <option value="all">
                    {isUrdu ? 'تمام شعبہ جات (All Specialties)' : 'All Specialties'}
                  </option>
                  {filterOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-neutral-400 absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* Sunday Filter Toggle */}
          <div className="mt-3 pt-3 border-t border-neutral-200/80 dark:border-zinc-800 flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleToggleSunday}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border',
                showSundayOnly
                  ? 'bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-900/30 ring-2 ring-amber-400/40'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/60 hover:bg-amber-100 dark:hover:bg-amber-900/60'
              )}
              title="Show only consultants with Sunday OPD timing configured in Schedule Manager"
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'اتوار OPD' : 'Sunday OPD Only'}</span>
              {showSundayOnly && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                  {totalResults}
                </span>
              )}
            </button>
            {showSundayOnly && (
              <span className={cn('text-[11px] text-amber-700 dark:text-amber-400 font-medium', isUrdu && 'font-urdu')}>
                {isUrdu
                  ? 'صرف وہ ڈاکٹر دکھائے جا رہے ہیں جن کا اتوار کا وقت مقرر ہے'
                  : 'Showing only consultants with Sunday OPD timings configured'}
              </span>
            )}
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="mt-4 pt-3 border-t border-neutral-200/80 dark:border-zinc-800 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-zinc-400 me-1">
                {isUrdu ? 'فعال فلٹرز:' : 'Active Filters:'}
              </span>

              {query && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-blue-50 dark:bg-sky-950/60 text-[#0061af] dark:text-sky-300 border border-blue-200 dark:border-sky-800/60">
                  <span>{isUrdu ? 'تلاش:' : 'Query:'} &ldquo;{query}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => handleQueryChange('')}
                    aria-label="Remove query filter"
                    className="hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedSpecialty && selectedSpecialty !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-blue-50 dark:bg-sky-950/60 text-[#0061af] dark:text-sky-300 border border-blue-200 dark:border-sky-800/60">
                  <span>{activeSpecialtyLabel}</span>
                  <button
                    type="button"
                    onClick={() => handleSpecialtyChange('all')}
                    aria-label="Remove specialty filter"
                    className="hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {showSundayOnly && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60">
                  <Sun className="w-3 h-3" />
                  <span>{isUrdu ? 'اتوار OPD' : 'Sunday OPD'}</span>
                  <button
                    type="button"
                    onClick={handleToggleSunday}
                    aria-label="Remove Sunday filter"
                    className="hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-neutral-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 bg-neutral-100 dark:bg-zinc-800 transition-colors cursor-pointer ms-auto"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isUrdu ? 'تمام فلٹرز ختم کریں' : 'Reset All'}</span>
              </button>
            </div>
          )}
        </div>

        {/* ── DIRECTORY CONTENT: UNIFIED GRID WHEN FILTERING/SEARCHING; SECTION 1 THEN SECTION 2 WHEN BROWSING ── */}
        {totalResults > 0 ? (
          hasActiveFilters ? (
            <section aria-label={isUrdu ? 'تلاش کے نتائج' : 'Matching Consultants'}>
              <div className={cn(
                'flex items-center justify-between pb-4 mb-6 border-b border-[#E4E8EE] dark:border-zinc-800',
                isRTL && 'flex-row-reverse text-right'
              )}>
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-[#0061af] dark:text-sky-400 shrink-0" />
                  <h2 className={cn(
                    'text-xl sm:text-2xl font-bold text-[#0E1626] dark:text-white',
                    isUrdu ? 'font-urdu-heading' : 'font-heading'
                  )}>
                    {isUrdu ? `ملتے جلتے کنسلٹنٹس (${unifiedFilteredDoctors.length})` : `Consultants (${unifiedFilteredDoctors.length})`}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
                {unifiedFilteredDoctors.map((doc, idx) => (
                  <DoctorCard
                    key={doc.id || doc.slug}
                    doctor={doc}
                    isUrdu={isUrdu}
                    priority={idx < 4}
                  />
                ))}
              </div>
            </section>
          ) : (
            <div className="space-y-12 sm:space-y-16">
              
              {/* ═══════════════════════════════════════════════════════
                  SECTION 1 — CONSULTANTS (With Photos, Alphabetical)
                 ═══════════════════════════════════════════════════════ */}
              {section1Doctors.length > 0 && (
                <section aria-label={isUrdu ? 'کنسلٹنٹس' : 'Consultants'}>
                  <div className={cn(
                    'flex items-center justify-between pb-4 mb-6 border-b border-[#E4E8EE] dark:border-zinc-800',
                    isRTL && 'flex-row-reverse text-right'
                  )}>
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="w-5 h-5 text-[#0061af] dark:text-sky-400 shrink-0" />
                      <div>
                        <h2 className={cn(
                          'text-xl sm:text-2xl font-bold text-[#0E1626] dark:text-white',
                          isUrdu ? 'font-urdu-heading' : 'font-heading'
                        )}>
                          {isUrdu ? 'کنسلٹنٹس' : 'Consultants'}
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
                    {section1Doctors.map((doc, idx) => (
                      <DoctorCard
                        key={doc.id || doc.slug}
                        doctor={doc}
                        isUrdu={isUrdu}
                        priority={idx < 4}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* ═══════════════════════════════════════════════════════
                  SECTION 2 — OTHER CONSULTANTS (Alphabetical)
                 ═══════════════════════════════════════════════════════ */}
              {section2Doctors.length > 0 && (
                <section aria-label={isUrdu ? 'دیگر معالجین' : 'Other Consultants'}>
                  <div className={cn(
                    'flex items-center justify-between pb-4 mb-6 border-b border-[#E4E8EE] dark:border-zinc-800',
                    isRTL && 'flex-row-reverse text-right'
                  )}>
                    <div className="flex items-center gap-2.5">
                      <Users className="w-5 h-5 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
                      <div>
                        <h2 className={cn(
                          'text-xl sm:text-2xl font-bold text-[#0E1626] dark:text-white',
                          isUrdu ? 'font-urdu-heading' : 'font-heading'
                        )}>
                          {isUrdu ? 'دیگر معالجین' : 'Other Consultants'}
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
                    {section2Doctors.map((doc) => (
                      <DoctorCard
                        key={doc.id || doc.slug}
                        doctor={doc}
                        isUrdu={isUrdu}
                      />
                    ))}
                  </div>
                </section>
              )}

            </div>
          )
        ) : (
          <div className="text-center py-16 px-4 bg-white dark:bg-[#121216] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 max-w-xl mx-auto shadow-xs">
            <Stethoscope className="w-12 h-12 text-neutral-400 dark:text-zinc-500 mx-auto mb-3" />
            <h3 className={cn('text-lg font-bold text-neutral-800 dark:text-white', isUrdu && 'font-urdu-heading')}>
              {isUrdu ? 'کوئی ڈاکٹر اس فلٹر کے مطابق موجود نہیں۔' : 'No doctors match this filter.'}
            </h3>
            <p className={cn('text-xs sm:text-sm text-neutral-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu')}>
              {isUrdu
                ? 'براہ کرم تلاش کا لفظ تبدیل کریں یا تمام شعبہ جات کا انتخاب کریں۔'
                : 'Try adjusting your search query, selecting All Specialties, or checking a different day.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn-awwwards-primary mt-4 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-2 shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'فلٹرز ختم کریں' : 'Reset Filters'}</span>
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
