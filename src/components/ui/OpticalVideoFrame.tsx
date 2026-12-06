'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface OpticalVideoFrameProps {
  children: React.ReactNode
  locale: string
  className?: string
  isMac?: boolean
}

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * LUXURY PERIMETER FRAME — VIBRANT & ELEGANT EXTERIOR SIDE GLOW
 * ═══════════════════════════════════════════════════════════════════════════
 * Hallmarks:
 * 1. ZERO INTERNAL GLOW: The video container interior is 100% opaque, crisp black.
 *    No mouse-following light, no spotlight, no glare over the video/slides.
 * 2. LUMINOUS LATERAL SIDE CAUSTICS:
 *    - Left Flank Glow: Bright, vibrant electric cyan (#38BDF8) & royal sapphire (#0B4F9E)
 *      radiating outward from the left edge with palpable presence.
 *    - Right Flank Glow: Symmetrical high-visibility radiance on the right edge.
 * 3. 2PX DUAL-BEAM ROTATING LASER RIM: Continuous, crisp 360° light beam outlining
 *    the outer chamfer with diamond cyan sparks and sapphire tails.
 * 4. VELVET HOVER ELEVATION: Gentle 4px lift with smooth ambient bloom expansion.
 */
export function OpticalVideoFrame({
  children,
  locale,
  className,
  isMac = false,
}: OpticalVideoFrameProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      setPrefersReducedMotion(mq.matches)
      const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
  }, [])

  const handleMouseEnter = useCallback(() => setIsHovered(true), [])
  const handleMouseLeave = useCallback(() => setIsHovered(false), [])

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative w-full group/video-stage isolate select-none py-3 px-2 sm:py-5 sm:px-4',
        className
      )}
    >
      {/* ── 1. EXTERNAL LATERAL SIDE GLOWS (BRIGHT, ELEGANT & VIBRANT) ── */}
      {/* LEFT FLANK GLOW (Exterior Left Side Only — Crisp & Luminous) */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                opacity: isHovered ? [0.85, 1.0, 0.85] : [0.55, 0.75, 0.55],
                scaleY: isHovered ? [1.03, 1.1, 1.03] : [0.97, 1.02, 0.97],
              }
        }
        transition={{
          duration: 5.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={cn(
          'absolute -left-5 sm:-left-9 top-1/6 bottom-1/6 w-20 sm:w-28 rounded-full pointer-events-none -z-10 blur-xl sm:blur-2xl transition-all duration-700 will-change-transform',
          'bg-gradient-to-r from-[#38BDF8]/75 via-[#00A3E0]/55 via-[#0B4F9E]/45 to-transparent dark:from-[#38BDF8]/80 dark:via-blue-500/60 dark:via-[#0B4F9E]/50 dark:to-transparent'
        )}
      />

      {/* RIGHT FLANK GLOW (Exterior Right Side Only — Crisp & Luminous) */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                opacity: isHovered ? [0.85, 1.0, 0.85] : [0.55, 0.75, 0.55],
                scaleY: isHovered ? [1.03, 1.1, 1.03] : [0.97, 1.02, 0.97],
              }
        }
        transition={{
          duration: 5.5,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 0.4,
        }}
        className={cn(
          'absolute -right-5 sm:-right-9 top-1/6 bottom-1/6 w-20 sm:w-28 rounded-full pointer-events-none -z-10 blur-xl sm:blur-2xl transition-all duration-700 will-change-transform',
          'bg-gradient-to-l from-[#38BDF8]/75 via-[#00A3E0]/55 via-[#0B4F9E]/45 to-transparent dark:from-[#38BDF8]/80 dark:via-blue-500/60 dark:via-[#0B4F9E]/50 dark:to-transparent'
        )}
      />

      {/* ── 2. MAIN CONTAINER (Smooth 4px Velvet Hover Lift, Stationary) ── */}
      <div
        className={cn(
          'relative w-full rounded-[24px] sm:rounded-[28px] p-[2px] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          // Luxury exterior drop shadow with vibrant peripheral glow
          isHovered
            ? 'shadow-[0_28px_65px_-15px_rgba(0,0,0,0.45),0_0_40px_rgba(56,189,248,0.45)] dark:shadow-[0_32px_75px_-15px_rgba(0,0,0,0.95),0_0_50px_rgba(56,189,248,0.4)] -translate-y-1.5'
            : 'shadow-[0_16px_45px_-12px_rgba(0,0,0,0.25),0_0_26px_rgba(56,189,248,0.28)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.75),0_0_32px_rgba(56,189,248,0.3)] translate-y-0'
        )}
      >
        {/* ── 3. BRIGHT DUAL-BEAM ROTATING ORBIT (Exterior 2px Perimeter Rim Only) ── */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-[inherit] overflow-hidden z-10"
        >
          {/* Primary Laser Rim: Diamond Cyan with White Spark */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{
              duration: isHovered ? 5.5 : 8.5,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute -inset-[150%] m-auto aspect-square will-change-transform"
            style={{
              background:
                'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 260deg, rgba(11,79,158,0.8) 300deg, #00A3E0 330deg, #38BDF8 350deg, #FFFFFF 357deg, #38BDF8 359deg, transparent 360deg)',
            }}
          />

          {/* Symmetrical Opposite Tail (180° offset for balanced orbital beauty) */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{
              duration: isHovered ? 5.5 : 8.5,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute -inset-[150%] m-auto aspect-square will-change-transform"
            style={{
              background:
                'conic-gradient(from 180deg at 50% 50%, transparent 0deg, transparent 265deg, rgba(11,79,158,0.65) 310deg, #00A3E0 340deg, #38BDF8 356deg, #FFFFFF 358deg, transparent 360deg)',
            }}
          />

          {/* Exterior Rim Glow Halo (Vibrant glow radiating outward) */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{
              duration: isHovered ? 5.5 : 8.5,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute -inset-[150%] m-auto aspect-square blur-[6px] opacity-90 will-change-transform"
            style={{
              background:
                'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 270deg, #0B4F9E 315deg, #00A3E0 340deg, #38BDF8 356deg, transparent 360deg)',
            }}
          />
        </div>

        {/* ── 4. OPAQUE INNER CASING (100% Solid & Crisp — Zero Glow Inside) ── */}
        <div
          className={cn(
            'relative rounded-[22px] sm:rounded-[26px] overflow-hidden bg-black p-[2px] z-20',
            // Completely solid opaque black: absolutely zero internal glow or glare
            'bg-black dark:bg-[#06080D]',
            'border border-slate-700/40 dark:border-white/10'
          )}
        >
          {/* ── 5. VIDEO VIEWPORT CONTENT (Direct Child Wrapper — 100% Crisp) ── */}
          <div className="relative w-full rounded-[20px] sm:rounded-[24px] overflow-hidden bg-black isolate">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
