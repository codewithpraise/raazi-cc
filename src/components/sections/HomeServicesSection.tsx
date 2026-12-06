'use client'

import Link from 'next/link'
import { Clock, FileText, Phone, MessageSquare, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CmsHomepageData } from '@/lib/cms'
import {
  useLiveStudioContent,
  resolveDoorstepCards,
  splitPhoneAndExt,
  formatTelHref,
  formatWhatsAppHref,
  pickStudioString,
} from '@/lib/cms/live-studio-client'

interface HomeServicesSectionProps {
  locale: string
  cmsData?: CmsHomepageData | null
}

const CARD_STYLES = [
  {
    iconBg: 'bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400',
    tagText: 'text-emerald-600 dark:text-emerald-400',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-zinc-700',
    footerBorder: 'border-emerald-100 dark:border-zinc-800',
    linkText: 'text-emerald-700 dark:text-emerald-400',
    Icon: Clock,
  },
  {
    iconBg: 'bg-blue-100/80 dark:bg-sky-950/80 text-[#0061af] dark:text-sky-400',
    tagText: 'text-[#0061af] dark:text-sky-400',
    hoverBorder: 'hover:border-blue-300 dark:hover:border-zinc-700',
    footerBorder: 'border-blue-100 dark:border-zinc-800',
    linkText: 'text-[#0061af] dark:text-sky-400',
    Icon: FileText,
  },
  {
    iconBg: 'bg-slate-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300',
    tagText: 'text-neutral-500 dark:text-zinc-400',
    hoverBorder: 'hover:border-blue-300 dark:hover:border-zinc-700',
    footerBorder: 'border-neutral-100 dark:border-zinc-800',
    linkText: 'text-neutral-800 dark:text-white hover:text-[#0061af]',
    Icon: Phone,
  },
] as const

export function HomeServicesSection({ locale, cmsData }: HomeServicesSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const Arrow = isRTL ? ArrowLeft : ArrowRight
  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const studio = useLiveStudioContent()
  const cards = resolveDoorstepCards(studio)

  const badgeText = pickStudioString(
    studio,
    'homeServicesBadgeEn',
    'homeServicesBadgeUr',
    isUrdu,
    cmsData?.homeServicesBadge || (isUrdu ? 'الخدمت راضی ہوم سروسز' : 'Doorstep Patient Care')
  )
  const headingText = pickStudioString(
    studio,
    'homeServicesHeadingEn',
    'homeServicesHeadingUr',
    isUrdu,
    cmsData?.homeServicesHeading || (isUrdu ? 'ہوم سروسز' : 'Home Services')
  )
  const subheadingText = pickStudioString(
    studio,
    'homeServicesSubheadingEn',
    'homeServicesSubheadingUr',
    isUrdu,
    cmsData?.homeServicesSubheading ||
      (isUrdu
        ? 'گھر بیٹھے لیب ٹیسٹ سیمپلنگ، مستند ادویات کی فراہمی اور تشخیصی رہنمائی کی سہولت'
        : 'Direct hospital home services: certified lab sample collection, verified pharmacy delivery, and diagnostic assistance.')
  )

  return (
    <section
      className="pt-2 pb-10 sm:pt-4 sm:pb-16 bg-transparent transition-colors"
      aria-label={isUrdu ? 'ہوم سروسز' : 'Home Services'}
    >
      <div className="container-site max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className={cn(
          'flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12',
          isRTL ? 'text-right' : 'text-left'
        )}>
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 mb-3 select-none">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{badgeText}</span>
            </div>

            <h2
              className={cn(
                'text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1626] dark:text-white tracking-tight',
                isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl lg:text-4xl leading-[1.6]' : 'font-heading'
              )}
            >
              {headingText}
            </h2>

            <p className={cn(
              'text-xs sm:text-sm text-neutral-500 dark:text-zinc-400 mt-1 max-w-xl',
              isUrdu && 'font-urdu text-xs mt-1.5'
            )}>
              {subheadingText}
            </p>
          </div>

          <Link
            href={lh('/e-services')}
            className={cn(
              'btn-awwwards-glass inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#0061af] dark:text-sky-300 self-start sm:self-auto transition-colors cursor-pointer',
              isUrdu && 'font-urdu flex-row-reverse'
            )}
          >
            <span>{isUrdu ? 'تمام ہوم سروسز کا جائزہ' : 'Explore All Home Services'}</span>
            <Arrow className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Dynamic Live-Synced Doorstep Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, idx) => {
            const style = CARD_STYLES[idx % CARD_STYLES.length]!
            const Icon = style.Icon
            const tag = isUrdu ? card.tagUr : card.tagEn
            const title = isUrdu ? card.titleUr : card.titleEn
            const desc = isUrdu ? card.descUr : card.descEn
            const hasPhone = Boolean(card.phone && card.phone.trim())
            const hasWhatsapp = Boolean(card.whatsapp && card.whatsapp.trim())
            const { phone: cleanPhone, ext } = splitPhoneAndExt(card.phone)

            return (
              <div
                key={card.id || idx}
                className={cn(
                  'bg-white dark:bg-zinc-900 rounded-3xl border border-[rgba(0,97,175,0.10)] dark:border-zinc-800 shadow-[0_4px_20px_rgba(0,97,175,0.06)] p-6 sm:p-7 flex flex-col justify-between hover:shadow-lg transition-all',
                  style.hoverBorder
                )}
              >
                <div>
                  <div className={cn('h-12 w-12 rounded-2xl flex items-center justify-center mb-5', style.iconBg)}>
                    <Icon className="h-6 w-6" />
                  </div>

                  <div className={cn('text-[11px] font-bold uppercase tracking-wider mb-1', style.tagText)}>
                    {tag}
                  </div>

                  <h3 className={cn(
                    'text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-2',
                    isUrdu && 'font-urdu-heading text-lg sm:text-xl'
                  )}>
                    {title}
                  </h3>

                  <p className={cn(
                    'text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed mb-6',
                    isUrdu && 'font-urdu text-xs'
                  )}>
                    {desc}
                  </p>
                </div>

                {(hasPhone || hasWhatsapp) && (
                  <div className={cn('pt-4 border-t space-y-2.5', style.footerBorder)}>
                    {hasPhone && cleanPhone && (
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={formatTelHref(card.phone)}
                          className={cn(
                            'inline-flex items-center gap-2 text-xs font-bold hover:underline',
                            style.linkText
                          )}
                        >
                          <Phone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                          <span dir="ltr" className="font-mono">{cleanPhone}</span>
                        </a>
                        <span className="text-[11px] text-neutral-400 font-mono shrink-0">
                          {ext || (isUrdu ? 'ہیلپ لائن' : 'Helpline')}
                        </span>
                      </div>
                    )}

                    {hasWhatsapp && (
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={formatWhatsAppHref(card.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                          <span dir="ltr" className="font-mono">{card.whatsapp}</span>
                        </a>
                        <span className="text-[11px] text-neutral-400 font-medium shrink-0">WhatsApp</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
