import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { ImpactSection } from '@/components/sections/ImpactSection'
import { Vision2030Section } from '@/components/sections/Vision2030Section'
import { setRequestLocale } from 'next-intl/server'
import { getCmsHomepage } from '@/lib/cms'

export const revalidate = 60

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface ImpactPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: ImpactPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'

  return {
    title: isUrdu
      ? 'سالانہ امپیکٹ رپورٹ ۲۰۲۴-۲۰۲۵ | الخدمت رازی ہسپتال راولپنڈی'
      : 'Annual Impact Report 2024–2025 | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال کا ۲۰ سالہ شاندار فلاحی و طبی سفر، ۹۰ ہزار سے زائد محفوظ ولادتیں، ۱۱.۸ ارب روپے کی طبی سبسڈی اور ویژن ۲۰۳۰۔'
      : 'Discover 20 years of lifesaving compassionate care at Al-Khidmat Raazi Hospital. Over 90,000 safe births, PKR 11.8B in healthcare subsidies, and our Vision 2030 tertiary expansion.',
    openGraph: {
      title: isUrdu
        ? 'سالانہ امپیکٹ رپورٹ ۲۰۲۴-۲۰۲۵ | الخدمت رازی ہسپتال'
        : 'Annual Impact Report 2024–2025 | Al-Khidmat Raazi Hospital',
      description: isUrdu
        ? 'الخدمت رازی ہسپتال کا ۲۰ سالہ شاندار فلاحی و طبی سفر۔'
        : '20 years of clinical relief, PKR 11.8B welfare subsidy, and Vision 2030.',
    },
  }
}

export default async function ImpactPage({ params }: ImpactPageProps) {
  const { locale } = await params
  const isUrdu = locale === 'ur'
  const activeLocale = isUrdu ? 'ur' : 'en'
  setRequestLocale(locale)

  const cmsHomepage = await getCmsHomepage(activeLocale)

  return (
    <PageLayout>
      <ImpactSection locale={locale} cmsData={cmsHomepage} />
      <Vision2030Section locale={locale} />
    </PageLayout>
  )
}
