import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { PageLayout } from '@/components/layout/PageLayout'
import { AppointmentsPageLive } from '@/components/appointments/AppointmentsPageLive'

interface Props {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'اپوائنٹمنٹ بک کریں | الخدمت رازی ہسپتال راولپنڈی'
      : 'Book OPD Appointment | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی میں ماہر معالجین سے او پی ڈی اپوائنٹمنٹ آن لائن حاصل کریں۔ محفوظ اور تیز رفتار سروس۔'
      : 'Schedule an OPD consultation with verified specialist consultants at Al-Khidmat Raazi Hospital, Rawalpindi. Real-time capacity and safe request coordination.',
  }
}

export default async function AppointmentsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')

  return (
    <PageLayout>
      <AppointmentsPageLive locale={locale} />
    </PageLayout>
  )
}
