import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { Home, AlertCircle, Search, Stethoscope, Layers, MapPin, Phone } from 'lucide-react'
import { getLocale } from 'next-intl/server'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'

export const metadata: Metadata = {
  title: 'Page Not Found — Raazi Hospital',
  robots: { index: false, follow: false },
}

export default async function NotFoundPage() {
  const locale = (await getLocale()) || 'en'
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  return (
    <PageLayout>
      <div className={cn(
        'flex flex-col items-center justify-center min-h-[65vh] text-center px-4 py-16 sm:py-24',
        isRTL && 'text-right items-center'
      )}>
        <div className="h-16 w-16 rounded-2xl bg-brand-blue-50 dark:bg-brand-navy-950/60 flex items-center justify-center mb-6 border border-brand-blue-100 dark:border-brand-navy-800">
          <AlertCircle className="h-8 w-8 text-brand-blue-700 dark:text-sky-400" aria-hidden />
        </div>

        <h1 className={cn(
          'text-neutral-900 dark:text-white',
          isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold leading-[2]' : 'text-3xl sm:text-4xl font-bold tracking-tight'
        )}>
          {isUrdu ? 'صفحہ دستیاب نہیں ہے' : 'Page Not Found'}
        </h1>

        <p className={cn(
          'mt-3 max-w-lg text-neutral-600 dark:text-zinc-400',
          isUrdu ? 'font-urdu text-sm sm:text-base leading-relaxed' : 'text-sm sm:text-base leading-relaxed'
        )}>
          {isUrdu
            ? 'آپ جو صفحہ تلاش کر رہے ہیں وہ موجود نہیں ہے یا اس کا پتہ تبدیل کر دیا گیا ہے۔ آپ نیچے دیے گئے اہم لنکس یا سرچ کے ذریعے رہنمائی حاصل کر سکتے ہیں۔'
            : "The page you're looking for doesn't exist or may have moved. You can find what you need by searching or visiting our core hospital directories below."
          }
        </p>

        {/* Quick Search Action - Spec 85 */}
        <div className="mt-6 w-full max-w-md">
          <form action={localizedHref('/search')} method="GET" className="relative flex items-center">
            <Search className={cn('absolute w-4 h-4 text-neutral-400 dark:text-zinc-500 pointer-events-none', isRTL ? 'right-4' : 'left-4')} />
            <input
              type="text"
              name="q"
              placeholder={isUrdu ? 'ڈاکٹرز، سروسز یا فلور تلاش کریں...' : 'Search doctors, services, or locations...'}
              className={cn(
                'w-full py-3 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-300 dark:border-zinc-800 text-xs sm:text-sm text-neutral-900 dark:text-white shadow-2xs focus:ring-2 focus:ring-brand-blue-500 dark:focus:ring-sky-500 focus:outline-none',
                isRTL ? 'pr-11 pl-4 font-urdu' : 'pl-11 pr-4'
              )}
            />
          </form>
        </div>

        {/* Core Hospital Destinations - Spec 85: Doctors, Services, Locations, Home */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl">
          <Link
            href={localizedHref('/doctors')}
            className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-brand-blue-500 dark:hover:border-sky-500 hover:shadow-xs transition-all flex flex-col items-center gap-1.5"
          >
            <Stethoscope className="w-5 h-5 text-brand-blue-700 dark:text-sky-400" />
            <span className={cn('text-xs font-semibold text-neutral-900 dark:text-zinc-200', isUrdu && 'font-urdu')}>
              {isUrdu ? 'ماہر ڈاکٹرز' : 'Doctors'}
            </span>
          </Link>

          <Link
            href={localizedHref('/services')}
            className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-brand-blue-500 dark:hover:border-sky-500 hover:shadow-xs transition-all flex flex-col items-center gap-1.5"
          >
            <Layers className="w-5 h-5 text-brand-blue-700 dark:text-sky-400" />
            <span className={cn('text-xs font-semibold text-neutral-900 dark:text-zinc-200', isUrdu && 'font-urdu')}>
              {isUrdu ? 'طبی سہولیات' : 'Services'}
            </span>
          </Link>

          <Link
            href={localizedHref('/locations')}
            className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-brand-blue-500 dark:hover:border-sky-500 hover:shadow-xs transition-all flex flex-col items-center gap-1.5"
          >
            <MapPin className="w-5 h-5 text-brand-blue-700 dark:text-sky-400" />
            <span className={cn('text-xs font-semibold text-neutral-900 dark:text-zinc-200', isUrdu && 'font-urdu')}>
              {isUrdu ? 'ہسپتال کے مقامات' : 'Locations'}
            </span>
          </Link>

          <Link
            href={localizedHref('/')}
            className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-brand-blue-500 dark:hover:border-sky-500 hover:shadow-xs transition-all flex flex-col items-center gap-1.5"
          >
            <Home className="w-5 h-5 text-brand-blue-700 dark:text-sky-400" />
            <span className={cn('text-xs font-semibold text-neutral-900 dark:text-zinc-200', isUrdu && 'font-urdu')}>
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </span>
          </Link>
        </div>

        {/* Reception Support Line */}
        <div className="mt-8 text-xs text-neutral-500 dark:text-zinc-400 flex items-center gap-2">
          <span>{isUrdu ? 'اگر رہنمائی درکار ہو تو ہسپتال رابطہ کریں:' : 'Need immediate help? Call reception desk:'}</span>
          <a
            href={`tel:${HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
            className="font-bold text-brand-blue-700 dark:text-sky-400 hover:underline"
            dir="ltr"
          >
            {HOSPITAL_CONFIG.contacts.reception.displayNumber}
          </a>
        </div>
      </div>
    </PageLayout>
  )
}
