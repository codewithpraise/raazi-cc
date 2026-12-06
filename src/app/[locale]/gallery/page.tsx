import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { ClinicalGallerySection } from '@/components/sections/ClinicalGallerySection'
import { setRequestLocale } from 'next-intl/server'

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface GalleryPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'

  return {
    title: isUrdu
      ? 'طبی سہولیات و تصویری گیلری | الخدمت راضی ہسپتال راولپنڈی'
      : 'Clinical Facilities & Photo Gallery | Alkhidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت راضی ہسپتال راولپنڈی کے جدید آپریشن تھیٹرز، این آئی سی یو انکیوبیٹرز، وارڈز اور عمارات کے تصویری مناظر۔'
      : 'Explore high-resolution photographs of Alkhidmat Raazi Hospital: modular surgical suites, 24/7 neonatal intensive care unit (NICU), inpatient wards, and campus facilities.',
    openGraph: {
      title: isUrdu
        ? 'طبی سہولیات و تصویری گیلری | الخدمت راضی ہسپتال'
        : 'Clinical Facilities & Photo Gallery | Alkhidmat Raazi Hospital',
      description: isUrdu
        ? 'الخدمت راضی ہسپتال کے جدید آپریشن تھیٹرز اور وارڈز کے مناظر۔'
        : 'Inside Alkhidmat Raazi Hospital: operating suites, NICU, and patient wards.',
    },
  }
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <PageLayout>
      <ClinicalGallerySection locale={locale} />
    </PageLayout>
  )
}
