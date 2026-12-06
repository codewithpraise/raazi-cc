'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Phone, Mail, ExternalLink, Navigation, ChevronRight, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  useLiveStudioContent,
  pickStudioString,
  formatTelHref,
  formatWhatsAppHref,
  resolveDoorstepCards,
  splitPhoneAndExt,
} from '@/lib/cms/live-studio-client'
import type { DynamicCmsSection } from '@/lib/cms/dynamic-sections'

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
 * Live dynamic sections renderer for `/about`, `/career`, and `/news` subpages.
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
        const hasImage = Boolean(sec.imageUrl && sec.imageUrl.trim() && sec.imagePosition !== 'none')

        return (
          <div
            key={sec.id}
            id={sec.id}
            className={cn(
              'bg-white dark:bg-[#121722] rounded-3xl border border-neutral-200/80 dark:border-zinc-800 overflow-hidden shadow-xs',
              hasImage && sec.imagePosition === 'left' && 'grid grid-cols-1 md:grid-cols-12'
            )}
          >
            {hasImage && sec.imagePosition === 'top' && (
              <div className="relative w-full h-56 sm:h-72 bg-neutral-100 dark:bg-zinc-900">
                <Image src={sec.imageUrl!} alt={title} fill className="object-cover" loading="lazy" />
              </div>
            )}
            {hasImage && sec.imagePosition === 'left' && (
              <div className="md:col-span-5 relative min-h-[220px] bg-neutral-100 dark:bg-zinc-900">
                <Image src={sec.imageUrl!} alt={title} fill className="object-cover" loading="lazy" />
              </div>
            )}
            <div className={cn('p-6 sm:p-8', hasImage && sec.imagePosition === 'left' && 'md:col-span-7')}>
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
              <p className={cn('text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line', isUrdu && 'font-urdu text-sm leading-loose')}>
                {content}
              </p>
              {ctaText && sec.ctaUrl && (
                <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-zinc-800">
                  <Link
                    href={sec.ctaUrl}
                    className={cn('inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs', btnCls)}
                  >
                    <span>{ctaText}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </div>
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
      }))
    : initialItems

  const receptionHref = formatTelHref(
    (typeof studio?.contactUan === 'string' && studio.contactUan.trim()) || dialFallback
  )

  return (
    <>
      {items.map((item) => (
        <div key={item.id} className="bg-white dark:bg-[#121722] rounded-2xl p-6 sm:p-8 border border-neutral-200/80 dark:border-zinc-800 shadow-xs hover:shadow-md transition-all">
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
          <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed mb-6' : 'text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed mb-6'}>
            {item.excerpt}
          </p>

          <div className="pt-4 border-t border-neutral-100 dark:border-zinc-800 flex items-center justify-between">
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
        </div>
      ))}
    </>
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
