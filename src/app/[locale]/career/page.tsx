import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveCareerPageContent } from '@/components/cms/LiveStudioWidgets'
import { setRequestLocale } from 'next-intl/server'
import { getCmsPageBySlug, getCmsCareerSections, getCmsCareerData } from '@/lib/cms'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface CareerPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: CareerPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const canonical = isUrdu ? '/ur/career' : '/career'
  return {
    title: isUrdu
      ? 'کیریئر کے مواقع | الخدمت رازی ہسپتال راولپنڈی'
      : 'Careers at Al-Khidmat Raazi Hospital | Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی میں کیریئر اور ملازمت کے مواقع۔'
      : 'Career opportunities and staff vacancies at Al-Khidmat Raazi Hospital Rawalpindi.',
    alternates: {
      canonical,
      languages: { en: '/career', ur: '/ur/career' },
    },
  }
}

export default async function CareerPage({ params }: CareerPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const isUrdu = locale === 'ur'
  const activeLocale = isUrdu ? 'ur' : 'en'

  const [cmsPage, careerSections, careerData] = await Promise.all([
    getCmsPageBySlug('careers', activeLocale),
    getCmsCareerSections(),
    getCmsCareerData(activeLocale),
  ])

  const initialCareerData = {
    ...careerData,
    title: careerData.title || cmsPage?.title || (isUrdu ? 'کیریئر کے مواقع' : 'Careers'),
    excerpt: careerData.excerpt || cmsPage?.excerpt || '',
    heroImageUrl: careerData.heroImageUrl || cmsPage?.heroImageUrl || null,
  }

  return (
    <PageLayout>
      <div className="min-h-[70vh] pt-3 pb-16 sm:pt-4 sm:pb-20 bg-neutral-50 dark:bg-[#09090C] text-slate-900 dark:text-slate-100">
        <div className="container-site max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <LiveCareerPageContent
            isUrdu={isUrdu}
            initialCareerData={initialCareerData}
            initialSections={careerSections}
            cmsPageImages={cmsPage?.images || []}
          />
        </div>
      </div>
    </PageLayout>
  )
}
