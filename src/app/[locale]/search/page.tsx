import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { SearchResultsClient } from '@/components/sections/SearchResultsClient'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { SERVICES_DATA } from '@/lib/data/services'
import { DEPARTMENTS_DATA } from '@/lib/data/departments'
import { getCmsDoctors, getCmsDepartments, getCmsServices } from '@/lib/cms'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'تلاش' : 'Search Directory'} | Raazi Hospital Rawalpindi`,
    description: isUrdu
      ? 'راضی ہسپتال کے ڈاکٹرز، شعبہ جات، تشخیصی خدمات اور مقامات تلاش کریں۔'
      : 'Search Raazi Hospital doctors, clinical departments, services, and facility locations.',
  }
}

export default async function SearchPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')

  const [cmsDoctors, cmsDepartments, cmsServices] = await Promise.all([
    getCmsDoctors(),
    getCmsDepartments(),
    getCmsServices(),
  ])
  const activeDoctors = cmsDoctors.length > 0 ? cmsDoctors : DOCTORS_DATA
  const activeServices = cmsServices.length > 0 ? cmsServices : SERVICES_DATA
  const activeDepartments = cmsDepartments.length > 0 ? cmsDepartments : DEPARTMENTS_DATA

  return (
    <PageLayout>
      <Suspense fallback={<div className="bg-paper min-h-screen" />}>
        <SearchResultsClient
          locale={locale}
          initialDoctors={activeDoctors}
          initialDepartments={activeDepartments}
          initialServices={activeServices}
        />
      </Suspense>
    </PageLayout>
  )
}
