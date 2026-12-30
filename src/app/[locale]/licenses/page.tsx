import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { AccreditationsSection } from '@/components/sections/AccreditationsSection'
import { setRequestLocale } from 'next-intl/server'

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface LicensesPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: LicensesPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'

  return {
    title: isUrdu
      ? 'قانونی لائسنس اور کوالٹی سرٹیفیکیشنز | الخدمت رازی ہسپتال راولپنڈی'
      : 'Regulatory Licenses & Accreditations | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'پنجاب ہیلتھ کیئر کمیشن (پی ایچ سی) ریگولر کیٹیگری ۱ لائسنس #39521 اور آئی ایس او ۹۰۰۱:۲۰۱۵ سرٹیفیکیشن۔'
      : 'Verified Punjab Healthcare Commission (PHC Category I #39521), ISO 9001:2015, and CPSP accreditation details for Al-Khidmat Raazi Hospital Rawalpindi.',
    openGraph: {
      title: isUrdu
        ? 'قانونی لائسنس اور کوالٹی سرٹیفیکیشنز | الخدمت رازی ہسپتال'
        : 'Regulatory Licenses & Accreditations | Al-Khidmat Raazi Hospital',
      description: isUrdu
        ? 'پنجاب ہیلتھ کیئر کمیشن ریگولر لائسنس اور آئی ایس او سرٹیفیکیشن۔'
        : 'Official PHC Category I licenses and ISO quality certificates.',
    },
  }
}

export default async function LicensesPage({ params }: LicensesPageProps) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <PageLayout>
      <AccreditationsSection locale={locale} />
    </PageLayout>
  )
}
