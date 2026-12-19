import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { LiveNewsPageContent } from '@/components/cms/LiveStudioWidgets'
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
  const canonical = isUrdu ? '/ur/news' : '/news'
  return {
    title: `${isUrdu ? 'خبریں، اعلانات اور میڈیکل کیمپس' : 'News & Free Medical Camps'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'الخدمت راضی ہسپتال راولپنڈی کی تازہ ترین خبریں، مفت میڈیکل کیمپس اور صحت عامہ کی آگاہی۔'
      : 'Latest news, upcoming free medical camps, community health advisories from Raazi Hospital Rawalpindi.',
    alternates: {
      canonical,
      languages: { en: '/news', ur: '/ur/news' },
    },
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

          <LiveNewsPageContent
            isUrdu={isUrdu}
            initialHeader={newsHeader}
            initialDynamicSections={dynamicSections}
            initialBulletins={newsItems}
            dialFallback={HOSPITAL_CONFIG.contacts.reception.dialableNumber}
          />
        </div>
      </div>
    </PageLayout>
  )
}
