import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { ManagementView } from '@/components/management/ManagementView'
import { getCmsPageBySlug, getCmsManagementLeadership } from '@/lib/cms'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'ہماری انتظامیہ — الخدمت رازی ہسپتال راولپنڈی'
      : 'Our Management — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی کی باوقار انتظامی قیادت، بورڈ آف مینجمنٹ اور اراکینِ انتظامی کمیٹی کا تعارف۔'
      : 'Executive governance and hospital leadership at Al-Khidmat Raazi Hospital Rawalpindi: Board Of Management And Team, and Members Of The Management Committee.',
  }
}

export default async function ManagementPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const activeLocale = isUrdu ? 'ur' : 'en'
  const [cmsPage, managementData] = await Promise.all([
    getCmsPageBySlug('management', activeLocale),
    getCmsManagementLeadership(),
  ])

  return (
    <PageLayout>
      <div className={cn('min-h-screen bg-[#F8FAFC] dark:bg-[#0A0F1D] text-slate-900 dark:text-slate-100 pb-20', isRTL && 'text-right')}>
        {/* Top Header Banner */}
        <section className="bg-white dark:bg-[#0E1626] border-b border-slate-200/80 dark:border-zinc-800 pt-3 pb-8 sm:pt-4 sm:pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-slate-500 font-medium">
              <Link href={isUrdu ? '/ur' : '/'} className="hover:text-[#0061af] dark:hover:text-sky-400 transition-colors">
                {isUrdu ? 'ہوم' : 'Home'}
              </Link>
              <span>/</span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {isUrdu ? 'ہماری انتظامیہ' : 'Our Management'}
              </span>
            </nav>

            <div className="max-w-3xl">
              <h1
                className={cn(
                  'font-extrabold text-slate-900 dark:text-white tracking-tight',
                  isUrdu ? 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]' : 'text-3xl sm:text-5xl'
                )}
              >
                {cmsPage?.title ? (
                  <span>{cmsPage.title}</span>
                ) : isUrdu ? (
                  <>
                    ہسپتال کی <span className="text-[#0061af] dark:text-sky-400">انتظامی قیادت</span>
                  </>
                ) : (
                  <>
                    Our <span className="text-[#0061af] dark:text-sky-400">Management</span>
                  </>
                )}
              </h1>

              <p
                className={cn(
                  'mt-3.5 text-slate-600 dark:text-zinc-300 text-sm sm:text-base leading-relaxed',
                  isUrdu && 'font-urdu text-sm sm:text-base leading-[2.1]'
                )}
              >
                {cmsPage?.excerpt || (isUrdu
                  ? 'الخدمت رازی ہسپتال راولپنڈی کی انتظامی اور طبی قیادت دیانتداری، پیشہ ورانہ مہارت اور اسلامی اصولوں کے تحت خلق خدا کی خدمت کے مشن کو عملی جامہ پہناتی ہے۔'
                  : 'Guiding Al-Khidmat Raazi Hospital with compassionate leadership, clinical integrity, and an uncompromising commitment to serving humanity.')}
              </p>
            </div>
          </div>
        </section>

        {/* Distinct Sections Container: Board -> Committee */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <ManagementView data={managementData} locale={locale} />
        </section>
      </div>
    </PageLayout>
  )
}
