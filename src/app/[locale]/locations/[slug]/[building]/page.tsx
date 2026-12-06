import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string; slug: string; building: string }>
}

export default async function BuildingPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const target = locale === 'ur' ? `/ur/locations?block=${encodeURIComponent(slug)}` : `/locations?block=${encodeURIComponent(slug)}`
  redirect(target)
}
