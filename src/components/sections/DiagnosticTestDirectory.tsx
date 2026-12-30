'use client'

import { useState, useMemo } from 'react'
import {
  Search, Clock, ShieldCheck, FileText, ExternalLink,
  Filter, AlertCircle, ArrowRight, Activity, Sparkles,
  CheckCircle2, Droplet, Phone, HelpCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DIAGNOSTIC_TESTS_DATA, type DiagnosticTest } from '@/lib/data/diagnostic-tests'
import { useConfirmation } from '@/components/ui/ConfirmationDialog'

interface DiagnosticTestDirectoryProps {
  locale: string
}

export function DiagnosticTestDirectory({ locale }: DiagnosticTestDirectoryProps) {
  const { confirmExternal } = useConfirmation()
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'LABORATORY' | 'IDC Lab' | 'fast-track'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20

  const filteredTests = useMemo(() => {
    return DIAGNOSTIC_TESTS_DATA.filter((test) => {
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        test.nameEn.toLowerCase().includes(q) ||
        (test.nameUr && test.nameUr.includes(q)) ||
        test.tat.toLowerCase().includes(q) ||
        test.sampleType.toLowerCase().includes(q)

      let matchesCat = true
      if (selectedCategory === 'LABORATORY') {
        matchesCat = test.category === 'LABORATORY'
      } else if (selectedCategory === 'IDC Lab') {
        matchesCat = test.category === 'IDC Lab'
      } else if (selectedCategory === 'fast-track') {
        const t = test.tat.toLowerCase()
        matchesCat = t.includes('hr') || t.includes('hour') || t.includes('01') || t.includes('02') || t.includes('06') || t.includes('12')
      }

      return matchesSearch && matchesCat
    })
  }, [search, selectedCategory])

  const totalPages = Math.ceil(filteredTests.length / itemsPerPage)
  const paginatedTests = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredTests.slice(start, start + itemsPerPage)
  }, [filteredTests, currentPage])

  // TAT visual badge helper
  const getTatBadge = (tat: string) => {
    const t = tat.toLowerCase()
    if (t.includes('1 hr') || t.includes('01 hr') || t.includes('02 hr') || t.includes('2 hr')) {
      return {
        bg: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
        label: isUrdu ? 'فوری (۱ تا ۲ گھنٹے)' : 'STAT (1–2h)'
      }
    }
    if (t.includes('6 hr') || t.includes('06 hr') || t.includes('12 hr')) {
      return {
        bg: 'bg-sky-50 text-brand-blue-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-800',
        label: isUrdu ? 'اسی روز (۶ تا ۱۲ گھنٹے)' : 'Same Day (6–12h)'
      }
    }
    if (t.includes('24 hr') || t.includes('1 day')) {
      return {
        bg: 'bg-amber-50 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800',
        label: isUrdu ? '۲۴ گھنٹے' : '24 Hours'
      }
    }
    return {
      bg: 'bg-neutral-100 text-neutral-800 dark:bg-zinc-800 dark:text-zinc-200 border-neutral-300 dark:border-zinc-700',
      label: tat
    }
  }

  return (
    <section className="bg-white dark:bg-[#101014] rounded-3xl border border-line dark:border-zinc-800 shadow-xs p-6 sm:p-10 mb-10 overflow-hidden">
      {/* Directory Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-line dark:border-zinc-800">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 py-1 px-3 rounded-lg bg-brand-blue-50/80 dark:bg-sky-950/50 border border-brand-blue-200/90 dark:border-sky-800/60 mb-3 select-none">
            <Activity className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
            <span className={cn('text-xs font-bold uppercase tracking-wider text-brand-blue-900 dark:text-sky-300', isUrdu && 'font-urdu-heading')}>
              {isUrdu ? 'آفیشل پیتھالوجی ٹیرف ۲۰۲۶' : 'Official Diagnostic Laboratory Tariff 2026'}
            </span>
          </div>

          <h2 className={cn('text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight', isUrdu && 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]')}>
            {isUrdu ? 'تشخیصی ٹیسٹ، فیس اور رپورٹ کی رفتار' : 'Diagnostic Tests, Rates & Turnaround Times (TAT)'}
          </h2>

          <p className={cn('text-sm text-neutral-600 dark:text-zinc-400 mt-2 leading-relaxed', isUrdu && 'font-urdu text-sm')}>
            {isUrdu
              ? 'الخدمت رازی ہسپتال کی ۳۴۹ مصدقہ تشخیصی ٹیسٹوں کی مکمل فہرست۔ غیر منافع بخش رعایتی نرخ، نمونہ جمع کروانے کے بعد رپورٹ کی تیاری کا درست وقت اور تیاری کی شرائط۔'
              : 'Complete directory of 349 verified pathology tests at non-profit subsidized rates. Search transparent PKR pricing, verified sample requirements, and turnaround times (TAT).'}
          </p>
        </div>

        {/* External Lab Report Retrieval Link with Confirmation Protection */}
        <div className="shrink-0 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => confirmExternal('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx', 'Al-Khidmat Raazi Lab Portal', 'الخدمت رازی آن لائن لیب پورٹل', isUrdu)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl btn-blue text-white font-semibold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{isUrdu ? 'آن لائن لیب رپورٹ ڈاؤن لوڈ کریں' : 'Download Lab Report Online'}</span>
            <ExternalLink className="w-3.5 h-3.5 ms-1 opacity-90" />
          </button>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="h-4.5 w-4.5 text-neutral-400 dark:text-zinc-500 absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              id="diagnostic-test-search"
              name="diagnostic-test-search"
              aria-label={isUrdu ? 'تشخیصی ٹیسٹ تلاش کریں' : 'Search diagnostic pathology tests'}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              placeholder={
                isUrdu
                  ? 'ٹیسٹ کا نام (مثلاً شوگر، CBC، وٹامن، LFT، خون، کلچر) تلاش کریں…'
                  : 'Search test name (e.g., CBC, Glucose, Vitamin D, Lipid, Urine, Culture)...'
              }
              className={cn(
                'w-full py-3.5 ps-11 pe-12 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 text-neutral-900 dark:text-white',
                'focus:bg-white dark:focus:bg-zinc-900 focus:border-brand-blue-500 dark:focus:border-sky-500 focus:ring-4 focus:ring-brand-blue-500/10 dark:focus:ring-sky-500/15 outline-none text-sm transition-all',
                isUrdu && 'font-urdu text-xs text-right'
              )}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCurrentPage(1)
                }}
                className="absolute end-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Result Counter */}
          <div className="shrink-0 text-xs font-mono font-semibold px-3.5 py-3 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400">
            {filteredTests.length} {isUrdu ? 'ٹیسٹ دستیاب' : 'Tests Listed'}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all')
              setCurrentPage(1)
            }}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer',
              selectedCategory === 'all'
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-zinc-850 dark:hover:bg-zinc-800 dark:text-zinc-300'
            )}
          >
            {isUrdu ? 'تمام ۳۴۹ ٹیسٹ' : 'All 349 Tests'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('LABORATORY')
              setCurrentPage(1)
            }}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5',
              selectedCategory === 'LABORATORY'
                ? 'bg-brand-blue-900 text-white dark:bg-sky-500 dark:text-black shadow-xs'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-zinc-850 dark:hover:bg-zinc-800 dark:text-zinc-300'
            )}
          >
            <Activity className="w-3 h-3" />
            <span>{isUrdu ? 'رازی ان ہاؤس لیب (۲۲۰)' : 'In-House Rapid Lab (220)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('IDC Lab')
              setCurrentPage(1)
            }}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer',
              selectedCategory === 'IDC Lab'
                ? 'bg-purple-900 text-white dark:bg-purple-500 dark:text-black shadow-xs'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-zinc-850 dark:hover:bg-zinc-800 dark:text-zinc-300'
            )}
          >
            {isUrdu ? 'آئی ڈی سی ریفرنس لیب (۱۲۹)' : 'IDC Reference Partner (129)'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('fast-track')
              setCurrentPage(1)
            }}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5',
              selectedCategory === 'fast-track'
                ? 'bg-emerald-800 text-white dark:bg-emerald-400 dark:text-black shadow-xs'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-zinc-850 dark:hover:bg-zinc-800 dark:text-zinc-300'
            )}
          >
            <Clock className="w-3 h-3" />
            <span>{isUrdu ? 'تیز رفتار (≤۱۲ گھنٹے)' : 'Fast-Track (≤12 Hours)'}</span>
          </button>
        </div>
      </div>

      {/* Tests Table Container */}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line dark:border-zinc-800">
        <table className="w-full text-start text-xs border-collapse">
          <thead>
            <tr className="bg-neutral-50/90 dark:bg-zinc-900/90 border-b border-line dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 font-semibold">
              <th className="py-3.5 px-4 text-start font-mono w-16">#</th>
              <th className="py-3.5 px-4 text-start">{isUrdu ? 'ٹیسٹ کا نام' : 'Test Name'}</th>
              <th className="py-3.5 px-4 text-start">{isUrdu ? 'شعبہ / لیب' : 'Processing Lab'}</th>
              <th className="py-3.5 px-4 text-start">{isUrdu ? 'نمونہ / شرائط' : 'Sample / Prep'}</th>
              <th className="py-3.5 px-4 text-start">{isUrdu ? 'رپورٹ کی مدت (TAT)' : 'Turnaround Time'}</th>
              <th className="py-3.5 px-4 text-end">{isUrdu ? 'سرکاری فیس (PKR)' : 'Official Tariff'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line dark:divide-zinc-800/80">
            {paginatedTests.length > 0 ? (
              paginatedTests.map((t) => {
                const tatBadge = getTatBadge(t.tat)
                return (
                  <tr
                    key={t.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-zinc-850/50 transition-colors group"
                  >
                    {/* SN */}
                    <td className="py-3.5 px-4 font-mono text-neutral-400 dark:text-zinc-500 font-medium">
                      {t.sn}
                    </td>

                    {/* Test Name */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-neutral-900 dark:text-white text-xs sm:text-sm group-hover:text-brand-blue-700 dark:group-hover:text-sky-400 transition-colors">
                        {t.nameEn}
                      </div>
                      {t.nameUr && (
                        <div className="font-urdu text-[11px] text-neutral-500 dark:text-zinc-400 mt-0.5">
                          {t.nameUr}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border',
                          t.category === 'LABORATORY'
                            ? 'bg-sky-50 text-brand-blue-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
                            : 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                        )}
                      >
                        {t.category === 'LABORATORY'
                          ? (isUrdu ? 'رازی لیب' : 'Raazi Lab')
                          : (isUrdu ? 'آئی ڈی سی ریفرنس' : 'IDC Partner')}
                      </span>
                    </td>

                    {/* Sample / Prep */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-neutral-600 dark:text-zinc-300 text-[11px]">
                        <Droplet className="w-3 h-3 text-red-500 shrink-0" />
                        <span>{t.sampleType}</span>
                      </div>
                      {t.isFastingRequired && (
                        <span className="inline-block mt-1 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                          {isUrdu ? 'نہار منہ لازمی (Fasting)' : '10-12h Fasting'}
                        </span>
                      )}
                    </td>

                    {/* TAT */}
                    <td className="py-3.5 px-4">
                      <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border', tatBadge.bg)}>
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{t.tat || tatBadge.label}</span>
                      </span>
                    </td>

                    {/* Price in PKR */}
                    <td className="py-3.5 px-4 text-end">
                      <div className="font-mono font-extrabold text-sm text-neutral-900 dark:text-white">
                        Rs. {t.price.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold block">
                        {isUrdu ? 'رعایتی نان پرافٹ' : 'Welfare Subsidized'}
                      </span>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={6} className="py-12 text-center text-neutral-500 dark:text-zinc-400">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-neutral-400" />
                  <p className="font-semibold">{isUrdu ? 'کوئی ٹیسٹ نہیں ملا' : 'No diagnostic tests found'}</p>
                  <p className="text-xs mt-1">{isUrdu ? 'براہ کرم دوسرا لفظ تلاش کریں یا کیٹیگری تبدیل کریں۔' : 'Try adjusting your search query or switching categories.'}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-line dark:border-zinc-800 text-xs">
          <div className="text-neutral-500 dark:text-zinc-400">
            {isUrdu
              ? `صفحہ ${currentPage} از ${totalPages} (کل ${filteredTests.length} ٹیسٹ)`
              : `Showing page ${currentPage} of ${totalPages} (${filteredTests.length} total tests)`}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-neutral-800 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold transition-colors"
            >
              {isUrdu ? 'پچھلا' : 'Previous'}
            </button>

            <span className="px-3 py-1.5 font-mono font-bold text-neutral-900 dark:text-white">
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-neutral-800 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold transition-colors"
            >
              {isUrdu ? 'اگلا' : 'Next'}
            </button>
          </div>
        </div>
      )}

      {/* Diagnostic Lab Sampling Inquiries Box */}
      <div className="mt-8 p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-sky-950 text-brand-blue-700 dark:text-sky-400">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-neutral-900 dark:text-white">
              {isUrdu ? 'لیبارٹری سیمپلنگ اور ٹیسٹ رہنمائی' : 'Diagnostic Phlebotomy & Test Inquiries'}
            </h3>
            <p className="text-neutral-600 dark:text-zinc-400">
              {isUrdu
                ? 'رازی ڈائگنوسٹکس، ۹-بی-۱ سیٹلائٹ ٹاؤن راولپنڈی — چوبیس گھنٹے سیمپل کلیکشن'
                : 'Al-Khidmat Raazi Diagnostics, 9-B-1 Satellite Town Rawalpindi · 24/7 Phlebotomy'}
            </p>
          </div>
        </div>

        <a
          href="tel:0514906401"
          className="shrink-0 px-4 py-2 rounded-xl bg-white dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 font-mono font-bold text-brand-blue-900 dark:text-sky-300 hover:text-brand-blue-700 transition-colors shadow-2xs"
        >
          051-4906401
        </a>
      </div>
    </section>
  )
}
