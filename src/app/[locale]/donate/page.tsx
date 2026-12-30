import Link from 'next/link'
import { Heart } from 'lucide-react'
import { DonateSection } from '@/components/sections/DonateSection'
import { PageLayout } from '@/components/layout/PageLayout'
import { cn } from '@/lib/utils'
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
      ? 'عطیات و زکوٰۃ پورٹل — الخدمت رازی ہسپتال راولپنڈی'
      : 'Donate & Zakat Portal — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'آپ کا عطیہ اور زکوٰۃ نادار مریضوں کو مفت علاج، آپریشن اور ادویات فراہم کرتا ہے۔ شریعہ کمپلائنٹ زکوٰۃ فنڈ۔'
      : 'Support subsidized and free medical treatments for underprivileged patients at Al-Khidmat Raazi Hospital. Zakat eligible.',
  }
}

export default async function DonatePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  return (
    <PageLayout>
      <div className={cn('min-h-screen bg-slate-50 dark:bg-[#0A0F1D] text-slate-900 dark:text-slate-100 pb-16', isRTL && 'text-right')}>
        {/* Top Breadcrumb Bar */}
        <div className="bg-white dark:bg-[#0E1626] border-b border-slate-200/80 dark:border-zinc-800 py-3">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <Link href={lHref('/')} className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                {isUrdu ? 'ہوم' : 'Home'}
              </Link>
              <span>/</span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {isUrdu ? 'عطیات و زکوٰۃ' : 'Donate & Zakat'}
              </span>
            </nav>
          </div>
        </div>

        {/* CC.7 & CC.8: Three Donation Columns (Donation Categories & Institutional Welfare) */}
        <DonateSection locale={locale} />

        {/* Alkhidmat Healthcare Relief Narrative Section (Positioned below Donation Categories) */}
        <section className="bg-white dark:bg-[#0E1626] border-t border-b border-slate-200/80 dark:border-zinc-800 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold mb-4">
                <Heart className="h-3.5 w-3.5 fill-emerald-600 text-emerald-600 dark:text-emerald-400" aria-hidden />
                <span>{isUrdu ? 'الخدمت مریض فلاحی فنڈ' : 'Alkhidmat Healthcare Relief'}</span>
              </div>

              <h2 className={cn(
                'font-bold text-slate-900 dark:text-white tracking-tight',
                isUrdu ? 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]' : 'text-3xl sm:text-5xl'
              )}>
                {isUrdu ? (
                  <>
                    آپ کا عطیہ، کسی مجبور کی <span className="text-emerald-700 dark:text-emerald-400">نئی زندگی</span>
                  </>
                ) : (
                  <>
                    Your Generosity, a Patient&apos;s <span className="text-emerald-700 dark:text-emerald-400">Second Chance</span>
                  </>
                )}
              </h2>

              <p className={cn(
                'mt-4 text-slate-600 dark:text-zinc-300 text-base sm:text-lg leading-relaxed',
                isUrdu && 'font-urdu text-base sm:text-lg leading-[2.1]'
              )}>
                {isUrdu
                  ? 'الخدمت رازی ہسپتال راولپنڈی میں زکوٰۃ اور صدقات کی مکمل شفافیت کے ساتھ مستحق مریضوں کے بڑے آپریشنز، کینسر و ڈائیلاسز کے ادویات اور ہنگامی نگہداشت کی کفالت کی جاتی ہے۔'
                  : 'Shariah-vetted healthcare Zakat fund providing emergency surgeries, regular dialysis cycles, and essential pharmaceuticals to families who cannot afford clinical costs.'}
              </p>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  )
}
