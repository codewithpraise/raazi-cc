import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG, WHATSAPP_TIMINGS_CHANNEL_URL } from '@/lib/business-logic/hospital-config'
import { getDepartmentBySlug, DEPARTMENTS_DATA } from '@/lib/data/departments'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { SERVICES_DATA } from '@/lib/data/services'
import {
  getCmsDepartmentBySlug,
  getCmsDepartments,
  getCmsDoctors,
  getCmsServices,
} from '@/lib/cms'
import { setRequestLocale } from 'next-intl/server'
import {
  Stethoscope, Clock, MapPin, Phone, ShieldCheck,
  CheckCircle2, ChevronRight, Calendar, ArrowLeft,
  Building2, Users, HelpCircle, ExternalLink
} from 'lucide-react'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export const revalidate = 60

export async function generateStaticParams() {
  const cmsDepts = await getCmsDepartments()
  const uniqueSlugs = Array.from(
    new Set([
      ...DEPARTMENTS_DATA.map((d) => d.slug),
      ...cmsDepts.map((d) => d.slug),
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
  const dept = await getCmsDepartmentBySlug(slug)

  if (!dept) {
    return {
      title: `${isUrdu ? 'طبی شعبہ' : 'Clinical Department'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    }
  }

  return {
    title: `${isUrdu ? dept.nameUr : dept.nameEn} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu ? dept.descUr : dept.descEn,
  }
}

export default async function DepartmentDetailPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)
  const dept = await getCmsDepartmentBySlug(slug)

  if (!dept) {
    notFound()
  }

  // Fetch CMS data with static fallback
  const [doctors, services, allDepts] = await Promise.all([
    getCmsDoctors(),
    getCmsServices(),
    getCmsDepartments(),
  ])

  // Find associated doctors and services
  const deptDoctors = doctors.filter((doc) => doc.departmentSlug === dept.slug)
  const deptServices = services.filter((srv) => srv.departmentSlug === dept.slug)
  const relatedDepts = (allDepts.length > 0 ? allDepts : DEPARTMENTS_DATA).filter((d) => d.slug !== dept.slug).slice(0, 4)

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="container-site max-w-5xl">
          {/* Breadcrumbs - Spec 110 */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-2.5 sm:mb-3" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-blue-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span aria-hidden>/</span>
            <Link href={lHref('/departments')} className="hover:text-brand-blue-700 transition-colors">
              {isUrdu ? 'طبی شعبہ جات' : 'Departments'}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? dept.nameUr : dept.nameEn}</span>
          </nav>

          {/* Department Hero Section - Spec 30 */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-8">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-50 text-brand-blue-700">
                {isUrdu ? dept.subUr : dept.subEn}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700 inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>{isUrdu ? dept.locationUr : dept.locationEn}</span>
              </span>
            </div>

            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-5xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-5xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? dept.nameUr : dept.nameEn}
            </h1>

            <p className={isUrdu ? 'font-urdu text-base sm:text-lg text-neutral-600 leading-relaxed mb-8' : 'text-base sm:text-lg text-neutral-600 leading-relaxed mb-8'}>
              {isUrdu ? dept.descUr : dept.descEn}
            </p>

            {/* Structured Info Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-neutral-50 border border-neutral-200/80 text-xs">
              <div>
                <span className="text-neutral-500 block mb-1 font-medium">{isUrdu ? 'سربراہ شعبہ:' : 'Clinical Head:'}</span>
                <span className={isUrdu ? 'font-urdu font-bold text-neutral-900 text-sm' : 'font-bold text-neutral-900 text-sm'}>
                  {isUrdu ? dept.headUr : dept.headEn}
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block mb-1 font-medium">{isUrdu ? 'او پی ڈی اوقات:' : 'OPD Timings:'}</span>
                <span className={isUrdu ? 'font-urdu font-bold text-neutral-900 text-sm' : 'font-bold text-neutral-900 text-sm'}>
                  {isUrdu ? dept.timingUr : dept.timingEn}
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block mb-1 font-medium">{isUrdu ? 'رابطہ و ہیلپ لائن:' : 'Direct Inquiry Line:'}</span>
                <a
                  href={`tel:${dept.phone}`}
                  className="font-bold text-brand-blue-700 hover:underline text-sm inline-flex items-center gap-1.5"
                  dir="ltr"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{dept.phone}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Section 2: What We Provide (Specialized Clinical Capabilities) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'اس شعبے کی اہم طبی خدمات و ٹیسٹ' : 'What We Provide: Clinical Scope'}
            </h2>
            <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 mb-6' : 'text-sm text-neutral-600 mb-6'}>
              {isUrdu
                ? 'تمام طبی خدمات مستند معالجین اور جدید ترین تشخیصی طریقہ کار کے تحت فراہم کی جاتی ہیں۔'
                : 'All diagnostic protocols and procedures are conducted by certified medical specialists following verified clinical standards.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(isUrdu ? dept.clinicalServicesUr : dept.clinicalServicesEn).map((srv, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-50 text-xs sm:text-sm text-neutral-800 border border-neutral-100">
                  <CheckCircle2 className="h-4 w-4 text-brand-blue-600 shrink-0 mt-0.5" />
                  <span className={isUrdu ? 'font-urdu leading-relaxed' : 'leading-relaxed'}>{srv}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Credentialed Doctors in this Department */}
          {deptDoctors.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900' : 'text-2xl font-bold text-neutral-900'}>
                    {isUrdu ? 'اس شعبے کے ماہر معالجین' : 'Consultants & Specialists'}
                  </h2>
                  <p className={isUrdu ? 'font-urdu text-xs text-neutral-500 mt-1' : 'text-xs text-neutral-500 mt-1'}>
                    {isUrdu ? 'پی ایم ڈی سی سے تصدیق شدہ ماہرین' : 'PMDC-registered senior clinical faculty'}
                  </p>
                </div>
                <Link
                  href={lHref(`/doctors?department=${dept.slug}`)}
                  className="text-xs font-semibold text-brand-blue-700 hover:text-brand-blue-800 inline-flex items-center gap-1"
                >
                  <span>{isUrdu ? 'تمام ڈاکٹرز دیکھیں' : 'View all'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {deptDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-5 rounded-2xl border border-neutral-200 bg-neutral-50/50 hover:bg-neutral-50 hover:border-neutral-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <h3 className={isUrdu ? 'font-urdu font-bold text-base text-neutral-900' : 'font-bold text-base text-neutral-900'}>
                            {isUrdu ? doc.nameUr : doc.nameEn}
                          </h3>
                          <p className={isUrdu ? 'font-urdu text-xs text-brand-blue-700' : 'text-xs text-brand-blue-700 font-medium'}>
                            {isUrdu ? doc.designationUr : doc.designationEn}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-neutral-600 mb-3 font-mono">
                        {doc.qualifications}
                      </p>
                      <div className="text-xs text-neutral-600 dark:text-zinc-300 flex items-center justify-between gap-1.5 mb-4 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <Clock className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
                          <span className="font-semibold text-neutral-800 dark:text-zinc-200 truncate">
                            {doc.scheduleEn && !doc.scheduleEn.includes('Hospital Desk')
                              ? (isUrdu ? (doc.scheduleUr || doc.scheduleEn) : doc.scheduleEn)
                              : (isUrdu ? 'اوقات: رابطہ ہسپتال ڈیسک' : 'Timings: Inquire at Desk')}
                          </span>
                        </div>
                        <a
                          href={WHATSAPP_TIMINGS_CHANNEL_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline transition-colors flex items-center gap-1 text-[11px] shrink-0"
                          title={isUrdu ? 'واٹس ایپ چینل پر لائیو اوقات کار دیکھیں' : 'View Live Timings on WhatsApp'}
                        >
                          <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                        </a>
                      </div>
                    </div>

                    <Link
                      href={lHref(`/doctors/${doc.slug}`)}
                      className="btn btn-sm btn-outline rounded-xl w-full justify-center text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>{isUrdu ? 'مکمل پروفائل دیکھیں' : 'View Doctor Profile'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Associated Services */}
          {deptServices.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
                {isUrdu ? 'متعلقہ تشخیصی و علاج کی سہولیات' : 'Associated Hospital Services'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {deptServices.map((srv) => (
                  <div key={srv.id} className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 flex items-start justify-between gap-3">
                    <div>
                      <h3 className={isUrdu ? 'font-urdu font-bold text-sm text-neutral-900' : 'font-bold text-sm text-neutral-900'}>
                        {isUrdu ? srv.nameUr : srv.nameEn}
                      </h3>
                      <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 mt-1' : 'text-xs text-neutral-600 mt-1'}>
                        {isUrdu ? srv.plainDescriptionUr : srv.plainDescriptionEn}
                      </p>
                    </div>
                    <Link
                      href={lHref(`/services/${srv.slug}`)}
                      className="text-xs font-semibold text-brand-blue-700 hover:underline shrink-0 mt-1"
                    >
                      {isUrdu ? 'تفصیل' : 'Details'} &rarr;
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 5: Location Context & Navigation - Spec 30 */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-2' : 'text-2xl font-bold text-neutral-900 mb-2'}>
              {isUrdu ? 'ہسپتال میں شعبے کا درست مقام' : 'Finding this Department'}
            </h2>
            <p className={isUrdu ? 'font-urdu text-xs text-neutral-500 mb-6' : 'text-xs text-neutral-500 mb-6'}>
              {isUrdu ? 'ہسپتال آمد پر رہنمائی کے لیے درست عمارت و فلور' : 'Exact building, floor and wing guidance for visitors'}
            </p>

            <div className="p-5 rounded-2xl bg-brand-blue-50/50 border border-brand-blue-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-brand-blue-700 shrink-0 mt-1" />
                <div>
                  <h4 className={isUrdu ? 'font-urdu font-bold text-sm text-neutral-900' : 'font-bold text-sm text-neutral-900'}>
                    {isUrdu ? dept.locationUr : dept.locationEn}
                  </h4>
                  <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 mt-0.5' : 'text-xs text-neutral-600 mt-0.5'}>
                    {isUrdu
                      ? 'مرکزی لفٹ یا سیڑھیوں کے ذریعے پہلی منزل پر تشریف لائیں اور سائن بورڈ کی پیروی کریں۔'
                      : 'Accessible via Central Elevators and Main Stairwell. Wayfinding signs posted at each landing.'}
                  </p>
                </div>
              </div>
              <Link
                href={lHref(`/locations/${dept.facilitySlug}/${dept.buildingSlug}/${dept.floorSlug}`)}
                className="btn btn-sm btn-primary rounded-xl shrink-0 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>{isUrdu ? 'فلور کا نقشہ دیکھیں' : 'View Floor Plan'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Section 6: FAQs - Spec 30 */}
          {dept.faqs && dept.faqs.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs mb-8">
              <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
                {isUrdu ? 'اکثر پوچھے جانے والے سوالات' : 'Frequently Asked Questions'}
              </h2>
              <div className="space-y-3">
                {dept.faqs.map((faq, idx) => (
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

          {/* Section 7: Related Departments - Spec 30 */}
          <div className="mb-8">
            <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-4' : 'text-lg font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'دیگر اہم طبی شعبہ جات' : 'Other Clinical Departments'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {relatedDepts.map((d) => (
                <Link
                  key={d.id}
                  href={lHref(`/departments/${d.slug}`)}
                  className="p-4 rounded-2xl bg-white border border-neutral-200 hover:border-brand-blue-500 hover:shadow-xs transition-all block text-center"
                >
                  <span className={isUrdu ? 'font-urdu font-semibold text-xs text-neutral-900 block' : 'font-semibold text-xs text-neutral-900 block'}>
                    {isUrdu ? d.nameUr : d.nameEn}
                  </span>
                  <span className="text-[11px] text-neutral-400 mt-1 block">
                    {isUrdu ? 'تفصیل دیکھیں' : 'View scope'} &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Section 8: Truthful Contact / Reception Action - Spec 4 & 30 */}
          <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
                {isUrdu ? 'اس شعبے میں معائنے کی رہنمائی یا ٹوکن حاصل کریں' : 'Need Consultation or OPD Timings?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
                {isUrdu
                  ? 'ہسپتال کے مرکزی کاؤنٹر پر کال کر کے معالج کا آج کا شیڈول معلوم کریں اور پیشگی ٹوکن حاصل کریں۔'
                  : 'Contact our central OPD registration desk to verify today’s consultant roster and obtain an OPD token.'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
              <a
                href={`tel:${HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
                className="btn btn-primary btn-md rounded-xl shrink-0 w-full sm:w-auto justify-center inline-flex items-center gap-2"
              >
                <Phone className="h-4 w-4" />
                <span dir="ltr">{HOSPITAL_CONFIG.contacts.reception.displayNumber}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
