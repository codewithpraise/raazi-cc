import type { MetadataRoute } from 'next'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { DEPARTMENTS_DATA } from '@/lib/data/departments'
import { SERVICES_DATA } from '@/lib/data/services'
import { NEWS_DATA } from '@/lib/data/news'
import { getCmsDoctors, getCmsDepartments, getCmsServices } from '@/lib/cms'
import { PRODUCTION_SITE_URL } from '@/lib/seo'

// Canonical public origin: https://alkhidmatraazi.com
const BASE_URL = PRODUCTION_SITE_URL

const STATIC_PATHS = [
  '',
  '/about',
  '/appointments',
  '/career',
  '/contact',
  '/departments',
  '/doctor-timings',
  '/doctors',
  '/donate',
  '/e-services',
  '/emergency',
  '/feedback',
  '/gallery',
  '/impact',
  '/legal',
  '/legal/accessibility',
  '/legal/complaints',
  '/legal/donation-policy',
  '/legal/emergency-disclaimer',
  '/legal/medical-disclaimer',
  '/legal/patient-rights',
  '/legal/privacy',
  '/legal/terms',
  '/licenses',
  '/locations',
  '/management',
  '/news',
  '/patient-guide',
  '/portal',
  '/portal/login',
  '/search',
  '/services',
]

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date()
  const entries: MetadataRoute.Sitemap = []

  // Static Pages (English & Urdu)
  for (const path of STATIC_PATHS) {
    const isHighPriority = path === '' || path === '/emergency' || path === '/doctors' || path === '/services'
    entries.push({
      url: `${BASE_URL}${path}`,
      lastModified,
      changeFrequency: isHighPriority ? 'daily' : 'weekly',
      priority: path === '' ? 1.0 : isHighPriority ? 0.9 : 0.7,
    })

    entries.push({
      url: `${BASE_URL}/ur${path}`,
      lastModified,
      changeFrequency: isHighPriority ? 'daily' : 'weekly',
      priority: path === '' ? 0.95 : isHighPriority ? 0.85 : 0.65,
    })
  }

  // Fetch verified active collections from CMS (falls back to static if DB unreachable)
  const [cmsDoctors, cmsDepts, cmsServices] = await Promise.all([
    getCmsDoctors(),
    getCmsDepartments(),
    getCmsServices(),
  ])

  const doctorsList = cmsDoctors.length > 0 ? cmsDoctors : DOCTORS_DATA
  const deptsList = cmsDepts.length > 0 ? cmsDepts : DEPARTMENTS_DATA
  const servicesList = cmsServices.length > 0 ? cmsServices : SERVICES_DATA

  // Doctor Profiles (English & Urdu)
  for (const doc of doctorsList) {
    entries.push({
      url: `${BASE_URL}/doctors/${doc.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    })
    entries.push({
      url: `${BASE_URL}/ur/doctors/${doc.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.75,
    })
  }

  // Clinical Departments (English & Urdu)
  for (const dept of deptsList) {
    entries.push({
      url: `${BASE_URL}/departments/${dept.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    })
    entries.push({
      url: `${BASE_URL}/ur/departments/${dept.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.75,
    })
  }

  // Clinical Services (English & Urdu)
  for (const svc of servicesList) {
    entries.push({
      url: `${BASE_URL}/services/${svc.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    })
    entries.push({
      url: `${BASE_URL}/ur/services/${svc.slug}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.75,
    })
  }

  // News Articles (English & Urdu)
  for (const news of NEWS_DATA) {
    entries.push({
      url: `${BASE_URL}/news/${news.slug}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    })
    entries.push({
      url: `${BASE_URL}/ur/news/${news.slug}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.55,
    })
  }

  return entries
}
