import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { PatientPortalLoginClient } from '@/components/portal/PatientPortalLoginClient'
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
      ? 'پیشنٹ پورٹل لاگ ان — الخدمت رازی ہسپتال راولپنڈی'
      : 'Patient Portal Login — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'اپنے ایم آر نمبر یا فون کے ذریعے پورٹل میں لاگ ان کریں اور اپنی تشخیصی رپورٹس حاصل کریں۔'
      : 'Sign in to access your electronic medical records, diagnostic test reports, and doctor appointments at Al-Khidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function PortalLoginPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  return (
    <PageLayout>
      <PatientPortalLoginClient locale={locale} />
    </PageLayout>
  )
}
