'use client'

import React, { useRef, useState, useCallback, useEffect } from 'react'
import { motion, useSpring, useMotionValue, useTransform } from 'framer-motion'
import { cn } from '@/lib/utils'

interface InteractiveTiltCardProps {
  children: React.ReactNode
  className?: string
  glowColor?: string // e.g. "rgba(11, 79, 158, 0.35)"
  borderGlowColor?: string // e.g. "rgba(56, 189, 248, 0.75)"
  maxTilt?: number // default 8 degrees
  enableTilt?: boolean
  onClick?: () => void
}

/**
 * InteractiveTiltCard
 * Awwwards / FWA-tier 3D perspective tilt card engineered for:
 * 1. Desktop PC mouse cursor tracking with 3D perspective depth
 * 2. Tablet & mobile touch devices (iPad, Android tablet, Surface, iPhone) with real-time finger tracking
 * 3. Browser DevTools responsive emulation mode
 * Features: True 3D perspective matrix (perspective: 1200px), multi-stage specular glare,
 * dynamic border illumination flare, and tactile spring scale lift.
 */
export function InteractiveTiltCard({
  children,
  className,
  glowColor = 'rgba(11, 79, 158, 0.08)',
  borderGlowColor = 'rgba(56, 189, 248, 0.35)',
  maxTilt = 0,
  enableTilt = false,
  onClick,
}: InteractiveTiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isEngaged, setIsEngaged] = useState(false)

  // Motion values for smooth cursor tracking
  const mouseX = useMotionValue(150)
  const mouseY = useMotionValue(150)

  // Spring physics configuration for calm, gentle tactile response
  const springConfig = { damping: 24, stiffness: 200, mass: 0.5 }
  const tiltX = useSpring(0, springConfig)
  const tiltY = useSpring(0, springConfig)
  const scaleSpring = useSpring(1.0, { damping: 25, stiffness: 220 })

  // Opacity of subtle ambient glow
  const glowOpacity = useSpring(0, { damping: 24, stiffness: 240 })

  // Universal coordinate handler (handles mouse, pointer, and touch)
  const updateCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!cardRef.current) return
      const rect = cardRef.current.getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top

      mouseX.set(x)
      mouseY.set(y)

      if (enableTilt) {
        // True 3D angle calculation relative to card center
        const centerX = rect.width / 2
        const centerY = rect.height / 2
        const rotateY = ((x - centerX) / (centerX || 1)) * maxTilt
        const rotateX = -((y - centerY) / (centerY || 1)) * maxTilt

        tiltX.set(rotateX)
        tiltY.set(rotateY)
      }
    },
    [enableTilt, maxTilt, mouseX, mouseY, tiltX, tiltY]
  )

  const activate = useCallback(
    (clientX?: number, clientY?: number) => {
      setIsEngaged(true)
      glowOpacity.set(1)
      scaleSpring.set(1.018)
      if (typeof clientX === 'number' && typeof clientY === 'number') {
        updateCoords(clientX, clientY)
      }
    },
    [glowOpacity, scaleSpring, updateCoords]
  )

  const deactivate = useCallback(() => {
    setIsEngaged(false)
    glowOpacity.set(0)
    tiltX.set(0)
    tiltY.set(0)
    scaleSpring.set(1.0)
  }, [glowOpacity, scaleSpring, tiltX, tiltY])

  // 1. Mouse Event Handlers (Desktop PC)
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      updateCoords(e.clientX, e.clientY)
    },
    [updateCoords]
  )

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (typeof document !== 'undefined' && document.documentElement.classList.contains('touch-device')) {
        return
      }
      activate(e.clientX, e.clientY)
    },
    [activate]
  )

  const handleMouseLeave = useCallback(() => {
    deactivate()
  }, [deactivate])

  // 2. Pointer Event Handlers (Universal modern browser / stylus / touch emulation)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse') {
        activate(e.clientX, e.clientY)
      }
    },
    [activate]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        updateCoords(e.clientX, e.clientY)
      }
    },
    [updateCoords]
  )

  const handlePointerUp = useCallback(() => {
    deactivate()
  }, [deactivate])

  const handlePointerCancel = useCallback(() => {
    deactivate()
  }, [deactivate])

  // 3. Touch Event Handlers (Direct tablet & mobile touch scrubbing)
  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const touch = e.touches[0]
      if (touch) {
        activate(touch.clientX, touch.clientY)
      }
    },
    [activate]
  )

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const touch = e.touches[0]
      if (touch) {
        updateCoords(touch.clientX, touch.clientY)
      }
    },
    [updateCoords]
  )

  const handleTouchEnd = useCallback(() => {
    deactivate()
  }, [deactivate])

  // 4. Global Scrub Listener (coordinates with TouchHoverProvider when finger glides into this card)
  useEffect(() => {
    const handleGlobalScrub = (e: Event) => {
      const customEvent = e as CustomEvent<{ x: number; y: number; active: boolean }>
      if (!cardRef.current) return
      const { x, y, active } = customEvent.detail
      const rect = cardRef.current.getBoundingClientRect()

      if (active && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        activate(x, y)
      } else if (isEngaged && (!active || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)) {
        deactivate()
      }
    }

    window.addEventListener('raazi-touch-scrub', handleGlobalScrub)
    return () => {
      window.removeEventListener('raazi-touch-scrub', handleGlobalScrub)
    }
  }, [activate, deactivate, isEngaged])

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onClick={onClick}
      style={{
        scale: scaleSpring,
        touchAction: 'pan-x pan-y',
      }}
      className={cn(
        'group relative rounded-3xl transition-all duration-300 overflow-hidden',
        isEngaged
          ? 'shadow-[0_16px_36px_rgba(11,79,158,0.08)] dark:shadow-[0_20px_45px_rgba(0,0,0,0.5)] -translate-y-0.5'
          : '',
        className
      )}
    >
      {/* Subtle top specular shimmer on hover without cursor tracking color blob */}
      <motion.div
        aria-hidden="true"
        style={{
          opacity: glowOpacity,
        }}
        className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-b from-sky-400/[0.06] to-transparent dark:from-white/[0.03] z-20 transition-opacity duration-300"
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-sky-400/50 dark:via-sky-400/40 to-transparent transition-opacity duration-300 z-30",
          isEngaged ? "opacity-100" : "opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        )}
      />

      {/* Card Content */}
      <div className="relative z-10 w-full h-full flex flex-col">
        {children}
      </div>
    </motion.div>
  )
}

