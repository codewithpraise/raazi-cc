'use client'

import React from 'react'
import { motion, type Transition } from 'framer-motion'
import { cn } from '@/lib/utils'

interface BorderBeamProps {
  className?: string
  size?: number
  duration?: number
  delay?: number
  colorFrom?: string
  colorTo?: string
  transition?: Transition
  style?: React.CSSProperties
  reverse?: boolean
  initialOffset?: number
  borderWidth?: number
}

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * BORDER BEAM (Magic UI adapted for Next.js & Framer Motion)
 * ═══════════════════════════════════════════════════════════════════════════
 * Animates a vibrant, high-energy laser beam traveling continuously along
 * the outer border perimeter of a container using CSS offset-path.
 */
export function BorderBeam({
  className,
  size = 200,
  duration = 10,
  delay = 0,
  colorFrom = '#38BDF8',
  colorTo = '#0B4F9E',
  transition,
  style,
  reverse = false,
  initialOffset = 0,
  borderWidth = 1.5,
}: BorderBeamProps) {
  return (
    <div
      aria-hidden="true"
      style={
        {
          '--border-width': `${borderWidth}px`,
        } as React.CSSProperties
      }
      className="pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)] z-20"
    >
      <motion.div
        className={cn(
          'absolute aspect-square',
          'bg-gradient-to-l from-[var(--color-from)] via-[var(--color-to)] to-transparent',
          className
        )}
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round calc(inherit - var(--border-width, 1.5px)))`,
            '--color-from': colorFrom,
            '--color-to': colorTo,
            ...style,
          } as React.CSSProperties
        }
        initial={{ offsetDistance: `${initialOffset}%` }}
        animate={{
          offsetDistance: reverse
            ? [`${100 - initialOffset}%`, `${-initialOffset}%`]
            : [`${initialOffset}%`, `${100 + initialOffset}%`],
        }}
        transition={
          transition ?? {
            repeat: Infinity,
            ease: 'linear',
            duration,
            delay,
          }
        }
      />
    </div>
  )
}
