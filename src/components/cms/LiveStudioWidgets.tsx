'use client'

import React from 'react'
import Link from 'next/link'
import { Phone, Mail, ExternalLink, Navigation, ChevronRight, Calendar, Briefcase, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  useLiveStudioContent,
  pickStudioString,
  formatTelHref,
  formatWhatsAppHref,
  resolveDoorstepCards,
  splitPhoneAndExt,
} from '@/lib/cms/live-studio-client'
import type {
  DynamicCmsSection,
  StudioGalleryImage,
  StudioImagePosition,
  StudioImageSize,
  CareerHeaderLogoMode,
  CareerHeaderLogoPosition,
  CareerHeaderLogoSize,
  CareerPageBlockId,
  NewsPageBlockId,
} from '@/lib/cms/dynamic-sections'
import {
  resolveGalleryImages,
  normalizeImagePosition,
  normalizeImageSize,
  normalizeCareerHeaderLogoMode,
  normalizeCareerHeaderLogoPosition,
  normalizeCareerHeaderLogoSize,
  normalizeCareerBlockOrder,
  normalizeNewsBlockOrder,
} from '@/lib/cms/dynamic-sections'
import { StudioGallery } from '@/components/cms/StudioGallery'

/**
 * Renders live CMS studio string when available, falling back cleanly to static SSR text.
 */
export function LiveStudioText({
  enKey,
  urKey = null,
  isUrdu = false,
  fallback,
}: {
  enKey: string
  urKey?: string | null
  isUrdu?: boolean
  fallback: string
}) {
  const studio = useLiveStudioContent()
  return <>{pickStudioString(studio, enKey, urKey, isUrdu, fallback)}</>
}

/**
 * Renders live localized text for a specific doorstep home-service card (`elab` | `pharmacy` | `diagnostic`).
 */
export function LiveDoorstepCardText({
  cardId,
  field,
  isUrdu = false,
  fallback,
}: {
  cardId: 'elab' | 'pharmacy' | 'diagnostic'
  field: 'tag' | 'title' | 'desc'
  isUrdu?: boolean
  fallback: string
}) {
  const studio = useLiveStudioContent()
  const card = resolveDoorstepCards(studio).find((c) => c.id === cardId)
  if (!card) return <>{fallback}</>
  const key = `${field}${isUrdu ? 'Ur' : 'En'}` as 'tagEn' | 'tagUr' | 'titleEn' | 'titleUr' | 'descEn' | 'descUr'
  const val = card[key]
  return <>{(typeof val === 'string' && val.trim()) || fallback}</>
}

/**
 * Live phone / WhatsApp / mailto CTA anchor bound to Content Studio fields or doorstep card data.
 * Uses only JSON-serializable props so Next.js Server Components can render it directly.
 */
export function LiveStudioPhoneLink({
  mode,
  cardId,
  useCardWhatsappAsTel = false,
  studioKey,
  fallbackDisplay,
  fallbackExt = '',
  prefixText = '',
  displayText,
  subLabel,
  dir,
  iconKind = 'none',
  iconClassName = 'w-4 h-4 shrink-0',
  className,
}: {
  mode: 'tel' | 'whatsapp' | 'mailto'
  cardId?: 'elab' | 'pharmacy' | 'diagnostic'
  useCardWhatsappAsTel?: boolean
  studioKey?: string
  fallbackDisplay: string
  fallbackExt?: string
  prefixText?: string
  displayText?: string
  subLabel?: string
  dir?: 'ltr' | 'rtl'
  iconKind?: 'none' | 'phone' | 'whatsapp' | 'mail'
  iconClassName?: string
  className?: string
}) {
  const studio = useLiveStudioContent()
  let raw = fallbackDisplay
  let foundCardVal = ''
  if (cardId) {
    const card = resolveDoorstepCards(studio).find((c) => c.id === cardId)
    const cardVal =
      mode === 'whatsapp'
        ? card?.whatsapp
        : mode === 'tel'
          ? useCardWhatsappAsTel
            ? (card?.whatsapp || card?.phone)
            : card?.phone
          : ''
    if (cardVal && cardVal.trim()) {
      foundCardVal = cardVal.trim()
      raw = foundCardVal
    }
  }
  if (!foundCardVal && studioKey && studio && typeof studio[studioKey] === 'string' && studio[studioKey].trim()) {
    raw = studio[studioKey].trim()
  }

  const { phone, ext } = mode === 'tel' ? splitPhoneAndExt(raw) : { phone: raw, ext: '' }
  const resolvedExt = ext || fallbackExt
  const href =
    mode === 'tel'
      ? formatTelHref(raw)
      : mode === 'whatsapp'
        ? formatWhatsAppHref(raw)
        : `mailto:${raw.trim()}`
  const textOut =
    mode === 'tel'
      ? `${phone || raw}${resolvedExt ? ` ${resolvedExt}` : ''}`
      : raw

  return (
    <a
      href={href}
      target={mode === 'whatsapp' ? '_blank' : undefined}
      rel={mode === 'whatsapp' ? 'noopener noreferrer' : undefined}
      className={className}
    >
      {iconKind === 'phone' && <Phone className={iconClassName} aria-hidden="true" />}
      {iconKind === 'mail' && <Mail className={iconClassName} aria-hidden="true" />}
      {iconKind === 'whatsapp' && (
        <svg viewBox="0 0 24 24" className={iconClassName} aria-hidden="true">
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.27-2.42 5.83a8.19 8.19 0 0 1-5.82 2.41h-.01c-1.44 0-2.85-.38-4.08-1.11l-.29-.17-3.03.8 1.05-2.95-.19-.3a8.21 8.21 0 0 1-1.25-4.4c0-4.54 3.7-8.24 8.24-8.24m4.53 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.03-1.25-.75-.67-1.26-1.5-1.41-1.75-.14-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.03 2.6c.12.17 1.77 2.7 4.29 3.79.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29" />
        </svg>
      )}
      {subLabel ? (
        <div className="text-left">
          <span className="block text-[11px] font-semibold text-neutral-500 dark:text-zinc-400">
            {subLabel}
          </span>
          <span
            dir={dir}
            className={
              mode === 'mailto'
                ? 'text-xs sm:text-sm font-bold text-[#0B4F9E] dark:text-sky-400'
                : 'font-mono text-xs sm:text-sm font-bold'
            }
          >
            {displayText !== undefined ? displayText : `${prefixText}${textOut}`}
          </span>
        </div>
      ) : (
        <span dir={dir}>
          {displayText !== undefined ? displayText : (
            <>
              {prefixText}
              {textOut}
            </>
          )}
        </span>
      )}
    </a>
  )
}

/**
 * Live Google Maps external anchor synced to Content Studio URL fields (e.g. blockR5MapsUrl).
 */
