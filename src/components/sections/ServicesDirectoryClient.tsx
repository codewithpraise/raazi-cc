'use client'

import React, { useMemo, useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import type { ClinicalService } from '@/lib/data/services'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { Activity, ArrowRight, Phone, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ServicesDirectoryClientProps {
  locale: 'en' | 'ur'
  services: ClinicalService[]
}

const SERVICE_CATEGORIES = [
  { id: 'all', nameEn: 'All Services', nameUr: 'تمام سہولیات' },
  { id: 'Acute Critical Care', nameEn: 'Emergency & Critical', nameUr: 'ایمرجنسی و نگہداشت' },
  { id: 'Diagnostics', nameEn: 'Diagnostics & Lab', nameUr: 'تشخیص و لیب' },
  { id: 'Imaging & Scans', nameEn: 'Imaging & Scans', nameUr: 'ریڈیالوجی و ایکسرے' },
  { id: 'Medicines & Supplies', nameEn: 'Pharmacy', nameUr: 'فارمیسی' },
] as const

function ServicesDirectoryInner({ locale, services }: ServicesDirectoryClientProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const urlCategory = searchParams.get('category') || 'all'
  const urlQuery = searchParams.get('q') || ''

  const [activeCategory, setActiveCategory] = useState<string>(urlCategory)
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery)

  useEffect(() => {
    setActiveCategory(searchParams.get('category') || 'all')
    setSearchQuery(searchParams.get('q') || '')
  }, [searchParams])

  const filteredServices = useMemo(() => {
    let list = services.filter((s) => s.slug !== 'outpatient-clinics')

    if (activeCategory && activeCategory !== 'all') {
      list = list.filter((s) => s.categoryEn === activeCategory)
    }

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (s) =>
          s.nameEn.toLowerCase().includes(q) ||
          s.nameUr.includes(searchQuery.trim()) ||
          s.plainDescriptionEn.toLowerCase().includes(q) ||
          s.plainDescriptionUr.includes(searchQuery.trim()) ||
          s.categoryEn.toLowerCase().includes(q)
      )
    }

    return list
  }, [services, activeCategory, searchQuery])

  const handleCategorySelect = (catId: string) => {
    setActiveCategory(catId)
    const params = new URLSearchParams()
    if (catId !== 'all') params.set('category', catId)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    const qs = params.toString()
    router.replace(lHref(qs ? `/services?${qs}` : '/services'), { scroll: false })
  }

  const handleResetFilters = () => {
    setActiveCategory('all')
    setSearchQuery('')
    router.replace(lHref('/services'), { scroll: false })
  }

  return (
    <div
      className="bg-[#FAF9F5] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="container-site max-w-6xl">
        {/* Breadcrumb */}
        <nav
          className="flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 mb-2.5 sm:mb-3"
          aria-label="Breadcrumb"
        >
          <Link href={lHref('/')} className="hover:text-brand-blue-700 dark:hover:text-sky-400 transition-colors">
            {isUrdu ? 'مرکزی صفحہ' : 'Home'}
          </Link>
          <span aria-hidden>/</span>
          <span className="text-neutral-900 dark:text-white font-medium">
            {isUrdu ? 'طبی سہولیات' : 'Clinical Services'}
          </span>
        </nav>

        {/* Header intro */}
        <div className="bg-white dark:bg-[#121215] rounded-3xl p-5 sm:p-7 border border-neutral-200/80 dark:border-zinc-800 shadow-[0_4px_24px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] mb-6">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-50 dark:bg-sky-950/60 text-brand-blue-700 dark:text-sky-300 border border-brand-blue-100/60 dark:border-sky-900/60 mb-2.5 inline-block">
            {isUrdu ? 'طبی خدمات کی فہرست' : 'Hospital Service Directory'}
          </span>
          <h1
            className={
              isUrdu
                ? 'font-urdu-heading text-2xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-2'
                : 'text-2xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-2'
            }
          >
            {isUrdu ? 'راضی ہسپتال کی جامع طبی خدمات' : 'Hospital Services & Clinical Care'}
          </h1>
          <p
            className={
              isUrdu
                ? 'font-urdu text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-3xl mb-5'
                : 'text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-3xl mb-5'
            }
          >
            {isUrdu
              ? 'الخدمت راضی ہسپتال راولپنڈی میں چوبیس گھنٹے ایمرجنسی، تشخیصی لیبارٹری، ریڈیالوجی اور ماہر کنسلٹنٹس ایک ہی چھت تلے خدمت کے لیے تیار ہیں۔'
              : 'Browse verified hospital departments and support services. Find locations, opening hours, test preparation steps, and direct contact desk guidance.'}
          </p>

          {/* Search & Category Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {SERVICE_CATEGORIES.map((cat) => {
                const isSelected = (!activeCategory && cat.id === 'all') || activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id)}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer',
                      isSelected
                        ? 'bg-brand-blue-900 dark:bg-sky-600 text-white border-brand-blue-900 dark:border-sky-600 shadow-2xs'
                        : 'bg-neutral-50 dark:bg-zinc-900 text-neutral-700 dark:text-zinc-300 border-neutral-200 dark:border-zinc-800 hover:bg-neutral-100 dark:hover:bg-zinc-800'
                    )}
                  >
                    {isUrdu ? cat.nameUr : cat.nameEn}
                  </button>
                )
              })}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-500 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isUrdu ? 'سہولت تلاش کریں...' : 'Filter clinical services...'}
                aria-label={isUrdu ? 'طبی سہولت تلاش کریں' : 'Filter clinical services'}
                className="w-full h-9 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 ps-8 pe-8 text-xs text-neutral-900 dark:text-zinc-100 placeholder:text-neutral-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-brand-blue-500/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Service Cards Grid */}
        {filteredServices.length === 0 ? (
          <div className="bg-white dark:bg-[#121215] rounded-3xl p-10 text-center border border-neutral-200 dark:border-zinc-800 mb-10">
            <p
              className={
                isUrdu
                  ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 mb-4'
                  : 'text-base text-neutral-600 dark:text-zinc-300 mb-4'
              }
            >
              {isUrdu ? 'کوئی سروس نہیں ملی۔ براہ کرم تلاش کا لفظ تبدیل کریں۔' : 'No clinical service matches your filter.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn btn-sm btn-outline rounded-xl cursor-pointer"
            >
              {isUrdu ? 'تمام سہولیات دیکھیں' : 'Reset filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
            {filteredServices.map((svc) => (
              <div
                key={svc.id}
                className="bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200/90 dark:border-zinc-800 p-6 shadow-2xs hover:shadow-xs hover:border-brand-blue-300 dark:hover:border-sky-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-blue-50 dark:bg-sky-950/60 text-brand-blue-800 dark:text-sky-300 border border-brand-blue-100/60 dark:border-sky-900/40">
                      {isUrdu ? svc.categoryUr : svc.categoryEn}
                    </span>
                    {svc.is247 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-rose-950/60 text-red-700 dark:text-rose-400 border border-red-200 dark:border-rose-900/60">
                        {isUrdu ? '۲۴/۷ کھلا ہے' : '24/7 Active'}
                      </span>
                    )}
                  </div>

                  <h3
                    className={
                      isUrdu
                        ? 'font-urdu font-bold text-lg text-neutral-900 dark:text-white mb-2'
                        : 'font-bold text-lg text-neutral-900 dark:text-white mb-2'
                    }
                  >
                    {isUrdu ? svc.nameUr : svc.nameEn}
                  </h3>

                  <p
                    className={
                      isUrdu
                        ? 'font-urdu text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed mb-4'
                        : 'text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed mb-4'
                    }
                  >
                    {isUrdu ? svc.plainDescriptionUr : svc.plainDescriptionEn}
                  </p>
                </div>

                <div className="pt-4 border-t border-neutral-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <Link
                    href={lHref(svc.slug === 'emergency' ? '/emergency' : `/services/${svc.slug}`)}
                    className="btn btn-sm btn-primary rounded-xl text-xs font-semibold w-full justify-center inline-flex items-center gap-1.5"
                  >
                    <span>{isUrdu ? 'سہولت کی تفصیل دیکھیں' : 'View service'}</span>
                    <ArrowRight className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Diagnostic Laboratory Spotlight Banner */}
        <div className="mb-8 p-6 rounded-3xl bg-gradient-to-r from-blue-900 via-brand-blue-900 to-indigo-950 text-white shadow-md relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 py-0.5 px-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-bold text-sky-200 mb-2.5">
              <Activity className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'آفیشل پیتھالوجی ٹیرف اور ٹیکنالوجی ۲۰۲۶' : 'Official Diagnostic Tariff & Analyzers 2026'}</span>
            </div>
            <h2 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isUrdu && 'font-urdu-heading')}>
              {isUrdu ? '۳۴۹ پیتھالوجی ٹیسٹ، رعایتی فیس اور رپورٹنگ اوقات (TAT)' : 'Search 349 Pathology Tests, Rates & Turnaround Times (TAT)'}
            </h2>
            <p className={cn('text-xs sm:text-sm text-sky-100/90 mt-1.5 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
              {isUrdu
                ? 'الخدمت راضی ڈائگنوسٹکس (۹-بی-۱ سیٹلائٹ ٹاؤن) میں روش، ایبٹ اور مائنڈرے کی ۱۵ خودکار مشینوں سے لیس تشخیصی لیب کے تمام ٹیسٹ اور فیس دیکھیں۔'
                : 'Powered by 15 high-tech automated analyzers (Roche Cobas, Abbott Architect, Mindray 7-part, Stago Satellite MAX) at 9-B-1 Satellite Town Rawalpindi.'}
            </p>
          </div>

          <div className="relative z-10 shrink-0 flex items-center gap-3">
            <Link
              href={lHref('/services/diagnostic-centre')}
              className="px-5 py-3 rounded-2xl bg-white text-brand-blue-900 hover:bg-sky-50 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-all shadow-sm"
            >
              <span>{isUrdu ? 'ٹیسٹ ڈائریکٹری کھولیں' : 'Explore 349 Tests & Rates'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="absolute -end-10 -bottom-10 w-48 h-48 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Truthful Contact Desk Bar */}
        <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
              {isUrdu ? 'طبی سہولیات کے متعلق سوالات یا رہنمائی' : 'Need Guidance on Hospital Services?'}
            </h3>
            <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
              {isUrdu
                ? 'ہسپتال کے مرکزی کاؤنٹر پر کال کر کے فیس، رپورٹ اور معائنہ کے اوقات معلوم کریں۔'
                : 'Contact our main desk to verify tests, specialist schedules, and welfare assistance.'}
            </p>
          </div>
          <a
            href={`tel:${HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
            className="btn btn-primary btn-md rounded-xl shrink-0 inline-flex items-center gap-2 w-full sm:w-auto justify-center"
          >
            <Phone className="h-4 w-4" />
            <span dir="ltr">{HOSPITAL_CONFIG.contacts.reception.displayNumber}</span>
          </a>
        </div>
      </div>
    </div>
  )
}

export function ServicesDirectoryClient(props: ServicesDirectoryClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#09090C] pt-12 pb-16 container-site max-w-6xl">
          <div className="h-40 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 animate-pulse" />
        </div>
      }
    >
      <ServicesDirectoryInner {...props} />
    </Suspense>
  )
}
