'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FileDown, Heart, ShieldCheck, TrendingUp,
  ExternalLink, Sparkles, Building, Activity, Award
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { IMPACT_METRICS, resolveImpactMetricsFromStudio } from '@/lib/data/impact'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

import type { CmsHomepageData } from '@/lib/cms'

interface ImpactSectionProps {
  locale: string
  titleEn?: string
  titleUr?: string
  className?: string
  cmsData?: CmsHomepageData | null
}

export function ImpactSection({ locale, titleEn, titleUr, className, cmsData }: ImpactSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const studioDefaultHeading = isUrdu
    ? 'انسانی وقار اور خدمتِ خلق کا ۲۰ سالہ سفر'
    : '20 Years of Patient Dignity and Life-Saving Impact'

  const [heading, setHeading] = useState(
    cmsData?.impactHeading || (isUrdu ? (titleUr || studioDefaultHeading) : (titleEn || studioDefaultHeading))
  )
  const [reportPdfUrl, setReportPdfUrl] = useState(
    cmsData?.impactReportPdfUrl || '/documents/raazi-impact-report-2024.pdf'
  )

  // Primary: Use CMS data passed from server, fallback to default IMPACT_METRICS
  const initialMetrics = cmsData?.impactMetrics && cmsData.impactMetrics.length === 8
    ? cmsData.impactMetrics
    : IMPACT_METRICS

  const [metrics, setMetrics] = useState(initialMetrics)

  // Live synchronization: When server props change or live CMS events fire
  useEffect(() => {
    if (cmsData?.impactMetrics && cmsData.impactMetrics.length === 8) {
      setMetrics(cmsData.impactMetrics)
    }

    if (typeof window === 'undefined') return

    const applyStudioPayload = (studio: any) => {
      if (!studio || typeof studio !== 'object') return
      const resolved = resolveImpactMetricsFromStudio(studio)
      if (resolved && resolved.length === 8) {
        setMetrics(resolved)
      }
      if (typeof studio.impactReportPdfUrl === 'string' && studio.impactReportPdfUrl.trim()) {
        setReportPdfUrl(studio.impactReportPdfUrl.trim())
      }
      const nextHeading = isUrdu ? studio.impactHeadingUr : studio.impactHeadingEn
      if (typeof nextHeading === 'string' && nextHeading.trim()) {
        setHeading(nextHeading.trim())
      }
    }

    // Fetch latest published impact metrics across all devices
    let cancelled = false
    fetch(`/api/public/content-studio?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const studio = json?.data || json
        if (!cancelled && studio) {
          applyStudioPayload(studio)
        }
      })
      .catch(() => {})

    // Check localStorage for active admin draft in same browser
    try {
      const raw = localStorage.getItem('raazi_content_studio_draft_v2') || localStorage.getItem('raazi_content_studio_draft')
      if (raw) {
        applyStudioPayload(JSON.parse(raw))
      }
    } catch {}

    const handleCmsUpdate = (e: any) => {
      if (e?.detail) {
        applyStudioPayload(e.detail)
      }
    }

    window.addEventListener('raazi_cms_updated', handleCmsUpdate)
    return () => {
      cancelled = true
      window.removeEventListener('raazi_cms_updated', handleCmsUpdate)
    }
  }, [cmsData, isUrdu])

  return (
    <section className={cn('pt-6 pb-6 sm:pt-8 sm:pb-8 bg-transparent text-neutral-900 dark:text-zinc-100 overflow-hidden relative', className)}>
      {/* Decorative gradient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 sm:w-96 h-72 sm:h-96 bg-brand-blue-500/5 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="container-site relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6 sm:mb-8">
          <div className={cn('max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
            <div className="inline-flex items-center gap-2 py-1 px-3 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold mb-3">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{cmsData?.impactBadge || (isUrdu ? 'راضی امپیکٹ رپورٹ ۲۰۲۴-۲۰۲۵' : 'Raazi Hospital Impact Report 2024–2025')}</span>
            </div>
            <h2 className={cn('text-3xl sm:text-5xl font-extrabold text-ink dark:text-white tracking-tight', isUrdu && 'font-urdu leading-[2.1]')}>
              {heading}
            </h2>
          </div>

          {/* Download Official PDF Button */}
          <div className="shrink-0">
            <a
              href={reportPdfUrl}
              download="Alkhidmat-Raazi-Hospital-Impact-Report-2024-25.pdf"
              className="inline-flex items-center gap-2.5 py-3.5 px-6 rounded-2xl bg-brand-blue-900 hover:bg-brand-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white font-bold text-xs sm:text-sm shadow-lg hover:shadow-xl transition-all active:scale-95"
            >
              <FileDown className="w-4 h-4" />
              <span>{isUrdu ? 'مکمل امپیکٹ رپورٹ ڈاؤن لوڈ کریں (پی ڈی ایف)' : 'Download Full Impact Report (PDF)'}</span>
            </a>
          </div>
        </div>

        {/* Hero Impact Metrics Grid (Top 4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-16">
          {metrics.slice(0, 4).map((metric) => {
            const suffix = isUrdu ? metric.suffixUr : metric.suffixEn
            const symbolInline = isUrdu ? (metric.symbolInlineUr || metric.symbolAboveUr) : (metric.symbolInlineEn || metric.symbolAboveEn)
            const desc = isUrdu ? metric.descUr : metric.descEn
            const isCard2 = metric.id === 'healthcare-subsidy'
            return (
              <InteractiveTiltCard
                key={metric.id}
                maxTilt={6}
                glowColor={metric.highlight ? 'rgba(56, 189, 248, 0.35)' : 'rgba(11, 79, 158, 0.25)'}
                borderGlowColor={metric.highlight ? 'rgba(125, 211, 252, 0.8)' : 'rgba(56, 189, 248, 0.6)'}
                className={cn(
                  'relative p-6 sm:p-7 rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden',
                  metric.highlight
                    ? 'bg-gradient-to-br from-brand-blue-900 to-[#07244a] text-white border-brand-blue-700 shadow-xl'
                    : 'bg-white dark:bg-[#121216] border-[rgba(0,97,175,0.10)] dark:border-zinc-800 text-neutral-900 dark:text-zinc-100 hover:border-brand-blue-300 dark:hover:border-sky-800 shadow-[0_4px_16px_rgba(0,97,175,0.06)] hover:shadow-xl'
                )}
              >
                <div className="relative z-10">
                  <span className={cn('text-xs font-bold uppercase tracking-wider block mb-3', metric.highlight ? 'text-sky-300' : 'text-neutral-500 dark:text-zinc-400')}>
                    {isUrdu ? metric.labelUr : metric.labelEn}
                  </span>

                  {/* Big Number and Inline Plain-Text Symbol (Patch AA.1) */}
                  <div dir="ltr" className={cn('flex items-center gap-1.5 sm:gap-2 mb-2 min-h-[2.5rem]', isCard2 && 'gap-1 sm:gap-1.5')}>
                    <span
                      className={cn(
                        'font-extrabold tracking-tight shrink-0 font-sans leading-none inline-flex items-center',
                        isCard2
                          ? 'text-xl sm:text-2xl lg:text-[1.35rem] xl:text-[1.55rem] 2xl:text-[1.75rem]'
                          : 'text-2xl sm:text-3xl xl:text-4xl'
                      )}
                    >
                      {metric.value}
                    </span>
                    {Boolean(symbolInline) && (
                      <span
                        className={cn(
                          symbolInline === '+'
                            ? 'text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight shrink-0 select-none font-sans leading-none inline-flex items-center justify-center relative -top-[1.5px]'
                            : isCard2
                              ? 'text-xl sm:text-2xl lg:text-[1.35rem] xl:text-[1.55rem] 2xl:text-[1.75rem] font-extrabold tracking-tight shrink-0 select-none font-sans leading-none inline-flex items-center'
                              : 'text-2xl sm:text-3xl xl:text-4xl font-extrabold tracking-tight shrink-0 select-none font-sans leading-none inline-flex items-center',
                          metric.highlight
                            ? 'text-white'
                            : 'text-neutral-900 dark:text-white'
                        )}
                      >
                        {symbolInline}
                      </span>
                    )}
                    {Boolean(suffix) && (
                      <span className={cn(
                        'text-xs sm:text-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md inline-flex items-center shrink-0',
                        metric.highlight
                          ? 'bg-sky-400/25 text-sky-200 border border-sky-400/40 shadow-xs'
                          : 'bg-brand-blue-50 dark:bg-sky-950/60 text-brand-blue-700 dark:text-sky-300 border border-brand-blue-200/80 dark:border-sky-800'
                      )}>
                        {suffix}
                      </span>
                    )}
                  </div>
                </div>
                {Boolean(desc) && (
                  <p className={cn('text-xs mt-3 leading-relaxed relative z-10', metric.highlight ? 'text-sky-100/80' : 'text-neutral-500 dark:text-zinc-400')}>
                    {desc}
                  </p>
                )}
              </InteractiveTiltCard>
            )
          })}
        </div>

        {/* Secondary Metrics Bar (Cards 5-8) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#121216] border border-[rgba(0,97,175,0.10)] dark:border-zinc-800 shadow-[0_4px_16px_rgba(0,97,175,0.06)]">
          {metrics.slice(4).map((metric) => {
            const suffix = isUrdu ? metric.suffixUr : metric.suffixEn
            return (
              <div key={metric.id} className="p-3 text-center sm:text-start flex flex-col justify-between">
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-zinc-400 block mb-1 min-h-[1.75rem] flex items-center justify-center sm:justify-start">
                  {isUrdu ? metric.labelUr : metric.labelEn}
                </span>
                <div className="text-lg sm:text-xl font-bold text-ink dark:text-white flex flex-wrap items-baseline justify-center sm:justify-start gap-1.5">
                  <span>{metric.value}</span>
                  {Boolean(suffix) && (
                    <span className="text-[11px] sm:text-xs font-bold text-brand-blue-600 dark:text-sky-400 px-1.5 py-0.5 rounded bg-brand-blue-50 dark:bg-sky-950/60 border border-brand-blue-100 dark:border-sky-800/80">
                      {suffix}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
