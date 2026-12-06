import { redirect } from 'next/navigation'
import { CAMPUS_BLOCKS, FACILITIES_DATA } from '@/lib/data/locations'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateStaticParams() {
  const slugs = Array.from(
    new Set([
      ...FACILITIES_DATA.map((f) => f.slug),
      ...CAMPUS_BLOCKS.map((b) => b.id),
      'polyclinic-2',
      'children-hospital',
      'eye-dialysis-center',
    ])
  )
  const params: { locale: string; slug: string }[] = []
  for (const slug of slugs) {
    params.push({ locale: 'en', slug })
    params.push({ locale: 'ur', slug })
  }
  return params
}

export default async function LocationSlugPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const target = locale === 'ur' ? `/ur/locations?block=${encodeURIComponent(slug)}` : `/locations?block=${encodeURIComponent(slug)}`
  redirect(target)
}
