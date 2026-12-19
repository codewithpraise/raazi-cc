'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X, Images } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { StudioGalleryImage, StudioImageSize } from '@/lib/cms/dynamic-sections'

interface StudioGalleryProps {
  images: StudioGalleryImage[]
  isUrdu: boolean
  /** Used for alt text, e.g. the section / bulletin title. */
  altBase?: string
  /** Pictures shown before the "Show all N photos" toggle (multi-image projects such as Raazi 5). */
  initialVisible?: number
  /** Controls frame width on stacked layouts (`top`, `below-title`, `bottom`). */
  size?: StudioImageSize
  /** `side` adapts multi-image tiles into a clean 2-column grid beside text. */
  layoutMode?: 'stack' | 'side'
  className?: string
}

/**
 * Public gallery used by Careers + News (and any other studio item).
 *  - 1 picture  → a single poster, shown whole (never cropped), click to enlarge.
 *  - 2+ pictures → a responsive 4:5 poster grid with a full-screen lightbox (arrows / swipe-free buttons / Esc).
 * Pictures are always rendered with `object-contain` so hiring posts and notices stay fully readable.
 */
export function StudioGallery({
  images,
  isUrdu,
  altBase = '',
  initialVisible = 8,
  size = 'balanced',
  layoutMode = 'stack',
  className,
}: StudioGalleryProps) {
  const [failed, setFailed] = useState<Record<string, true>>({})
  const [expanded, setExpanded] = useState(false)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const usable = images.filter((img) => img.url && !failed[img.id + img.url])
  const total = usable.length

  const close = useCallback(() => setOpenIndex(null), [])
  const step = useCallback(
    (dir: 1 | -1) => {
      setOpenIndex((cur) => (cur === null || total === 0 ? cur : (cur + dir + total) % total))
    },
    [total]
  )

  useEffect(() => {
    if (openIndex === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') step(isUrdu ? -1 : 1)
      else if (e.key === 'ArrowLeft') step(isUrdu ? 1 : -1)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [openIndex, close, step, isUrdu])

  if (total === 0) return null

  const captionOf = (img: StudioGalleryImage) =>
    (isUrdu && img.captionUr ? img.captionUr : img.captionEn) || ''
  const altOf = (img: StudioGalleryImage, i: number) =>
    captionOf(img) || (altBase ? `${altBase} — ${i + 1}` : `Photo ${i + 1}`)

  const markFailed = (img: StudioGalleryImage) =>
    setFailed((prev) => ({ ...prev, [img.id + img.url]: true }))

  const isSingle = total === 1
  const visible = !isSingle && !expanded ? usable.slice(0, initialVisible) : usable
  const hiddenCount = total - visible.length

  const active = openIndex !== null ? usable[openIndex] : null

  const singleWidthClass =
    layoutMode === 'side'
      ? 'w-full'
      : size === 'compact'
        ? 'mx-auto w-full max-w-sm'
        : size === 'full'
          ? 'mx-auto w-full'
          : 'mx-auto w-full max-w-xl'

  const multiCardWidthClass =
    layoutMode === 'side'
      ? 'w-full aspect-[4/5]'
      : size === 'compact'
        ? total === 2
          ? 'w-full sm:w-[calc(50%-0.75rem)] max-w-[340px]'
          : total === 3
            ? 'w-full sm:w-[calc(50%-0.75rem)] md:w-[calc(33.333%-1.1rem)] max-w-[300px]'
            : 'w-[calc(50%-0.65rem)] md:w-[calc(33.333%-1.1rem)] lg:w-[calc(25%-1.125rem)] max-w-[260px]'
        : size === 'full'
          ? 'w-full sm:w-[calc(50%-0.75rem)]'
          : total === 2
            ? 'w-full sm:w-[calc(50%-0.75rem)] max-w-[450px]'
            : total === 4
              ? 'w-full sm:w-[calc(50%-0.75rem)] max-w-[440px]'
              : 'w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1.1rem)]'

  return (
    <div className={cn('w-full', className)} data-studio-gallery={isSingle ? 'single' : 'multi'} data-gallery-size={size}>
      {isSingle ? (
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          className={cn(
            'group relative block rounded-2xl overflow-hidden border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs hover:shadow-md transition-shadow cursor-zoom-in',
            singleWidthClass
          )}
          aria-label={isUrdu ? 'تصویر بڑی کر کے دیکھیں' : 'View picture full size'}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={usable[0]!.url}
            alt={altOf(usable[0]!, 0)}
            loading="lazy"
            decoding="async"
            onError={() => markFailed(usable[0]!)}
            className="w-full h-auto block"
          />
          {captionOf(usable[0]!) && (
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-left text-xs font-medium text-white">
              {captionOf(usable[0]!)}
            </span>
          )}
        </button>
      ) : (
        <>
          <div
            className={cn(
              layoutMode === 'side'
                ? 'grid grid-cols-2 gap-2.5'
                : 'flex flex-wrap justify-center items-start gap-5 sm:gap-6'
            )}
          >
            {visible.map((img, idx) => (
              <button
                key={img.id + img.url}
                type="button"
                onClick={() => setOpenIndex(idx)}
                className={cn(
                  'group relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm hover:shadow-lg transition-all cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E]',
                  multiCardWidthClass
                )}
                aria-label={altOf(img, idx)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={altOf(img, idx)}
                  loading="lazy"
                  decoding="async"
                  onError={() => markFailed(img)}
                  className={cn(
                    layoutMode === 'side'
                      ? 'absolute inset-0 h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]'
                      : 'w-full h-auto max-h-[720px] object-contain block transition-transform duration-300 group-hover:scale-[1.015]'
                  )}
                />
                {captionOf(img) && (
                  <span className="block w-full bg-neutral-900/85 px-3 py-2 text-center text-xs font-medium text-white line-clamp-2">
                    {captionOf(img)}
                  </span>
                )}
              </button>
            ))}
          </div>
          {hiddenCount > 0 && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-bold text-neutral-800 dark:text-zinc-100 hover:bg-neutral-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer',
                  isUrdu && 'font-urdu'
                )}
              >
                <Images className="h-3.5 w-3.5" />
                {isUrdu ? `تمام ${total} تصاویر دیکھیں` : `Show all ${total} photos`}
              </button>
            </div>
          )}
        </>
      )}

      {active && openIndex !== null && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 p-3 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={altBase || (isUrdu ? 'تصویری گیلری' : 'Photo gallery')}
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            className="absolute right-3 top-3 sm:right-6 sm:top-6 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/25 transition-colors cursor-pointer"
            aria-label={isUrdu ? 'بند کریں' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  step(-1)
                }}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/25 transition-colors cursor-pointer"
                aria-label={isUrdu ? 'پچھلی تصویر' : 'Previous photo'}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  step(1)
                }}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/25 transition-colors cursor-pointer"
                aria-label={isUrdu ? 'اگلی تصویر' : 'Next photo'}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <figure className="flex max-h-full max-w-full flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={altOf(active, openIndex)}
              className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            <figcaption className={cn('text-center text-xs text-white/85', isUrdu && 'font-urdu')}>
              {captionOf(active) && <span className="block mb-1 font-semibold">{captionOf(active)}</span>}
              {total > 1 && (
                <span className="font-mono text-[11px] text-white/60">
                  {openIndex + 1} / {total}
                </span>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  )
}
