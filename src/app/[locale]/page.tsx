import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageLayout } from '@/components/layout/PageLayout'
import { HeroSection } from '@/components/sections/HeroSection'
import { FeaturedDoctorsSection } from '@/components/sections/FeaturedDoctorsSection'
import { ImpactSection } from '@/components/sections/ImpactSection'
import { HomeServicesSection } from '@/components/sections/HomeServicesSection'
import { localeConfig } from '@/i18n/request'
import { getCanonicalSiteUrl } from '@/lib/seo'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const activeLocale = locale === 'ur' ? 'ur' : 'en'
  setRequestLocale(activeLocale)
  const t = await getTranslations({ locale: activeLocale, namespace: 'metadata' })
  const isRTL = localeConfig[activeLocale]?.dir === 'rtl'

  return {
    title: {
      default: t('siteName'),
      template: `%s | ${t('siteName')}`,
    },
    description: t('siteDescription'),
    keywords: t('siteKeywords'),
    metadataBase: new URL(getCanonicalSiteUrl()),
    alternates: {
      canonical: locale === 'ur' ? '/ur' : '/',
      languages: {
        'en': '/',
        'ur': '/ur',
      },
    },
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: t('siteName'),
      description: t('siteDescription'),
      locale: locale === 'ur' ? 'ur_PK' : 'en_PK',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('siteName'),
      description: t('siteDescription'),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
    other: {
      ...(isRTL && { dir: 'rtl' }),
    },
  }
}

import { HomeDoctorFilterProvider } from '@/lib/context/HomeDoctorFilterContext'
import { getCmsDoctors, getCmsHomepage } from '@/lib/cms'
import { hasDoctorCardImage } from '@/lib/data/doctor-card-map'
import { AnnouncementBanner } from '@/components/ui/AnnouncementBanner'

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  const activeLocale = locale === 'ur' ? 'ur' : 'en'
  setRequestLocale(activeLocale)
  const isUrdu = activeLocale === 'ur'

  const [doctors, cmsHomepage] = await Promise.all([
    getCmsDoctors(),
    getCmsHomepage(activeLocale),
  ])

  return (
    <PageLayout>
      <HomeDoctorFilterProvider>
        <div className="relative w-full bg-[#f0f7ff] dark:bg-[#0B101D] transition-colors">
          {/* Live Synchronized Homepage Announcement Banner from CMS */}
          <AnnouncementBanner
            locale={activeLocale}
            initialActive={cmsHomepage?.bannerActive}
            initialText={cmsHomepage?.bannerText}
            initialType={cmsHomepage?.bannerType}
            initialLink={cmsHomepage?.bannerLink}
          />

          {/* 1. Intro section: Mission/Vision + Find Doctor quick tool + video/gallery carousel */}
          <HeroSection locale={activeLocale} cmsData={cmsHomepage} />

          {/* 2. Consultants: 2 rows of 4 cards (8 total) controlled via CMS */}
          <FeaturedDoctorsSection
            locale={activeLocale}
            initialDoctors={doctors}
            cmsData={cmsHomepage}
          />

          {/* 3. Impact: 20 Years of Compassion, 90,000 Safe Births & Lifesaving Impact */}
          <ImpactSection locale={activeLocale} cmsData={cmsHomepage} />

          {/* 4. Home Services: Home Sampling, Medicine Delivery, Raazi Diagnostics */}
          <HomeServicesSection locale={activeLocale} cmsData={cmsHomepage} />
        </div>
      </HomeDoctorFilterProvider>
    </PageLayout>
  )
}
