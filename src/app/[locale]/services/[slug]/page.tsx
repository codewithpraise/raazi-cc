import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { getServiceBySlug, SERVICES_DATA } from '@/lib/data/services'
import { getDepartmentBySlug } from '@/lib/data/departments'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { getCmsServiceBySlug, getCmsServices, getCmsDoctors } from '@/lib/cms'
import {
  CheckCircle2, Clock, MapPin, Phone, ShieldCheck,
  Calendar, Stethoscope, ChevronRight, AlertCircle, ArrowLeft,
  Building2, HelpCircle, FileText, ExternalLink, Navigation
} from 'lucide-react'
import { DiagnosticTestDirectory } from '@/components/sections/DiagnosticTestDirectory'
import { LabInstrumentsShowcase } from '@/components/sections/LabInstrumentsShowcase'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export const revalidate = 60

export async function generateStaticParams() {
  const cmsServices = await getCmsServices()
  const uniqueSlugs = Array.from(
    new Set([
      ...SERVICES_DATA.map((s) => s.slug),
      ...cmsServices.map((s) => s.slug),
    ].filter(Boolean))
  )
  const params: { locale: string; slug: string }[] = []
  for (const slug of uniqueSlugs) {
    params.push({ locale: 'en', slug })
    params.push({ locale: 'ur', slug })
  }
  return params
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const service = await getCmsServiceBySlug(slug)

  if (!service) {
    return {
      title: `${isUrdu ? 'طبی سہولت' : 'Clinical Service'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    }
  }

  return {
    title: `${isUrdu ? service.nameUr : service.nameEn} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu ? service.plainDescriptionUr : service.plainDescriptionEn,
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)
  const [service, doctorsList] = await Promise.all([
    getCmsServiceBySlug(slug),
    getCmsDoctors(),
  ])

  if (!service) {
    if (slug === 'diagnostic' || slug === 'diagnostics' || slug === 'pathology' || slug === 'lab' || slug === 'labs') {
      redirect(lHref('/services/diagnostic-centre'))
    }
    redirect(lHref('/services'))
  }

  const dept = service.departmentSlug ? getDepartmentBySlug(service.departmentSlug) : undefined
  const doctors = (doctorsList.length > 0 ? doctorsList : DOCTORS_DATA).filter((doc) => service.doctorSlugs.includes(doc.slug) || (dept && doc.departmentSlug === dept.slug))
  const otherServices = SERVICES_DATA.filter((s) => s.slug !== service.slug && s.slug !== 'outpatient-clinics').slice(0, 3)

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="container-site max-w-5xl">
          {/* Breadcrumb - Spec 110 */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-2.5 sm:mb-3" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-blue-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span aria-hidden>/</span>
            <Link href={lHref('/services')} className="hover:text-brand-blue-700 transition-colors">
              {isUrdu ? 'طبی سہولیات' : 'Services'}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? service.nameUr : service.nameEn}</span>
          </nav>

          {/* Hero Section - Spec 32 */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-8">
            {service.slug !== 'pharmacy' && service.slug !== 'diagnostic-centre' && (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-50 text-brand-blue-700">
                  {isUrdu ? service.categoryUr : service.categoryEn}
                </span>
                {service.is247 && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                    {isUrdu ? '۲۴/۷ کھلا ہے' : '24/7 Active'}
                  </span>
                )}
                {service.walkIn && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/50">
                    {isUrdu ? 'بغیر پیشگی وقت کے براہ راست تشریف لائیں' : 'Walk-In Accepted'}
                  </span>
                )}
              </div>
            )}

            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-5xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-5xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? service.nameUr : service.nameEn}
            </h1>

            <p className={isUrdu ? 'font-urdu text-base sm:text-lg text-neutral-600 leading-relaxed mb-8' : 'text-base sm:text-lg text-neutral-600 leading-relaxed mb-8'}>
              {isUrdu ? service.fullDescriptionUr : service.fullDescriptionEn}
            </p>

            <div className={cn(
              "grid gap-4 p-5 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-xs",
              (service.slug === 'pharmacy' || service.slug === 'radiology' || service.slug === 'outpatient-clinics') ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
            )}>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-brand-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-neutral-500 block font-medium">{isUrdu ? 'اوقات کار:' : 'Working Hours:'}</span>
                    <span className={isUrdu ? 'font-urdu font-bold text-neutral-900 text-sm mt-0.5 block' : 'font-bold text-neutral-900 text-sm mt-0.5 block'}>
                      {isUrdu ? service.timingUr : service.timingEn}
                    </span>
                  </div>
                </div>

                {service.slug === 'pharmacy' && (
                  <a
                    href="https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-blue-700 hover:bg-brand-blue-800 text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all active:scale-95 group w-fit"
                    aria-label={isUrdu ? 'گوگل میپ پر بلاک R-6 سرجیکل بلاک کی لوکیشن کھولیں' : 'Open Block R-6 Surgical Block in Google Maps'}
                  >
                    <Navigation className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform shrink-0" />
                    <span>{isUrdu ? 'بلاک R-6 لوکیشن' : 'Block R-6 Location'}</span>
                    <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                  </a>
                )}
              </div>
              {service.slug !== 'pharmacy' && service.slug !== 'radiology' && service.slug !== 'outpatient-clinics' && (
                <div className="flex flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-brand-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-500 font-medium">{isUrdu ? 'ہسپتال میں مقام:' : 'Hospital Location:'}</span>
                        {service.slug === 'diagnostic-centre' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-brand-blue-100 text-brand-blue-800">
                            {isUrdu ? 'بلاک R-4' : 'Block R-4'}
                          </span>
                        )}
                      </div>
                      <span className={isUrdu ? 'font-urdu font-bold text-neutral-900 text-sm block mt-0.5' : 'font-bold text-neutral-900 text-sm block mt-0.5'}>
                        {isUrdu ? service.locationUr : service.locationEn}
                      </span>
                    </div>
                  </div>
                  {service.slug === 'diagnostic-centre' && (
                    <div className="ms-[26px]">
                      <a
                        href="https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-blue-700 hover:bg-brand-blue-800 text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all active:scale-95 group w-fit"
                        aria-label={isUrdu ? 'گوگل میپ پر الخدمت رازی تشخیصی مرکز کی لوکیشن کھولیں' : 'Open Al-Khidmat Raazi Diagnostics in Google Maps'}
                      >
                        <Navigation className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform shrink-0" />
                        <span>{isUrdu ? 'گوگل میپ پر لوکیشن دیکھیں' : 'Open in Google Maps'}</span>
                        <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Official Online Lab Reports Portal Banner for Diagnostic Service */}
          {service.slug === 'diagnostic-centre' && (
            <div className="bg-gradient-to-r from-[#052E5C] to-[#0B4F9E] text-white rounded-3xl p-6 sm:p-8 shadow-md mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/30 inline-block mb-2">
                  {isUrdu ? 'باضابطہ پورٹل' : 'Official Patient Portal'}
                </span>
                <h2 className={isUrdu ? 'font-urdu text-xl sm:text-2xl font-bold mb-1.5' : 'text-xl sm:text-2xl font-bold mb-1.5'}>
                  {isUrdu ? 'آن لائن لیب ٹیسٹ رپورٹ دیکھیں' : 'Check Your Lab Reports Online'}
                </h2>
                <p className={isUrdu ? 'font-urdu text-xs sm:text-sm text-slate-200 max-w-xl' : 'text-xs sm:text-sm text-slate-200 max-w-xl'}>
                  {isUrdu
                    ? 'الخدمت رازی ہسپتال کے تصدیق شدہ پورٹل پر اپنا ٹوکن / رپورٹ آئی ڈی درج کر کے پی ڈی ایف رپورٹ حاصل کریں۔'
                    : 'Access and download verified laboratory investigation reports directly from the official portal with your Report ID.'}
                </p>
              </div>
              <a
                href="http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl bg-white text-[#052E5C] hover:bg-slate-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-all shadow-sm shrink-0"
              >
                <span>{isUrdu ? 'مریض پورٹل' : 'Patient Portal'}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}

          {/* Authoritative Diagnostic Tests & Instruments Showcase */}
          {service.slug === 'diagnostic-centre' && (
            <div className="space-y-6 mb-8">
              <DiagnosticTestDirectory locale={locale} />
              <LabInstrumentsShowcase locale={locale} />
            </div>
          )}

          {/* Section 2: Clinical Highlights & Features */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'اہم طبی خصوصیات و سہولیات' : 'Clinical Features & Standards'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(isUrdu ? service.highlightsUr : service.highlightsEn).map((h, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 text-xs sm:text-sm text-neutral-800 border border-neutral-100">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className={isUrdu ? 'font-urdu leading-relaxed' : 'leading-relaxed'}>{h}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: What to Expect - Spec 32 */}
          {service.whatToExpectEn && service.whatToExpectEn.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-2' : 'text-2xl font-bold text-neutral-900 mb-2'}>
                {isUrdu ? 'ہسپتال آمد پر کیا توقع رکھیں؟' : 'What to Expect During Your Visit'}
              </h2>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-500 mb-6' : 'text-xs text-neutral-500 mb-6'}>
                {isUrdu ? 'مرحلہ وار طریقہ کار تاکہ آپ آسانی سے اپنا کام مکمل کر سکیں' : 'Step-by-step guidance on how this service is delivered'}
              </p>
              <div className="space-y-3">
                {(isUrdu ? service.whatToExpectUr : service.whatToExpectEn).map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-100 text-xs sm:text-sm text-neutral-800">
                    <span className="w-6 h-6 rounded-full bg-brand-blue-100 text-brand-blue-800 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className={isUrdu ? 'font-urdu leading-relaxed mt-0.5' : 'leading-relaxed mt-0.5'}>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Patient Preparation - Spec 32 */}
          {Boolean(service.preparationEn) && service.slug !== 'specialist-opd-clinics' && service.slug !== 'pharmacy' && (
            <div className="bg-amber-50 rounded-3xl p-6 sm:p-8 border border-amber-200/80 mb-8">
              <div className="flex items-center gap-2.5 text-amber-900 font-bold mb-3">
                <AlertCircle className="h-5 w-5 text-amber-700 shrink-0" />
                <h3 className={isUrdu ? 'font-urdu text-lg' : 'text-lg'}>
                  {isUrdu ? 'مریض کے لیے ضروری ہدایات و تیاری' : 'Patient Preparation Instructions'}
                </h3>
              </div>
              <p className={isUrdu ? 'font-urdu text-sm text-amber-900 leading-relaxed' : 'text-sm text-amber-900 leading-relaxed'}>
                {isUrdu ? service.preparationUr : service.preparationEn}
              </p>
            </div>
          )}

          {/* Section 5: Visually Prominent "Where to Go" Wayfinding Block (hidden for pharmacy per GG.3) */}
          {service.slug !== 'pharmacy' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-brand-blue-100 shadow-xs mb-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-blue-700 block mb-1">
                    {isUrdu ? 'راستہ اور مقام' : 'Wayfinding Guidance'}
                  </span>
                  <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900' : 'text-2xl font-bold text-neutral-900'}>
                    {isUrdu ? 'یہ سروس کہاں واقع ہے؟' : 'Where to Go: Exact Destination'}
                  </h2>
                </div>
                {service.slug === 'diagnostic-centre' ? (
                  <a
                    href="https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-primary rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'لیب لوکیشن نقشہ' : 'Open Lab Location'}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                ) : service.slug === 'radiology' ? null : (
                  <Link
                    href={lHref('/locations')}
                    className="btn btn-sm btn-primary rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <span>{isUrdu ? 'کیمپس کے تمام بلاکس' : 'Campus Locations'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {service.slug === 'radiology' ? (
                <div className="space-y-4">
                  <p className={cn('text-xs text-neutral-600', isUrdu && 'font-urdu text-[13px] leading-relaxed')}>
                    {isUrdu
                      ? 'ریڈیالوجی اور امیجنگ کی سہولیات ٹیسٹ کی نوعیت کے لحاظ سے درج ذیل تین بلاکس میں واقع ہیں۔ اپنے متعلقہ ٹیسٹ کا بلاک منتخب کریں اور گوگل میپ سے رہنمائی حاصل کریں:'
                      : 'Radiology and medical imaging services are conducted across three dedicated campus blocks based on procedure. Select your destination below to navigate directly:'}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    {/* Block R-4: Digital X-Ray */}
                    <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200/90 hover:border-brand-blue-300 transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-brand-blue-100 text-brand-blue-800">
                            {isUrdu ? 'بلاک R-4' : 'Block R-4'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {isUrdu ? 'ڈیجیٹل ایکسرے' : 'Digital X-Ray'}
                          </span>
                        </div>
                        <h3 className={cn('font-bold text-base text-neutral-900', isUrdu && 'font-urdu text-urdu-base')}>
                          {isUrdu ? 'الخدمت رازی تشخیصی مرکز' : 'Al-Khidmat Raazi Diagnostic Center'}
                        </h3>
                        <p className={cn('text-xs text-neutral-600 mt-1.5 leading-relaxed', isUrdu && 'font-urdu text-[12px]')}>
                          {isUrdu
                            ? 'چوبیس گھنٹے خودکار تشخیصی مرکز، ڈیجیٹل ایکسرے و فوری رپورٹس۔'
                            : 'Outpatient diagnostic wing for high-resolution digital X-Ray imaging.'}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-neutral-200">
                        <a
                          href="https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-blue-700 hover:bg-brand-blue-800 text-white text-xs font-semibold shadow-xs transition-all active:scale-95"
                        >
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                          <span>{isUrdu ? 'بلاک R-4 میپ کھولیں' : 'Open R-4 Maps'}</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      </div>
                    </div>

                    {/* Block R-5: Ultrasound */}
                    <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200/90 hover:border-brand-blue-300 transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-brand-blue-100 text-brand-blue-800">
                            {isUrdu ? 'بلاک R-5' : 'Block R-5'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            {isUrdu ? 'الٹراساؤنڈ' : 'Ultrasound'}
                          </span>
                        </div>
                        <h3 className={cn('font-bold text-base text-neutral-900', isUrdu && 'font-urdu text-urdu-base')}>
                          {isUrdu ? 'الخدمت رازی گائنی بلاک' : 'Al-Khidmat Raazi Gyne Block'}
                        </h3>
                        <p className={cn('text-xs text-neutral-600 mt-1.5 leading-relaxed', isUrdu && 'font-urdu text-[12px]')}>
                          {isUrdu
                            ? 'گائنی و زچگی الٹراساؤنڈ، کلر ڈوپلر اسکینز، لیڈی سونوگرافر۔'
                            : 'Maternal, pelvic, and abdominal ultrasound scans with female sonographers.'}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-neutral-200">
                        <a
                          href="https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-blue-700 hover:bg-brand-blue-800 text-white text-xs font-semibold shadow-xs transition-all active:scale-95"
                        >
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                          <span>{isUrdu ? 'بلاک R-5 میپ کھولیں' : 'Open R-5 Maps'}</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      </div>
                    </div>

                    {/* Block R-6: X-Ray & Ultrasound */}
                    <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200/90 hover:border-brand-blue-300 transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-brand-blue-100 text-brand-blue-800">
                            {isUrdu ? 'بلاک R-6' : 'Block R-6'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            {isUrdu ? 'ایکسرے و الٹراساؤنڈ' : 'X-Ray & Ultrasound'}
                          </span>
                        </div>
                        <h3 className={cn('font-bold text-base text-neutral-900', isUrdu && 'font-urdu text-urdu-base')}>
                          {isUrdu ? 'الخدمت رازی ہسپتال سرجیکل بلاک' : 'Al-Khidmat Raazi Hospital Surgical Block'}
                        </h3>
                        <p className={cn('text-xs text-neutral-600 mt-1.5 leading-relaxed', isUrdu && 'font-urdu text-[12px]')}>
                          {isUrdu
                            ? 'سرجیکل و ایمرجنسی مریضوں کے لیے فوری ڈیجیٹل ایکسرے اور الٹراساؤنڈ۔'
                            : 'Comprehensive surgical and emergency digital radiography and ultrasound.'}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-neutral-200">
                        <a
                          href="https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-blue-700 hover:bg-brand-blue-800 text-white text-xs font-semibold shadow-xs transition-all active:scale-95"
                        >
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                          <span>{isUrdu ? 'بلاک R-6 میپ کھولیں' : 'Open R-6 Maps'}</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : service.slug === 'diagnostic-centre' ? (
                <a
                  href="https://maps.app.goo.gl/MRR3fybKRixMeDNf6?g_st=aw"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-5 rounded-2xl bg-neutral-50 hover:bg-neutral-100/90 border border-neutral-200 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-brand-blue-700 shrink-0 mt-1" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className={isUrdu ? 'font-urdu font-bold text-base text-neutral-900' : 'font-bold text-base text-neutral-900'}>
                            {isUrdu ? service.roomInfoUr : service.roomInfoEn}
                          </h3>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-blue-100 text-brand-blue-800">
                            {isUrdu ? 'بلاک R-4' : 'Block R-4'}
                          </span>
                        </div>
                        <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 mt-1' : 'text-xs text-neutral-600 mt-1'}>
                          {isUrdu ? service.locationUr : service.locationEn}
                        </p>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-1 text-xs text-brand-blue-700 font-semibold group-hover:underline shrink-0">
                      <span>{isUrdu ? 'گوگل میپ' : 'Open Map'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </a>
              ) : (
                <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-brand-blue-700 shrink-0 mt-1" />
                    <div>
                      <h3 className={isUrdu ? 'font-urdu font-bold text-base text-neutral-900' : 'font-bold text-base text-neutral-900'}>
                        {isUrdu ? service.roomInfoUr : service.roomInfoEn}
                      </h3>
                      <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 mt-1' : 'text-xs text-neutral-600 mt-1'}>
                        {isUrdu ? service.locationUr : service.locationEn}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 6: Associated Department & Doctors - Spec 32 */}
          {service.slug !== 'radiology' && service.slug !== 'diagnostic-centre' && service.slug !== 'pharmacy' && (dept || doctors.length > 0) && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
                {isUrdu ? 'متعلقہ شعبہ و معالجین' : 'Supervising Department & Doctors'}
              </h2>
              {dept && (
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 mb-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-neutral-500 block">{isUrdu ? 'طبی شعبہ:' : 'Clinical Department:'}</span>
                    <h4 className={isUrdu ? 'font-urdu font-bold text-sm text-neutral-900' : 'font-bold text-sm text-neutral-900'}>
                      {isUrdu ? dept.nameUr : dept.nameEn}
                    </h4>
                  </div>
                  <Link
                    href={lHref(`/departments/${dept.slug}`)}
                    className="text-xs font-semibold text-brand-blue-700 hover:underline"
                  >
                    {isUrdu ? 'شعبہ دیکھیں' : 'View Department'} &rarr;
                  </Link>
                </div>
              )}

              {doctors.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  {doctors.slice(0, 2).map((doc) => (
                    <div key={doc.id} className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 flex items-center justify-between">
                      <div>
                        <h4 className={isUrdu ? 'font-urdu font-bold text-sm text-neutral-900' : 'font-bold text-sm text-neutral-900'}>
                          {isUrdu ? doc.nameUr : doc.nameEn}
                        </h4>
                        <p className={isUrdu ? 'font-urdu text-xs text-neutral-500' : 'text-xs text-neutral-500'}>
                          {isUrdu ? doc.designationUr : doc.designationEn}
                        </p>
                      </div>
                      <Link
                        href={lHref(`/doctors/${doc.slug}`)}
                        className="btn btn-xs btn-outline rounded-lg text-xs"
                      >
                        {isUrdu ? 'پروفائل' : 'Profile'}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 7: FAQs - Spec 32 */}
          {service.faqs && service.faqs.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
                {isUrdu ? 'اکثر پوچھے جانے والے سوالات' : 'Frequently Asked Questions'}
              </h2>
              <div className="space-y-3">
                {service.faqs.map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-neutral-50 border border-neutral-100">
                    <h4 className={isUrdu ? 'font-urdu font-bold text-sm text-neutral-900 mb-1' : 'font-bold text-sm text-neutral-900 mb-1'}>
                      {isUrdu ? faq.qUr : faq.qEn}
                    </h4>
                    <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 leading-relaxed' : 'text-xs text-neutral-600 leading-relaxed'}>
                      {isUrdu ? faq.aUr : faq.aEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 8: Direct Contact & Help - Spec 4 & 32 */}
          <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
                {isUrdu ? 'اس سروس کے متعلق رہنمائی یا سوال' : 'Questions about this Service?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
                {isUrdu
                  ? 'ہسپتال کے مرکزی نمبر پر رابطہ کر کے فیس، اوقات اور طریقہ کار کی مزید تصدیق کریں۔'
                  : 'Contact our hospital desk directly for fees, scheduling, or welfare fund assistance.'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
              <a
                href={`tel:${service.phone || HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
                className="btn btn-primary btn-md rounded-xl shrink-0 w-full sm:w-auto justify-center inline-flex items-center gap-2"
              >
                <Phone className="h-4 w-4" />
                <span dir="ltr">{service.phone || HOSPITAL_CONFIG.contacts.reception.displayNumber}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
