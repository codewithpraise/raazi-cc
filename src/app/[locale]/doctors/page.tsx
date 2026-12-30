import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { DoctorsDirectoryClient } from '@/components/sections/DoctorsDirectoryClient'
import { setRequestLocale } from 'next-intl/server'
import { getCmsDoctors } from '@/lib/cms'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface DoctorsPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: DoctorsPageProps): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const isUrdu = locale === 'ur'

  return {
    title: isUrdu
      ? 'ڈاکٹرز و کنسلٹنٹس ڈائریکٹری | الخدمت رازی ہسپتال راولپنڈی'
      : 'Specialist Doctors & Consultants Directory | Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'الخدمت رازی ہسپتال راولپنڈی کے مستند پی ایم ڈی سی رجسٹرڈ کنسلٹنٹس، پروفیسر صاحبان، سرجنز اور کلینکس کے اوقات کار۔'
      : 'Explore verified PM&DC specialist doctors, professors, and surgeons across clinical departments and specialized disciplines at Al-Khidmat Raazi Hospital Rawalpindi. View OPD schedules and clinic suites.',
    openGraph: {
      title: isUrdu
        ? 'ہمارے مستند کنسلٹنٹس اور سرجنز | الخدمت رازی ہسپتال'
        : 'Our Specialist Physicians & Surgeons | Al-Khidmat Raazi Hospital',
      description: isUrdu
        ? 'الخدمت رازی ہسپتال کے مستند کنسلٹنٹس اور پروفیسر صاحبان۔'
        : 'Verified PM&DC recognized consultants and surgeons practicing across specialized medical departments.',
    },
  }
}

export default async function DoctorsPage({ params }: DoctorsPageProps) {
  const { locale } = await params
  setRequestLocale(locale)

  const doctors = await getCmsDoctors()

  return (
    <PageLayout>
      <div className="w-full bg-[#f0f7ff] dark:bg-[#0B101D] transition-colors">
        <Suspense fallback={<div className="min-h-screen bg-[#f0f7ff] dark:bg-[#0B101D]" />}>
          <DoctorsDirectoryClient locale={locale} initialDoctors={doctors} />
        </Suspense>
      </div>
    </PageLayout>
  )
}
