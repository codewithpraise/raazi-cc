'use client'

import Link from 'next/link'
import { Calendar, ArrowRight, Tag, TrendingUp, Megaphone, Stethoscope, HeartHandshake } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NEWS_DATA } from '@/lib/data/news'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'
import { useLiveStudioContent } from '@/lib/cms/live-studio-client'
import { resolveGalleryImages, type StudioGalleryImage } from '@/lib/cms/dynamic-sections'

interface NewsUpdatesSectionProps { locale: string }

const CATEGORY_META: Record<string, { text: string; bg: string; border: string; icon: typeof Tag }> = {
  'Facility Update':  { text: '#0B4F9E', bg: '#EFF6FF',  border: '#BFDBFE', icon: TrendingUp },
  'Health Camp':      { text: '#059669', bg: '#ECFDF5',  border: '#A7F3D0', icon: HeartHandshake },
  'Clinical Service': { text: '#7C3AED', bg: '#F5F3FF',  border: '#DDD6FE', icon: Stethoscope },
  'Community Health': { text: '#D97706', bg: '#FFFBEB',  border: '#FDE68A', icon: Megaphone },
  'Hospital News':    { text: '#052E5C', bg: '#F0F4F8',  border: '#CBD5E1', icon: Tag },
}
const fallback = { text: '#052E5C', bg: '#F0F4F8', border: '#CBD5E1', icon: Tag }

