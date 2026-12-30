import type { Metadata } from 'next'
import Link from 'next/link'
import { Phone, Clock, FileText, ChevronRight, Sparkles, HelpCircle } from 'lucide-react'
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
      ? 'ہوم سروسز | الخدمت رازی ہسپتال راولپنڈی'
      : 'Home Services | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال کی ہوم سروسز: ہوم سیمپلنگ اور ادویات کی ہوم ڈلیوری۔'
      : 'Direct home healthcare services from Al-Khidmat Raazi Hospital: Home Sampling and Medicine Home Delivery.',
  }
}

export default async function EServicesIndexPage({ params }: PageProps) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  return (
    <PageLayout>
      <div className="min-h-[70vh] pt-3 pb-12 sm:pt-4 sm:pb-16 bg-neutral-50 dark:bg-[#09090C]" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="container-site max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 dark:text-zinc-400 mb-3 sm:mb-4" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-[#0061af] dark:hover:text-sky-400 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span className="opacity-40">/</span>
            <span className="text-neutral-800 dark:text-zinc-200 font-semibold">
              {isUrdu ? 'ہوم سروسز' : 'Home Services'}
            </span>
          </nav>

          {/* Page Header */}
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-sky-950/60 border border-blue-200/80 dark:border-sky-800 text-xs font-bold text-[#0061af] dark:text-sky-300 mb-4 select-none">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'الخدمت رازی ہوم سروسز' : 'Raazi Home Healthcare Services'}</span>
            </div>

            <h1 className={cn(
              'text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight mb-4',
              isUrdu && 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]'
            )}>
              {isUrdu ? 'ہوم سروسز' : 'Home Services'}
            </h1>

            <p className={cn(
              'text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed',
              isUrdu && 'font-urdu text-sm'
            )}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال راولپنڈی کی جانب سے مریضوں کی سہولت کے لیے گھر پر فراہم کی جانے والی طبی خدمات۔'
                : 'Direct home healthcare and support services provided by Al-Khidmat Raazi Hospital Rawalpindi.'}
            </p>
          </div>

          {/* Two Service Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            
            {/* Card 1: Home Sampling */}
            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-6 sm:p-8 shadow-xs flex flex-col justify-between hover:border-blue-300 dark:hover:border-zinc-700 transition-all">
              <div>
                <div className="h-12 w-12 rounded-2xl bg-blue-50 dark:bg-sky-950/60 border border-blue-200/70 dark:border-sky-800 flex items-center justify-center text-[#0061af] dark:text-sky-400 mb-5">
                  <Clock className="h-6 w-6" />
                </div>
                
                <div className="text-[11px] font-bold text-[#0061af] dark:text-sky-400 tracking-wider uppercase mb-1">
                  <LiveDoorstepCardText cardId="elab" field="tag" isUrdu={isUrdu} fallback={isUrdu ? 'رازی ای-لیب' : 'Raazi E-Lab'} />
                </div>

                <h2 className={cn(
                  'text-xl font-bold text-neutral-900 dark:text-white mb-2',
                  isUrdu && 'font-urdu-heading text-xl'
                )}>
                  <LiveDoorstepCardText cardId="elab" field="title" isUrdu={isUrdu} fallback={isUrdu ? 'ہوم سیمپلنگ' : 'Home Sampling'} />
                </h2>

                <p className={cn(
                  'text-xs sm:text-sm text-neutral-600 dark:text-zinc-300 mb-6 leading-relaxed',
                  isUrdu && 'font-urdu text-xs'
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
              </div>

              <div className="space-y-2.5 pt-4 border-t border-neutral-100 dark:border-zinc-800/80">
                <Link
                  href={lHref('/e-services/home-sampling')}
                  className={cn(
                    'btn-awwwards-primary group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm'
                  )}
                >
                  <span>{isUrdu ? 'تفصیلات دیکھیں' : 'View Service Details'}</span>
                  <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <LiveStudioPhoneLink
                  mode="tel"
                  cardId="elab"
                  studioKey="contactUan"
                  fallbackDisplay="051-111-122-333"
                  fallbackExt="ext 365"
                  prefixText={isUrdu ? 'کال کریں: ' : 'Call: '}
                  iconKind="phone"
                  iconClassName="w-3.5 h-3.5 text-[#0061af]"
                  className={cn(
                    'btn-awwwards-glass group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm'
                  )}
                />

                <LiveStudioPhoneLink
                  mode="whatsapp"
                  cardId="elab"
                  fallbackDisplay="0301-1106666"
                  prefixText={isUrdu ? 'واٹس ایپ: ' : 'WhatsApp: '}
                  iconKind="whatsapp"
                  iconClassName="w-4 h-4 fill-white shrink-0 transition-transform duration-200 group-hover:scale-110"
                  className={cn(
                    'btn-awwwards-emerald group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm border border-white/20'
                  )}
                />
              </div>
            </div>

            {/* Card 2: Medicine Home Delivery */}
            <div className="bg-white dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 p-6 sm:p-8 shadow-xs flex flex-col justify-between hover:border-emerald-300 dark:hover:border-zinc-700 transition-all">
              <div>
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-5">
                  <FileText className="h-6 w-6" />
                </div>
                
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tracking-wider uppercase mb-1">
                  <LiveDoorstepCardText cardId="pharmacy" field="tag" isUrdu={isUrdu} fallback={isUrdu ? 'رازی ای-فارمیسی' : 'Raazi E-Pharmacy'} />
                </div>

                <h2 className={cn(
                  'text-xl font-bold text-neutral-900 dark:text-white mb-2',
                  isUrdu && 'font-urdu-heading text-xl'
                )}>
                  <LiveDoorstepCardText cardId="pharmacy" field="title" isUrdu={isUrdu} fallback={isUrdu ? 'ادویات کی ہوم ڈلیوری' : 'Medicine Home Delivery'} />
                </h2>

                <p className={cn(
                  'text-xs sm:text-sm text-neutral-600 dark:text-zinc-300 mb-6 leading-relaxed',
                  isUrdu && 'font-urdu text-xs'
                )}>
                  <LiveDoorstepCardText
                    cardId="pharmacy"
                    field="desc"
                    isUrdu={isUrdu}
                    fallback={isUrdu
                      ? 'رازی ای-فارمیسی مریضوں کے گھر تک ادویات پہنچانے کی سہولت فراہم کرتی ہے۔'
                      : 'Raazi E-Pharmacy provides medicine delivery to your home.'}
                  />
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-neutral-100 dark:border-zinc-800/80">
                <Link
                  href={lHref('/e-services/medicine-delivery')}
                  className={cn(
                    'btn-awwwards-emerald group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm'
                  )}
                >
                  <span>{isUrdu ? 'تفصیلات دیکھیں' : 'View Service Details'}</span>
                  <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <LiveStudioPhoneLink
                  mode="tel"
                  cardId="pharmacy"
                  studioKey="contactUan"
                  fallbackDisplay="051-111-122-333"
                  fallbackExt="ext 365"
                  prefixText={isUrdu ? 'کال کریں: ' : 'Call: '}
                  iconKind="phone"
                  iconClassName="w-3.5 h-3.5 text-emerald-600"
                  className={cn(
                    'btn-awwwards-glass group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm'
                  )}
                />

                <LiveStudioPhoneLink
                  mode="whatsapp"
                  cardId="pharmacy"
                  fallbackDisplay="0301-1106666"
                  prefixText={isUrdu ? 'واٹس ایپ: ' : 'WhatsApp: '}
                  iconKind="whatsapp"
                  iconClassName="w-4 h-4 fill-white shrink-0 transition-transform duration-200 group-hover:scale-110"
                  className={cn(
                    'btn-awwwards-emerald group w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs sm:text-sm border border-white/20'
                  )}
                />
              </div>
            </div>

          </div>

          {/* Sourced General Info Banner */}
          <div className="rounded-2xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-sky-950/60 flex items-center justify-center text-[#0061af] dark:text-sky-400 shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-neutral-900 dark:text-white">
                  {isUrdu ? 'ہسپتال او پی ڈی اوقات و جنرل ہیلپ لائن' : 'OPD Timings & Hospital Helpline'}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
                  <LiveStudioText
                    enKey="contactOpdHoursEn"
                    urKey="contactOpdHoursUr"
                    isUrdu={isUrdu}
                    fallback={isUrdu ? 'پیر تا ہفتہ صبح ۸:۰۰ تا رات ۱۰:۰۰ بجے' : 'Monday – Saturday: 8:00 AM – 10:00 PM'}
                  />
                </div>
              </div>
            </div>

            <LiveStudioPhoneLink
              mode="tel"
              studioKey="contactUan"
              fallbackDisplay="051-111-122-333"
              prefixText={isUrdu ? 'یو اے این ' : 'UAN '}
              iconKind="phone"
              iconClassName="w-3.5 h-3.5 text-[#0061af]"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-zinc-800 hover:bg-neutral-200 dark:hover:bg-zinc-750 text-neutral-800 dark:text-white font-mono text-xs font-bold transition-colors"
            />
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
