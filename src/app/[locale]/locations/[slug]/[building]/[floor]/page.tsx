'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useLocale } from 'next-intl'

export default function FloorPlanPage() {
  const router = useRouter()
  const locale = useLocale()
  const params = useParams() as { slug: string }
  
  useEffect(() => {
    const target = locale === 'ur'
      ? `/ur/locations?block=${encodeURIComponent(params.slug || '')}`
      : `/locations?block=${encodeURIComponent(params.slug || '')}`
    router.replace(target)
  }, [locale, params.slug, router])

  return null
}
