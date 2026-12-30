import type { Metadata } from 'next'
import Link from 'next/link'
import { Phone, Clock, ArrowLeft, ArrowRight, HelpCircle } from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveDoorstepCardText, LiveStudioPhoneLink, LiveStudioText } from '@/components/cms/LiveStudioWidgets'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'ہوم سیمپلنگ | الخدمت رازی ہسپتال راولپنڈی'
      : 'Home Sampling | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'رازی ای-لیب آپ کے گھر سے لیب نمونے حاصل کرنے کی سہولت فراہم کرتی ہے۔ بکنگ کے لیے رابطہ کریں۔'
      : 'Raazi E-Lab collects lab samples from your home. Contact 0301-1106666 to book a home visit.',
  }
}

export default async function HomeSamplingPage({ params }: PageProps) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  return (
    <PageLayout>
      <div className="min-h-[70vh] pt-3 pb-12 sm:pt-4 sm:pb-16 bg-neutral-50 dark:bg-[#09090C]" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="container-site max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 mb-3 sm:mb-4" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-[#0061af] dark:hover:text-sky-400 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span className="opacity-40">/</span>
            <Link href={lHref('/e-services')} className="hover:text-[#0061af] dark:hover:text-sky-400 transition-colors">
              {isUrdu ? 'ہوم سروسز' : 'Home Services'}
            </Link>
            <span className="opacity-40">/</span>
            <span className="text-neutral-800 dark:text-zinc-200 font-semibold">
              {isUrdu ? 'ہوم سیمپلنگ' : 'Home Sampling'}
            </span>
          </nav>

          {/* Minimal Safe Content Card */}
          <div className="bg-white dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-8 sm:p-12 shadow-xs">
            
            {/* Header Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-sky-950/60 border border-blue-200/80 dark:border-sky-800 text-xs font-bold text-[#0061af] dark:text-sky-300 mb-6 select-none">
              <Clock className="w-3.5 h-3.5" />
              <span>
                <LiveDoorstepCardText cardId="elab" field="tag" isUrdu={isUrdu} fallback={isUrdu ? 'رازی ای-لیب' : 'Raazi E-Lab'} />
              </span>
            </div>

            {/* Page Title */}
            <h1 className={cn(
              'text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight mb-4',
              isUrdu && 'font-urdu-heading text-2xl sm:text-3xl leading-[1.6]'
            )}>
              <LiveDoorstepCardText cardId="elab" field="title" isUrdu={isUrdu} fallback={isUrdu ? 'ہوم سیمپلنگ' : 'Home Sampling'} />
            </h1>

            {/* Sourced Body Text */}
            <p className={cn(
              'text-base sm:text-lg text-neutral-700 dark:text-zinc-300 leading-relaxed mb-8',
              isUrdu && 'font-urdu text-base leading-relaxed'
            )}>
              <LiveDoorstepCardText
                cardId="elab"
                field="desc"
                isUrdu={isUrdu}
                fallback={isUrdu
                  ? 'رازی ای-لیب آپ کے گھر سے لیب نمونے (سیمپلز) حاصل کرنے کی سہولت فراہم کرتی ہے۔'
                  : 'Raazi E-Lab collects lab samples from your home.'}
              />
            </p>

            {/* Booking Callout */}
            <div className="rounded-2xl bg-neutral-50 dark:bg-zinc-900/50 border border-neutral-200 dark:border-zinc-800 p-6 sm:p-8 mb-8">
              <h2 className={cn(
                'text-sm sm:text-base font-bold text-neutral-900 dark:text-white mb-2',
                isUrdu && 'font-urdu-heading text-sm sm:text-base'
              )}>
                {isUrdu ? 'ہوم وزٹ بک کروانے کے لیے:' : 'To book a home visit:'}
              </h2>
              
              <p className={cn(
                'text-xs sm:text-sm text-neutral-600 dark:text-zinc-400 mb-5',
                isUrdu && 'font-urdu text-xs'
              )}>
                {isUrdu
                  ? 'نمائندے سے رابطہ کے لیے نیچے دیے گئے بٹن پر کلک کریں:'
                  : 'Call our dedicated service line to schedule your collection:'}
              </p>

              {/* Action Buttons: Call Button on top, WhatsApp Button directly below it */}
              <div className="flex flex-col gap-3 w-full sm:w-auto max-w-md">
                {/* Primary Call to Book CTA */}
                <LiveStudioPhoneLink
                  mode="tel"
                  cardId="elab"
                  studioKey="contactUan"
                  fallbackDisplay="051-111-122-333"
                  fallbackExt="ext 365"
                  prefixText={isUrdu ? 'کال کریں: ' : 'Call: '}
                  iconKind="phone"
                  iconClassName="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110"
                  className={cn(
                    'btn-awwwards-primary group inline-flex items-center justify-center gap-3 w-full px-6 py-3.5 rounded-xl font-bold text-sm sm:text-base cursor-pointer'
                  )}
                />

                {/* Direct WhatsApp CTA */}
                <LiveStudioPhoneLink
                  mode="whatsapp"
                  cardId="elab"
                  fallbackDisplay="0301-1106666"
                  prefixText={isUrdu ? 'واٹس ایپ: ' : 'WhatsApp: '}
                  iconKind="whatsapp"
                  iconClassName="w-5 h-5 fill-white shrink-0 transition-transform duration-200 group-hover:scale-110"
                  className={cn(
                    'btn-awwwards-emerald group inline-flex items-center justify-center gap-3 w-full px-6 py-3.5 rounded-xl font-bold text-sm sm:text-base cursor-pointer border border-white/20'
                  )}
                />
              </div>
            </div>

            {/* Sourced Operational Details (Data_information.docx + Client Clarification) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-neutral-100 dark:border-zinc-800/80 text-xs sm:text-sm">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-neutral-50/50 dark:bg-zinc-900/30 border border-neutral-100 dark:border-zinc-800/50">
                <Clock className="w-4 h-4 text-neutral-500 dark:text-zinc-400 mt-0.5 shrink-0" />
                <div>
                  <span className="block font-bold text-neutral-900 dark:text-white mb-0.5">
                    {isUrdu ? 'اوقاتِ کار' : 'Service Timings'}
                  </span>
                  <span className="text-neutral-600 dark:text-zinc-400">
                    <LiveStudioText
                      enKey="contactOpdHoursEn"
                      urKey="contactOpdHoursUr"
                      isUrdu={isUrdu}
                      fallback={isUrdu ? 'پیر تا ہفتہ: صبح ۸:۰۰ تا رات ۱۰:۰۰' : 'Monday – Saturday: 8:00 AM – 10:00 PM'}
                    />
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-neutral-50/50 dark:bg-zinc-900/30 border border-neutral-100 dark:border-zinc-800/50">
                <Phone className="w-4 h-4 text-neutral-500 dark:text-zinc-400 mt-0.5 shrink-0" />
                <div>
                  <span className="block font-bold text-neutral-900 dark:text-white mb-0.5">
                    {isUrdu ? 'براہ راست موبائل لائن' : 'Direct Mobile Line'}
                  </span>
                  <LiveStudioPhoneLink
                    mode="tel"
                    cardId="elab"
                    useCardWhatsappAsTel
                    fallbackDisplay="0301-1106666"
                    className="text-[#0061af] dark:text-sky-400 font-mono font-bold hover:underline"
                  />
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-neutral-50/50 dark:bg-zinc-900/30 border border-neutral-100 dark:border-zinc-800/50">
                <HelpCircle className="w-4 h-4 text-neutral-500 dark:text-zinc-400 mt-0.5 shrink-0" />
                <div>
                  <span className="block font-bold text-neutral-900 dark:text-white mb-0.5">
                    {isUrdu ? 'یو اے این ہیلپ لائن' : 'Hospital UAN Helpline'}
                  </span>
                  <LiveStudioPhoneLink
                    mode="tel"
                    studioKey="contactUan"
                    fallbackDisplay="051-111-122-333"
                    fallbackExt="ext 365"
                    className="text-[#0061af] dark:text-sky-400 font-mono font-bold hover:underline"
                  />
                </div>
              </div>
            </div>

            {/* Source Notice Flag */}
            <div className="mt-8 p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
              <span className="font-semibold">{isUrdu ? 'نوٹ: ' : 'Notice: '}</span>
              {isUrdu
                ? 'ٹیسٹ فیس، کوریج ایریا اور رپورٹس کی ترسیل سے متعلق تفصیلات ہسپتال ہیلپ لائن پر دستیابی کے مطابق فراہم کی جاتی ہیں۔'
                : 'Test schedules, coverage boundaries, and pricing are confirmed directly via the service helpline.'}
            </div>

          </div>

          {/* Navigation back */}
          <div className="mt-8 flex items-center justify-between">
            <Link
              href={lHref('/e-services')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0061af] dark:text-sky-400 hover:underline"
            >
              {isRTL ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isUrdu ? 'تمام ای-سروسز' : 'All E-Services'}</span>
            </Link>

            <Link
              href={lHref('/e-services/medicine-delivery')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              <span>{isUrdu ? 'ادویات کی ہوم ڈلیوری' : 'Medicine Home Delivery'}</span>
              {isRTL ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </Link>
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
