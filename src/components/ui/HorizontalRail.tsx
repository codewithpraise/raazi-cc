'use client'

import { useRef, useState, useEffect, useCallback, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HorizontalRailProps {
  children: ReactNode
  totalItems: number
  itemsPerPage?: number
  title?: ReactNode
  action?: ReactNode
  locale: string
  className?: string
  railClassName?: string
}

export function HorizontalRail({
  children,
  totalItems,
  title,
  action,
  locale,
  className,
  railClassName,
}: HorizontalRailProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const railRef = useRef<HTMLDivElement>(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const getRailMetrics = useCallback(() => {
    const el = railRef.current
    if (!el) return null
    const children = Array.from(el.children) as HTMLElement[]
    if (children.length === 0) return null

    const { scrollLeft, scrollWidth, clientWidth } = el
    const maxScroll = Math.max(0, scrollWidth - clientWidth)
    const currentScroll = isRTL ? Math.abs(scrollLeft) : scrollLeft

    // Measure card width + gap
    const first = children[0]
    if (!first) return null
    const second = children[1]
    const itemStride = second
      ? Math.abs(second.offsetLeft - first.offsetLeft)
      : first.offsetWidth + 24

    // Calculate how many cards fit cleanly in viewport
    const visibleCards = Math.max(1, Math.floor((clientWidth + 16) / itemStride))
    const totalSteps = maxScroll <= 15 ? 1 : Math.max(2, Math.ceil(children.length / visibleCards))

    return {
      children,
      scrollWidth,
      clientWidth,
      maxScroll,
      currentScroll,
      visibleCards,
      itemStride,
      totalSteps,
    }
  }, [isRTL])

  const updateScrollState = useCallback(() => {
    const metrics = getRailMetrics()
    if (!metrics) return

    const { maxScroll, currentScroll, totalSteps } = metrics
    setTotalPages(totalSteps)

    setCanScrollPrev(currentScroll > 15)
    setCanScrollNext(currentScroll < maxScroll - 15)

    if (maxScroll <= 15) {
      setCurrentPage(1)
    } else if (currentScroll <= 15) {
      setCurrentPage(1)
    } else if (currentScroll >= maxScroll - 15) {
      setCurrentPage(totalSteps)
    } else {
      const progress = currentScroll / maxScroll
      const current = Math.min(
        totalSteps,
        Math.max(1, Math.round(progress * (totalSteps - 1)) + 1)
      )
      setCurrentPage(current)
    }
  }, [getRailMetrics])

  useEffect(() => {
    const el = railRef.current
    if (!el) return

    updateScrollState()
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)

    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [updateScrollState])

  const scrollByAmount = (direction: 'prev' | 'next') => {
    const el = railRef.current
    if (!el) return
    const metrics = getRailMetrics()
    if (!metrics) return

    const { visibleCards, itemStride, clientWidth } = metrics
    const distance = Math.max(visibleCards * itemStride, clientWidth * 0.8)
    // In LTR: 'next' is +distance (right), 'prev' is -distance (left)
    // In RTL: 'next' is -distance (left into negative coords), 'prev' is +distance (right back towards 0)
    const delta = direction === 'next'
      ? (isRTL ? -distance : distance)
      : (isRTL ? distance : -distance)

    el.scrollBy({ left: delta, behavior: 'smooth' })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      scrollByAmount(isRTL ? 'next' : 'prev')
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      scrollByAmount(isRTL ? 'prev' : 'next')
    }
  }

  const formattedCurrent = String(currentPage).padStart(2, '0')
  const formattedTotal = String(totalPages).padStart(2, '0')

  return (
    <div className={cn('relative', className)}>
      {/* Header with Title, Action, and Controls */}
      <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          {title}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {action}

          {/* Visible Progress Counter */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-200 text-xs font-mono font-semibold select-none border border-neutral-200/80 dark:border-slate-700"
            aria-live="polite"
            aria-atomic="true"
          >
            <span dir="ltr">{formattedCurrent} / {formattedTotal}</span>
          </div>

          {/* Controls: Spec 24 buttons 44x44px minimum */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Carousel navigation">
            <button
              type="button"
              onClick={() => scrollByAmount('prev')}
              disabled={!canScrollPrev}
              aria-label={isUrdu ? 'پچھلا آئٹم' : 'Previous item'}
              className={cn(
                'min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl flex items-center justify-center border transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 focus-visible:ring-offset-2',
                'active:scale-95 disabled:pointer-events-none disabled:opacity-35',
                'bg-white dark:bg-slate-800 border-neutral-200/90 dark:border-slate-700 text-neutral-800 dark:text-slate-100 hover:bg-neutral-50 dark:hover:bg-slate-700 shadow-2xs'
              )}
            >
              {isRTL ? <ChevronRight className="h-5 w-5" aria-hidden /> : <ChevronLeft className="h-5 w-5" aria-hidden />}
            </button>

            <button
              type="button"
              onClick={() => scrollByAmount('next')}
              disabled={!canScrollNext}
              aria-label={isUrdu ? 'اگلا آئٹم' : 'Next item'}
              className={cn(
                'min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl flex items-center justify-center border transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue-500 focus-visible:ring-offset-2',
                'active:scale-95 disabled:pointer-events-none disabled:opacity-35',
                'bg-white dark:bg-slate-800 border-neutral-200/90 dark:border-slate-700 text-neutral-800 dark:text-slate-100 hover:bg-neutral-50 dark:hover:bg-slate-700 shadow-2xs'
              )}
            >
              {isRTL ? <ChevronLeft className="h-5 w-5" aria-hidden /> : <ChevronRight className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>
      </div>

      {/* Horizontally scrolling track with scroll snapping and next item peek */}
      <div
        ref={railRef}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label="Scrollable content rail"
        style={{ touchAction: 'pan-x pan-y' }}
        className={cn(
          'flex gap-4 sm:gap-6 overflow-x-auto pt-3.5 pb-6 px-1.5 sm:px-2 -mx-1.5 sm:-mx-2 focus-visible:outline-none',
          'scroll-smooth snap-x snap-proximity sm:snap-mandatory scrollbar-none overscroll-x-contain',
          railClassName
        )}
      >
        {children}
      </div>
    </div>
  )
}