export function NewsUpdatesSection({ locale }: NewsUpdatesSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu
  const lh = (href: string) => locale === 'ur' ? `/ur${href}` : href
  const studio = useLiveStudioContent()

  const studioArticles = Array.isArray(studio?.newsArticles) && studio.newsArticles.length > 0
    ? studio.newsArticles.filter((a: any) => a && a.isActive !== false)
    : null

  const staticSlugs = new Set(NEWS_DATA.map((n) => n.slug))
  const liveArticles = studioArticles && studioArticles.length > 0
    ? studioArticles.map((a: any, idx: number) => {
        const base = NEWS_DATA[idx] || NEWS_DATA[0]!
        const candidateSlug = String(a.slug || base.slug || '')
        const hrefPath = staticSlugs.has(candidateSlug) ? `/news/${candidateSlug}` : '/news'
        const dateStr = typeof a.publishedAt === 'string' && a.publishedAt.trim()
          ? a.publishedAt.slice(0, 10)
          : base.date
        return {
          ...base,
          id: String(a.id || base.id),
          slug: candidateSlug || base.slug,
          hrefPath,
          categoryEn: String(a.categoryLabelEn || base.categoryEn),
          categoryUr: String(a.categoryLabelUr || base.categoryUr),
          titleEn: String(a.titleEn || base.titleEn),
          titleUr: String(a.titleUr || base.titleUr),
          excerptEn: String(a.excerptEn || base.excerptEn),
          excerptUr: String(a.excerptUr || base.excerptUr),
          date: dateStr,
          gallery: resolveGalleryImages(a),
        }
      })
    : NEWS_DATA.map((n) => ({ ...n, hrefPath: `/news/${n.slug}`, gallery: [] as StudioGalleryImage[] }))

  const featured = liveArticles[0] || {
    ...NEWS_DATA[0]!,
    hrefPath: `/news/${NEWS_DATA[0]!.slug}`,
    gallery: [] as StudioGalleryImage[],
  }
  const rest = liveArticles.slice(1, 4)

  return (
    <section
      className="pt-3 pb-12 sm:pt-4 sm:pb-16 bg-[#F0F4F8] border-b border-[#E4E8EE]"
      aria-label={isUrdu ? 'خبریں اور اعلانات' : 'Hospital News & Announcements'}
    >
      {/* Subtle diagonal pattern */}
      <div className="relative">
        <div className="container-site">

          {/* Header */}
          <div className="mb-12 sm:mb-14 flex items-end justify-between gap-4">
            <div className={isRTL ? 'text-right' : ''}>
              <span className={cn('inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B4F9E] mb-3', isUrdu && 'font-urdu tracking-normal text-[10px]')}>
                <span className="h-px w-6 bg-[#0B4F9E] inline-block" />
                {isUrdu ? 'ہسپتال اعلانات' : 'Hospital Notice Board'}
              </span>
              <h2
                className={cn(
                  'text-3xl sm:text-4xl font-bold text-[#0E1626] tracking-tight',
                  isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
                )}
              >
                {isUrdu ? 'تازہ ترین خبریں' : 'News & Updates'}
              </h2>
            </div>
            <Link href={lh('/news')}
              className={cn('hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white border border-[#E4E8EE] hover:border-[#0B4F9E]/50 hover:shadow-[0_4px_16px_rgba(11,79,158,0.1)] text-xs font-bold text-[#052E5C] transition-all duration-200 shrink-0', isUrdu && 'font-urdu text-xs')}>
              <span>{isUrdu ? 'تمام خبریں' : 'All Updates'}</span>
              <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
            </Link>
          </div>

          {/* Editorial layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

            {/* Featured article */}
            {(() => {
              const col = CATEGORY_META[featured.categoryEn] ?? fallback
              const CatIcon = col.icon
              return (
                <Link href={lh(featured.hrefPath)} className="lg:col-span-5 block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 rounded-3xl">
                  <InteractiveTiltCard
                    maxTilt={5}
                    glowColor="rgba(11, 79, 158, 0.22)"
                    borderGlowColor="rgba(56, 189, 248, 0.65)"
                    className={cn(
                      'relative h-full flex flex-col bg-white rounded-3xl border border-[#E4E8EE] overflow-hidden shadow-xs hover:shadow-2xl transition-all duration-300',
                      isRTL && 'text-right'
                    )}
                  >
                    {/* Top accent: full-width gradient bar */}
                    <div className="h-1.5 w-full shrink-0" style={{ background: `linear-gradient(90deg, ${col.text} 0%, ${col.text}88 100%)` }} />

                    {/* Category chip row */}
                    <div className="flex items-center gap-2.5 px-7 pt-7 pb-0 relative z-10">
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold px-3 py-1 rounded-full group-hover:scale-105 transition-transform"
                        style={{ color: col.text, background: col.bg, border: `1px solid ${col.border}` }}
                      >
                        <CatIcon className="h-2.5 w-2.5" />
                        {isUrdu ? featured.categoryUr : featured.categoryEn}
                      </span>
                      <span className="text-[10px] font-bold text-[#0B4F9E] uppercase tracking-widest ms-auto">
                        {isUrdu ? 'نمایاں' : 'Featured'}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono">
                        <Calendar className="h-3 w-3" />{featured.date}
                      </span>
                    </div>

                    <div className="p-7 flex flex-col flex-1 relative z-10">
                      <h3
                        className={cn(
                          'text-xl sm:text-2xl font-bold text-[#0E1626] leading-tight group-hover:text-[#0B4F9E] transition-colors duration-200',
                          isUrdu ? 'font-urdu-heading text-lg sm:text-xl leading-[1.6]' : 'font-heading'
                        )}
                      >
                        {isUrdu ? featured.titleUr : featured.titleEn}
                      </h3>

                      <p className={cn('text-sm text-neutral-500 mt-3 leading-relaxed line-clamp-3 flex-1', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                        {isUrdu ? featured.excerptUr : featured.excerptEn}
                      </p>

                      {featured.gallery.length > 0 && (
                        <div className="mt-4 flex items-center gap-2 overflow-hidden">
                          {featured.gallery.slice(0, 3).map((g, gi) => (
                            <div
                              key={g.id + gi}
                              className="relative h-24 w-20 rounded-xl overflow-hidden border border-[#E4E8EE] bg-neutral-100 shrink-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={g.url} alt="" className="w-full h-full object-contain" loading="lazy" />
                            </div>
                          ))}
                          {featured.gallery.length > 3 && (
                            <span className="text-[11px] font-bold text-[#0B4F9E] px-2">
                              +{featured.gallery.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-6 pt-5 border-t border-[#F0F4F8] flex items-center justify-between">
                        <span className={cn('text-[11px] text-neutral-400 truncate max-w-[55%]', isUrdu && 'font-urdu text-[10px]')}>
                          {isUrdu ? featured.authorUr : featured.authorEn}
                        </span>
                        <span className="text-xs font-bold text-[#0B4F9E] inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all duration-200">
                          <span>{isUrdu ? 'مکمل پڑھیں' : 'Read Article'}</span>
                          <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                        </span>
                      </div>
                    </div>
                  </InteractiveTiltCard>
                </Link>
              )
            })()}

            {/* 3 compact articles */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {rest.map((article) => {
                const col = CATEGORY_META[article.categoryEn] ?? fallback
                const CatIcon = col.icon
                return (
                  <Link key={article.id} href={lh(article.hrefPath)} className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 rounded-2xl">
                    <InteractiveTiltCard
                      maxTilt={4}
                      glowColor="rgba(11, 79, 158, 0.18)"
                      borderGlowColor="rgba(56, 189, 248, 0.5)"
                      className={cn(
                        'relative flex items-start gap-4 p-5 sm:p-6 bg-white rounded-2xl border border-[#E4E8EE] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300',
                        isRTL && 'text-right'
                      )}
                    >
                      {/* Accent icon block */}
                      <div
                        className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-105 relative z-10"
                        style={{ background: col.bg, border: `1px solid ${col.border}` }}
                      >
                        <CatIcon className="h-4 w-4" style={{ color: col.text }} />
                      </div>

                      <div className="flex-1 min-w-0 relative z-10">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                            style={{ color: col.text, background: col.bg, border: `1px solid ${col.border}` }}>
                            {isUrdu ? article.categoryUr : article.categoryEn}
                          </span>
                          <span className="text-[11px] text-neutral-400 font-mono">{article.date}</span>
                        </div>
                        <h3 className={cn('font-bold text-sm text-[#0E1626] leading-snug group-hover:text-[#0B4F9E] transition-colors line-clamp-2', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                          {isUrdu ? article.titleUr : article.titleEn}
                        </h3>
                        <p className={cn('text-[11px] text-neutral-500 mt-1.5 line-clamp-2 leading-relaxed', isUrdu && 'font-urdu text-[10px]')}>
                          {isUrdu ? article.excerptUr : article.excerptEn}
                        </p>
                      </div>
                      {article.gallery[0] && (
                        <div className="relative h-14 w-12 rounded-xl overflow-hidden border border-[#E4E8EE] bg-neutral-100 shrink-0 z-10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={article.gallery[0].url} alt="" className="w-full h-full object-contain" loading="lazy" />
                        </div>
                      )}
                      <ArrowRight className={cn('h-4 w-4 text-neutral-300 group-hover:text-[#0B4F9E] shrink-0 mt-1.5 transition-all duration-200 group-hover:translate-x-1 relative z-10', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                    </InteractiveTiltCard>
                  </Link>
                )
              })}

              {/* Browse all */}
              <Link href={lh('/news')}
                className={cn(
                  'group relative overflow-hidden p-4 rounded-2xl border border-dashed border-[#0B4F9E]/30 bg-white/60 hover:bg-white hover:border-[#0B4F9E]/60 hover:shadow-md transition-all duration-200 active:scale-[0.99]',
                  'flex items-center justify-center gap-2 text-xs font-bold text-[#0B4F9E]/80 hover:text-[#052E5C]',
                  isUrdu && 'font-urdu text-xs'
                )}>
                <Tag className="h-3.5 w-3.5 group-hover:scale-105 transition-transform" />
                <span>{isUrdu ? 'تمام اعلانات اور خبریں دیکھیں' : 'Browse all announcements & updates'}</span>
              </Link>
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}
