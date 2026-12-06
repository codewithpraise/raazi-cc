'use client'

import { useState, useEffect } from 'react'
import { Info } from 'lucide-react'
import { useLiveStudioContent } from '@/lib/cms/live-studio-client'

interface AnnouncementBannerProps {
  initialActive?: boolean
  initialText?: string
  initialType?: 'info' | 'warning' | 'success'
  initialLink?: string
  locale: string
}

export function AnnouncementBanner({
  initialActive = false,
  initialText = '',
  initialType = 'info',
  initialLink = '',
  locale,
}: AnnouncementBannerProps) {
  const isUrdu = locale === 'ur'
  const studio = useLiveStudioContent()
  const [active, setActive] = useState(initialActive)
  const [text, setText] = useState(initialText)
  const [type, setType] = useState(initialType)
  const [link, setLink] = useState(initialLink)

  useEffect(() => {
    let cancelled = false
    const fetchLiveBanner = async () => {
      try {
        const res = await fetch(`/api/public/homepage?locale=${locale}&t=${Date.now()}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) return
        const data = await res.json()
        const hp = data?.homepage || data
        if (!cancelled && hp) {
          if (hp.bannerActive !== undefined) setActive(Boolean(hp.bannerActive))
          if (hp.bannerText !== undefined) setText(hp.bannerText || '')
          if (hp.bannerType !== undefined) setType(hp.bannerType || 'info')
          if (hp.bannerLink !== undefined) setLink(hp.bannerLink || '')
        }
      } catch {}
    }
    fetchLiveBanner()
    return () => {
      cancelled = true
    }
  }, [locale])

  useEffect(() => {
    if (!studio) return
    if (studio.bannerActive !== undefined) setActive(Boolean(studio.bannerActive))
    if (studio.bannerType) setType(studio.bannerType)
    if (studio.bannerLink !== undefined) setLink(studio.bannerLink || '')
    const localized = isUrdu ? (studio.bannerTextUr ?? studio.bannerTextEn) : studio.bannerTextEn
    if (localized !== undefined) setText(localized || '')
  }, [studio, isUrdu])

  if (!active || !text) return null

  return (
    <div
      className={`w-full py-2.5 px-4 text-center text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
        type === 'warning'
          ? 'bg-amber-500 text-black'
          : type === 'success'
          ? 'bg-emerald-600 text-white'
          : 'bg-[#0061af] text-white'
      }`}
    >
      <Info className="w-4 h-4 shrink-0" />
      <span>{text}</span>
      {link && (
        <a href={link} className="underline hover:opacity-80 font-bold ml-1">
          {isUrdu ? 'مزید معلومات' : 'Learn more →'}
        </a>
      )}
    </div>
  )
}
