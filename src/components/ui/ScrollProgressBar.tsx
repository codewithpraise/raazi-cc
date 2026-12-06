'use client'

import { motion, useScroll, useSpring } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function ScrollProgressBar() {
  const pathname = usePathname()
  const isUrdu = pathname.startsWith('/ur')

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  })

  return (
    /* ── Top Fixed Luminous Scroll Reading Beam ────────────────── */
    <div className="fixed top-0 inset-x-0 h-[3.5px] z-[999] pointer-events-none select-none print:hidden">
      {/* Subtle ambient track so progress path is visible even at 0% scroll */}
      <div className="absolute inset-0 bg-slate-300/30 dark:bg-zinc-800/40 backdrop-blur-xs" />

      {/* Active origin indicator beacon visible even at the very top */}
      <div
        className={cn(
          'absolute top-0 w-3 h-full bg-[#0B4F9E] dark:bg-sky-400 opacity-80 shadow-[0_0_8px_#0B4F9E]',
          isUrdu ? 'right-0 rounded-l-full' : 'left-0 rounded-r-full'
        )}
      />

      {/* Dynamic progress fill */}
      <motion.div
        style={{ scaleX }}
        className={cn(
          'h-full relative z-10',
          isUrdu ? 'origin-right bg-gradient-to-l' : 'origin-left bg-gradient-to-r',
          'from-[#0B4F9E] via-[#0091FF] to-[#C8102E]',
          'shadow-[0_0_14px_rgba(0,145,255,0.95),0_0_8px_rgba(200,16,46,0.8)]'
        )}
      />
    </div>
  )
}
