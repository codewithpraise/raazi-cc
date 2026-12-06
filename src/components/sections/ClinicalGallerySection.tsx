'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera, Maximize2, X, ChevronLeft, ChevronRight,
  Building2, Sparkles, Stethoscope, Heart, Layers,
  ExternalLink, CheckCircle2, ShieldCheck
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { GALLERY_DATA, type GalleryItem } from '@/lib/data/gallery'
import { useLiveStudioContent, pickStudioString } from '@/lib/cms/live-studio-client'

interface ClinicalGallerySectionProps {
  locale: string
}

export function ClinicalGallerySection({ locale }: ClinicalGallerySectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const studio = useLiveStudioContent()

  const categories = [
    { id: 'all', labelEn: 'All Facilities', labelUr: 'تمام طبی سہولیات', count: GALLERY_DATA.length },
    { id: 'surgical', labelEn: 'Surgical Suites & OTs', labelUr: 'آپریشن تھیٹرز', count: GALLERY_DATA.filter(i => i.category === 'surgical').length },
    { id: 'neonatal', labelEn: 'Neonatal & NICU', labelUr: 'نوزائیدہ و این آئی سی یو', count: GALLERY_DATA.filter(i => i.category === 'neonatal').length },
    { id: 'inpatient', labelEn: 'Inpatient Wards', labelUr: 'ان پیشنٹ وارڈز', count: GALLERY_DATA.filter(i => i.category === 'inpatient').length },
    { id: 'exterior', labelEn: 'Campus Buildings', labelUr: 'کیمپس عمارات', count: GALLERY_DATA.filter(i => i.category === 'exterior').length },
    { id: 'future', labelEn: 'Vision 2030 Masterplan', labelUr: 'ویژن ۲۰۳۰', count: GALLERY_DATA.filter(i => i.category === 'future').length }
  ]

  const filteredItems = activeCategory === 'all'
    ? GALLERY_DATA
    : GALLERY_DATA.filter((item) => item.category === activeCategory)

  const openLightbox = (index: number) => setLightboxIndex(index)
  const closeLightbox = () => setLightboxIndex(null)

  const prevLightbox = () => {
    if (lightboxIndex === null) return
    setLightboxIndex((prev) => (prev! > 0 ? prev! - 1 : filteredItems.length - 1))
  }

  const nextLightbox = () => {
    if (lightboxIndex === null) return
    setLightboxIndex((prev) => (prev! < filteredItems.length - 1 ? prev! + 1 : 0))
  }

  // Keyboard controls for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') prevLightbox()
      if (e.key === 'ArrowRight') nextLightbox()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxIndex, filteredItems.length])

  return (
    <section className="pt-3 pb-16 sm:pt-4 sm:pb-20 bg-white dark:bg-[#0c0c0f] border-b border-line dark:border-zinc-800 text-neutral-900 dark:text-zinc-100 overflow-hidden">
      <div className="container-site">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-5 sm:mb-6">
          <div className={cn('max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
            <div className="inline-flex items-center gap-2 py-1 px-3.5 rounded-full bg-blue-50 dark:bg-sky-950/70 border border-blue-200 dark:border-sky-800/80 text-brand-blue-900 dark:text-sky-300 text-xs font-bold mb-3">
              <Camera className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'ہسپتال کی حقیقی جھلکیاں' : 'Hospital Facilities & Gallery'}</span>
            </div>

            <h2 className={cn('text-3xl sm:text-5xl font-extrabold text-ink dark:text-white tracking-tight', isUrdu && 'font-urdu-heading leading-[2.1]')}>
              {pickStudioString(
                studio,
                'galleryTitleEn',
                'galleryTitleUr',
                isUrdu,
                isUrdu ? 'ہسپتال کی اندرونی جھلکیاں و سہولیات' : 'Inside Alkhidmat Raazi Hospital'
              )}
            </h2>

            <p className={cn('text-sm sm:text-base text-neutral-600 dark:text-zinc-300 mt-3 leading-relaxed', isUrdu && 'font-urdu text-sm leading-relaxed')}>
              {pickStudioString(
                studio,
                'galleryNoticeEn',
                'galleryNoticeUr',
                isUrdu,
                isUrdu
                  ? 'الخدمت راضی ہسپتال راولپنڈی کے جدید آپریشن تھیٹرز، نوزائیدہ بچوں کے انکیوبیٹرز، وارڈز اور بیرونی کیمپس عمارات کے حقیقی تصویری مناظر۔'
                  : 'High-resolution photography documenting our positive pressure laminar-airflow surgical suites, 24/7 neonatal intensive care incubators, executive inpatient wards, and clinical campuses.'
              )}
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  'py-2 px-3.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5',
                  activeCategory === cat.id
                    ? 'bg-brand-blue-900 text-white dark:bg-sky-500 dark:text-neutral-950 shadow-md font-bold'
                    : 'bg-mist/70 dark:bg-zinc-900/80 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-800 border border-line/60 dark:border-zinc-800/80',
                  isUrdu && 'font-urdu text-xs'
                )}
              >
                <span>{isUrdu ? cat.labelUr : cat.labelEn}</span>
                <span className={cn(
                  'text-[10px] px-1.5 py-0.2 rounded-full font-mono',
                  activeCategory === cat.id
                    ? 'bg-white/20 text-white dark:bg-black/20 dark:text-black'
                    : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400'
                )}>
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Upgraded Expansive Visual Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredItems.map((item, idx) => {
            const isFeatured = idx === 0

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className={cn(
                  'group relative rounded-3xl overflow-hidden bg-slate-900 border border-line/80 dark:border-zinc-800 shadow-md hover:shadow-xl cursor-pointer flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98]',
                  isFeatured ? 'md:col-span-2 min-h-[460px] sm:min-h-[520px]' : 'min-h-[420px] sm:min-h-[460px]'
                )}
                onClick={() => openLightbox(idx)}
              >
                {/* Background Image — Full Daylight Clarity & Polite Cinematic Zoom */}
                <div className="absolute inset-0 w-full h-full overflow-hidden">
                  <Image
                    src={item.imageUrl}
                    alt={isUrdu ? item.titleUr : item.titleEn}
                    fill
                    sizes={isFeatured ? '(max-width: 1024px) 100vw, 66vw' : '(max-width: 768px) 100vw, 33vw'}
                    priority={false}
                    loading="lazy"
                    className="object-cover object-center group-hover:scale-103 transition-transform duration-500 ease-out"
                  />
                  {/* Subtle gentle bottom gradient strictly behind the caption tray */}
                  <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
                </div>

                {/* Top Interactive Meta Bar */}
                <div className="relative z-20 p-5 sm:p-6 flex items-start justify-between gap-3 pointer-events-none">
                  <span className="py-1 px-3 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-[11px] font-bold text-sky-300 shadow-sm">
                    {isUrdu ? item.metaBadgeUr : item.metaBadgeEn}
                  </span>

                  <div className="p-2.5 rounded-full bg-white/20 group-hover:bg-[#0B4F9E] backdrop-blur-md text-white transition-all transform group-hover:scale-105 shadow-md">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                </div>

                {/* Bottom Frosted Glass Caption Tray — 100% Readable, Image 100% Visible */}
                <div className="relative z-20 p-4 sm:p-5 m-3 sm:m-4 rounded-2xl bg-black/65 sm:bg-black/55 backdrop-blur-xl border border-white/15 text-white shadow-xl transition-all group-hover:bg-black/75">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-1">
                    {isUrdu ? item.locationBlockUr : item.locationBlockEn}
                  </span>
                  <h3 className={cn('text-base sm:text-lg font-bold leading-snug', isUrdu && 'font-urdu-heading leading-[2]')}>
                    {isUrdu ? item.titleUr : item.titleEn}
                  </h3>
                  <p className={cn('text-xs text-zinc-300 mt-1 line-clamp-2 leading-relaxed opacity-95', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                    {isUrdu ? item.descUr : item.descEn}
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-1 text-sky-300 font-medium">
                      <Sparkles className="w-3 h-3 text-sky-400" />
                      <span>{isUrdu ? 'مکمل تصویر اور تفصیلات دیکھیں' : 'Click to inspect in high resolution'}</span>
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">0{idx + 1} / 0{filteredItems.length}</span>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

      </div>

      {/* Upgraded 4K Interactive Lightbox Modal with Thumbnail Rail */}
      <AnimatePresence>
        {lightboxIndex !== null && filteredItems[lightboxIndex] && (
          <motion.div
            key="4k-gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-black/95 p-3 sm:p-6 backdrop-blur-2xl"
          >
            {/* Header Navigation & Close Button */}
            <div className="w-full max-w-6xl flex items-center justify-between pt-2 pb-3 border-b border-white/15 text-white z-50">
              <div className="flex items-center gap-3">
                <span className="py-1 px-3 rounded-full bg-brand-blue-500/30 border border-brand-blue-400/40 text-xs font-bold text-sky-300">
                  {isUrdu ? filteredItems[lightboxIndex].categoryLabelUr : filteredItems[lightboxIndex].categoryLabelEn}
                </span>
                <span className="text-xs text-zinc-400 font-mono">
                  {lightboxIndex + 1} of {filteredItems.length}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close Lightbox"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Central Large Visual Stage */}
            <div className="relative w-full max-w-6xl flex-1 flex items-center justify-center my-3 min-h-[50vh] sm:min-h-[60vh]">
              {/* Prev Button */}
              <button
                type="button"
                onClick={prevLightbox}
                className="absolute start-2 sm:start-4 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full bg-black/60 hover:bg-brand-blue-600 text-white transition-all border border-white/20"
                aria-label="Previous Image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              {/* Main Large Photograph Frame */}
              <div className="relative w-full h-[52vh] sm:h-[62vh] rounded-3xl overflow-hidden border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-black">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`lightbox-img-${filteredItems[lightboxIndex].id}`}
                    initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px) brightness(1.15)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px) brightness(1.0)' }}
                    exit={{ opacity: 0, scale: 1.05, filter: 'blur(10px) brightness(0.9)' }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="relative w-full h-full"
                  >
                    <Image
                      src={filteredItems[lightboxIndex].imageUrl}
                      alt={isUrdu ? filteredItems[lightboxIndex].titleUr : filteredItems[lightboxIndex].titleEn}
                      fill
                      className="object-contain"
                      priority
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={nextLightbox}
                className="absolute end-2 sm:end-4 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full bg-black/60 hover:bg-brand-blue-600 text-white transition-all border border-white/20"
                aria-label="Next Image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Detailed Technical Caption & Thumbnail Rail */}
            <div className="w-full max-w-6xl space-y-3 z-50">
              {/* Caption Bar */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block">
                    {isUrdu ? filteredItems[lightboxIndex].locationBlockUr : filteredItems[lightboxIndex].locationBlockEn} · {isUrdu ? filteredItems[lightboxIndex].metaBadgeUr : filteredItems[lightboxIndex].metaBadgeEn}
                  </span>
                  <h3 className={cn('text-lg sm:text-xl font-bold', isUrdu && 'font-urdu-heading')}>
                    {isUrdu ? filteredItems[lightboxIndex].titleUr : filteredItems[lightboxIndex].titleEn}
                  </h3>
                  <p className={cn('text-xs text-zinc-300 mt-1 max-w-3xl leading-relaxed', isUrdu && 'font-urdu')}>
                    {isUrdu ? filteredItems[lightboxIndex].descUr : filteredItems[lightboxIndex].descEn}
                  </p>
                </div>

                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold shrink-0 self-start sm:self-center flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verified Hospital Photography</span>
                </span>
              </div>

              {/* Interactive Thumbnail Strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none justify-center">
                {filteredItems.map((thumb, tIdx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setLightboxIndex(tIdx)}
                    className={cn(
                      'relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all',
                      tIdx === lightboxIndex
                        ? 'border-sky-400 scale-105 shadow-md'
                        : 'border-white/20 opacity-60 hover:opacity-100'
                    )}
                  >
                    <Image
                      src={thumb.thumbnailUrl}
                      alt={thumb.titleEn}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
