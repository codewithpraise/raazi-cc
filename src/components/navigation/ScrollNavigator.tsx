'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ScrollNavigator() {
  const pathname = usePathname()
  const isUrdu = pathname.startsWith('/ur')

  const [scrollProgress, setScrollProgress] = useState(0)
  const [isAtTop, setIsAtTop] = useState(true)
  const [isNearBottom, setIsNearBottom] = useState(false)
  const [mounted, setMounted] = useState(false)
  const rafRef = useRef<number>(0)
  const lastScrollY = useRef(0)

  const compute = useCallback(() => {
    const scrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0
    const docHeight = document.documentElement.scrollHeight - window.innerHeight

    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0
    setScrollProgress(progress)
    setIsAtTop(scrollY < 60)
    setIsNearBottom(docHeight > 0 && scrollY >= docHeight - 60)
    lastScrollY.current = scrollY
  }, [])

  const handleScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(compute)
  }, [compute])

  useEffect(() => {
    setMounted(true)
    compute()
  }, [compute])

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [handleScroll, pathname])

  // Re-compute on route change
  useEffect(() => {
    compute()
  }, [pathname, compute])

  const scrollToNext = useCallback(() => {
    const scrollY = window.scrollY || 0
    const step = window.innerHeight * 0.85
    window.scrollTo({ top: scrollY + step, behavior: 'smooth' })
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // Circular gauge dimensions
  const size = 44
  const strokeWidth = 3
  const center = size / 2
  const radius = center - strokeWidth - 0.5
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (scrollProgress / 100) * circumference
  const percentRounded = Math.round(scrollProgress)

  if (!mounted) return null

  return (
    <>
      {/* ── MOBILE COMPACT CIRCULAR DIAL (< sm) ── */}
      {/* Smart non-obstructive positioning: docks at top-24 at top of page (never obstructs search bar), glides to bottom-[92px] when scrolling */}
      <div
        className={cn(
          'block sm:hidden fixed z-40 select-none print:hidden',
          isUrdu ? 'left-3' : 'right-3',
          isAtTop ? 'top-24' : 'bottom-[92px]',
          'transition-all duration-300 ease-out will-change-transform',
          isAtTop ? 'opacity-90 scale-95' : 'opacity-100 scale-100'
        )}
      >
        <button
          type="button"
          onClick={isAtTop ? scrollToNext : scrollToTop}
          className={cn(
            'group relative flex items-center justify-center',
            'h-10 w-10 rounded-full cursor-pointer',
            'bg-white/95 dark:bg-[#0D1117]/95',
            'backdrop-blur-xl',
            'border border-slate-200/90 dark:border-white/10',
            'shadow-[0_4px_16px_rgba(0,0,0,0.12)]',
            'dark:shadow-[0_8px_24px_rgba(0,0,0,0.8)]',
            'transition-all duration-200 active:scale-90',
            'hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/40'
          )}
          title={
            isAtTop
              ? (isUrdu ? 'نیچے اسکرول کریں' : 'Scroll down to explore')
              : (isUrdu ? `${percentRounded}٪ اسکرول — شروع میں جائیں` : `${percentRounded}% — Back to Top`)
          }
          aria-label={
            isAtTop
              ? (isUrdu ? 'نیچے اسکرول کریں' : 'Scroll down to explore')
              : (isUrdu ? `صفحہ ${percentRounded} فیصد اسکرول شدہ — اوپر جائیں` : `Page ${percentRounded}% scrolled — Back to Top`)
          }
        >
          {/* Circular progress SVG — always rendered (even at top) */}
          <svg
            width={38}
            height={38}
            className="absolute inset-0 m-auto pointer-events-none"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <defs>
              <linearGradient id="mobileScrollGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0B4F9E" />
                <stop offset="55%" stopColor="#0091FF" />
                <stop offset="100%" stopColor="#C8102E" />
              </linearGradient>
            </defs>
            {/* Track */}
            <circle
              cx={19}
              cy={19}
              r={15.5}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={2.5}
              className="text-slate-200 dark:text-zinc-800"
            />
            {/* Progress fill */}
            <circle
              cx={19}
              cy={19}
              r={15.5}
              fill="transparent"
              stroke="url(#mobileScrollGradient)"
              strokeWidth={2.5}
              strokeDasharray={2 * Math.PI * 15.5}
              strokeDashoffset={isAtTop ? 2 * Math.PI * 15.5 : 2 * Math.PI * 15.5 - (scrollProgress / 100) * (2 * Math.PI * 15.5)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.2s ease-out' }}
            />
          </svg>

          {/* Central content: chevron down at top, percentage + up chevron while scrolling */}
          {isAtTop ? (
            <span className="relative z-10 flex flex-col items-center justify-center pointer-events-none">
              <ChevronDown
                className="h-3.5 w-3.5 text-[#0B4F9E] dark:text-sky-400 animate-bounce"
                strokeWidth={2.5}
              />
            </span>
          ) : (
            <span className="relative z-10 flex flex-col items-center justify-center pointer-events-none">
              <ChevronUp
                className={cn(
                  'h-2.5 w-2.5 transition-transform duration-200',
                  'text-[#0B4F9E] dark:text-sky-400',
                  'group-hover:-translate-y-0.5'
                )}
                strokeWidth={2.5}
              />
              <span className="font-mono text-[7.5px] font-black tracking-tighter text-slate-800 dark:text-zinc-100 leading-none">
                {percentRounded}%
              </span>
            </span>
          )}
        </button>
      </div>

      {/* ── DESKTOP / TABLET GLASS CAPSULE (sm+) ── */}
      <aside
        className={cn(
          'hidden sm:block fixed z-40 select-none print:hidden',
          // Desktop glass HUD: always anchored on bottom-left (completely clear of WhatsApp on bottom-right in all locales)
          'sm:left-6 lg:left-8',
          'sm:bottom-8 lg:bottom-10',
          'transition-all duration-300 ease-out will-change-[transform,opacity]',
          isAtTop
            ? 'opacity-85 hover:opacity-100 translate-y-0 scale-95'
            : 'opacity-100 translate-y-0 scale-100'
        )}
        aria-label={isUrdu ? 'صفحہ نیویگیشن' : 'Page Navigation'}
      >
        <div
          className={cn(
            'flex flex-col items-center gap-0.5 p-1.5 rounded-[18px]',
            'bg-white/95 dark:bg-[#0D1117]/95',
            'backdrop-blur-[32px] saturate-[1.8]',
            'border border-slate-200/60 dark:border-white/[0.08]',
            'shadow-[0_4px_24px_rgba(0,0,0,0.12),0_1px_0_rgba(255,255,255,0.7)_inset]',
            'dark:shadow-[0_12px_40px_rgba(0,0,0,0.9),0_0_0_0.5px_rgba(255,255,255,0.05)_inset]',
            'transition-all duration-300',
            'hover:border-[#0B4F9E]/30 dark:hover:border-sky-500/25',
            'hover:shadow-[0_8px_32px_rgba(11,79,158,0.18),0_1px_0_rgba(255,255,255,0.7)_inset]',
            'dark:hover:shadow-[0_16px_48px_rgba(0,0,0,0.95),0_0_24px_rgba(11,79,158,0.2)]',
          )}
        >
        {/* UP BUTTON */}
        <button
          type="button"
          onClick={scrollToTop}
          disabled={isAtTop}
          className={cn(
            'group relative flex items-center justify-center h-8 w-8 rounded-[11px]',
            'transition-all duration-200',
            isAtTop
              ? 'opacity-25 cursor-not-allowed text-slate-400 dark:text-zinc-600'
              : [
                  'text-slate-600 dark:text-zinc-400 cursor-pointer',
                  'hover:text-white hover:bg-[#0B4F9E] dark:hover:bg-sky-600',
                  'hover:scale-105 active:scale-95',
                  'hover:shadow-[0_2px_10px_rgba(11,79,158,0.4)]',
                ].join(' ')
          )}
          title={isUrdu ? 'سب سے اوپر جائیں' : 'Back to Top'}
          aria-label={isUrdu ? 'سب سے اوپر جائیں' : 'Scroll to top of page'}
          aria-disabled={isAtTop}
        >
          <ChevronUp className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" strokeWidth={2.5} />
        </button>

        {/* CIRCULAR PROGRESS DIAL */}
        <button
          type="button"
          onClick={isAtTop ? scrollToNext : (isNearBottom ? scrollToTop : scrollToNext)}
          className={cn(
            'group relative flex items-center justify-center',
            'h-10 w-10 my-0.5 rounded-full cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-1',
            'active:scale-95 transition-transform duration-150'
          )}
          title={
            isAtTop
              ? (isUrdu ? 'نیچے اسکرول کریں' : 'Scroll down to explore')
              : isNearBottom
              ? (isUrdu ? 'شروع میں واپس جائیں' : 'Back to top (100% reached)')
              : (isUrdu ? `${percentRounded}٪ مکمل` : `${percentRounded}% scrolled`)
          }
          aria-label={
            isAtTop
              ? (isUrdu ? 'نیچے اسکرول کریں' : 'Scroll down to explore')
              : (isUrdu ? `صفحہ ${percentRounded} فیصد اسکرول شدہ` : `Page is ${percentRounded}% scrolled`)
          }
        >
          {/* Pulsing glow ring when at top */}
          {isAtTop && (
            <span className="absolute inset-0 rounded-full bg-sky-500/15 animate-ping pointer-events-none" style={{ animationDuration: '1.8s' }} />
          )}

          {/* SVG circular track */}
          <svg
            width={size}
            height={size}
            className="absolute inset-0 pointer-events-none"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <defs>
              <linearGradient id="desktopScrollGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0B4F9E" />
                <stop offset="55%" stopColor="#0091FF" />
                <stop offset="100%" stopColor="#C8102E" />
              </linearGradient>
            </defs>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-slate-200 dark:text-zinc-800"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="url(#desktopScrollGradient)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={isAtTop ? circumference : strokeDashoffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.2s ease-out' }}
            />
          </svg>

          {/* Central percentage reading */}
          <span className="absolute font-mono text-[9px] font-black tracking-tighter text-slate-800 dark:text-zinc-100 group-hover:scale-110 transition-transform z-10 select-none">
            {percentRounded}%
          </span>
        </button>

        {/* DOWN BUTTON */}
        <button
          type="button"
          onClick={scrollToNext}
          disabled={isNearBottom}
          className={cn(
            'group relative flex items-center justify-center h-8 w-8 rounded-[11px]',
            'transition-all duration-200',
            isNearBottom
              ? 'opacity-25 cursor-not-allowed text-slate-400 dark:text-zinc-600'
              : [
                  'cursor-pointer',
                  isAtTop
                    ? 'text-[#0B4F9E] dark:text-sky-400 ring-1 ring-[#0B4F9E]/30 dark:ring-sky-500/25'
                    : 'text-slate-600 dark:text-zinc-400',
                  'hover:text-white hover:bg-[#0B4F9E] dark:hover:bg-sky-600',
                  'hover:scale-105 active:scale-95',
                  'hover:shadow-[0_2px_10px_rgba(11,79,158,0.4)]',
                ].join(' ')
          )}
          title={isUrdu ? 'نیچے جائیں' : 'Scroll Down'}
          aria-label={isUrdu ? 'نیچے جائیں' : 'Scroll down one screen'}
          aria-disabled={isNearBottom}
        >
          <ChevronDown
            className={cn(
              'h-4 w-4 transition-transform group-hover:translate-y-0.5',
              isAtTop && !isNearBottom && 'animate-bounce'
            )}
            strokeWidth={2.5}
          />
        </button>
      </div>
    </aside>
  </>
  )
}
