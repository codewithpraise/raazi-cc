import { getLocale, setRequestLocale } from 'next-intl/server'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { getCmsDepartments, getCmsDoctors } from '@/lib/cms'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import {
  Heart, Baby, Bone, Eye, Activity, Scissors, Brain,
  Shield, Stethoscope, Smile, Sparkles, ArrowRight,
  PhoneCall, CheckCircle2, MapPin, Clock, Building2,
  ChevronRight, Users
} from 'lucide-react'
import { cn } from '@/lib/utils'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'طبی شعبہ جات — الخدمت رازی ہسپتال راولپنڈی'
      : 'Clinical Departments Directory — Al-Khidmat Raazi Hospital',
    description: isUrdu
      ? 'راولپنڈی میں مستند طبی و جراحی شعبہ جات۔ امراض قلب، اطفال، گائنی، سرجری اور جدید آئی سی یو۔'
      : 'Explore clinical and surgical departments at Al-Khidmat Raazi Hospital Rawalpindi with certified specialists.',
  }
}

export default async function DepartmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const [departments, doctors] = await Promise.all([
    getCmsDepartments(),
    getCmsDoctors(),
  ])

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="container-site max-w-6xl">
          {/* Breadcrumb - Spec 110 */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-2.5 sm:mb-3" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-blue-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? 'طبی شعبہ جات' : 'Clinical Departments'}</span>
          </nav>

          {/* Header intro - Spec 29 */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-neutral-200/80 shadow-[0_4px_24px_rgba(0,0,0,0.03)] mb-6">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-50 text-brand-blue-700 mb-2.5 inline-block">
              {isUrdu ? 'طبی شعبہ جات کی رہنمائی' : 'Departmental Architecture'}
            </span>
            <h1 className={isUrdu ? 'font-urdu-heading text-2xl sm:text-4xl font-bold text-neutral-900 mb-2' : 'text-2xl sm:text-4xl font-bold text-neutral-900 mb-2'}>
              {isUrdu ? 'طبی و جراحی شعبہ جات' : 'Clinical & Surgical Departments'}
            </h1>
            <p className={isUrdu ? 'font-urdu text-sm sm:text-base text-neutral-600 leading-relaxed max-w-3xl mb-3' : 'text-sm sm:text-base text-neutral-600 leading-relaxed max-w-3xl mb-3'}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال راولپنڈی کے تمام فعال طبی شعبہ جات، ان کے سربراہان، کلینیکل سروسز اور ہسپتال میں ان کے درست مقامات کی تصدیق شدہ فہرست۔'
                : 'Raazi Hospital organizes patient care into dedicated clinical divisions led by certified consultants. Find department scope, clinical heads, timings, and exact floor locations.'}
            </p>
          </div>

          {/* Structured Department List - Spec 29 */}
          <div className="space-y-6 mb-10">
            {departments.map((dept) => {
              const docCount = doctors.filter((d) => d.departmentSlug === dept.slug).length
              return (
                <div
                  key={dept.id}
                  className="bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 shadow-2xs hover:shadow-xs hover:border-brand-blue-300 transition-all flex flex-col md:flex-row md:items-start justify-between gap-6"
                >
                  <div className="flex-1">
                    {/* Eyebrow & Badges */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-blue-50 text-brand-blue-800">
                        {isUrdu ? dept.subUr : dept.subEn}
                      </span>
                      {docCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-700 inline-flex items-center gap-1">
                          <Users className="w-3 h-3 text-neutral-500" />
                          <span>
                            {docCount} {isUrdu ? 'کنسلٹنٹس' : docCount === 1 ? 'Specialist' : 'Specialists'}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Department Title */}
                    <h2 className={isUrdu ? 'font-urdu-heading font-bold text-xl sm:text-2xl text-neutral-900 mb-2' : 'font-bold text-xl sm:text-2xl text-neutral-900 mb-2'}>
                      {isUrdu ? dept.nameUr : dept.nameEn}
                    </h2>

                    {/* Description */}
                    <p className={isUrdu ? 'font-urdu text-xs sm:text-sm text-neutral-600 leading-relaxed mb-5' : 'text-xs sm:text-sm text-neutral-600 leading-relaxed mb-5'}>
                      {isUrdu ? dept.descUr : dept.descEn}
                    </p>

                    {/* Clinical Scope Chips (What does it cover?) */}
                    <div className="mb-5">
                      <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-2">
                        {isUrdu ? 'طبی دائرہ کار و ٹیسٹ:' : 'Clinical Scope & Procedures:'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {(isUrdu ? dept.clinicalServicesUr : dept.clinicalServicesEn).map((srv, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue-600 shrink-0" />
                            <span className={isUrdu ? 'font-urdu' : ''}>{srv}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Matrix: Head, Location, Timings */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 text-xs">
                      <div>
                        <span className="text-neutral-400 block mb-0.5">{isUrdu ? 'سربراہ شعبہ:' : 'Clinical Head:'}</span>
                        <span className={isUrdu ? 'font-urdu font-bold text-neutral-900' : 'font-bold text-neutral-900'}>
                          {isUrdu ? dept.headUr : dept.headEn}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">{isUrdu ? 'مقام و فلور:' : 'Location:'}</span>
                        <span className="font-bold text-neutral-900 inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-brand-blue-700" />
                          <span>{isUrdu ? dept.locationUr : dept.locationEn}</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400 block mb-0.5">{isUrdu ? 'او پی ڈی اوقات:' : 'Timings:'}</span>
                        <span className={isUrdu ? 'font-urdu font-bold text-neutral-900' : 'font-bold text-neutral-900'}>
                          {isUrdu ? dept.timingUr : dept.timingEn}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-col sm:flex-row md:flex-col justify-between gap-3 shrink-0 md:w-48 pt-4 md:pt-0 border-t md:border-t-0 md:border-s md:ps-6 border-neutral-100">
                    <Link
                      href={lHref(`/departments/${dept.slug}`)}
                      className="btn btn-sm btn-primary rounded-xl text-xs font-semibold w-full justify-center inline-flex items-center gap-1.5"
                    >
                      <span>{isUrdu ? 'شعبے کی تفصیل' : 'View Department'}</span>
                      <ArrowRight className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
                    </Link>

                    <Link
                      href={lHref(`/doctors?department=${dept.slug}`)}
                      className="btn btn-sm btn-outline rounded-xl text-xs font-semibold w-full justify-center inline-flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-neutral-500" />
                      <span>{isUrdu ? 'ڈاکٹرز دیکھیں' : 'View Doctors'}</span>
                    </Link>

                    <a
                      href={`tel:${dept.phone}`}
                      className="text-xs text-center text-neutral-500 hover:text-brand-blue-700 font-mono py-1"
                      dir="ltr"
                    >
                      {dept.phone}
                    </a>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Truthful Contact Desk Bar - Spec 4 */}
          <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
                {isUrdu ? 'کسی شعبے کے متعلق فوری رہنمائی درکار ہے؟' : 'Need Assistance Finding a Department?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
                {isUrdu
                  ? 'ہسپتال کے مرکزی کاؤنٹر پر کال کر کے مطلوبہ شعبے، ڈاکٹر اور کمرے کی تصدیق کریں۔'
                  : 'Contact our central inquiry desk to confirm consultant schedules, room assignments, and registration.'}
              </p>
            </div>
            <a
              href={`tel:${HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
              className="btn btn-primary btn-md rounded-xl shrink-0 inline-flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <PhoneCall className="h-4 w-4" />
              <span dir="ltr">{HOSPITAL_CONFIG.contacts.reception.displayNumber}</span>
            </a>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
