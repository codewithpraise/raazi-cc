import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageLayout } from '@/components/layout/PageLayout'
import { DoctorProfileClient } from '@/components/sections/DoctorProfileClient'
import { DOCTORS_DATA, getDoctorsByDepartment, type Doctor } from '@/lib/data/doctors'
import { getDepartmentBySlug } from '@/lib/data/departments'
import { getCmsDoctorBySlug, getCmsDoctors } from '@/lib/cms'
import { setRequestLocale } from 'next-intl/server'

interface Props {
  params: Promise<{ locale: string; slug: string }>
}

export const revalidate = 60

export async function generateStaticParams() {
  const cmsDoctors = await getCmsDoctors()
  const sourceList = cmsDoctors.length > 0 ? cmsDoctors : DOCTORS_DATA
  const uniqueSlugs = Array.from(new Set(sourceList.map((d) => d.slug).filter(Boolean)))
  const params: { locale: string; slug: string }[] = []
  for (const slug of uniqueSlugs) {
    params.push({ locale: 'en', slug })
    params.push({ locale: 'ur', slug })
  }
  return params
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const doctor = await getCmsDoctorBySlug(slug)
  if (!doctor) return {}

  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? `${doctor.nameUr} — ${doctor.specialtyUr} | الخدمت رازی ہسپتال`
      : `${doctor.nameEn} — ${doctor.specialtyEn} | Raazi Hospital Rawalpindi`,
    description: isUrdu
      ? `${doctor.nameUr}، ${doctor.designationUr}۔ تعلیمی قابلیت: ${doctor.qualifications}۔ الخدمت رازی ہسپتال راولپنڈی۔`
      : `${doctor.nameEn}, ${doctor.designationEn} at Al-Khidmat Raazi Hospital Rawalpindi. ${doctor.qualifications}.`,
  }
}

export default async function DoctorProfilePage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const doctor = await getCmsDoctorBySlug(slug)
  if (!doctor) notFound()

  const isUrdu = locale === 'ur'

  const department = getDepartmentBySlug(doctor.departmentSlug)
  const relatedDoctors = getDoctorsByDepartment(doctor.departmentSlug).filter((d: Doctor) => d.id !== doctor.id).slice(0, 3)

  const doctorJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Physician',
    '@id': `https://alkhidmatraazi.com/doctors/${doctor.slug}#physician`,
    name: doctor.nameEn,
    alternateName: doctor.nameUr,
    medicalSpecialty: doctor.specialtyEn,
    jobTitle: doctor.designationEn,
    qualifications: doctor.qualifications,
    image: doctor.portraitUrl
      ? `https://alkhidmatraazi.com${doctor.portraitUrl}`
      : undefined,
    hospitalAffiliation: {
      '@type': 'Hospital',
      name: 'Al-Khidmat Raazi Hospital Rawalpindi',
      url: 'https://alkhidmatraazi.com',
      telephone: '+92-51-111-122-333',
    },
    worksFor: {
      '@type': 'Hospital',
      name: 'Al-Khidmat Raazi Hospital Rawalpindi',
      url: 'https://alkhidmatraazi.com',
    },
    telephone: '+92-51-111-122-333',
    url: `https://alkhidmatraazi.com${locale === 'ur' ? '/ur' : ''}/doctors/${doctor.slug}`,
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isUrdu ? 'ہوم' : 'Home',
        item: `https://alkhidmatraazi.com${isUrdu ? '/ur' : ''}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isUrdu ? 'ڈاکٹرز' : 'Doctors',
        item: `https://alkhidmatraazi.com${isUrdu ? '/ur' : ''}/doctors`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: isUrdu ? doctor.nameUr : doctor.nameEn,
        item: `https://alkhidmatraazi.com${isUrdu ? '/ur' : ''}/doctors/${doctor.slug}`,
      },
    ],
  }

  return (
    <PageLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(doctorJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <DoctorProfileClient
        locale={locale}
        initialDoctor={doctor}
        department={department || null}
        relatedDoctors={relatedDoctors}
      />
    </PageLayout>
  )
}
