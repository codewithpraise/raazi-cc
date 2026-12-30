import { PageLayout } from '@/components/layout/PageLayout'
import { SERVICES_DATA } from '@/lib/data/services'
import { ServicesDirectoryClient } from '@/components/sections/ServicesDirectoryClient'
import { setRequestLocale } from 'next-intl/server'

export const dynamic = 'force-static'

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'طبی سہولیات و شعبہ جات — الخدمت رازی ہسپتال راولپنڈی'
      : 'Clinical Services Directory — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'چوبیس گھنٹے ایمرجنسی، ڈیجیٹل ریڈیالوجی، خودکار پیتھالوجی لیب اور فارمیسی۔'
      : 'Explore 24/7 emergency, automated pathology, digital imaging, and pharmacy at Raazi Hospital.',
  }
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const safeLocale = locale === 'ur' ? 'ur' : 'en'
  setRequestLocale(safeLocale)

  return (
    <PageLayout>
      <ServicesDirectoryClient locale={safeLocale} services={SERVICES_DATA} />
    </PageLayout>
  )
}
