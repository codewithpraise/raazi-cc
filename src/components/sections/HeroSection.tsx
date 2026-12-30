'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  X,
  Loader2,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { matchesDoctorSearch } from '@/lib/data/doctor-card-map'
import { getSpecialtyFilterDropdownList, matchesSpecialtyFilter, sortDoctorsByDistinction } from '@/lib/data/specialty-filter'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { useHomeDoctorFilter } from '@/lib/context/HomeDoctorFilterContext'
import { OpticalVideoFrame } from '@/components/ui/OpticalVideoFrame'
import { useLiveStudioContent, pickStudioString } from '@/lib/cms/live-studio-client'

declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: (() => void) | undefined
  }
}

import type { CmsHomepageData } from '@/lib/cms'

interface HeroSectionProps {
  locale: string
  cmsData?: CmsHomepageData | null
}

interface CarouselSlide {
  type: 'video' | 'image'
  src: string
  titleEn: string
  titleUr: string
}

const HERO_SLIDES: CarouselSlide[] = [
  {
    type: 'video',
    src: 'https://www.youtube-nocookie.com/embed/0c7_AwrUvZk?rel=0&playsinline=1&autoplay=1&mute=1',
    titleEn: 'Al-Khidmat Raazi Hospital Rawalpindi — Introduction',
    titleUr: 'الخدمت رازی ہسپتال راولپنڈی — باضابطہ تعارف',
  },
  {
    type: 'image',
    src: '/media/gallery/raazi-hospital-main-entry.webp',
    titleEn: 'Main Hospital Entrance & Reception',
    titleUr: 'مرکزی ہسپتال گیٹ اور استقبالیہ',
  },
  {
    type: 'image',
    src: '/media/gallery/raazi-hospital-exterior-facade.webp',
    titleEn: 'Hospital Exterior Facade & Emergency Bay',
    titleUr: 'ہسپتال کی بیرونی عمارت و ایمرجنسی بے',
  },
  {
    type: 'image',
    src: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
    titleEn: 'Modular Operation Theatre & Surgical Suite',
    titleUr: 'جدید ماڈیولر آپریشن تھیٹر و سرجیکل سوٹ',
  },
  {
    type: 'image',
    src: '/media/gallery/raazi-neonatal-incubator-suite.webp',
    titleEn: 'Neonatal Intensive Care (NICU) Suite',
    titleUr: 'نوزائیدہ بچوں کا این آئی سی یو انکیوبیٹر یونٹ',
  },
]

