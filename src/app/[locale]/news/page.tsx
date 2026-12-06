import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { Calendar } from 'lucide-react'
import { LiveStudioText, LiveDynamicSectionsList, LiveNewsBulletinsList } from '@/components/cms/LiveStudioWidgets'
import { getCmsNewsArticles, getCmsNewsSections, getCmsNewsHeader } from '@/lib/cms'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'خبریں، اعلانات اور میڈیکل کیمپس' : 'News & Free Medical Camps'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'الخدمت راضی ہسپتال راولپنڈی کی تازہ ترین خبریں، مفت میڈیکل کیمپس اور صحت عامہ کی آگاہی۔'
      : 'Latest news, upcoming free medical camps, community health advisories from Raazi Hospital Rawalpindi.',
  }
}

export default async function NewsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const [newsHeader, newsItems, dynamicSections] = await Promise.all([
    getCmsNewsHeader(isUrdu ? 'ur' : 'en'),
    getCmsNewsArticles(isUrdu ? 'ur' : 'en'),
    getCmsNewsSections(),
  ])

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] dark:bg-[#0A0E17] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 text-slate-900 dark:text-slate-100">
        <div className="container-site max-w-5xl">
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-6" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-red-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 dark:text-white font-medium">{isUrdu ? 'خبریں اور کیمپس' : 'News & Updates'}</span>
          </nav>

          <div className="bg-white dark:bg-[#121722] rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 dark:border-zinc-800 mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-red-50 dark:bg-red-950/60 text-brand-red-700 dark:text-red-300 mb-3 border border-red-200 dark:border-red-800">
              <Calendar className="h-3.5 w-3.5" />
              <LiveStudioText enKey="newsBadgeEn" urKey="newsBadgeUr" isUrdu={isUrdu} fallback={newsHeader.badge} />
            </span>
            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4'}>
              <LiveStudioText enKey="newsTitleEn" urKey="newsTitleUr" isUrdu={isUrdu} fallback={newsHeader.title} />
            </h1>
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-base text-neutral-600 dark:text-zinc-300 leading-relaxed'}>
              <LiveStudioText enKey="newsExcerptEn" urKey="newsExcerptUr" isUrdu={isUrdu} fallback={newsHeader.excerpt} />
            </p>
          </div>

          {/* Dynamic CMS Sections Configured via Studio */}
          <LiveDynamicSectionsList
            studioKey="newsSections"
            initialSections={dynamicSections}
            isUrdu={isUrdu}
            accent="red"
            headingLabel={isUrdu ? 'اہم اعلانات و سرگرمیاں' : 'Featured Announcements & Initiatives'}
          />

          {/* Standard Newsroom Bulletins */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-2">
              <span>
                <LiveStudioText
                  enKey="newsBulletinsHeadingEn"
                  urKey="newsBulletinsHeadingUr"
                  isUrdu={isUrdu}
                  fallback={newsHeader.bulletinsHeading}
                />
              </span>
            </div>

            <LiveNewsBulletinsList
              initialItems={newsItems}
              isUrdu={isUrdu}
              dialFallback={HOSPITAL_CONFIG.contacts.reception.dialableNumber}
            />
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
