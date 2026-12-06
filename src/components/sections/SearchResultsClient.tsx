'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Search, Stethoscope, Layers, Building2, BookOpen,
  ArrowRight, Clock, MapPin, ChevronRight, HelpCircle, LayoutGrid,
  Sparkles, PhoneCall
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { SERVICES_DATA, type ClinicalService } from '@/lib/data/services'
import { DEPARTMENTS_DATA, type Department } from '@/lib/data/departments'
import { CAMPUS_BLOCKS } from '@/lib/data/locations'
import { PATIENT_GUIDE_STEPS } from '@/lib/data/patient-guide'
import { MainSearchInput } from '@/components/ui/MainSearchInput'
import { mergeLiveApiDoctorsResponse } from '@/lib/business-logic/live-doctor-merge'
import { searchCatalog } from '@/lib/business-logic/search-engine'
import { matchesDoctorSearch, stripDoctorHonorifics } from '@/lib/data/doctor-card-map'
import { sortDoctorsByDistinction } from '@/lib/data/specialty-filter'

const SYNONYM_MAP: Record<string, string[]> = {
  heart: ['cardiology', 'cardiologist', 'heart doctor', 'cardiac', 'ecg', 'ccu', 'دل', 'کارڈیالوجی', 'امراض قلب'],
  blood: ['laboratory', 'pathology', 'blood test', 'lab', 'cbc', 'خون', 'لیب', 'لیبارٹری'],
  eye: ['ophthalmology', 'eye doctor', 'cataract', 'vision', 'نظر', 'آنکھ', 'موتیا'],
  bone: ['orthopedics', 'fracture', 'joint', 'bone doctor', 'spine', 'ہڈی', 'جوڑ'],
  child: ['pediatrics', 'children', 'baby', 'infant', 'nicu', 'بچے', 'اطفال'],
  women: ['obs & gyane', 'gynecology', 'obstetrics', 'maternity', 'pregnancy', 'عورت', 'خواتین', 'زچگی', 'حمل'],
  cough: ['pulmonology', 'chest', 'asthma', 'lungs', 'کھانسی', 'دمہ', 'سینہ'],
  stroke: ['neurology', 'brain', 'headache', 'neuro', 'فالج', 'دماغ', 'اعصاب'],
  diabetes: ['diabetology', 'sugar', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  sugar: ['diabetology', 'diabetes', 'diabetic', 'endocrinology', 'شوگر', 'ذیابیطس'],
  skin: ['dermatology', 'dermatologist', 'derma', 'جلد', 'چمڑی'],
  teeth: ['dentistry', 'dental', 'dentist', 'دانت'],
  dentist: ['dentistry', 'dental', 'teeth', 'دانت'],
  kidney: ['nephrology', 'urology', 'dialysis', 'renal', 'گردہ', 'گردے'],
  stomach: ['gastroenterology', 'gastro', 'liver', 'معدہ', 'جگر'],
  ear: ['ent', 'throat', 'nose', 'کان', 'گلا'],
  ent: ['ear', 'nose', 'throat', 'کان', 'ناک', 'گلا'],
  surgery: ['general surgery', 'laparoscopic', 'surgeon', 'سرجری', 'آپریشن'],
  location: ['locations', 'map', 'maps', 'campus', 'address', 'directions', 'where', 'blocks', 'find', 'building', 'r1', 'r2', 'r3', 'مقام', 'مقامات', 'نقشہ', 'کیمپس', 'راستہ', 'پتہ'],
  doctor: ['doctors', 'consultant', 'consultants', 'specialist', 'physician', 'surgeon', 'ڈاکٹر', 'معالج'],
  portal: ['lab report', 'reports', 'test results', 'download', 'پورٹل', 'رپورٹ'],
  donate: ['donation', 'zakat', 'sadaqah', 'welfare', 'bank', 'meezan', 'زکوٰۃ', 'صدقہ', 'عطیہ'],
  emergency: ['trauma', 'ambulance', 'accident', 'urgent', 'hotline', 'ایمرجنسی'],
  contact: ['phone', 'helpline', 'uan', 'whatsapp', 'call', 'number', 'رابطہ', 'فون'],
  appointment: ['booking', 'opd', 'timings', 'hours', 'schedule', 'اپوائنٹمنٹ'],
}

interface SearchResultsClientProps {
  locale: string
  initialDoctors: Doctor[]
  initialDepartments: Department[]
  initialServices: ClinicalService[]
  initialQuery?: string
}

export function SearchResultsClient({
  locale,
  initialDoctors,
  initialDepartments,
  initialServices,
  initialQuery = '',
}: SearchResultsClientProps) {
  const searchParams = useSearchParams()
  const q = (searchParams.get('q') ?? initialQuery ?? '').trim()

  const baseDoctors = initialDoctors.length > 0 ? initialDoctors : DOCTORS_DATA
  const activeServices = initialServices.length > 0 ? initialServices : SERVICES_DATA
  const activeDepartments = initialDepartments.length > 0 ? initialDepartments : DEPARTMENTS_DATA

  const [liveDoctors, setLiveDoctors] = useState<Doctor[]>(baseDoctors)

  useEffect(() => {
    let cancelled = false
    fetch('/api/public/doctors', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return
        setLiveDoctors(mergeLiveApiDoctorsResponse(baseDoctors, data))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [baseDoctors])

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const cleanQuery = q.toLowerCase()
  const normalizedCleanQuery = stripDoctorHonorifics(cleanQuery).toLowerCase()

  const searchTokens = cleanQuery
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase().replace(/^[^\w\u0600-\u06FF]+|[^\w\u0600-\u06FF]+$/g, ''))
    .filter((t) => t.length > 1 && !['dr', 'dr.', 'prof', 'prof.', 'doctor', 'mr', 'ms', 'the', 'and', 'in', 'at', 'ka', 'ke', 'ki'].includes(t))

  const expandedQueries = useMemo(() => {
    if (!cleanQuery) return [] as string[]
    const list = [cleanQuery]
    if (normalizedCleanQuery && normalizedCleanQuery !== cleanQuery) {
      list.push(normalizedCleanQuery)
    }
    for (const [key, synonyms] of Object.entries(SYNONYM_MAP)) {
      if (synonyms.some((s) => cleanQuery.includes(s) || s.includes(cleanQuery))) {
        list.push(key)
        synonyms.forEach((syn) => list.push(syn))
      }
    }
    return list
  }, [cleanQuery, normalizedCleanQuery])

  const matchesTerm = (text?: string | null) => {
    if (!text || !cleanQuery) return false
    const lower = text.toLowerCase()
    return expandedQueries.some((term) => lower.includes(term) || text.includes(term))
  }

  const matchesTokensAll = (text?: string | null) => {
    if (!text || searchTokens.length === 0) return false
    const lower = text.toLowerCase()
    return searchTokens.every((tok) => lower.includes(tok) || text.includes(tok))
  }

  const activeDoctorList = useMemo(
    () => liveDoctors.filter((d) => d.isActive !== false),
    [liveDoctors]
  )

  const matchedDoctors = useMemo(() => {
    if (!cleanQuery) return [] as Doctor[]
    const matched = activeDoctorList.filter((d) => matchesDoctorSearch(d, cleanQuery))
    return sortDoctorsByDistinction(matched, cleanQuery)
  }, [cleanQuery, activeDoctorList])

  const matchedServices = useMemo(() => {
    if (!cleanQuery) return [] as ClinicalService[]
    return activeServices.filter((s) => {
      const serviceAllText = `${s.nameEn} ${s.nameUr} ${s.categoryEn} ${s.categoryUr} ${s.plainDescriptionEn || ''} ${s.plainDescriptionUr || ''}`.toLowerCase()
      return (
        matchesTerm(s.nameEn) ||
        s.nameUr.includes(cleanQuery) ||
        matchesTerm(s.categoryEn) ||
        matchesTerm(s.plainDescriptionEn) ||
        s.plainDescriptionUr.includes(cleanQuery) ||
        matchesTokensAll(serviceAllText)
      )
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanQuery, activeServices, expandedQueries])

  const matchedDepartments = useMemo(() => {
    if (!cleanQuery) return [] as Department[]
    return activeDepartments.filter((dept) => {
      const deptAllText = `${dept.nameEn} ${dept.nameUr} ${dept.subEn || ''} ${dept.subUr || ''} ${(dept.clinicalServicesEn || []).join(' ')}`.toLowerCase()
      return (
        matchesTerm(dept.nameEn) ||
        dept.nameUr.includes(cleanQuery) ||
        matchesTerm(dept.subEn) ||
        dept.clinicalServicesEn.some((cs) => matchesTerm(cs)) ||
        matchesTokensAll(deptAllText)
      )
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanQuery, activeDepartments, expandedQueries])

  const matchedPages = useMemo(() => {
    if (!cleanQuery) return []
    return searchCatalog(cleanQuery, {
      limit: 12,
      locale: isUrdu ? 'ur' : 'en',
      doctors: activeDoctorList,
    }).filter((item) => item.type === 'page' || item.id === 'page-locations')
  }, [cleanQuery, isUrdu, activeDoctorList])

  const isLocationQuery =
    Boolean(cleanQuery) && (
      matchesTerm('location') ||
      matchesTerm('locations') ||
      matchesTerm('map') ||
      matchesTerm('maps') ||
      matchesTerm('campus') ||
      matchesTerm('block') ||
      matchesTerm('blocks') ||
      cleanQuery.startsWith('r-') ||
      cleanQuery.includes('مقام') ||
      cleanQuery.includes('نقشہ') ||
      cleanQuery.includes('بلاک')
    )

  const matchedLocations = useMemo(() => {
    const rows: {
      facilityNameEn: string
      facilityNameUr: string
      unitNameEn: string
      unitNameUr: string
      floorEn: string
      floorUr: string
      code: string
      href: string
    }[] = []
    if (!cleanQuery) return rows
    if (isLocationQuery) {
      rows.push({
        facilityNameEn: 'Alkhidmat Raazi Hospital',
        facilityNameUr: 'الخدمت راضی ہسپتال',
        unitNameEn: 'Campus & Locations Directory (All 10 Blocks R-1 to R-10)',
        unitNameUr: 'کیمپس اور تمام ۱۰ بلاکس (R-1 تا R-10)',
        floorEn: 'Central Campus Directory',
        floorUr: 'مرکزی کیمپس ڈائریکٹری',
        code: 'CAMPUS',
        href: '/locations',
      })
    }
    for (const b of CAMPUS_BLOCKS) {
      if (
        isLocationQuery ||
        matchesTerm(b.nameEn) ||
        b.nameUr.includes(cleanQuery) ||
        matchesTerm(b.code) ||
        matchesTerm(b.descEn) ||
        b.descUr.includes(cleanQuery) ||
        matchesTerm(b.categoryEn) ||
        b.categoryUr.includes(cleanQuery) ||
        matchesTerm(b.addressEn)
      ) {
        rows.push({
          facilityNameEn: 'Alkhidmat Raazi Hospital',
          facilityNameUr: 'الخدمت راضی ہسپتال',
          unitNameEn: b.nameEn,
          unitNameUr: b.nameUr,
          floorEn: b.categoryEn,
          floorUr: b.categoryUr,
          code: b.code,
          href: `/locations#${b.code.toLowerCase()}`,
        })
      }
    }
    return rows
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanQuery, isLocationQuery, expandedQueries])

  const matchedGuide = useMemo(() => {
    if (!cleanQuery) return []
    return PATIENT_GUIDE_STEPS.filter(
      (step) =>
        matchesTerm(step.titleEn) ||
        step.titleUr.includes(cleanQuery) ||
        matchesTerm(step.subtitleEn) ||
        step.pointsEn.some((p) => matchesTerm(p)) ||
        step.pointsUr.some((p) => p.includes(cleanQuery))
    )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanQuery, expandedQueries])

  const totalResults =
    matchedPages.length +
    matchedDoctors.length +
    matchedServices.length +
    matchedDepartments.length +
    matchedLocations.length +
    matchedGuide.length

  return (
    <div className="bg-paper min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-line">
      <div className="container-site">
        <div className="max-w-3xl mb-5 sm:mb-6">
          <span className={cn('text-xs font-bold uppercase tracking-wider text-brand-blue-900 block mb-1', isUrdu && 'font-urdu')}>
            {isUrdu ? 'راضی پلیٹ فارم تلاش' : 'Structured Hospital Search'}
          </span>
          <h1 className={cn('text-2xl sm:text-4xl font-bold text-ink tracking-tight mb-4', isUrdu && 'font-urdu text-2xl sm:text-3xl leading-[2.1] text-right')}>
            {isUrdu ? 'ڈاکٹرز، خدمات اور ہسپتال کے مقامات تلاش کریں' : 'Search Doctors, Services & Locations'}
          </h1>

          <MainSearchInput
            initialQuery={q}
            locale={locale}
            doctors={activeDoctorList}
            placeholder={isUrdu ? 'ڈاکٹر، سروس، شعبہ یا مقام تلاش کریں…' : 'Search doctors, services, departments or locations…'}
          />
        </div>

        {!cleanQuery && (
          <div className="space-y-8">
            <div className="bg-white rounded-3xl border border-line p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-[#0B4F9E]" />
                <span className={cn('text-xs font-bold uppercase tracking-wider text-[#0B4F9E]', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'فوری تلاش اور مقبول شعبہ جات' : 'Popular Searches & Quick Filters'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { en: 'Cardiologist', ur: 'دل کا ڈاکٹر / امراض قلب', q: 'cardiology' },
                  { en: 'Gynecologist', ur: 'زچگی و امراض نسواں', q: 'gynecology' },
                  { en: 'Pediatrician', ur: 'ماہر اطفال / بچے', q: 'pediatrics' },
                  { en: 'General Surgeon', ur: 'جنرل سرجن / آپریشن', q: 'general surgery' },
                  { en: 'Eye Specialist', ur: 'امراض چشم / نظر', q: 'ophthalmology' },
                  { en: 'Orthopedic Surgeon', ur: 'ہڈی و جوڑ کے امراض', q: 'orthopedics' },
                  { en: 'Diagnostic Lab', ur: 'لیبارٹری و بلڈ ٹیسٹ', q: 'blood' },
                  { en: 'Ultrasound & X-Ray', ur: 'الٹراساؤنڈ اور ایکسرے', q: 'radiology' },
                  { en: '24/7 Emergency', ur: 'ایمرجنسی و ٹراما سینٹر', q: 'emergency' },
                  { en: 'Dialysis Center', ur: 'گردوں کا ڈائیلاسز', q: 'dialysis' },
                  { en: 'Dental Clinic', ur: 'دانتوں کے امراض', q: 'dentistry' },
                  { en: 'Physiotherapy', ur: 'فزیوتھراپی و بحالی', q: 'physiotherapy' },
                ].map((chip) => (
                  <Link
                    key={chip.q}
                    href={localizedHref(`/search?q=${encodeURIComponent(chip.q)}`)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-[#0B4F9E] text-slate-700 hover:text-white border border-slate-200 hover:border-[#0B4F9E] transition-all group',
                      isUrdu && 'font-urdu'
                    )}
                  >
                    <Search className="w-3 h-3 text-slate-400 group-hover:text-white shrink-0" />
                    <span>{isUrdu ? chip.ur : chip.en}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  titleEn: 'Find a Consultant',
                  titleUr: 'مستند ڈاکٹرز تلاش کریں',
                  href: '/doctors',
                  icon: <Stethoscope className="h-5 w-5 text-[#0B4F9E]" />,
                  descEn: `${activeDoctorList.length} verified specialists across all clinical disciplines`,
                  descUr: `${activeDoctorList.length} مستند کنسلٹنٹس اور کلینیکل ماہرین`,
                  count: `${activeDoctorList.length} Doctors`,
                },
                {
                  titleEn: 'Clinical Services',
                  titleUr: 'طبی خدمات و شعبہ جات',
                  href: '/services',
                  icon: <Layers className="h-5 w-5 text-[#0B4F9E]" />,
                  descEn: 'Emergency, Lab, X-Ray, Dialysis, Pharmacy & ICU',
                  descUr: 'ایمرجنسی، لیب، ایکسرے، ڈائیلاسز اور فارمیسی',
                  count: `${activeServices.length} Services`,
                },
                {
                  titleEn: 'Campus & Locations',
                  titleUr: 'ہسپتال کے تمام بلاکس',
                  href: '/locations',
                  icon: <Building2 className="h-5 w-5 text-[#0B4F9E]" />,
                  descEn: 'Interactive wayfinding across Blocks R-1 to R-10',
                  descUr: 'کیمپس ڈائریکٹری اور بلاک گائیڈ',
                  count: '10 Blocks',
                },
                {
                  titleEn: 'Plan Your Visit',
                  titleUr: 'آمد اور داخلہ گائیڈ',
                  href: '/patient-guide',
                  icon: <BookOpen className="h-5 w-5 text-[#0B4F9E]" />,
                  descEn: 'Step-by-step token, registration and admission guide',
                  descUr: 'ٹوکن، فیس اور داخلہ کی مرحلہ وار تفصیل',
                  count: '5 Steps',
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={localizedHref(item.href)}
                  className="p-5 rounded-2xl bg-white hover:bg-slate-50/80 border border-line hover:border-[#0B4F9E]/40 hover:shadow-xs transition-all block group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                      {item.icon}
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      {item.count}
                    </span>
                  </div>
                  <h3 className={cn('font-bold text-sm text-ink group-hover:text-[#0B4F9E]', isUrdu && 'font-urdu text-sm')}>
                    {isUrdu ? item.titleUr : item.titleEn}
                  </h3>
                  <p className={cn('text-xs text-neutral-500 mt-1', isUrdu && 'font-urdu text-[11px]')}>
                    {isUrdu ? item.descUr : item.descEn}
                  </p>
                </Link>
              ))}
            </div>

            <div className="bg-gradient-to-r from-[#0B4F9E] to-[#083870] rounded-3xl p-6 sm:p-8 text-white shadow-sm">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 text-white backdrop-blur-sm mb-2">
                    <Clock className="w-3.5 h-3.5" />
                    {isUrdu ? '۲۴ گھنٹے ایمرجنسی خدمات' : '24/7 Round-the-Clock Critical Care'}
                  </span>
                  <h3 className={cn('text-xl sm:text-2xl font-bold', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'راضی ہسپتال راولپنڈی — فوری اور ہنگامی نگہداشت' : 'Alkhidmat Raazi Hospital — Emergency & Trauma Centre'}
                  </h3>
                  <p className={cn('text-xs sm:text-sm text-white/80 mt-1 max-w-2xl', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu
                      ? 'ایمرجنسی و ٹراما، پتھالوجی لیبارٹری و بلڈ بینک، اور ان ڈور فارمیسی چوبیس گھنٹے فعال ہیں۔'
                      : 'Emergency resuscitation, diagnostic pathology, blood bank, and pharmacy operations are fully staffed 24/7.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    href="tel:051111122333"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C8102E] hover:bg-red-700 text-white font-bold text-xs tracking-wider shadow-sm transition-all"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>{isUrdu ? 'ہیلپ لائن: 051-111-122-333' : 'Emergency: 051-111-122-333'}</span>
                  </a>
                  <Link
                    href={localizedHref('/locations#emergency')}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'ایمرجنسی کا راستہ' : 'Emergency Block R-1'}</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-line p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#0B4F9E]" />
                  <h3 className={cn('text-sm font-bold text-ink', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'کیمپس بلاکس فوری گائیڈ (R-1 تا R-10)' : 'Hospital Campus Blocks (R-1 to R-10)'}
                  </h3>
                </div>
                <Link href={localizedHref('/locations')} className="text-xs font-semibold text-[#0B4F9E] hover:underline">
                  {isUrdu ? 'مکمل کیمپس دیکھیں ←' : 'View Full Campus Directory →'}
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {CAMPUS_BLOCKS.map((block) => (
                  <Link
                    key={block.code}
                    href={localizedHref(`/locations#${block.code.toLowerCase()}`)}
                    className="p-3 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 hover:border-blue-300 transition-all block group"
                  >
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#0B4F9E]/10 text-[#0B4F9E]">
                      {block.code}
                    </span>
                    <p className={cn('font-bold text-xs text-ink group-hover:text-[#0B4F9E] mt-1.5 line-clamp-1', isUrdu && 'font-urdu')}>
                      {isUrdu ? block.nameUr : block.nameEn}
                    </p>
                    <span className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                      {isUrdu ? block.categoryUr : block.categoryEn}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {cleanQuery && totalResults === 0 && (
          <div className="bg-white rounded-3xl border border-line p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-2xs space-y-6">
            <div>
              <HelpCircle className="h-12 w-12 text-neutral-400 mx-auto mb-3" />
              <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                {isUrdu ? `"${q}" کے لیے کوئی مخصوص نتیجہ نہیں ملا` : `We couldn't find exact matches for "${q}"`}
              </h2>
              <div className={cn('text-xs text-neutral-600 mt-3 space-y-1.5 text-start bg-slate-50 p-4 rounded-2xl border border-slate-200', isRTL && 'text-right')}>
                <span className="font-bold text-neutral-800 block">
                  {isUrdu ? 'تجاویز برائے بہتر تلاش:' : 'Suggestions for finding care:'}
                </span>
                <p>• {isUrdu ? 'الفاظ کی املا چیک کریں' : 'Check for spelling mistakes'}</p>
                <p>• {isUrdu ? 'ڈاکٹر کے نام کا ایک حصہ لکھ کر تلاش کریں (مثلاً: عثمان، ظفر)' : "Try searching by doctor's first or last name"}</p>
                <p>• {isUrdu ? 'عام طبی شعبہ تلاش کریں (مثلاً: "Cardiology", "Gynecology", "Lab")' : 'Try general medical terms like "Cardiology", "Gynecology", or "Blood"'}</p>
              </div>
            </div>

            <div className="text-start">
              <span className="text-xs font-bold text-slate-700 block mb-2">
                {isUrdu ? 'یا نیچے دیے گئے مقبول شعبہ جات پر کلک کریں:' : 'Or tap a popular specialty below:'}
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { en: 'Cardiology', ur: 'امراض قلب', q: 'cardiology' },
                  { en: 'Gynecology', ur: 'زچگی و امراض نسواں', q: 'gynecology' },
                  { en: 'Pediatrics', ur: 'اطفال / بچے', q: 'pediatrics' },
                  { en: 'General Surgery', ur: 'جنرل سرجری', q: 'surgery' },
                  { en: 'Orthopedics', ur: 'ہڈی و جوڑ', q: 'orthopedics' },
                  { en: 'Diagnostic Lab', ur: 'لیبارٹری', q: 'blood' },
                ].map((chip) => (
                  <Link
                    key={chip.q}
                    href={localizedHref(`/search?q=${encodeURIComponent(chip.q)}`)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-blue-50 text-[#0B4F9E] border border-blue-200 hover:bg-[#0B4F9E] hover:text-white transition-all"
                  >
                    {isUrdu ? chip.ur : chip.en}
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-line flex flex-wrap justify-center gap-3">
              <Link
                href={localizedHref('/doctors')}
                className="px-5 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083870] text-white font-bold text-xs shadow-xs transition-all"
              >
                {isUrdu ? `تمام ڈاکٹرز دیکھیں (${activeDoctorList.length})` : `Browse All ${activeDoctorList.length} Doctors`}
              </Link>
              <Link
                href={localizedHref('/services')}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 transition-all"
              >
                {isUrdu ? 'طبی سہولیات دیکھیں' : 'View Clinical Services'}
              </Link>
              <Link
                href={localizedHref('/locations')}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 transition-all"
              >
                {isUrdu ? 'ہسپتال کے بلاکس' : 'Campus Locations'}
              </Link>
            </div>
          </div>
        )}

        {cleanQuery && totalResults > 0 && (
          <div className="space-y-10">
            <div className="flex items-center justify-between text-xs text-neutral-500 border-b border-line pb-3">
              <span>
                {isUrdu
                  ? `تلاش کے ${totalResults} نتائج برائے "${q}"`
                  : `Found ${totalResults} structured result${totalResults === 1 ? '' : 's'} for "${q}"`}
              </span>
            </div>

            {matchedPages.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `متعلقہ اہم صفحات (${matchedPages.length})` : `Relevant Pages & Platform Sections (${matchedPages.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matchedPages.map((page) => (
                    <Link
                      key={page.id}
                      href={localizedHref(page.url)}
                      className={cn(
                        'p-5 rounded-2xl bg-white border border-brand-blue-200 hover:border-brand-blue-500 hover:shadow-xs transition-all flex flex-col justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-blue-50 text-brand-blue-900 border border-brand-blue-200">
                            {isUrdu ? 'صفحہ / سیکشن' : 'Platform Page'}
                          </span>
                          <ArrowRight className={cn('h-4 w-4 text-neutral-400 group-hover:text-brand-blue-900 transition-colors', isRTL && 'rotate-180')} />
                        </div>
                        <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900', isUrdu && 'font-urdu text-base')}>
                          {isUrdu ? page.titleUr : page.titleEn}
                        </h3>
                        <p className={cn('text-xs text-neutral-500 mt-1 line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                          {isUrdu ? page.subtitleUr : page.subtitleEn}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-line text-[11px] font-semibold text-brand-blue-900 flex items-center justify-between">
                        <span>{page.url}</span>
                        <span className="text-neutral-400">{isUrdu ? 'صفحہ کھولیں ←' : 'Open Page →'}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {matchedDoctors.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `ماہر معالجین (${matchedDoctors.length})` : `Doctors & Specialists (${matchedDoctors.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matchedDoctors.map((doc) => (
                    <Link
                      key={doc.id}
                      href={localizedHref(`/doctors/${doc.slug}`)}
                      className={cn(
                        'p-5 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all flex flex-col justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-blue-50 text-brand-blue-900 border border-brand-blue-100">
                          {isUrdu ? doc.specialtyUr : doc.specialtyEn}
                        </span>
                        <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900 mt-1.5', isUrdu && 'font-urdu text-sm')}>
                          {isUrdu ? doc.nameUr : (doc.displayName || doc.nameEn || doc.name).replace(/^MS\s+/i, 'Ms ')}
                        </h3>
                        <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1">
                          {doc.qualifications || doc.designationEn}
                        </p>
                        {(doc.scheduleUr || doc.scheduleEn) && (
                          <div className="mt-3 text-xs text-neutral-600 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-neutral-400" />
                            <span className="text-[11px] truncate">{isUrdu ? doc.scheduleUr : doc.scheduleEn}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs font-bold text-brand-blue-900">
                        <span>{isUrdu ? 'پروفائل دیکھیں' : 'View Profile'}</span>
                        <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {matchedServices.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `طبی خدمات و ٹیسٹ (${matchedServices.length})` : `Clinical Services & Testing (${matchedServices.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedServices.map((srv) => (
                    <Link
                      key={srv.id}
                      href={localizedHref(`/services/${srv.slug}`)}
                      className={cn(
                        'p-5 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all flex flex-col justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <span className="text-[10px] font-bold text-brand-blue-900 uppercase tracking-wider block mb-1">
                          {isUrdu ? srv.categoryUr : srv.categoryEn}
                        </span>
                        <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900', isUrdu && 'font-urdu text-sm')}>
                          {isUrdu ? srv.nameUr : srv.nameEn}
                        </h3>
                        <p className={cn('text-xs text-neutral-600 mt-1.5 line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                          {isUrdu ? srv.plainDescriptionUr : srv.plainDescriptionEn}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs font-bold text-brand-blue-900">
                        <span className="text-neutral-500 font-normal text-[11px] truncate max-w-[70%]">
                          {isUrdu ? srv.locationUr : srv.locationEn}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {isUrdu ? 'تفصیل' : 'Details'}
                          <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {matchedDepartments.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `ہسپتال کے شعبہ جات (${matchedDepartments.length})` : `Hospital Departments (${matchedDepartments.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedDepartments.map((dept) => (
                    <Link
                      key={dept.id}
                      href={localizedHref(`/departments/${dept.slug}`)}
                      className={cn(
                        'p-5 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all flex flex-col justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900', isUrdu && 'font-urdu text-sm')}>
                          {isUrdu ? dept.nameUr : dept.nameEn}
                        </h3>
                        <p className={cn('text-xs text-neutral-600 mt-1 line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                          {isUrdu ? dept.subUr : dept.subEn}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs font-bold text-brand-blue-900">
                        <span className="text-neutral-500 font-normal text-[11px]">
                          {isUrdu ? dept.locationUr : dept.locationEn}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {isUrdu ? 'شعبہ دیکھیں' : 'View Department'}
                          <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {matchedLocations.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `مقامات و فلور میپ (${matchedLocations.length})` : `Locations & Wayfinding (${matchedLocations.length})`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedLocations.map((loc, idx) => (
                    <Link
                      key={idx}
                      href={localizedHref(loc.href)}
                      className={cn(
                        'p-4 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all flex items-center justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-blue-50 text-brand-blue-900">
                            {loc.code}
                          </span>
                          <span className="text-xs font-bold text-ink group-hover:text-brand-blue-900">
                            {isUrdu ? loc.unitNameUr : loc.unitNameEn}
                          </span>
                        </div>
                        <span className="text-[11px] text-neutral-500 block mt-1">
                          {isUrdu ? loc.facilityNameUr : loc.facilityNameEn} · {isUrdu ? loc.floorUr : loc.floorEn}
                        </span>
                      </div>
                      <ChevronRight className={cn('h-4 w-4 text-neutral-400 group-hover:text-brand-blue-900 shrink-0', isRTL && 'rotate-180')} />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {matchedGuide.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-brand-blue-900" />
                  <h2 className={cn('text-lg font-bold text-ink', isUrdu && 'font-urdu text-base')}>
                    {isUrdu ? `مریض رہنمائی (${matchedGuide.length})` : `Patient Information & Instructions (${matchedGuide.length})`}
                  </h2>
                </div>

                <div className="space-y-3">
                  {matchedGuide.map((step) => (
                    <Link
                      key={step.stepNumber}
                      href={localizedHref('/patient-guide')}
                      className={cn(
                        'p-5 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all flex items-center justify-between group',
                        isRTL && 'text-right'
                      )}
                    >
                      <div>
                        <span className="text-xs font-mono font-bold text-brand-blue-900">Step {step.stepNumber}</span>
                        <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900 mt-0.5', isUrdu && 'font-urdu text-sm')}>
                          {isUrdu ? step.titleUr : step.titleEn}
                        </h3>
                        <p className={cn('text-xs text-neutral-500 mt-1', isUrdu && 'font-urdu text-[11px]')}>
                          {isUrdu ? step.subtitleUr : step.subtitleEn}
                        </p>
                      </div>
                      <ArrowRight className={cn('h-4 w-4 text-neutral-400 group-hover:text-brand-blue-900 shrink-0', isRTL && 'rotate-180')} />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
