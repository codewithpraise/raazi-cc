import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageLayout } from '@/components/layout/PageLayout'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NEWS_DATA, getNewsBySlug } from '@/lib/data/news'
import { LiveNewsDetailArticle } from '@/components/cms/LiveStudioWidgets'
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

          {/* Article Surface with configurable 6-way image positioning */}
          <LiveNewsDetailArticle
            slug={article.slug}
            title={isUrdu ? article.titleUr : article.titleEn}
            matchTitleEn={article.titleEn}
            categoryLabel={isUrdu ? article.categoryUr : article.categoryEn}
            date={article.date}
            excerpt={isUrdu ? article.excerptUr : article.excerptEn}
            paragraphs={isUrdu ? article.bodyUr : article.bodyEn}
            author={isUrdu ? article.authorUr : article.authorEn}
            isUrdu={isUrdu}
          />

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
