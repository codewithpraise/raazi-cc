import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { LocationsDirectoryClient } from '@/components/sections/LocationsDirectoryClient'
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
      ? 'ہسپتال کے مقامات و کیمپس ڈائریکٹری — الخدمت رازی ہسپتال راولپنڈی'
      : 'Hospital Locations & Campus Blocks Directory — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'چاندنی چوک راولپنڈی میں رازی ہسپتال کے تمام بلاکس (R-1 تا R-10)، نقشہ جات، فون نمبرز اور کنسلٹنٹس ڈائریکٹری۔'
      : 'Official campus blocks (R-1 to R-10) directory with verified Google Maps links, consultant allocations, and directions for Al-Khidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function LocationsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  return (
    <PageLayout>
      <Suspense fallback={<div className="min-h-screen bg-paper dark:bg-[#09090C]" />}>
        <LocationsDirectoryClient locale={locale} />
      </Suspense>
    </PageLayout>
  )
}
