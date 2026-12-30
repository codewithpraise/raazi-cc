import Link from 'next/link'
import Image from 'next/image'
import {
  Building2,
  ShieldCheck,
  Heart,
  Users,
  Award,
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Activity,
  Stethoscope
} from 'lucide-react'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { cn } from '@/lib/utils'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveStudioText, LiveStudioPhoneLink, LiveDynamicSectionsList } from '@/components/cms/LiveStudioWidgets'
import { getCmsPageBySlug, getCmsHomepage, getCmsAboutPageData, getCmsAboutSections } from '@/lib/cms'

import { ImpactSection } from '@/components/sections/ImpactSection'
import { setRequestLocale } from 'next-intl/server'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'ہمارے بارے میں — الخدمت رازی ہسپتال راولپنڈی'
      : 'About Us — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? '۲۰۰۶ سے راولپنڈی میں معیاری اور نادار مریضوں کے لیے فلاحی طبی خدمات۔ ۲۵۰ بستر اور ۱۳۰ سے زائد ماہر معالجین۔'
      : 'Al-Khidmat Raazi Hospital began its journey in 2006. Serving Rawalpindi with 250 beds, non-profit cost-only healthcare, and care Fi Sabeelillah for the needy.',
  }
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  const activeLocale = isUrdu ? 'ur' : 'en'
  const [cmsPage, cmsHomepage, cmsAbout, aboutSections] = await Promise.all([
    getCmsPageBySlug('about', activeLocale),
    getCmsHomepage(activeLocale),
    getCmsAboutPageData(),
    getCmsAboutSections(),
  ])

  const values = [
    {
      icon: <Heart className="h-6 w-6 text-brand-red-700" />,
      titleEn: 'Humanity First',
      titleUr: 'انسانیت اولین ترجیح',
      descEn: 'Every human being deserves dignified, high-standard healthcare regardless of their financial means.',
      descUr: 'ہر انسان کا بنیادی حق ہے کہ اسے بغیر مالی تفریق کے عزت اور معیاری علاج کی سہولت ملے۔',
    },
    {
      icon: <ShieldCheck className="h-6 w-6 text-brand-blue-600" />,
      titleEn: 'Clinical Excellence & PHC Certified',
      titleUr: 'طبی معیار اور پی ایچ سی لائسنس',
      descEn: 'Licensed by Punjab Healthcare Commission (PHC Licensed, Regular Category-I License 2025) adhering to strict infection control and safety.',
      descUr: 'پنجاب ہیلتھ کیئر کمیشن سے باقاعدہ تصدیق شدہ (ریگولر کیٹیگری-۱ لائسنس ۲۰۲۵)، صفائی اور جراثیم سے پاک ماحول کے سخت ضوابط۔',
    },
    {
      icon: <Users className="h-6 w-6 text-emerald-600" />,
      titleEn: 'Alkhidmat Foundation Backing',
      titleUr: 'الخدمت فاؤنڈیشن کی پشت پناہی',
      descEn: "Pakistan's most trusted humanitarian network ensures full financial transparency and donor trust.",
      descUr: 'پاکستان کے سب سے معتبر فلاحی ادارے کی نگرانی میں شفاف نظام اور عوامی خدمت کا جذبہ۔',
    },
    {
      icon: <Activity className="h-6 w-6 text-amber-600" />,
      titleEn: '24/7 Lifesaving Readiness',
      titleUr: 'چوبیس گھنٹے ہنگامی طبی تیاری',
      descEn: 'Round-the-clock emergency, digital imaging, critical ICU, and cardiac monitor stations always active.',
      descUr: 'چوبیس گھنٹے ایکٹو ایمرجنسی، ڈیجیٹل ایکسرے، سی ٹی اسکین، لیبارٹری اور جدید آئی سی یو۔',
    },
  ]

  return (
    <PageLayout>
      <div className={cn('min-h-screen bg-neutral-50/50 pb-20', isRTL && 'text-right')}>
      {/* Editorial Header & Breadcrumb (Patch Q.1: Al-Khidmat Raazi Hospital Rawalpindi — At a glance) */}
      <section className="bg-white border-b border-neutral-200/80 pt-3 pb-10 sm:pt-4 sm:pb-14">
        <div className="container-site">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-3 sm:mb-4 flex items-center gap-2 text-xs text-neutral-500 font-medium">
            <Link href={lHref('/')} className="hover:text-brand-red-700 transition-colors">
              {isUrdu ? 'ہوم' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 font-semibold">{isUrdu ? 'ہمارے بارے میں' : 'About Us'}</span>
          </nav>

          <div className="max-w-4xl">
            {/* Small eyebrow tag/badge above heading */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-red-50 border border-brand-red-100 text-brand-red-700 text-xs font-semibold mb-4">
              <Building2 className="h-3.5 w-3.5" aria-hidden />
              <span>{isUrdu ? 'الخدمت رازی ہسپتال راولپنڈی' : 'Al-Khidmat Raazi Hospital Rawalpindi'}</span>
            </div>

            {/* Heading (Q.1) */}
            <h1 className={cn(
              'font-bold text-neutral-950 tracking-tight',
              isUrdu ? 'font-urdu-heading text-3xl sm:text-4xl md:text-5xl leading-[1.6]' : 'heading-display text-3xl sm:text-4xl md:text-5xl'
            )}>
              <LiveStudioText
                enKey="aboutTitleEn"
                urKey="aboutTitleUr"
                isUrdu={isUrdu}
                fallback={cmsPage?.title || (isUrdu ? cmsAbout.titleUr : cmsAbout.titleEn)}
              />
            </h1>

            {/* Body (Q.1 Verbatim from client with verified brand spelling 'Alkhidmat') */}
            <p className={cn(
              'mt-6 text-neutral-700 dark:text-zinc-300 text-base sm:text-lg leading-relaxed sm:leading-8',
              isUrdu && 'font-urdu text-base sm:text-lg leading-[2.2]'
            )}>
              <LiveStudioText
                enKey="aboutIntroEn"
                urKey="aboutIntroUr"
                isUrdu={isUrdu}
                fallback={cmsPage?.excerpt || (isUrdu ? cmsAbout.introUr : cmsAbout.introEn)}
              />
            </p>
          </div>
        </div>
      </section>

      {/* ── IMPACT REPORT SECTION (PATCH Q.3 & R.2: DIRECTLY BELOW HERO, 20 YEARS HEADING) ── */}
      <ImpactSection
        locale={locale}
        titleEn="20 Years of Patient Dignity and Life-Saving Impact"
        titleUr="انسانی وقار اور خدمتِ خلق کا ۲۰ سالہ سفر"
        className="bg-white border-b border-neutral-200/80 pt-8 sm:pt-12 pb-6 sm:pb-8"
        cmsData={cmsHomepage}
      />

      {/* Institutional Story & Healthcare Mission */}
      <section className="container-site pt-6 pb-12 sm:pt-8 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="text-xs uppercase font-bold tracking-widest text-brand-blue-600">
              {isUrdu ? 'ہمارا مشن اور تاریخ' : 'Our Heritage & Mission'}
            </span>
            <h2 className={cn(
              'font-bold text-neutral-950',
              isUrdu ? 'font-urdu text-2xl sm:text-3xl leading-[1.8]' : 'text-3xl sm:text-4xl'
            )}>
              <LiveStudioText
                enKey="aboutHeritageHeadingEn"
                urKey="aboutHeritageHeadingUr"
                isUrdu={isUrdu}
                fallback={isUrdu ? cmsAbout.heritageHeadingUr : cmsAbout.heritageHeadingEn}
              />
            </h2>
            <div className={cn('text-neutral-600 space-y-4 text-base leading-relaxed', isUrdu && 'font-urdu text-base leading-[2.1]')}>
              <p>
                <LiveStudioText
                  enKey="aboutHeritageBodyEn"
                  urKey="aboutHeritageBodyUr"
                  isUrdu={isUrdu}
                  fallback={isUrdu ? cmsAbout.heritageBodyUr : cmsAbout.heritageBodyEn}
                />
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href={lHref('/doctors')}
                className="btn btn-primary rounded-xl px-6 py-3 font-semibold inline-flex items-center gap-2"
              >
                <span>{isUrdu ? 'ہمارے ڈاکٹرز دیکھیں' : 'Meet Our Specialists'}</span>
                <Arrow className="h-4 w-4" />
              </Link>
              <Link
                href={lHref('/locations')}
                className="btn btn-secondary rounded-xl px-6 py-3 font-semibold inline-flex items-center gap-2"
              >
                <span>{isUrdu ? 'ہسپتال کا پتہ اور سہولتیں' : 'Hospital Facilities'}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-neutral-200/90 p-8 shadow-sm">
            <div className="flex items-center gap-3 pb-6 border-b border-neutral-100">
              <Award className="h-8 w-8 text-brand-red-700 shrink-0" />
              <div>
                <h3 className={cn('font-bold text-neutral-900', isUrdu ? 'font-urdu text-urdu-base' : 'text-base')}>
                  <LiveStudioText
                    enKey="aboutPhcHeadingEn"
                    urKey="aboutPhcHeadingUr"
                    isUrdu={isUrdu}
                    fallback={isUrdu ? 'پنجاب ہیلتھ کیئر کمیشن سے منظور شدہ' : 'Punjab Healthcare Commission Certified'}
                  />
                </h3>
                <span className="text-xs text-neutral-500 font-mono">
                  <LiveStudioText
                    enKey="licensesPhcEn"
                    isUrdu={false}
                    fallback="PHC Licensed, Regular Category-I License 2025"
                  />
                </span>
              </div>
            </div>

            <ul className="mt-6 space-y-4">
              {[
                { en: 'Regular clinical quality audits and sterilization protocols', ur: 'باقاعدہ سٹرلائزیشن اور کلینیکل آڈٹ پروٹوکول' },
                { en: 'Verified consultant doctors with PMDC / PMC registration', ur: 'پی ایم ڈی سی سے تصدیق شدہ قابل ماہر ڈاکٹرز' },
                { en: 'Subsidized pharmacy providing authentic medicines at cost price', ur: 'مستند اور تصدیق شدہ ادویات مناسب نرخوں پر دستیابی' },
                { en: 'Dedicated Zakat Shariah Committee for patient welfare vetting', ur: 'شریعہ کے مطابق نادار مریضوں کی امداد کے لیے کمیٹی' },
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className={cn('text-sm text-neutral-700', isUrdu && 'font-urdu text-urdu-sm leading-[1.8]')}>
                    {isUrdu ? item.ur : item.en}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-8 pt-6 border-t border-neutral-100 bg-red-50/60 -mx-8 -mb-8 p-6 rounded-b-3xl flex items-center justify-between gap-4">
              <div>
                <div className={cn('text-xs text-red-900 font-bold', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'ہنگامی رابطہ ۲۴ گھنٹے' : '24/7 Hospital Helpline'}
                </div>
                <div dir="ltr" className="text-sm font-sans font-bold text-red-800">
                  <LiveStudioText
                    enKey="emergencyPhone"
                    isUrdu={false}
                    fallback={HOSPITAL_CONFIG.contacts.emergency.displayNumber}
                  />
                </div>
              </div>
              <LiveStudioPhoneLink
                mode="tel"
                studioKey="emergencyPhone"
                fallbackDisplay={HOSPITAL_CONFIG.contacts.emergency.displayNumber}
                displayText={isUrdu ? 'کال کریں' : 'Call'}
                iconKind="phone"
                iconClassName="h-4 w-4"
                className="btn btn-sm bg-brand-red-700 text-white rounded-xl font-bold px-4 py-2 hover:bg-brand-red-800"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Values & Standards */}
      <section className="bg-white border-y border-neutral-200/80 pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <span className="text-xs uppercase font-bold tracking-widest text-brand-blue-600">
              {isUrdu ? 'ہمارے بنیادی اصول' : 'Our Guiding Principles'}
            </span>
            <h2 className={cn(
              'font-bold text-neutral-950 mt-2',
              isUrdu ? 'font-urdu text-2xl sm:text-3xl leading-[1.8]' : 'text-3xl'
            )}>
              {isUrdu ? 'جس پر رازی ہسپتال کی بنیاد ہے' : 'Standards That Govern Our Care'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {values.map((v, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-neutral-200/80 bg-neutral-50/50 hover:bg-white hover:shadow-md transition-all"
              >
                <div className="h-12 w-12 rounded-xl bg-white border border-neutral-200/80 flex items-center justify-center shadow-xs mb-4">
                  {v.icon}
                </div>
                <h3 className={cn('font-bold text-neutral-900 text-lg', isUrdu && 'font-urdu text-urdu-base')}>
                  {isUrdu ? v.titleUr : v.titleEn}
                </h3>
                <p className={cn('text-sm text-neutral-600 mt-2 leading-relaxed', isUrdu && 'font-urdu text-urdu-sm leading-[1.8]')}>
                  {isUrdu ? v.descUr : v.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic CMS Sections Configured via Studio */}
      <LiveDynamicSectionsList
        studioKey="aboutSections"
        initialSections={aboutSections}
        isUrdu={isUrdu}
        accent="red"
        outerSectionClassName="container-site py-12 sm:py-16"
        headingLabel={isUrdu ? 'اضافی معلومات و اعلانات' : 'Featured Sections & Institutional Updates'}
      />
      </div>
    </PageLayout>
  )
}