export function LiveStudioMapLink({
  studioKey,
  fallbackUrl,
  label,
  className,
}: {
  studioKey: string
  fallbackUrl: string
  label: string
  className?: string
}) {
  const studio = useLiveStudioContent()
  const href = pickStudioString(studio, studioKey, null, false, fallbackUrl)
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <Navigation className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </a>
  )
}

interface EmergencyBlockConfig {
  code: string
  titleEn: string
  titleUr: string
  descEn: string
  descUr: string
  buildingNameEn: string
  buildingNameUr: string
  imageUrl: string
  mapsUrl: string
}

/**
 * Renders the 3 emergency block cards (R-5, R-6, R-10) synced with live Content Studio edits.
 */
export function LiveEmergencyBlocksGrid({
  isUrdu,
  initialBlocks,
}: {
  isUrdu: boolean
  initialBlocks: EmergencyBlockConfig[]
}) {
  const studio = useLiveStudioContent()

  const keyByCode: Record<string, { tEn: string; tUr: string; dEn: string; dUr: string; m: string }> = {
    'R-5': { tEn: 'blockR5TitleEn', tUr: 'blockR5TitleUr', dEn: 'blockR5DescEn', dUr: 'blockR5DescUr', m: 'blockR5MapsUrl' },
    'R-6': { tEn: 'blockR6TitleEn', tUr: 'blockR6TitleUr', dEn: 'blockR6DescEn', dUr: 'blockR6DescUr', m: 'blockR6MapsUrl' },
    'R-10': { tEn: 'blockR10TitleEn', tUr: 'blockR10TitleUr', dEn: 'blockR10DescEn', dUr: 'blockR10DescUr', m: 'blockR10MapsUrl' },
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
      {initialBlocks.map((block) => {
        const km = keyByCode[block.code]
        const title = km
          ? pickStudioString(studio, km.tEn, km.tUr, isUrdu, isUrdu ? block.titleUr : block.titleEn)
          : (isUrdu ? block.titleUr : block.titleEn)
        const desc = km
          ? pickStudioString(studio, km.dEn, km.dUr, isUrdu, isUrdu ? block.descUr : block.descEn)
          : (isUrdu ? block.descUr : block.descEn)
        const mapsUrl = (km && studio && typeof studio[km.m] === 'string' && studio[km.m].trim())
          ? studio[km.m].trim()
          : block.mapsUrl

        return (
          <div
            key={block.code}
            className="group rounded-2xl bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-700/80 hover:border-red-500/50 transition-all flex flex-col justify-between overflow-hidden shadow-lg"
          >
            <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-950 border-b border-neutral-700/80">
              <img
                src={block.imageUrl}
                alt={isUrdu ? block.buildingNameUr : block.buildingNameEn}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/70 via-transparent to-transparent pointer-events-none" />
            </div>

            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={cn(
                      'text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg border',
                      block.code === 'R-10'
                        ? 'bg-blue-950/70 text-blue-400 border-blue-800/60'
                        : 'bg-red-950/70 text-red-400 border-red-800/60'
                    )}
                  >
                    {isUrdu ? `بلاک ${block.code}` : `BLOCK ${block.code}`}
                  </span>
                </div>

                <h3 className={cn('text-lg font-bold text-white group-hover:text-red-400 transition-colors', isUrdu && 'font-urdu text-urdu-base')}>
                  {title}
                </h3>

                <p className={cn('text-xs text-neutral-300 mt-2.5 leading-relaxed', isUrdu && 'font-urdu text-[11px] leading-[1.8]')}>
                  {desc}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-neutral-700/80">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md transition-all active:scale-95 group/btn"
                >
                  <Navigation className="w-3.5 h-3.5 shrink-0 group-hover/btn:rotate-12 transition-transform" />
                  <span>{isUrdu ? 'گوگل میپ کھولیں' : 'Open Google Maps'}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Shared responsive container for EVERY Career & News section/bulletin/header/card.
 * Renders 1 or multiple pictures in ANY of the 6 positions (`top`, `below-title`,
 * `left`, `right`, `bottom`, `none`) and 3 frame sizes (`compact`, `balanced`, `full`),
 * keeping physical Left/Right predictable even on RTL Urdu pages.
 */
function StudioPositionedBlock({
  id,
  gallery,
  imagePosition = 'bottom',
  imageSize = 'balanced',
  isUrdu,
  altBase,
  cardClassName,
  contentPaddingClassName = 'p-6 sm:p-8',
  topPaddingClassName = 'p-5 sm:p-6 pb-0',
  sideMediaClassName = 'p-4 sm:p-5 bg-neutral-50 dark:bg-zinc-900/60',
  dataBlockType,
  headerSlot,
  bodySlot,
  footerSlot,
}: {
  id?: string
  gallery: StudioGalleryImage[]
  imagePosition?: StudioImagePosition | string | null
  imageSize?: StudioImageSize | string | null
  isUrdu: boolean
  altBase: string
  cardClassName: string
  contentPaddingClassName?: string
  topPaddingClassName?: string
  sideMediaClassName?: string
  dataBlockType?: string
  headerSlot: React.ReactNode
  bodySlot?: React.ReactNode
  footerSlot?: React.ReactNode
}) {
  const pos = normalizeImagePosition(imagePosition, 'bottom')
  const size = normalizeImageSize(imageSize, 'balanced')
  const hasMedia = gallery.length > 0 && pos !== 'none'
  const isSideLayout = hasMedia && (pos === 'left' || pos === 'right')

  const mediaSpan =
    size === 'compact' ? 'md:col-span-4' : size === 'full' ? 'md:col-span-6' : 'md:col-span-5'
  const textSpan =
    size === 'compact' ? 'md:col-span-8' : size === 'full' ? 'md:col-span-6' : 'md:col-span-7'

  return (
    <div
      id={id}
      data-image-position={pos}
      data-image-size={size}
      data-studio-block={dataBlockType}
      style={isSideLayout ? { direction: 'ltr' } : undefined}
      className={cn(cardClassName, isSideLayout && 'grid grid-cols-1 md:grid-cols-12 items-center')}
    >
      {hasMedia && pos === 'top' && (
        <div className={topPaddingClassName}>
          <StudioGallery images={gallery} isUrdu={isUrdu} altBase={altBase} size={size} layoutMode="stack" />
        </div>
      )}

      {isSideLayout && pos === 'left' && (
        <div className={cn(mediaSpan, sideMediaClassName)}>
          <StudioGallery images={gallery} isUrdu={isUrdu} altBase={altBase} size={size} layoutMode="side" />
        </div>
      )}

      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className={cn(contentPaddingClassName, isSideLayout && textSpan)}
      >
        {headerSlot}
        {hasMedia && pos === 'below-title' && (
          <div className="my-5">
            <StudioGallery images={gallery} isUrdu={isUrdu} altBase={altBase} size={size} layoutMode="stack" />
          </div>
        )}
        {bodySlot}
        {hasMedia && pos === 'bottom' && (
          <div className="mt-6">
            <StudioGallery images={gallery} isUrdu={isUrdu} altBase={altBase} size={size} layoutMode="stack" />
          </div>
        )}
        {footerSlot}
      </div>

      {isSideLayout && pos === 'right' && (
        <div className={cn(mediaSpan, sideMediaClassName)}>
          <StudioGallery images={gallery} isUrdu={isUrdu} altBase={altBase} size={size} layoutMode="side" />
        </div>
      )}
    </div>
  )
}

/**
 * Live Careers hiring posters / multi-image showcase banner on `/career`.
 * Handles single 4:5 hiring poster OR multiple recruitment graphics without cropping,
 * plus 6-way positioning relative to its heading and movable page placement.
 */
export function LiveCareerHiringGallery({
  initialImages,
  initialHeroImage,
  initialHeading,
  initialPosition = 'below-title',
  initialSize = 'balanced',
  isUrdu,
}: {
  initialImages?: StudioGalleryImage[] | null
  initialHeroImage?: string | null
  initialHeading?: string
  initialPosition?: StudioImagePosition
  initialSize?: StudioImageSize
  isUrdu: boolean
}) {
  const studio = useLiveStudioContent()
  const hasStudioGallery = studio && Array.isArray(studio.careerGalleryImages)
  const hasHeaderGallery =
    studio && Array.isArray(studio.careerHeaderImages) && studio.careerHeaderImages.length > 0
  const fallbackSingleHero =
    typeof studio?.careerHeroImage === 'string' && !hasHeaderGallery
      ? studio.careerHeroImage
      : !hasHeaderGallery
      ? initialHeroImage
      : null

  const position = normalizeImagePosition(
    studio?.careerGalleryImagePosition ?? initialPosition,
    'below-title'
  )
  const size = normalizeImageSize(studio?.careerGalleryImageSize ?? initialSize, 'balanced')
  const gallery = resolveGalleryImages({
    images: hasStudioGallery ? (studio!.careerGalleryImages as StudioGalleryImage[]) : initialImages,
    imageUrl: hasStudioGallery ? null : fallbackSingleHero,
    imagePosition: position,
  })

  if (gallery.length === 0 || position === 'none') return null

  const heading = pickStudioString(
    studio,
    'careerGalleryHeadingEn',
    'careerGalleryHeadingUr',
    isUrdu,
    initialHeading || (isUrdu ? 'ملازمت کے حالیہ اشتہارات و مواقع' : 'Current Hiring Announcements')
  )

  return (
    <StudioPositionedBlock
      id="open-positions"
      dataBlockType="career-hiring-gallery"
      gallery={gallery}
      imagePosition={position === 'top' || position === 'below-title' || position === 'bottom' || position === 'left' || position === 'right' ? position : 'below-title'}
      imageSize={size}
      isUrdu={isUrdu}
      altBase={isUrdu ? 'الخدمت رازی ہسپتال ملازمت کا اشتہار' : 'Al-Khidmat Raazi Hospital Hiring Announcement'}
      cardClassName="mb-10 bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 overflow-hidden shadow-xs"
      contentPaddingClassName="p-5 sm:p-7"
      headerSlot={
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className={isUrdu ? 'font-urdu text-sm tracking-normal' : ''}>{heading}</span>
          </div>
          <span className="text-[11px] font-mono text-neutral-400 dark:text-zinc-500">
            {gallery.length}{' '}
            {gallery.length === 1 ? (isUrdu ? 'پوسٹر' : 'Poster') : isUrdu ? 'پوسٹرز' : 'Posters'}
          </span>
        </div>
      }
      bodySlot={null}
    />
  )
}

/**
 * Full Live Careers Page Body honoring page-wide `careerBlockOrder` + 6-way image
 * placement & frame width for EVERY Career section (Header, Hiring Gallery,
 * Dynamic Sections, CV Submission Card, and HR Contact Desk).
 */
export function LiveCareerPageContent({
  isUrdu,
  initialCareerData,
  initialSections,
  cmsPageImages = [],
}: {
  isUrdu: boolean
  initialCareerData: {
    title: string
    excerpt: string
    heroImageUrl: string | null
    headerLogoMode: CareerHeaderLogoMode
    headerLogoUrl: string | null
    headerLogoPosition: CareerHeaderLogoPosition
    headerLogoSize: CareerHeaderLogoSize
    headerImages: StudioGalleryImage[]
    headerImagePosition: StudioImagePosition
    headerImageSize: StudioImageSize
    galleryHeading: string
    galleryImages: StudioGalleryImage[]
    galleryImagePosition: StudioImagePosition
    galleryImageSize: StudioImageSize
    cvHeading: string
    cvBody: string
    cvImages: StudioGalleryImage[]
    cvImagePosition: StudioImagePosition
    cvImageSize: StudioImageSize
    hrHeading: string
    hrImages: StudioGalleryImage[]
    hrImagePosition: StudioImagePosition
    hrImageSize: StudioImageSize
    blockOrder: CareerPageBlockId[]
    phone: string
    email: string
  }
  initialSections: DynamicCmsSection[]
  cmsPageImages?: Array<{ url: string; caption?: string }>
}) {
  const studio = useLiveStudioContent()
  const blockOrder = normalizeCareerBlockOrder(studio?.careerBlockOrder || initialCareerData.blockOrder)

  // Header Section Pictures
  const headerGallery = resolveGalleryImages({
    images: Array.isArray(studio?.careerHeaderImages)
      ? (studio!.careerHeaderImages as StudioGalleryImage[])
      : initialCareerData.headerImages,
    imageUrl:
      (!Array.isArray(studio?.careerHeaderImages) && !initialCareerData.headerImages.length)
        ? (typeof studio?.careerHeroImage === 'string' && !Array.isArray(studio?.careerGalleryImages)
            ? null
            : initialCareerData.heroImageUrl)
        : null,
    imagePosition: studio?.careerHeaderImagePosition ?? initialCareerData.headerImagePosition,
  })
  const headerPos = normalizeImagePosition(
    studio?.careerHeaderImagePosition ?? initialCareerData.headerImagePosition,
    'bottom'
  )
  const headerSize = normalizeImageSize(
    studio?.careerHeaderImageSize ?? initialCareerData.headerImageSize,
    'balanced'
  )

  // CV Submission Section Pictures
  const cvPos = normalizeImagePosition(
    studio?.careerCvImagePosition ?? initialCareerData.cvImagePosition,
    'bottom'
  )
  const cvSize = normalizeImageSize(studio?.careerCvImageSize ?? initialCareerData.cvImageSize, 'balanced')
  const cvGallery = resolveGalleryImages({
    images: Array.isArray(studio?.careerCvImages)
      ? (studio!.careerCvImages as StudioGalleryImage[])
      : initialCareerData.cvImages,
    imagePosition: cvPos,
  })

  // HR Contact Desk Pictures
  const hrPos = normalizeImagePosition(
    studio?.careerHrImagePosition ?? initialCareerData.hrImagePosition,
    'bottom'
  )
  const hrSize = normalizeImageSize(studio?.careerHrImageSize ?? initialCareerData.hrImageSize, 'balanced')
  const hrGallery = resolveGalleryImages({
    images: Array.isArray(studio?.careerHrImages)
      ? (studio!.careerHrImages as StudioGalleryImage[])
      : initialCareerData.hrImages,
    imagePosition: hrPos,
  })

  const isHeaderSide = headerGallery.length > 0 && (headerPos === 'left' || headerPos === 'right')
  const isCvSide = cvGallery.length > 0 && (cvPos === 'left' || cvPos === 'right')

  const headerLogoMode = normalizeCareerHeaderLogoMode(
    studio?.careerHeaderLogoMode ?? initialCareerData.headerLogoMode,
    'default'
  )
  const headerLogoUrl =
    typeof studio?.careerHeaderLogoUrl === 'string'
      ? studio.careerHeaderLogoUrl.trim() || null
      : initialCareerData.headerLogoUrl
  const headerLogoPosition = normalizeCareerHeaderLogoPosition(
    studio?.careerHeaderLogoPosition ?? initialCareerData.headerLogoPosition,
    'top-center'
  )
  const headerLogoSize = normalizeCareerHeaderLogoSize(
    studio?.careerHeaderLogoSize ?? initialCareerData.headerLogoSize,
    'md'
  )

  const headerLogoBoxCls =
    headerLogoSize === 'sm'
      ? 'h-11 w-11'
      : headerLogoSize === 'lg'
        ? 'h-20 w-20'
        : 'h-14 w-14'
  const headerCustomImgCls =
    headerLogoSize === 'sm'
      ? 'h-12 max-w-[110px]'
      : headerLogoSize === 'lg'
        ? 'h-24 max-w-[200px]'
        : 'h-16 max-w-[150px]'

  const showHeaderLogo =
    headerLogoMode === 'default' || (headerLogoMode === 'custom' && Boolean(headerLogoUrl))

  const headerLogoNode = !showHeaderLogo ? null : headerLogoMode === 'custom' && headerLogoUrl ? (
    <div
      data-career-header-logo="custom"
      data-logo-position={headerLogoPosition}
      className={cn(
        'inline-flex items-center justify-center rounded-2xl overflow-hidden border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1.5 shadow-xs',
        headerLogoPosition === 'inline' ? 'shrink-0' : 'mb-4'
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={headerLogoUrl} alt="" className={cn('w-auto object-contain block', headerCustomImgCls)} />
    </div>
  ) : (
    <div
      data-career-header-logo="default"
      data-logo-position={headerLogoPosition}
      className={cn(
        headerLogoBoxCls,
        'rounded-2xl bg-blue-50 dark:bg-sky-950/60 border border-blue-200/70 dark:border-sky-800 flex items-center justify-center text-[#0B4F9E] dark:text-sky-400',
        headerLogoPosition === 'inline' ? 'shrink-0' : 'mb-5'
      )}
    >
      <Briefcase className={headerLogoSize === 'sm' ? 'h-5 w-5' : headerLogoSize === 'lg' ? 'h-9 w-9' : 'h-7 w-7'} />
    </div>
  )

  const headerAlignRowCls =
    headerLogoPosition === 'top-left'
      ? 'flex justify-start'
      : headerLogoPosition === 'top-right'
        ? 'flex justify-end'
        : isHeaderSide
          ? 'flex justify-start'
          : 'flex justify-center'

  const payloadGalleryImages: StudioGalleryImage[] = cmsPageImages.map((img, i) => ({
    id: `payload-page-img-${i}`,
    url: img.url,
    captionEn: img.caption,
    captionUr: img.caption,
  }))

  const renderBlock = (blockId: CareerPageBlockId) => {
    if (blockId === 'header') {
      return (
        <React.Fragment key="header">
          <StudioPositionedBlock
            id="career-header"
            dataBlockType="career-header"
            gallery={headerGallery}
            imagePosition={headerPos}
            imageSize={headerSize}
            isUrdu={isUrdu}
            altBase={initialCareerData.title}
            cardClassName={cn(
              'bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 overflow-hidden shadow-xs mb-10',
              !isHeaderSide && 'text-center'
            )}
            contentPaddingClassName="p-8 sm:p-12"
            headerSlot={
              <>
                {headerLogoNode &&
                  (headerLogoPosition === 'top-center' ||
                    headerLogoPosition === 'top-left' ||
                    headerLogoPosition === 'top-right') && (
                    <div
                      style={
                        headerLogoPosition === 'top-left' || headerLogoPosition === 'top-right'
                          ? { direction: 'ltr' }
                          : undefined
                      }
                      className={headerAlignRowCls}
                    >
                      {headerLogoNode}
                    </div>
                  )}

                {headerLogoNode && headerLogoPosition === 'inline' ? (
                  <div
                    className={cn(
                      'flex flex-wrap items-center gap-4 mb-4',
                      !isHeaderSide && 'justify-center'
                    )}
                  >
                    {headerLogoNode}
                    <h1
                      className={cn(
                        'text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight',
                        isUrdu && 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]'
                      )}
                    >
                      <LiveStudioText
                        enKey="careerTitleEn"
                        urKey="careerTitleUr"
                        isUrdu={isUrdu}
                        fallback={initialCareerData.title}
                      />
                    </h1>
                  </div>
                ) : (
                  <h1
                    className={cn(
                      'text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight mb-4',
                      isUrdu && 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]'
                    )}
                  >
                    <LiveStudioText
                      enKey="careerTitleEn"
                      urKey="careerTitleUr"
                      isUrdu={isUrdu}
                      fallback={initialCareerData.title}
                    />
                  </h1>
                )}

                {headerLogoNode && headerLogoPosition === 'below-title' && (
                  <div className={cn('flex', isHeaderSide ? 'justify-start' : 'justify-center')}>
                    {headerLogoNode}
                  </div>
                )}
              </>
            }
            bodySlot={
              <p
                className={cn(
                  'text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed',
                  !isHeaderSide && 'max-w-xl mx-auto',
                  isUrdu && 'font-urdu text-sm sm:text-base'
                )}
              >
                <LiveStudioText
                  enKey="careerExcerptEn"
                  urKey="careerExcerptUr"
                  isUrdu={isUrdu}
                  fallback={initialCareerData.excerpt}
                />
              </p>
            }
          />

          {payloadGalleryImages.length > 0 && (
            <div className="mb-10 bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-blue-700 dark:text-sky-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'ہسپتال کی تصویری جھلکیاں' : 'Campus & Work Environment'}</span>
              </div>
              <StudioGallery
                images={payloadGalleryImages}
                isUrdu={isUrdu}
                altBase={isUrdu ? 'الخدمت رازی ہسپتال کیمپس' : 'Al-Khidmat Raazi Hospital Campus'}
              />
            </div>
          )}
        </React.Fragment>
      )
    }

    if (blockId === 'hiring_gallery') {
      return (
        <LiveCareerHiringGallery
          key="hiring_gallery"
          initialImages={initialCareerData.galleryImages}
          initialHeroImage={initialCareerData.heroImageUrl}
          initialHeading={initialCareerData.galleryHeading}
          initialPosition={initialCareerData.galleryImagePosition}
          initialSize={initialCareerData.galleryImageSize}
          isUrdu={isUrdu}
        />
      )
    }

    if (blockId === 'dynamic_sections') {
      return (
        <LiveDynamicSectionsList
          key="dynamic_sections"
          studioKey="careerSections"
          initialSections={initialSections}
          isUrdu={isUrdu}
          accent="blue"
        />
      )
    }

    if (blockId === 'cv_submission') {
      return (
        <StudioPositionedBlock
          key="cv_submission"
          id="career-cv"
          dataBlockType="career-cv"
          gallery={cvGallery}
          imagePosition={cvPos}
          imageSize={cvSize}
          isUrdu={isUrdu}
          altBase={initialCareerData.cvHeading}
          cardClassName={cn(
            'bg-white dark:bg-[#121216] rounded-2xl border border-line dark:border-zinc-800 overflow-hidden mb-10 shadow-xs',
            !isCvSide && 'text-center'
          )}
          contentPaddingClassName="p-8 sm:p-10"
          headerSlot={
            <>
              <div
                className={cn(
                  'w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-zinc-800 flex items-center justify-center mb-4 text-neutral-500 dark:text-zinc-400',
                  !isCvSide && 'mx-auto'
                )}
              >
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className={cn('text-lg font-bold text-neutral-900 dark:text-white mb-2', isUrdu && 'font-urdu text-lg')}>
                <LiveStudioText enKey="careerCvHeadingEn" urKey="careerCvHeadingUr" isUrdu={isUrdu} fallback={initialCareerData.cvHeading} />
              </h3>
            </>
          }
          bodySlot={
            <p
              className={cn(
                'text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed',
                !isCvSide && 'max-w-md mx-auto',
                isUrdu && 'font-urdu text-xs leading-relaxed'
              )}
            >
              <LiveStudioText enKey="careerCvBodyEn" urKey="careerCvBodyUr" isUrdu={isUrdu} fallback={initialCareerData.cvBody} />
            </p>
          }
        />
      )
    }

    // 'hr_contact'
    return (
      <StudioPositionedBlock
        key="hr_contact"
        id="career-hr"
        dataBlockType="career-hr"
        gallery={hrGallery}
        imagePosition={hrPos}
        imageSize={hrSize}
        isUrdu={isUrdu}
        altBase={initialCareerData.hrHeading}
        cardClassName="bg-white dark:bg-[#121216] rounded-2xl border border-line dark:border-zinc-800 overflow-hidden shadow-xs"
        contentPaddingClassName="p-6 sm:p-8"
        headerSlot={
          <h3 className={cn('text-sm font-bold text-neutral-900 dark:text-white uppercase tracking-wider mb-4 text-center', isUrdu && 'font-urdu')}>
            <LiveStudioText enKey="careerHrHeadingEn" urKey="careerHrHeadingUr" isUrdu={isUrdu} fallback={initialCareerData.hrHeading} />
          </h3>
        }
        bodySlot={
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LiveStudioPhoneLink
              mode="tel"
              studioKey="careerContactPhone"
              fallbackDisplay={initialCareerData.phone}
              subLabel={isUrdu ? 'براہ راست فون' : 'HR Direct Phone'}
              iconKind="phone"
              iconClassName="w-4 h-4 text-[#0B4F9E] dark:text-sky-400 shrink-0"
              className="flex items-center justify-center gap-3 p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors"
            />
            <LiveStudioPhoneLink
              mode="mailto"
              studioKey="careerContactEmail"
              fallbackDisplay={initialCareerData.email}
              subLabel={isUrdu ? 'ای میل برائے ملازمت' : 'Official HR Recruitment Email'}
              iconKind="mail"
              iconClassName="w-4 h-4 text-[#0B4F9E] dark:text-sky-400 shrink-0"
              className="flex items-center justify-center gap-3 p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors"
            />
          </div>
        }
      />
    )
  }

  return <>{blockOrder.map((blockId) => renderBlock(blockId))}</>
}

/**
 * Live dynamic sections renderer for `/about`, `/career`, and `/news` subpages.
 * Supports 1 OR multi-image galleries in ANY of the 6 positions + 3 frame sizes.
 */
export function LiveDynamicSectionsList({
  studioKey,
  initialSections,
  isUrdu,
  accent = 'blue',
  outerSectionClassName,
  headingLabel,
}: {
  studioKey: 'aboutSections' | 'careerSections' | 'newsSections'
  initialSections: DynamicCmsSection[]
  isUrdu: boolean
  accent?: 'blue' | 'red'
  outerSectionClassName?: string
  headingLabel?: string
}) {
  const studio = useLiveStudioContent()
  const raw = studio && Array.isArray(studio[studioKey]) && studio[studioKey].length > 0
    ? (studio[studioKey] as DynamicCmsSection[])
    : initialSections

  const activeSections = raw.filter((s) => s && s.isEnabled !== false && s.isVisible !== false)
  if (activeSections.length === 0) return null

  const badgeCls =
    accent === 'red'
      ? 'bg-brand-red-50 dark:bg-red-950/60 text-brand-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
      : 'bg-blue-50 dark:bg-sky-950/60 text-[#0B4F9E] dark:text-sky-300 border-blue-200 dark:border-sky-800'
  const subCls = accent === 'red' ? 'text-brand-red-700 dark:text-red-400' : 'text-[#0B4F9E] dark:text-sky-400'
  const btnCls =
    accent === 'red'
      ? 'bg-brand-red-700 hover:bg-brand-red-800 text-white'
      : 'bg-[#0B4F9E] hover:bg-[#004a87] text-white'

  const listNode = (
    <div className="space-y-8 mb-10">
      {headingLabel && (
        <div className={cn('text-xs font-bold uppercase tracking-wider', subCls)}>
          <span>{headingLabel}</span>
        </div>
      )}
      {activeSections.map((sec) => {
        const title = isUrdu && sec.titleUr ? sec.titleUr : sec.titleEn
        const subtitle = isUrdu && sec.subtitleUr ? sec.subtitleUr : sec.subtitleEn
        const badge = isUrdu && sec.badgeUr ? sec.badgeUr : sec.badgeEn
        const content = isUrdu && sec.contentUr ? sec.contentUr : sec.contentEn
        const ctaText = isUrdu && sec.ctaTextUr ? sec.ctaTextUr : sec.ctaTextEn
        const gallery = resolveGalleryImages(sec)
        const pos = normalizeImagePosition(sec.imagePosition, 'bottom')
        const size = normalizeImageSize(sec.imageSize, 'balanced')

        return (
          <StudioPositionedBlock
            key={sec.id}
            id={sec.id}
            dataBlockType={studioKey}
            gallery={gallery}
            imagePosition={pos}
            imageSize={size}
            isUrdu={isUrdu}
            altBase={title}
            cardClassName="bg-white dark:bg-[#121722] rounded-3xl border border-neutral-200/80 dark:border-zinc-800 overflow-hidden shadow-xs"
            headerSlot={
              <>
                {badge && (
                  <span className={cn('inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border mb-3', badgeCls)}>
                    {badge}
                  </span>
                )}
                <h2 className={cn('text-2xl font-bold text-neutral-900 dark:text-white mb-2', isUrdu && 'font-urdu text-2xl')}>
                  {title}
                </h2>
                {subtitle && (
                  <p className={cn('text-xs font-semibold mb-4', subCls, isUrdu && 'font-urdu text-xs')}>
                    {subtitle}
                  </p>
                )}
              </>
            }
            bodySlot={
              <p className={cn('text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line', isUrdu && 'font-urdu text-sm leading-loose')}>
                {content}
              </p>
            }
            footerSlot={
              ctaText && sec.ctaUrl ? (
                <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-zinc-800">
                  <Link
                    href={sec.ctaUrl}
                    className={cn('inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs', btnCls)}
                  >
                    <span>{ctaText}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : null
            }
          />
        )
      })}
    </div>
  )

  return outerSectionClassName ? (
    <section className={outerSectionClassName}>{listNode}</section>
  ) : (
    listNode
  )
}

/**
 * Live newsroom bulletins list synced with Content Studio `newsArticles`.
 * Supports single photos and full multi-photo project galleries (e.g. Raazi 5 / Raazi 7)
 * positioned in any of the 6 layouts (`top`, `below-title`, `left`, `right`, `bottom`, `none`).
 */
export function LiveNewsBulletinsList({
  initialItems,
  isUrdu,
  dialFallback,
}: {
  initialItems: Array<{
    id: string
    title: string
    excerpt?: string
    publishedAt: string
    categoryLabelEn: string
    categoryLabelUr: string
    heroImageUrl?: string | null
    imageUrl?: string | null
    imagePosition?: StudioImagePosition | string | null
    imageSize?: StudioImageSize | string | null
    images?: StudioGalleryImage[] | null
  }>
  isUrdu: boolean
  dialFallback: string
}) {
  const studio = useLiveStudioContent()
  const rawStudio = Array.isArray(studio?.newsArticles) && studio.newsArticles.length > 0
    ? studio.newsArticles.filter((a: any) => a && a.isActive !== false)
    : null

  const items = rawStudio
    ? rawStudio.map((a: any) => ({
        id: String(a.id || a.slug || Math.random()),
        title: (isUrdu && a.titleUr) ? String(a.titleUr) : String(a.titleEn || ''),
        excerpt: (isUrdu && a.excerptUr) ? String(a.excerptUr) : String(a.excerptEn || ''),
        publishedAt: String(a.publishedAt || new Date().toISOString()),
        categoryLabelEn: String(a.categoryLabelEn || 'Hospital News'),
        categoryLabelUr: String(a.categoryLabelUr || 'ہسپتال کی خبریں'),
        images: Array.isArray(a.images) ? (a.images as StudioGalleryImage[]) : undefined,
        imageUrl: typeof a.imageUrl === 'string' ? a.imageUrl : (typeof a.heroImageUrl === 'string' ? a.heroImageUrl : null),
        imagePosition: normalizeImagePosition(a.imagePosition, 'bottom'),
        imageSize: normalizeImageSize(a.imageSize, 'balanced'),
      }))
    : initialItems.map((it) => ({
        ...it,
        imageUrl: it.imageUrl || it.heroImageUrl || null,
        imagePosition: normalizeImagePosition(it.imagePosition, 'bottom'),
        imageSize: normalizeImageSize(it.imageSize, 'balanced'),
      }))

  const receptionHref = formatTelHref(
    (typeof studio?.contactUan === 'string' && studio.contactUan.trim()) || dialFallback
  )

  return (
    <>
      {items.map((item) => {
        const pos = normalizeImagePosition(item.imagePosition, 'bottom')
        const size = normalizeImageSize(item.imageSize, 'balanced')
        const gallery = resolveGalleryImages({
          images: item.images,
          imageUrl: item.imageUrl,
          imagePosition: pos,
        })

        return (
          <StudioPositionedBlock
            key={item.id}
            dataBlockType="news-bulletin"
            gallery={gallery}
            imagePosition={pos}
            imageSize={size}
            isUrdu={isUrdu}
            altBase={item.title}
            cardClassName="bg-white dark:bg-[#121722] rounded-2xl border border-neutral-200/80 dark:border-zinc-800 overflow-hidden shadow-xs hover:shadow-md transition-all"
            contentPaddingClassName="p-6 sm:p-8"
            headerSlot={
              <>
                <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 border border-neutral-200 dark:border-zinc-700">
                    {isUrdu ? item.categoryLabelUr : item.categoryLabelEn}
                  </span>
                  <span className="text-xs text-neutral-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-neutral-400" />
                    <span className={isUrdu ? 'font-urdu' : ''}>
                      {new Date(item.publishedAt).toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  </span>
                </div>
                <h2 className={isUrdu ? 'font-urdu text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mb-2' : 'text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mb-2'}>
                  {item.title}
                </h2>
              </>
            }
            bodySlot={
              <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed'}>
                {item.excerpt}
              </p>
            }
            footerSlot={
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-red-700 dark:text-red-400">
                  {isUrdu ? 'الخدمت راولپنڈی' : 'Alkhidmat Rawalpindi'}
                </span>
                <a
                  href={receptionHref}
                  className={isUrdu
                    ? 'font-urdu text-xs font-semibold text-neutral-700 dark:text-zinc-300 hover:text-brand-red-700 dark:hover:text-red-400 inline-flex items-center gap-1'
                    : 'text-xs font-semibold text-neutral-700 dark:text-zinc-300 hover:text-brand-red-700 dark:hover:text-red-400 inline-flex items-center gap-1'}
                >
                  <span>{isUrdu ? 'مزید معلومات حاصل کریں' : 'Inquire with Reception'}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </a>
              </div>
            }
          />
        )
      })}
    </>
  )
}

/**
 * Full Live News Page Body honoring page-wide `newsBlockOrder` + 6-way image placement
 * across Header Banner, Dynamic Announcements/Projects, and Bulletins.
 */
export function LiveNewsPageContent({
  isUrdu,
  initialHeader,
  initialDynamicSections,
  initialBulletins,
  dialFallback,
}: {
  isUrdu: boolean
  initialHeader: {
    badge: string
    title: string
    excerpt: string
    bulletinsHeading: string
    headerImages: StudioGalleryImage[]
    headerImagePosition: StudioImagePosition
    headerImageSize: StudioImageSize
    blockOrder: NewsPageBlockId[]
  }
  initialDynamicSections: DynamicCmsSection[]
  initialBulletins: Array<{
    id: string
    title: string
    excerpt?: string
    publishedAt: string
    categoryLabelEn: string
    categoryLabelUr: string
    heroImageUrl?: string | null
    imageUrl?: string | null
    imagePosition?: StudioImagePosition
    imageSize?: StudioImageSize
    images?: StudioGalleryImage[]
  }>
  dialFallback: string
}) {
  const studio = useLiveStudioContent()
  const blockOrder = normalizeNewsBlockOrder(studio?.newsBlockOrder || initialHeader.blockOrder)

  const headerPos = normalizeImagePosition(
    studio?.newsHeaderImagePosition ?? initialHeader.headerImagePosition,
    'bottom'
  )
  const headerSize = normalizeImageSize(
    studio?.newsHeaderImageSize ?? initialHeader.headerImageSize,
    'balanced'
  )
  const headerGallery = resolveGalleryImages({
    images: Array.isArray(studio?.newsHeaderImages)
      ? (studio!.newsHeaderImages as StudioGalleryImage[])
      : initialHeader.headerImages,
    imagePosition: headerPos,
  })

  const renderBlock = (blockId: NewsPageBlockId) => {
    if (blockId === 'header') {
      return (
        <StudioPositionedBlock
          key="header"
          id="news-header"
          dataBlockType="news-header"
          gallery={headerGallery}
          imagePosition={headerPos}
          imageSize={headerSize}
          isUrdu={isUrdu}
          altBase={initialHeader.title}
          cardClassName="bg-white dark:bg-[#121722] rounded-3xl overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 dark:border-zinc-800 mb-10"
          contentPaddingClassName="p-6 sm:p-12"
          headerSlot={
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-red-50 dark:bg-red-950/60 text-brand-red-700 dark:text-red-300 mb-3 border border-red-200 dark:border-red-800">
                <Calendar className="h-3.5 w-3.5" />
                <LiveStudioText enKey="newsBadgeEn" urKey="newsBadgeUr" isUrdu={isUrdu} fallback={initialHeader.badge} />
              </span>
              <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4'}>
                <LiveStudioText enKey="newsTitleEn" urKey="newsTitleUr" isUrdu={isUrdu} fallback={initialHeader.title} />
              </h1>
            </>
          }
          bodySlot={
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-base text-neutral-600 dark:text-zinc-300 leading-relaxed'}>
              <LiveStudioText enKey="newsExcerptEn" urKey="newsExcerptUr" isUrdu={isUrdu} fallback={initialHeader.excerpt} />
            </p>
          }
        />
      )
    }

    if (blockId === 'dynamic_sections') {
      return (
        <LiveDynamicSectionsList
          key="dynamic_sections"
          studioKey="newsSections"
          initialSections={initialDynamicSections}
          isUrdu={isUrdu}
          accent="red"
          headingLabel={isUrdu ? 'اہم اعلانات و سرگرمیاں' : 'Featured Announcements & Initiatives'}
        />
      )
    }

    // 'bulletins'
    return (
      <div key="bulletins" className="space-y-6 mb-10">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-2">
          <span>
            <LiveStudioText
              enKey="newsBulletinsHeadingEn"
              urKey="newsBulletinsHeadingUr"
              isUrdu={isUrdu}
              fallback={initialHeader.bulletinsHeading}
            />
          </span>
        </div>

        <LiveNewsBulletinsList
          initialItems={initialBulletins}
          isUrdu={isUrdu}
          dialFallback={dialFallback}
        />
      </div>
    )
  }

  return <>{blockOrder.map((id) => renderBlock(id))}</>
}

/**
 * Live gallery for individual `/news/[slug]` detail articles (kept for direct imports).
 */
export function LiveNewsDetailGallery({
  slug,
  fallbackTitle,
  isUrdu,
}: {
  slug: string
  fallbackTitle: string
  isUrdu: boolean
}) {
  const studio = useLiveStudioContent()
  const list = Array.isArray(studio?.newsArticles) ? studio!.newsArticles : []
  const match = list.find(
    (a: any) =>
      a &&
      (String(a.slug || '') === slug ||
        String(a.id || '') === slug ||
        String(a.titleEn || '').trim().toLowerCase() === fallbackTitle.trim().toLowerCase())
  )
  const gallery = match ? resolveGalleryImages(match) : []
  if (gallery.length === 0) return null
  return <StudioGallery images={gallery} isUrdu={isUrdu} altBase={fallbackTitle} className="my-8" />
}

/**
 * Live `/news/[slug]` detail article surface honoring 6-way image positioning
 * (`top`, `below-title`, `left`, `right`, `bottom`, `none`) & size configured in Studio or Payload CMS.
 */
export function LiveNewsDetailArticle({
  slug,
  title,
  matchTitleEn,
  categoryLabel,
  date,
  excerpt,
  paragraphs,
  author,
  isUrdu,
}: {
  slug: string
  title: string
  matchTitleEn: string
  categoryLabel: string
  date: string
  excerpt: string
  paragraphs: string[]
  author: string
  isUrdu: boolean
}) {
  const studio = useLiveStudioContent()
  const list = Array.isArray(studio?.newsArticles) ? studio!.newsArticles : []
  const match = list.find(
    (a: any) =>
      a &&
      (String(a.slug || '') === slug ||
        String(a.id || '') === slug ||
        String(a.titleEn || '').trim().toLowerCase() === matchTitleEn.trim().toLowerCase())
  )

  const pos = normalizeImagePosition(match?.imagePosition, 'below-title')
  const size = normalizeImageSize(match?.imageSize, 'balanced')
  const gallery = match ? resolveGalleryImages(match) : []
  const activeTitle = (isUrdu ? match?.titleUr : match?.titleEn) || title
  const activeExcerpt = (isUrdu ? match?.excerptUr : match?.excerptEn) || excerpt

  return (
    <StudioPositionedBlock
      dataBlockType="news-detail-article"
      gallery={gallery}
      imagePosition={pos}
      imageSize={size}
      isUrdu={isUrdu}
      altBase={activeTitle}
      cardClassName="bg-white rounded-3xl border border-line overflow-hidden shadow-2xs"
      contentPaddingClassName="p-6 sm:p-12"
      topPaddingClassName="p-6 sm:p-8 pb-0"
      sideMediaClassName="p-5 sm:p-6 bg-neutral-50 border-neutral-100"
      headerSlot={
        <>
          <div className="flex items-center gap-3 mb-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue-50 text-brand-blue-900 border border-brand-blue-100">
              {(isUrdu ? match?.categoryLabelUr : match?.categoryLabelEn) || categoryLabel}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-neutral-400">
              <Calendar className="h-3.5 w-3.5" />
              <span className="font-mono text-xs">{date}</span>
            </div>
          </div>

          <h1 className={cn('text-2xl sm:text-3xl lg:text-4xl font-bold text-ink leading-tight mb-6', isUrdu && 'font-urdu text-2xl sm:text-3xl leading-[2.1] text-right')}>
            {activeTitle}
          </h1>

          <p className={cn('text-base sm:text-lg text-neutral-600 font-medium pb-6 border-b border-line mb-6 leading-relaxed', isUrdu ? 'font-urdu text-sm sm:text-base leading-[2.2] text-right' : '')}>
            {activeExcerpt}
          </p>
        </>
      }
      bodySlot={
        <div className={cn('space-y-4 text-neutral-800 text-sm sm:text-base leading-relaxed', isUrdu && 'font-urdu text-sm sm:text-base leading-[2.4] text-right')}>
          {paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      }
      footerSlot={
        <div className="mt-10 pt-6 border-t border-line flex items-center justify-between text-xs text-neutral-500">
          <span>
            <strong>{isUrdu ? 'جاری کنندہ:' : 'Issued by:'} </strong>
            {author}
          </span>
          <span className="text-neutral-400">
            Al-Khidmat Raazi Hospital Official Notice
          </span>
        </div>
      }
    />
  )
}

/**
 * Live `/contact` departmental telephone extension grid synchronized with Content Studio.
 */
export function LiveContactDepartmentsGrid({
  isUrdu,
  initialDepartments,
}: {
  isUrdu: boolean
  initialDepartments: Array<{
    key: 'emergency' | 'reception' | 'whatsapp' | 'diagnostics' | 'elab' | 'welfare'
    nameEn: string
    nameUr: string
    phone: string
    dial: string
    timingEn: string
    timingUr: string
    descEn: string
    descUr: string
    isEmergency: boolean
  }>
}) {
  const studio = useLiveStudioContent()
  const doorstep = resolveDoorstepCards(studio)
  const diagCard = doorstep.find((c) => c.id === 'diagnostic')
  const elabCard = doorstep.find((c) => c.id === 'elab')

  const resolvePhone = (key: string, fallback: string) => {
    if (!studio) return fallback
    if (key === 'emergency' && typeof studio.emergencyPhone === 'string' && studio.emergencyPhone.trim()) {
      return studio.emergencyPhone.trim()
    }
    if ((key === 'reception' || key === 'welfare') && typeof studio.contactUan === 'string' && studio.contactUan.trim()) {
      return studio.contactUan.trim()
    }
    if (key === 'whatsapp' && typeof studio.contactWhatsApp === 'string' && studio.contactWhatsApp.trim()) {
      return studio.contactWhatsApp.trim()
    }
    if (key === 'diagnostics' && diagCard?.phone?.trim()) {
      return diagCard.phone.trim()
    }
    if (key === 'elab' && (elabCard?.whatsapp?.trim() || elabCard?.phone?.trim())) {
      return (elabCard.whatsapp || elabCard.phone || '').trim()
    }
    return fallback
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {initialDepartments.map((dept, idx) => {
        const phone = resolvePhone(dept.key, dept.phone)
        const dialHref = dept.key === 'whatsapp' ? formatWhatsAppHref(phone) : formatTelHref(phone)
        const timing =
          dept.key === 'reception'
            ? pickStudioString(studio, 'contactOpdHoursEn', 'contactOpdHoursUr', isUrdu, isUrdu ? dept.timingUr : dept.timingEn)
            : (isUrdu ? dept.timingUr : dept.timingEn)

        return (
          <div
            key={dept.key || idx}
            className={`bg-white dark:bg-[#121215] rounded-2xl p-6 border ${
              dept.isEmergency ? 'border-red-200 dark:border-rose-900/60 shadow-sm' : 'border-neutral-200/80 dark:border-zinc-800'
            } hover:shadow-md transition-all flex flex-col justify-between`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                  dept.isEmergency ? 'bg-red-100 dark:bg-rose-950/60 text-red-700 dark:text-rose-300' : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300'
                }`}>
                  {dept.isEmergency ? (isUrdu ? 'ایمرجنسی' : 'Emergency') : (isUrdu ? 'براہ راست رابطہ' : 'Direct Line')}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-zinc-400 flex items-center gap-1 shrink-0">
                  <Calendar className="h-3 w-3 text-neutral-400 dark:text-zinc-500" />
                  <span className={isUrdu ? 'font-urdu' : ''}>{timing}</span>
                </span>
              </div>
              <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 dark:text-white mb-2' : 'text-lg font-bold text-neutral-900 dark:text-white mb-2'}>
                {isUrdu ? dept.nameUr : dept.nameEn}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed mb-4' : 'text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed mb-4'}>
                {isUrdu ? dept.descUr : dept.descEn}
              </p>
            </div>

            <a
              href={dialHref}
              target={dept.key === 'whatsapp' ? '_blank' : undefined}
              rel={dept.key === 'whatsapp' ? 'noopener noreferrer' : undefined}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-colors ${
                dept.isEmergency
                  ? 'bg-brand-red-700 hover:bg-brand-red-800 text-white'
                  : 'bg-neutral-100 dark:bg-zinc-800 hover:bg-neutral-200 dark:hover:bg-zinc-700 text-neutral-800 dark:text-zinc-200'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span dir="ltr">{phone}</span>
            </a>
          </div>
        )
      })}
    </div>
  )
}
