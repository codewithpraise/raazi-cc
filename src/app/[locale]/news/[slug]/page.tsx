import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageLayout } from '@/components/layout/PageLayout'
import { Calendar, ChevronRight, ArrowLeft, ArrowRight, Share2, Building2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NEWS_DATA, getNewsBySlug } from '@/lib/data/news'
import { LiveNewsDetailGallery } from '@/components/cms/LiveStudioWidgets'
import { setRequestLocale } from 'next-intl/server'

interface Props {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateStaticParams() {
  const params: { locale: string; slug: string }[] = []
  for (const article of NEWS_DATA) {
    params.push({ locale: 'en', slug: article.slug })
    params.push({ locale: 'ur', slug: article.slug })
  }
  return params
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const article = getNewsBySlug(slug)
  if (!article) return {}

  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? `${article.titleUr} | الخدمت راضی ہسپتال راولپنڈی`
      : `${article.titleEn} | Raazi Hospital Rawalpindi`,
    description: isUrdu ? article.excerptUr : article.excerptEn,
  }
}

export default async function NewsDetailPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const article = getNewsBySlug(slug)
  if (!article) notFound()

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const relatedArticles = NEWS_DATA.filter((a) => a.id !== article.id).slice(0, 2)

  return (
    <PageLayout>
      <div className="bg-paper min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-line">
        <div className="container-site max-w-4xl">
          
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 sm:mb-8 flex items-center gap-2 text-xs text-neutral-500 font-medium flex-wrap"
          >
            <Link href={localizedHref('/')} className="hover:text-brand-blue-900 transition-colors">
              {isUrdu ? 'ہوم' : 'Home'}
            </Link>
            <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400', isRTL && 'rotate-180')} />
            <Link href={localizedHref('/news')} className="hover:text-brand-blue-900 transition-colors">
              {isUrdu ? 'خبریں و اعلانات' : 'News & Updates'}
            </Link>
            <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400', isRTL && 'rotate-180')} />
            <span className="text-neutral-900 font-bold truncate max-w-[260px]">
              {isUrdu ? article.titleUr : article.titleEn}
            </span>
          </nav>

          {/* Article Surface */}
          <article className="bg-white rounded-3xl border border-line p-6 sm:p-12 shadow-2xs">
            {/* Header Meta */}
            <div className="flex items-center gap-3 mb-4">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue-50 text-brand-blue-900 border border-brand-blue-100">
                {isUrdu ? article.categoryUr : article.categoryEn}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                <Calendar className="h-3.5 w-3.5" />
                <span className="font-mono text-xs">{article.date}</span>
              </div>
            </div>

            {/* Headline */}
            <h1 className={cn('text-2xl sm:text-3xl lg:text-4xl font-bold text-ink leading-tight mb-6', isUrdu && 'font-urdu text-2xl sm:text-3xl leading-[2.1] text-right')}>
              {isUrdu ? article.titleUr : article.titleEn}
            </h1>

            {/* Excerpt Lead */}
            <p className={cn('text-base sm:text-lg text-neutral-600 font-medium pb-6 border-b border-line mb-8 leading-relaxed', isUrdu ? 'font-urdu text-sm sm:text-base leading-[2.2] text-right' : '')}>
              {isUrdu ? article.excerptUr : article.excerptEn}
            </p>

            {/* Article Picture(s) (Single or Multi-Photo Gallery) */}
            <LiveNewsDetailGallery
              slug={article.slug}
              fallbackTitle={isUrdu ? article.titleUr : article.titleEn}
              isUrdu={isUrdu}
            />

            {/* Body Paragraphs */}
            <div className={cn('space-y-4 text-neutral-800 text-sm sm:text-base leading-relaxed', isUrdu && 'font-urdu text-sm sm:text-base leading-[2.4] text-right')}>
              {(isUrdu ? article.bodyUr : article.bodyEn).map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Author & Verification Tag */}
            <div className="mt-10 pt-6 border-t border-line flex items-center justify-between text-xs text-neutral-500">
              <span>
                <strong>{isUrdu ? 'جاری کنندہ:' : 'Issued by:'} </strong>
                {isUrdu ? article.authorUr : article.authorEn}
              </span>
              <span className="text-neutral-400">
                Alkhidmat Raazi Hospital Official Notice
              </span>
            </div>
          </article>

          {/* Related Articles */}
          {relatedArticles.length > 0 && (
            <div className="mt-12">
              <h2 className={cn('text-xl font-bold text-ink mb-6', isUrdu && 'font-urdu text-lg')}>
                {isUrdu ? 'دیگر اہم اعلانات' : 'Related Hospital Notices'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedArticles.map((rel) => (
                  <Link
                    key={rel.id}
                    href={localizedHref(`/news/${rel.slug}`)}
                    className="p-5 rounded-2xl bg-white border border-line hover:border-brand-blue-300 hover:shadow-xs transition-all block group"
                  >
                    <span className="text-[10px] font-bold text-brand-blue-900 uppercase tracking-wider block mb-1">
                      {isUrdu ? rel.categoryUr : rel.categoryEn}
                    </span>
                    <h3 className={cn('font-bold text-sm text-ink group-hover:text-brand-blue-900 leading-snug', isUrdu && 'font-urdu text-sm')}>
                      {isUrdu ? rel.titleUr : rel.titleEn}
                    </h3>
                    <span className="text-[11px] text-neutral-400 mt-2 block font-mono">
                      {rel.date}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </PageLayout>
  )
}