export function HeroSection({ locale, cmsData }: HeroSectionProps) {
  const router = useRouter()
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const Arrow = isRTL ? ArrowLeft : ArrowRight

  const studio = useLiveStudioContent()
  const heroVideoId =
    (typeof studio?.heroVideoEmbedId === 'string' && studio.heroVideoEmbedId.trim()) ||
    cmsData?.heroVideoId ||
    '0c7_AwrUvZk'
  const slideDurationMs = Math.max(2, Number(studio?.slideAutoAdvanceSeconds) || 5) * 1000

  const heroSlides: CarouselSlide[] = useMemo(() => {
    const rawSlides: any[] = Array.isArray(studio?.carouselSlides) ? studio.carouselSlides : []
    const imageSlidesFromStudio: CarouselSlide[] = rawSlides
      .filter((s: any, i: number) => i > 0 && s && typeof s.image === 'string' && s.image.trim())
      .map((s: any, i: number) => ({
        type: 'image' as const,
        src: String(s.image).trim(),
        titleEn: String(s.titleEn || HERO_SLIDES[i + 1]?.titleEn || 'Al-Khidmat Raazi Hospital'),
        titleUr: String(s.titleUr || HERO_SLIDES[i + 1]?.titleUr || 'الخدمت رازی ہسپتال'),
      }))

    const videoMeta = rawSlides[0]
    return [
      {
        type: 'video',
        src: `https://www.youtube-nocookie.com/embed/${heroVideoId}?rel=0&playsinline=1&autoplay=1&mute=1`,
        titleEn: String(videoMeta?.titleEn || 'Al-Khidmat Raazi Hospital Rawalpindi — Introduction'),
        titleUr: String(videoMeta?.titleUr || 'الخدمت رازی ہسپتال راولپنڈی — باضابطہ تعارف'),
      },
      ...(imageSlidesFromStudio.length > 0 ? imageSlidesFromStudio : HERO_SLIDES.slice(1)),
    ]
  }, [heroVideoId, studio?.carouselSlides])

  const homeDoctorFilter = useHomeDoctorFilter()

  // Doctor search state
  const [doctorName, setDoctorName] = useState(homeDoctorFilter.searchQuery || '')
  const [selectedSpecialty, setSelectedSpecialty] = useState(homeDoctorFilter.selectedSpecialty || '')
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | null>(null)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/public/doctors?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success && Array.isArray(data.doctors) && data.doctors.length > 0) {
          const baseBySlug = new Map<string, Doctor>()
          for (const d of DOCTORS_DATA) {
            if (d.slug) {
              const sl = d.slug.toLowerCase().trim()
              baseBySlug.set(sl, d)
              baseBySlug.set(sl.replace(/^dr-/, ''), d)
            }
          }
          const merged = data.doctors
            .filter((d: any) => d && d.isActive !== false)
            .map((liveDoc: any) => {
              const sl = String(liveDoc.slug || '').toLowerCase().trim()
              const baseDoc = baseBySlug.get(sl) || baseBySlug.get(sl.replace(/^dr-/, ''))
              return mergeLiveApiDoctor(baseDoc, liveDoc)
            })
          setLiveDoctors(merged)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // Sync if filter is cleared or changed externally
  useEffect(() => {
    if (!homeDoctorFilter.isFilterActive) {
      setDoctorName('')
      setSelectedSpecialty('')
    }
  }, [homeDoctorFilter.isFilterActive])

  // Carousel state
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isYtApiLoaded, setIsYtApiLoaded] = useState(false)
  const [useFallbackEmbed, setUseFallbackEmbed] = useState(false)
  const playerRef = useRef<any>(null)

  // Mac detection for customized UI / UX spacing and typography
  const [isMac, setIsMac] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const ua = navigator.userAgent || ''
      const plat = (navigator as any).userAgentData?.platform || navigator.platform || ''
      const isMacDevice = (/Macintosh|Mac OS X|MacIntel/i.test(ua) || /Mac/i.test(plat)) && !/iPhone|iPad|iPod/i.test(ua)
      if (isMacDevice) {
        setIsMac(true)
        document.documentElement.classList.add('is-mac')
      }
    }
  }, [])

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ── AUTOMATIC SLIDE ROTATION (PATCH J + USER SPECIFICATION) ──
  // Rule 1: Video (slide 0) plays for its FULL duration. No 5-second timer on slide 0.
  // Rule 2: When video finishes (onStateChange === 0), it advances to slide 1.
  // Rule 3: For image slides (slides 1..4), each stays for exactly 5 seconds, then advances to next.
  // Rule 4: NO infinite loop — once it reaches the last slide (slide 4), it stops.
  useEffect(() => {
    // If current slide is not an image, or is the final slide, do not auto-advance
    if (heroSlides[currentSlide]?.type !== 'image') return
    if (currentSlide >= heroSlides.length - 1) return

    const timer = setTimeout(() => {
      setCurrentSlide((prev) => {
        if (prev < heroSlides.length - 1) {
          return prev + 1
        }
        return prev
      })
    }, slideDurationMs)

    return () => clearTimeout(timer)
  }, [currentSlide, heroSlides, slideDurationMs])

  // ── PATCH J.1: LOAD YOUTUBE IFRAME PLAYER API (DEFERRED, ONCE) ──
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (window.YT && window.YT.Player) {
      setIsYtApiLoaded(true)
      return
    }

    // Defer 3rd-party YouTube scripts so Hero UI & Search Bar hydrate at lightning speed (<150ms)
    const deferTimer = setTimeout(() => {
      const prevReady = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady()
        setIsYtApiLoaded(true)
      }

      let script = document.getElementById('youtube-iframe-api') as HTMLScriptElement | null
      if (!script) {
        script = document.createElement('script')
        script.id = 'youtube-iframe-api'
        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true
        script.onerror = () => {
          console.warn('[HeroCarousel] Failed to load YouTube IFrame API script, falling back to standard embed.')
          setUseFallbackEmbed(true)
        }
        document.body.appendChild(script)
      }
    }, 1200)

    // Safety timeout: if YouTube API fails to load in 6 seconds, fallback
    const fallbackTimer = setTimeout(() => {
      if (!window.YT || !window.YT.Player) {
        setUseFallbackEmbed(true)
      }
    }, 6000)

    return () => {
      clearTimeout(deferTimer)
      clearTimeout(fallbackTimer)
    }
  }, [])

  // ── YOUTUBE PLAYER INITIALIZATION & FULL DURATION COMPLETION HANDLER (SLIDE 0) ──
  useEffect(() => {
    if (currentSlide !== 0) {
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
      return
    }

    // PostMessage listener for YouTube IFrame state changes (handles fallback embeds too)
    const handleMessage = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
        if ((data?.event === 'onStateChange' && data?.info === 0) || (data?.info === 0 && data?.event === 'infoDelivery')) {
          setCurrentSlide(1)
        }
      } catch {
        // ignore non-json messages
      }
    }
    window.addEventListener('message', handleMessage)

    if (!isYtApiLoaded || useFallbackEmbed) {
      // Failsafe timer: video duration is 409 seconds (409,000 ms)
      const fallbackEndTimer = setTimeout(() => {
        setCurrentSlide(1)
      }, 409000)
      return () => {
        clearTimeout(fallbackEndTimer)
        window.removeEventListener('message', handleMessage)
      }
    }

    const initTimer = setTimeout(() => {
      const container = document.getElementById('hero-yt-player-container')
      if (!container || !window.YT || !window.YT.Player) return

      try {
        if (playerRef.current) {
          try {
            playerRef.current.destroy()
          } catch {
            // ignore
          }
          playerRef.current = null
        }

        playerRef.current = new window.YT.Player('hero-yt-player-container', {
          videoId: heroVideoId,
          playerVars: {
            autoplay: 1,
            mute: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 0,
            controls: 1,
            enablejsapi: 1,
          },
          events: {
            onReady: (event: any) => {
              try {
                event.target.mute()
                event.target.playVideo()
              } catch (err) {
                console.warn('[HeroCarousel] Autoplay blocked by browser policy:', err)
              }
            },
            onStateChange: (event: any) => {
              // 0 === YT.PlayerState.ENDED — video played for its full duration!
              if (event.data === 0) {
                setCurrentSlide(1)
              }
            },
            onError: (err: any) => {
              console.warn('[HeroCarousel] YouTube Player error, activating fallback embed:', err)
              setUseFallbackEmbed(true)
            },
          },
        })
      } catch (err) {
        console.warn('[HeroCarousel] Exception creating YouTube Player:', err)
        setUseFallbackEmbed(true)
      }
    }, 60)

    return () => {
      clearTimeout(initTimer)
      window.removeEventListener('message', handleMessage)
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
    }
  }, [currentSlide, isYtApiLoaded, useFallbackEmbed, heroVideoId])

  // ── MANUAL NAVIGATION VIA ARROWS ──
  const handlePrevSlide = () => {
    setCurrentSlide((prev) => Math.max(0, prev - 1))
  }

  const handleNextSlide = () => {
    setCurrentSlide((prev) => Math.min(heroSlides.length - 1, prev + 1))
  }

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
    }
  }, [])

  // Canonical parent department options in current locale
  const specialtyOptions = useMemo(() => {
    return getSpecialtyFilterDropdownList(locale)
  }, [locale])

  // Live matching doctors and specialties using the canonical shared search & ranking engine
  const suggestions = useMemo(() => {
    const raw = doctorName.trim()
    if (!raw) {
      return { doctors: [] as Doctor[], matchingSpecialties: [] as string[], totalMatches: 0 }
    }
    const hasSpec = Boolean(selectedSpecialty.trim())

    const searchPool = liveDoctors && liveDoctors.length > 0 ? liveDoctors : DOCTORS_DATA
    const matched = searchPool.filter((doc) => {
      if (hasSpec && !matchesSpecialtyFilter(doc, selectedSpecialty)) {
        return false
      }
      if (raw && !matchesDoctorSearch(doc, raw)) {
        return false
      }
      return true
    })

    // Specialty suggestions dropdown: NEVER match for queries under 4 characters
    const rawLower = raw.toLowerCase()
    const rawTokens = rawLower.replace(/[^a-z0-9\u0600-\u06FF]/g, ' ').split(/\s+/).filter(Boolean)
    const sigTokens = rawTokens.filter((t) => !['dr', 'prof', 'asso', 'asst', 'assistant', 'associate', 'doctor', 'mr', 'mrs', 'ms'].includes(t))
    const tokens = sigTokens.length > 0 ? sigTokens : rawTokens

    const matchingSpecialties = raw.length < 4
      ? []
      : specialtyOptions
          .filter((opt) => {
            const labelLower = opt.label.toLowerCase()
            return tokens.some((t) => t.length >= 4 && labelLower.includes(t)) || labelLower.includes(rawLower)
          })
          .map((opt) => opt.label)

    const sortedDoctors = sortDoctorsByDistinction(matched, raw)

    return {
      doctors: sortedDoctors.slice(0, 5),
      matchingSpecialties: matchingSpecialties.slice(0, 2),
      totalMatches: matched.length,
    }
  }, [doctorName, selectedSpecialty, specialtyOptions, liveDoctors])

  const handleOpenDirectory = useCallback(() => {
    setIsSuggestionsOpen(false)
    setIsSubmitting(true)
    const params = new URLSearchParams()
    if (doctorName.trim()) {
      params.set('q', doctorName.trim())
    }
    if (selectedSpecialty.trim()) {
      params.set('specialty', selectedSpecialty.trim())
    }
    const target = isUrdu ? `/ur/doctors` : `/doctors`
    const queryString = params.toString()
    router.push(queryString ? `${target}?${queryString}` : target)
  }, [doctorName, selectedSpecialty, isUrdu, router])

  const handleDoctorSearch = useCallback((e?: React.FormEvent) => {
    e?.preventDefault()
    setIsSuggestionsOpen(false)
    if (homeDoctorFilter?.setFilter) {
      homeDoctorFilter.setFilter(doctorName.trim(), selectedSpecialty.trim())
      return
    }
    setIsSubmitting(true)
    const params = new URLSearchParams()
    if (doctorName.trim()) {
      params.set('q', doctorName.trim())
    }
    if (selectedSpecialty.trim()) {
      params.set('specialty', selectedSpecialty.trim())
    }
    const target = isUrdu ? `/ur/doctors` : `/doctors`
    const queryString = params.toString()
    router.push(queryString ? `${target}?${queryString}` : target)
  }, [doctorName, selectedSpecialty, isUrdu, router, homeDoctorFilter])

  const handleSelectDoctor = useCallback((doc: Doctor) => {
    setIsSuggestionsOpen(false)
    setDoctorName((doc.displayName || doc.nameEn).replace(/^MS\s+/i, 'Ms '))
    if (homeDoctorFilter?.setFilter) {
      homeDoctorFilter.setFilter((doc.displayName || doc.nameEn).replace(/^MS\s+/i, 'Ms '), selectedSpecialty.trim())
      return
    }
    setIsSubmitting(true)
    const target = isUrdu ? `/ur/doctors/${doc.slug}` : `/doctors/${doc.slug}`
    router.push(target)
  }, [isUrdu, router, homeDoctorFilter, selectedSpecialty])

  const handleSelectSpecialty = useCallback((spec: string) => {
    setSelectedSpecialty(spec)
    setIsSuggestionsOpen(false)
    if (homeDoctorFilter?.setFilter) {
      homeDoctorFilter.setFilter(doctorName.trim(), spec.trim())
      return
    }
    setIsSubmitting(true)
    const target = isUrdu ? `/ur/doctors?specialty=${encodeURIComponent(spec)}` : `/doctors?specialty=${encodeURIComponent(spec)}`
    router.push(target)
  }, [doctorName, isUrdu, router, homeDoctorFilter])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSuggestionsOpen || (suggestions.doctors.length === 0 && suggestions.matchingSpecialties.length === 0)) {
      if (e.key === 'Enter') {
        handleDoctorSearch(e)
      }
      return
    }

    const totalNavItems = suggestions.doctors.length + suggestions.matchingSpecialties.length

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev + 1) % totalNavItems)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev - 1 + totalNavItems) % totalNavItems)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const targetDoctor = suggestions.doctors[highlightedIndex]
      if (highlightedIndex >= 0 && targetDoctor) {
        handleSelectDoctor(targetDoctor)
      } else if (highlightedIndex >= suggestions.doctors.length) {
        const specIndex = highlightedIndex - suggestions.doctors.length
        const targetSpec = suggestions.matchingSpecialties[specIndex]
        if (targetSpec) {
          handleSelectSpecialty(targetSpec)
        } else {
          handleDoctorSearch(e)
        }
      } else {
        handleDoctorSearch(e)
      }
    } else if (e.key === 'Escape') {
      setIsSuggestionsOpen(false)
    }
  }

  return (
    <section
      className="relative z-30 bg-transparent overflow-visible transition-colors pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12"
      aria-label={isUrdu ? 'الخدمت رازی ہسپتال — مشن و ویژن' : 'Al-Khidmat Raazi Hospital — Mission & Vision'}
    >
      {/* ── SUBTLE LOWER-LEFT BACKGROUND ACCENT (SINGLE SOFT GENTLE WAVE ONLY) ── */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-full max-w-[380px] sm:max-w-[520px] lg:max-w-[680px] h-[160px] sm:h-[220px] pointer-events-none overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 680 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full text-sky-100/60 dark:text-[#131c2e] opacity-60"
          preserveAspectRatio="none"
        >
          <path
            d="M0,110 C180,150 290,50 460,95 C560,125 620,175 680,220 L0,220 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      <div
        className="relative z-10 container-site max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full"
      >
        
        {/* ── UPPER SECTION: TWO-COLUMN REFERENCE LAYOUT (J.1, J.2, K.3) ── */}
        <div
          data-hero-grid
          className={cn(
            'grid grid-cols-1 lg:grid-cols-2 items-center max-w-full',
            isMac ? 'gap-10 lg:gap-14 xl:gap-20' : 'gap-8 lg:gap-10 xl:gap-16'
          )}
          style={{
            display: 'grid',
            gap: isMac ? 'clamp(44px, 5vw, 88px)' : 'clamp(32px, 4vw, 64px)',
            alignItems: 'center',
          }}
        >
          
          {/* ── LEFT COLUMN (TEXT: MISSION + VISION + LEARN MORE + FIND DOCTOR) ── */}
          <div
            data-hero-left-column
            className={cn(
              'w-full flex flex-col justify-center',
              isMac ? 'max-w-xl lg:max-w-[540px] xl:max-w-xl pe-0 lg:pe-10 xl:pe-14' : 'max-w-xl xl:max-w-2xl pe-0 lg:pe-6 xl:pe-8',
              isRTL ? 'text-right' : 'text-left'
            )}
          >

            {/* Eyebrow Text: uppercase, letter-spacing 0.08em, primary blue (J.3) */}
            <div className="mb-2">
              <span
                style={{
                  fontFamily: isUrdu ? undefined : 'Arial, sans-serif',
                  fontSize: 'clamp(13px, 1vw, 16px)',
                  lineHeight: 1.55,
                }}
                className={cn(
                  'inline-block font-bold uppercase tracking-[0.08em] text-[#0061af] dark:text-sky-400',
                  isUrdu && 'font-urdu tracking-normal text-xs sm:text-sm'
                )}
              >
                {pickStudioString(
                  studio,
                  'heroEyebrowEn',
                  'heroEyebrowUr',
                  isUrdu,
                  cmsData?.welcomeBadge || (isUrdu ? 'الخدمت رازی ہسپتال راولپنڈی میں خوش آمدید' : 'Welcome to Al-Khidmat Raazi Hospital Rawalpindi')
                )}
              </span>
            </div>

            {/* MISSION Statement as Main Headline (3 Lines on Desktop, No Shrinking, >=32px Gap) */}
            {(() => {
              const DEFAULT_EN_HEADLINE = 'To provide quality healthcare services at an affordable cost (not for profit)'
              const liveHeadline = pickStudioString(
                studio,
                'missionHeadlineEn',
                'missionHeadlineUr',
                isUrdu,
                cmsData?.heroHeadline || (isUrdu ? 'معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا' : DEFAULT_EN_HEADLINE)
              )
              const isDefaultEn = !isUrdu && liveHeadline.trim() === DEFAULT_EN_HEADLINE
              return (
                <h1
                  data-hero-headline
                  style={{
                    fontFamily: isUrdu ? undefined : '"Futura Bk BT", var(--font-heading), sans-serif',
                    fontSize: isUrdu
                      ? undefined
                      : (isMac ? 'clamp(23px, 1.95vw, 34px)' : 'clamp(26px, 2.25vw, 38px)'),
                    lineHeight: 1.2,
                    letterSpacing: '-0.01em',
                  }}
                  className={cn(
                    'font-bold text-[#0f172a] dark:text-white w-full',
                    isMac ? 'max-w-[34rem] xl:max-w-[37rem]' : 'max-w-[36rem] xl:max-w-[40rem]',
                    isUrdu
                      ? 'font-urdu-heading text-2xl sm:text-3xl lg:text-4xl leading-[1.5]'
                      : 'font-heading'
                  )}
                >
                  {isDefaultEn ? (
                    <>
                      <span className="block whitespace-normal lg:whitespace-nowrap">To provide quality healthcare services</span>
                      <span className="block whitespace-normal lg:whitespace-nowrap">at an affordable cost</span>
                      <span className="block whitespace-normal lg:whitespace-nowrap">(not for profit)</span>
                    </>
                  ) : (
                    liveHeadline
                  )}
                </h1>
              )
            })()}

            {/* VISION Statement as Supporting Text (J.3) */}
            <p
              style={{
                fontFamily: isUrdu ? undefined : 'Arial, sans-serif',
                fontSize: 'clamp(13px, 1vw, 16px)',
                lineHeight: 1.55,
              }}
              className={cn(
                'text-[#334155] dark:text-zinc-300 font-normal max-w-xl mt-2.5 sm:mt-3',
                isUrdu && 'font-urdu text-xs sm:text-sm leading-[1.8]'
              )}
            >
              {pickStudioString(
                studio,
                'visionStatementEn',
                'visionStatementUr',
                isUrdu,
                cmsData?.heroSubheadline || (isUrdu
                  ? 'اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔'
                  : 'A Hospital with excellent professional services to community in accordance with the principles of Islam.')
              )}
            </p>

            {/* CTA Buttons: "Learn More →" and "Our Management" (BB.1) */}
            {(() => {
              const localizeCtaUrl = (raw: string | undefined, fallback: string) => {
                const u = (typeof raw === 'string' && raw.trim()) ? raw.trim() : fallback
                if (isUrdu && u.startsWith('/') && !u.startsWith('/ur')) return u === '/' ? '/ur' : `/ur${u}`
                return u
              }
              const isStalePrimaryOverwrite =
                studio &&
                studio.heroCtaRestoredV1 !== true &&
                String(studio.primaryCtaLabelEn || '').trim() === 'Book OPD Appointment' &&
                String(studio.primaryCtaUrl || '').trim() === '/appointments'
              const isStaleSecondaryOverwrite =
                studio &&
                studio.heroCtaRestoredV1 !== true &&
                String(studio.secondaryCtaLabelEn || '').trim().startsWith('Explore Consultants') &&
                String(studio.secondaryCtaUrl || '').trim() === '/doctors'

              const primaryHref = localizeCtaUrl(
                isStalePrimaryOverwrite ? '/about' : (studio?.primaryCtaUrl || cmsData?.heroCTAPrimary?.href),
                '/about'
              )
              const secondaryHref = localizeCtaUrl(
                isStaleSecondaryOverwrite ? '/management' : (studio?.secondaryCtaUrl || cmsData?.heroCTASecondary?.href),
                '/management'
              )
              const primaryLabel = isStalePrimaryOverwrite
                ? (isUrdu ? 'مزید معلومات' : 'Learn More')
                : pickStudioString(
                    studio,
                    'primaryCtaLabelEn',
                    'primaryCtaLabelUr',
                    isUrdu,
                    cmsData?.heroCTAPrimary?.label || (isUrdu ? 'مزید معلومات' : 'Learn More')
                  )
              const secondaryLabel = isStaleSecondaryOverwrite
                ? (isUrdu ? 'ہماری انتظامیہ' : 'Our Management')
                : pickStudioString(
                    studio,
                    'secondaryCtaLabelEn',
                    'secondaryCtaLabelUr',
                    isUrdu,
                    cmsData?.heroCTASecondary?.label || (isUrdu ? 'ہماری انتظامیہ' : 'Our Management')
                  )

              return (
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-3.5 sm:mt-4">
                  <Link
                    href={primaryHref}
                    style={{
                      fontSize: 'clamp(14px, 1.1vw, 17px)',
                      lineHeight: 1,
                    }}
                    className={cn(
                      'btn-awwwards-primary group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold tracking-wide cursor-pointer',
                      isUrdu && 'font-urdu'
                    )}
                  >
                    <span>{primaryLabel}</span>
                    <Arrow className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>

                  <Link
                    href={secondaryHref}
                    style={{
                      fontSize: 'clamp(14px, 1.1vw, 17px)',
                      lineHeight: 1,
                    }}
                    className={cn(
                      'group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold tracking-wide border-2 border-[#0061af] text-[#0061af] hover:bg-[#0061af] hover:text-white dark:border-sky-400 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-neutral-950 transition-all duration-200 cursor-pointer shadow-xs',
                      isUrdu && 'font-urdu'
                    )}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>{secondaryLabel}</span>
                  </Link>
                </div>
              )
            })()}

            {/* ── FIND DOCTOR TOOL DIRECTLY IN MAIN HERO LEFT COLUMN (J.2, J.3) ── */}
            <div
              ref={searchContainerRef}
              className={cn(
                'relative bg-white dark:bg-zinc-900/90 rounded-2xl p-3 sm:p-4 border border-[rgba(0,97,175,0.12)] dark:border-zinc-800 shadow-[0_4px_20px_rgba(0,97,175,0.06)] transition-all mt-5 sm:mt-6',
                isMac ? 'max-w-[500px] xl:max-w-lg' : 'max-w-xl'
              )}
            >
              <div className="flex items-center gap-2 mb-2.5">
                <Stethoscope className="w-4 h-4 text-[#0061af] dark:text-sky-400 shrink-0" />
                <span className={cn(
                  'text-xs sm:text-sm font-bold text-[#0E1626] dark:text-white',
                  isUrdu && 'font-urdu'
                )}>
                  {isUrdu ? 'ڈاکٹر تلاش کریں' : 'Find Doctor'}
                </span>
              </div>

              <form onSubmit={handleDoctorSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-end">
                {/* Column 1: Search Doctor by Name with Autocomplete */}
                <div className="sm:col-span-5 relative">
                  <label
                    htmlFor="hero-doctor-name"
                    style={{
                      fontSize: 'clamp(13px, 0.95vw, 15px)',
                      lineHeight: 1.4,
                    }}
                    className={cn('block font-bold text-neutral-700 dark:text-zinc-300 mb-1', isUrdu && 'font-urdu text-right')}
                  >
                    {isUrdu ? 'ڈاکٹر کا نام تلاش کریں' : 'Search Doctor by Name'}
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      id="hero-doctor-name"
                      type="text"
                      autoComplete="off"
                      value={doctorName}
                      onChange={(e) => {
                        setDoctorName(e.target.value)
                        setIsSuggestionsOpen(true)
                        setHighlightedIndex(-1)
                      }}
                      onFocus={() => {
                        if (doctorName.trim()) setIsSuggestionsOpen(true)
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder={(() => {
                        const rawPh = pickStudioString(
                          studio,
                          'searchPlaceholderEn',
                          'searchPlaceholderUr',
                          isUrdu,
                          isUrdu
                            ? 'ڈاکٹر کا نام، شعبہ یا بیماری لکھ کر تلاش کریں...'
                            : liveDoctors && liveDoctors.length > 0
                              ? `Search ${liveDoctors.length} verified consultants by doctor name, specialty, or condition...`
                              : 'Search verified consultants by doctor name, specialty, or condition...'
                        )
                        if (isUrdu) return rawPh
                        if (/\b\d{2,3}\+?\s+verified\s+consultants?\b/i.test(rawPh)) {
                          return rawPh.replace(
                            /\b\d{2,3}\+?\s+(verified\s+consultants?)\b/i,
                            liveDoctors && liveDoctors.length > 0 ? `${liveDoctors.length} $1` : '$1'
                          )
                        }
                        return rawPh
                      })()}
                      className={cn(
                        'w-full h-11 sm:h-10 ps-11 pe-8 rounded-xl text-xs sm:text-sm',
                        'bg-white dark:bg-zinc-800 text-neutral-900 dark:text-white placeholder:text-neutral-400',
                        'border border-neutral-300 dark:border-zinc-700',
                        'focus:border-[#0061af] focus:ring-2 focus:ring-[#0061af]/20 outline-none transition-all',
                        isUrdu && 'font-urdu text-right'
                      )}
                    />
                    {doctorName && (
                      <button
                        type="button"
                        onClick={() => {
                          setDoctorName('')
                          setIsSuggestionsOpen(false)
                          if (homeDoctorFilter?.setFilter) {
                            homeDoctorFilter.setFilter('', selectedSpecialty)
                          }
                          searchInputRef.current?.focus()
                        }}
                        aria-label={isUrdu ? 'تلاش ختم کریں' : 'Clear name input'}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white p-1 text-xs transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Column 2: By Specialty (Dropdown) */}
                <div className="sm:col-span-5 relative">
                  <label
                    htmlFor="hero-doctor-specialty"
                    style={{
                      fontSize: 'clamp(13px, 0.95vw, 15px)',
                      lineHeight: 1.4,
                    }}
                    className={cn('block font-bold text-neutral-700 dark:text-zinc-300 mb-1', isUrdu && 'font-urdu')}
                  >
                    {isUrdu ? 'شعبہ کے لحاظ سے' : 'By Specialty'}
                  </label>
                  <div className="relative">
                    <select
                      id="hero-doctor-specialty"
                      value={selectedSpecialty}
                      onChange={(e) => {
                        const val = e.target.value
                        setSelectedSpecialty(val)
                        if (homeDoctorFilter?.setFilter) {
                          homeDoctorFilter.setFilter(doctorName.trim(), val)
                        }
                      }}
                      className={cn(
                        'w-full h-11 sm:h-10 px-3 pe-8 rounded-xl text-xs sm:text-sm appearance-none',
                        'bg-white dark:bg-zinc-800 text-neutral-900 dark:text-white',
                        'border border-neutral-300 dark:border-zinc-700',
                        'focus:border-[#0061af] focus:ring-2 focus:ring-[#0061af]/20 outline-none cursor-pointer transition-all',
                        isUrdu && 'font-urdu'
                      )}
                    >
                      <option value="">
                        {isUrdu ? 'تمام شعبہ جات (All Specialties)' : 'All Specialties'}
                      </option>
                      {specialtyOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  </div>
                </div>

                {/* Submit Button (Icon-Only per Part 8.4) */}
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-label="Search doctors"
                    title={isUrdu ? 'ڈاکٹرز تلاش کریں' : 'Search doctors'}
                    className={cn(
                      'btn-awwwards-primary group w-full h-11 sm:h-10 px-3 rounded-xl flex items-center justify-center font-bold cursor-pointer shadow-sm active:scale-98 transition-all',
                      isUrdu && 'font-urdu'
                    )}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Search className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    )}
                  </button>
                </div>
              </form>

              {/* ── LIVE AUTOCOMPLETE POPUP DROPDOWN (PATCH M.3 FIX) ── */}
              {isSuggestionsOpen && doctorName.trim().length >= 1 && (
                <div
                  className="absolute start-0 end-0 z-[60] w-full max-h-[60vh] overflow-y-auto overflow-x-hidden rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#121216] border border-[rgba(0,97,175,0.12)] dark:border-sky-900/40 shadow-[0_4px_16px_rgba(0,97,175,0.10),0_12px_40px_rgba(0,97,175,0.08)] animate-in fade-in slide-in-from-top-2 duration-200"
                  role="listbox"
                  aria-label="Doctor Suggestions"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    left: 0,
                    right: 0,
                    zIndex: 60,
                    maxHeight: '60vh',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                  }}
                >
                  {/* Doctor Results Section */}
                  {suggestions.doctors.length > 0 && (
                    <div className="space-y-1.5 w-full">
                      {/* Header row: aligned cleanly with list below it, count badge right-aligned */}
                      <div className="px-1 py-1 text-[11px] font-semibold text-neutral-500 dark:text-zinc-400 uppercase tracking-wider flex items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-2 mb-2">
                        <span className="truncate">{isUrdu ? 'متعلقہ ماہر معالجین' : 'MATCHING CONSULTANTS'}</span>
                        <span className="font-mono text-[10px] bg-blue-50 dark:bg-sky-950/70 text-[#0061af] dark:text-sky-300 px-2 py-0.5 rounded-full shrink-0 font-medium">
                          {suggestions.totalMatches} {isUrdu ? 'نتائج' : 'matches'}
                        </span>
                      </div>
                      {suggestions.doctors.map((doc, idx) => {
                        const isSelected = highlightedIndex === idx
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => handleSelectDoctor(doc)}
                            onMouseEnter={() => setHighlightedIndex(idx)}
                            className={cn(
                              'w-full max-w-full p-2.5 rounded-xl text-start flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer overflow-hidden',
                              isSelected
                                ? 'bg-blue-50 dark:bg-sky-950/70 text-[#0061af] dark:text-sky-300 font-bold'
                                : 'text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/60'
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0 overflow-hidden">
                                {(doc.imageUrl || doc.portraitUrl) ? (
                                  <Image
                                    src={doc.imageUrl || doc.portraitUrl || ''}
                                    alt={doc.nameEn}
                                    width={32}
                                    height={32}
                                    className="w-full h-full object-cover object-top"
                                  />
                                ) : (
                                  <Stethoscope className="w-4 h-4 text-[#0061af] dark:text-sky-400" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 overflow-hidden">
                                <div
                                  className={cn(
                                    'font-bold text-xs sm:text-sm text-neutral-900 dark:text-white',
                                    isUrdu && 'font-urdu'
                                  )}
                                  style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    maxWidth: '100%',
                                  }}
                                >
                                  {isUrdu ? doc.nameUr : (doc.displayName || doc.nameEn).replace(/^MS\s+/i, 'Ms ')}
                                </div>
                                <div
                                  className="text-[11px] text-neutral-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5"
                                  style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    maxWidth: '100%',
                                  }}
                                >
                                  <span
                                    className="font-medium text-[#0061af] dark:text-sky-400"
                                    style={{
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {isUrdu ? doc.displaySpecialtyUr : doc.displaySpecialtyEn}
                                  </span>
                                  {doc.displayLocationCode && (
                                    <>
                                      <span className="shrink-0">·</span>
                                      <span className="font-mono text-[10px] bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.2 rounded shrink-0">
                                        {doc.displayLocationCode}
                                      </span>
                                    </>
                                  )}
                                  {(doc.isMedicalSuperintendent || doc.id === 'doc-asso-prof-dr-usman-zafar-ms') && (
                                    <>
                                      <span className="shrink-0">·</span>
                                      <span className="font-semibold text-[10px] bg-blue-50 dark:bg-sky-950/70 text-[#0061af] dark:text-sky-300 border border-blue-200 dark:border-blue-800 px-1.5 py-0.2 rounded shrink-0">
                                        {isUrdu ? 'میڈیکل سپرنٹنڈنٹ' : 'Medical Superintendent'}
                                      </span>
                                    </>
                                  )}
                                  {doc.isHOD && (
                                    <>
                                      <span className="shrink-0">·</span>
                                      <span className="font-semibold text-[10px] bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-1.5 py-0.2 rounded shrink-0">
                                        {isUrdu ? 'سربراہ شعبہ' : 'HOD'}
                                      </span>
                                    </>
                                  )}
                                  {doc.academicRank && (
                                    <>
                                      <span className="shrink-0">·</span>
                                      <span className="font-semibold text-[10px] bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.2 rounded shrink-0">
                                        {isUrdu ? (doc.academicRankUr || doc.academicRank) : doc.academicRank}
                                      </span>
                                    </>
                                  )}
                                  {doc.isFertilitySpecialist && (
                                    <>
                                      <span className="shrink-0">·</span>
                                      <span className="font-semibold text-[10px] bg-pink-50 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 px-1.5 py-0.2 rounded shrink-0">
                                        {isUrdu ? 'فرٹیلیٹی اسپیشلسٹ' : 'Fertility Specialist'}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className="text-[11px] text-neutral-400 group-hover:text-[#0061af] shrink-0 font-medium hidden sm:inline whitespace-nowrap">
                              {isUrdu ? 'پروفائل ←' : 'View Profile →'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Specialty suggestions (if query matched specialty name) */}
                  {suggestions.matchingSpecialties.length > 0 && (
                    <div className={cn('pt-2 space-y-1 w-full', suggestions.doctors.length > 0 && 'mt-3 border-t border-slate-100 dark:border-zinc-800')}>
                      <div className="px-1 py-1 text-[11px] font-semibold text-neutral-500 dark:text-zinc-400">
                        {isUrdu ? 'شعبہ کے لحاظ سے فلٹر کریں' : 'Filter by Specialty'}
                      </div>
                      {suggestions.matchingSpecialties.map((spec, sIdx) => {
                        const navIdx = suggestions.doctors.length + sIdx
                        const isSelected = highlightedIndex === navIdx
                        return (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => handleSelectSpecialty(spec)}
                            onMouseEnter={() => setHighlightedIndex(navIdx)}
                            className={cn(
                              'w-full max-w-full p-2 rounded-xl text-start flex items-center justify-between text-xs transition-colors cursor-pointer overflow-hidden',
                              isSelected
                                ? 'bg-blue-50 dark:bg-sky-950/70 text-[#0061af] dark:text-sky-300 font-bold'
                                : 'text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60'
                            )}
                          >
                            <span
                              className="font-semibold"
                              style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '70%',
                              }}
                            >
                              {spec}
                            </span>
                            <span className="text-[11px] text-[#0061af] dark:text-sky-400 font-medium shrink-0 whitespace-nowrap">
                              {isUrdu ? 'تمام ڈاکٹرز دیکھیں →' : 'See all doctors →'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Empty State */}
                  {suggestions.doctors.length === 0 && suggestions.matchingSpecialties.length === 0 && (
                    <div className="py-6 px-4 text-center">
                      <Stethoscope className="w-8 h-8 text-neutral-300 dark:text-zinc-600 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                        {isUrdu ? `"${doctorName}" کے لیے کوئی ڈاکٹر نہیں ملا` : `No doctors found matching "${doctorName}"`}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-zinc-400 mt-1">
                        {isUrdu ? 'مکمل فہرست دیکھنے کے لیے Enter دبائیں' : 'Press Search or Enter to explore consultants directory'}
                      </p>
                    </div>
                  )}

                  {/* Footer Action */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                      {isUrdu ? 'مکمل تلاش کے لیے Enter دبائیں' : 'Press Enter for comprehensive search'}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenDirectory}
                      className="font-bold text-xs text-[#0061af] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {isUrdu ? 'ڈاکٹرز ڈائریکٹری کھولیں →' : 'Open Directory →'}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* ── RIGHT COLUMN: COMBINED VIDEO + GALLERY CAROUSEL (J.1, J.5) ── */}
          <div className="w-full flex flex-col justify-center items-center lg:items-end mt-6 lg:mt-0 max-w-full">
            <OpticalVideoFrame
              locale={locale}
              isMac={isMac}
              className={isMac ? 'max-w-lg lg:max-w-[490px] xl:max-w-[530px]' : 'max-w-xl'}
            >
              {/* RAW VIDEO COMPONENT (Directly Rendered in Optical Chassis) */}
              <div
                data-hero-video-container
                style={{
                  maxHeight: isMac ? '400px' : '440px',
                }}
                className={cn(
                  'relative aspect-video w-full overflow-hidden bg-black',
                  isMac ? 'max-w-lg lg:max-w-[490px] xl:max-w-[530px]' : 'max-w-xl'
                )}
              >
                {/* Slide Content */}
                {heroSlides.map((slide, idx) => {
                  if (idx !== currentSlide) return null

                  if (slide.type === 'video') {
                    if (useFallbackEmbed || !isYtApiLoaded) {
                      return (
                        <div key="video-slide-fallback" className="w-full h-full bg-black relative">
                          <iframe
                            id="hero-youtube-intro"
                            src={`https://www.youtube-nocookie.com/embed/${heroVideoId}?rel=0&playsinline=1&controls=1&autoplay=1&mute=1&enablejsapi=1`}
                            title={isUrdu ? slide.titleUr : slide.titleEn}
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        </div>
                      )
                    }

                    return (
                      <div key="video-slide-api" className="w-full h-full bg-black relative">
                        <div id="hero-yt-player-container" className="w-full h-full" />
                      </div>
                    )
                  }

                  return (
                    <div key={slide.src} className="relative w-full h-full bg-slate-950">
                      <Image
                        src={slide.src}
                        alt={isUrdu ? slide.titleUr : slide.titleEn}
                        fill
                        sizes="(max-width: 768px) 100vw, 45vw"
                        className="object-cover"
                        priority={idx === 1}
                      />
                      {/* Bottom gradient with subtle title */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 sm:p-4 text-white">
                        <span className="text-xs sm:text-sm font-semibold block drop-shadow-sm">
                          {isUrdu ? slide.titleUr : slide.titleEn}
                        </span>
                      </div>
                    </div>
                  )
                })}

                {/* Refined Floating Gallery Navigation (Bottom-Right, Capsule Removed) */}
                <div
                  dir="ltr"
                  className="absolute inset-x-3 bottom-3 z-30 flex items-center justify-end pointer-events-none"
                >
                  {/* Navigation Controls */}
                  <div className="flex items-center gap-1.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={handlePrevSlide}
                      disabled={currentSlide === 0}
                      className={cn(
                        'h-8 w-8 rounded-full bg-black/70 hover:bg-sky-600 text-white flex items-center justify-center transition-all duration-200 backdrop-blur-xl cursor-pointer border border-white/20 shadow-lg active:scale-95',
                        currentSlide === 0 ? 'opacity-30 cursor-not-allowed' : 'opacity-90 hover:opacity-100'
                      )}
                      aria-label={isUrdu ? 'پچھلی سلائیڈ' : 'Previous slide'}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNextSlide}
                      disabled={currentSlide === heroSlides.length - 1}
                      className={cn(
                        'h-8 w-8 rounded-full bg-black/70 hover:bg-sky-600 text-white flex items-center justify-center transition-all duration-200 backdrop-blur-xl cursor-pointer border border-white/20 shadow-lg active:scale-95',
                        currentSlide === heroSlides.length - 1 ? 'opacity-30 cursor-not-allowed' : 'opacity-90 hover:opacity-100'
                      )}
                      aria-label={isUrdu ? 'اگلی سلائیڈ' : 'Next slide'}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </OpticalVideoFrame>
          </div>

        </div>

      </div>
    </section>
  )
}
