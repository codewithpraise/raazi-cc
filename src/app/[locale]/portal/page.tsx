import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { PatientPortalClient } from '@/components/sections/PatientPortalClient'
import { setRequestLocale } from 'next-intl/server'

interface Props {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'مریض پورٹل و ای سروسز — الخدمت راضی ہسپتال راولپنڈی'
      : 'Patient Portal & E-Services — Alkhidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'آن لائن لیب ٹیسٹ رپورٹس، اپوائنٹمنٹ بکنگ اور ای فارمیسی سروسز۔'
      : 'Access online diagnostic lab reports, specialist appointments, and doorstep e-pharmacy services at Alkhidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function PatientPortalPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  return (
    <PageLayout>
      <PatientPortalClient locale={locale} />
    </PageLayout>
  )
}
