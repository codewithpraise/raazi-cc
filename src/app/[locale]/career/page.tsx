import Image from 'next/image'
import Link from 'next/link'
import { Briefcase, Sparkles } from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveStudioText, LiveStudioPhoneLink, LiveDynamicSectionsList } from '@/components/cms/LiveStudioWidgets'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'
import { getCmsPageBySlug, getCmsCareerSections, getCmsCareerData } from '@/lib/cms'

export const revalidate = 60

export async function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ur' }]
}

interface CareerPageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: CareerPageProps) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'کیریئر کے مواقع | الخدمت راضی ہسپتال راولپنڈی'
      : 'Careers at Alkhidmat Raazi Hospital | Rawalpindi',
    description: isUrdu
      ? 'الخدمت راضی ہسپتال راولپنڈی میں کیریئر اور ملازمت کے مواقع۔'
      : 'Career opportunities and staff vacancies at Alkhidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function CareerPage({ params }: CareerPageProps) {
  const { locale } = await params
  setRequestLocale(locale)
  const isUrdu = locale === 'ur'
  const activeLocale = isUrdu ? 'ur' : 'en'

  const [cmsPage, careerSections, careerData] = await Promise.all([
    getCmsPageBySlug('careers', activeLocale),
    getCmsCareerSections(),
    getCmsCareerData(activeLocale),
  ])
  const careerPhone = careerData.phone
  const careerEmail = careerData.email

  return (
    <PageLayout>
      <div className="min-h-[70vh] pt-3 pb-16 sm:pt-4 sm:pb-20 bg-neutral-50 dark:bg-[#09090C] text-slate-900 dark:text-slate-100">
        <div className="container-site max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header Banner */}
          <div className="bg-white dark:bg-[#121216] rounded-3xl border border-line dark:border-zinc-800 p-8 sm:p-12 shadow-xs text-center mb-10">
            <div className="h-14 w-14 rounded-2xl bg-blue-50 dark:bg-sky-950/60 border border-blue-200/70 dark:border-sky-800 flex items-center justify-center text-[#0B4F9E] dark:text-sky-400 mx-auto mb-5">
              <Briefcase className="h-7 w-7" />
            </div>

            <h1 className={cn(
              'text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight mb-4',
              isUrdu && 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]'
            )}>
              <LiveStudioText
                enKey="careerTitleEn"
                urKey="careerTitleUr"
                isUrdu={isUrdu}
                fallback={careerData.title || cmsPage?.title || (isUrdu ? 'کیریئر کے مواقع' : 'Careers')}
              />
            </h1>

            <p className={cn(
              'text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-xl mx-auto',
              isUrdu && 'font-urdu text-sm sm:text-base'
            )}>
              <LiveStudioText
                enKey="careerExcerptEn"
                urKey="careerExcerptUr"
                isUrdu={isUrdu}
                fallback={careerData.excerpt || cmsPage?.excerpt || ''}
              />
            </p>
          </div>

          {/* Dynamic Page Hero Image (Uploaded by Client in CMS) */}
          {(careerData.heroImageUrl || cmsPage?.heroImageUrl) && (
            <div className="relative w-full h-64 sm:h-80 rounded-3xl overflow-hidden border border-line dark:border-zinc-800 mb-10 shadow-md bg-black">
              <Image
                src={(careerData.heroImageUrl || cmsPage?.heroImageUrl) as string}
                alt={careerData.title || cmsPage?.title || 'Raazi Hospital Careers'}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
          )}

          {/* Dynamic CMS Sections Configured via Studio */}
          <LiveDynamicSectionsList
            studioKey="careerSections"
            initialSections={careerSections}
            isUrdu={isUrdu}
            accent="blue"
          />

          {/* Dynamic Page Gallery / Photos (Uploaded by Client in CMS) */}
          {cmsPage?.images && cmsPage.images.length > 0 && (
            <div className="mb-10 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-blue-700 dark:text-sky-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'ہسپتال کی تصویری جھلکیاں' : 'Campus & Work Environment'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {cmsPage.images.map((img, idx) => (
                  <div
                    key={idx}
                    className="group relative rounded-2xl overflow-hidden border border-line dark:border-zinc-800 bg-black aspect-4/3 shadow-xs hover:shadow-md transition-all"
                  >
                    <Image
                      src={img.url}
                      alt={img.caption || `Careers photo ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    {img.caption && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 text-white text-xs">
                        {img.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Clean Information State */}
          <div className="bg-white dark:bg-[#121216] rounded-2xl border border-line dark:border-zinc-800 p-8 sm:p-10 text-center mb-10 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-zinc-800 flex items-center justify-center mx-auto mb-4 text-neutral-500 dark:text-zinc-400">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className={cn('text-lg font-bold text-neutral-900 dark:text-white mb-2', isUrdu && 'font-urdu text-lg')}>
              <LiveStudioText enKey="careerCvHeadingEn" urKey="careerCvHeadingUr" isUrdu={isUrdu} fallback={careerData.cvHeading} />
            </h3>
            <p className={cn('text-sm text-neutral-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed', isUrdu && 'font-urdu text-xs leading-relaxed')}>
              <LiveStudioText enKey="careerCvBodyEn" urKey="careerCvBodyUr" isUrdu={isUrdu} fallback={careerData.cvBody} />
            </p>
          </div>

          {/* Direct Contact Cards */}
          <div className="bg-white dark:bg-[#121216] rounded-2xl border border-line dark:border-zinc-800 p-6 sm:p-8 shadow-xs">
            <h3 className={cn('text-sm font-bold text-neutral-900 dark:text-white uppercase tracking-wider mb-4 text-center', isUrdu && 'font-urdu')}>
              <LiveStudioText enKey="careerHrHeadingEn" urKey="careerHrHeadingUr" isUrdu={isUrdu} fallback={careerData.hrHeading} />
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LiveStudioPhoneLink
                mode="tel"
                studioKey="careerContactPhone"
                fallbackDisplay={careerPhone}
                subLabel={isUrdu ? 'براہ راست فون' : 'HR Direct Phone'}
                iconKind="phone"
                iconClassName="w-4 h-4 text-[#0B4F9E] dark:text-sky-400 shrink-0"
                className="flex items-center justify-center gap-3 p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors"
              />

              <LiveStudioPhoneLink
                mode="mailto"
                studioKey="careerContactEmail"
                fallbackDisplay={careerEmail}
                subLabel={isUrdu ? 'ای میل برائے ملازمت' : 'Official HR Recruitment Email'}
                iconKind="mail"
                iconClassName="w-4 h-4 text-[#0B4F9E] dark:text-sky-400 shrink-0"
                className="flex items-center justify-center gap-3 p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors"
              />
            </div>
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
