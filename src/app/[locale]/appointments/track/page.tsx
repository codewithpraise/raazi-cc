import React, { Suspense } from 'react'
import { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { PageLayout } from '@/components/layout/PageLayout'
import { AppointmentTrackingClient } from '@/components/appointments/AppointmentTrackingClient'
import { RefreshCw } from 'lucide-react'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'

  return {
    title: isUrdu
      ? 'او پی ڈی اپوائنٹمنٹ ٹریکنگ و ڈیجیٹل ٹوکن | الخدمت رازی ہسپتال راولپنڈی'
      : 'Track OPD Appointment & Digital Token Pass | Al-Khidmat Raazi Hospital',
    description: isUrdu
      ? 'اپنا ریفرنس نمبر درج کر کے او پی ڈی اپوائنٹمنٹ کی تصدیقی صورتحال دیکھیں یا ہسپتال تشریف لانے کے لیے ڈیجیٹل ٹوکن پاس پرنٹ کریں۔'
      : 'Track your OPD appointment status in real-time or retrieve your verified digital token pass for hospital arrival at Al-Khidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function AppointmentTrackingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <PageLayout>
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C] py-12">
        <div className="container-site max-w-4xl">
          <Suspense
            fallback={
              <div className="py-24 text-center text-neutral-400">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-3 text-[#0B4F9E]" />
                <span>Loading appointment tracking...</span>
              </div>
            }
          >
            <AppointmentTrackingClient locale={locale} />
          </Suspense>
        </div>
      </div>
    </PageLayout>
  )
}
