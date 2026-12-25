'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DonateFloatingButtonProps {
  locale?: string
}

export function DonateFloatingButton({ locale = 'en' }: DonateFloatingButtonProps) {
  const isUrdu = locale === 'ur'
  const donateHref = isUrdu ? '/ur/donate' : '/donate'

  return (
    <div id="raazi-quick-support-container" className="raazi-widget-wrapper">
      <Link
        id="raazi-floating-support"
        href={donateHref}
        className={cn(
          'raazi-direct-support-btn btn-awwwards-crimson floating-donate-btn print:hidden select-none cursor-pointer',
          'flex items-center justify-center gap-2',
          'rounded-full',
          'text-white font-bold',
          'border-2 border-white/50',
          'shadow-[0_4px_24px_rgba(200,16,46,0.6)] hover:shadow-[0_6px_32px_rgba(200,16,46,0.85)]',
          'transition-transform duration-200 hover:scale-105 active:scale-95',
          'h-10 px-3.5 sm:h-auto sm:py-2.5 sm:px-4.5',
          isUrdu && 'font-urdu'
        )}
        style={{
          position: 'fixed',
          ...(isUrdu
            ? { left: 'clamp(0.75rem, 2.5vw, 2rem)', right: 'auto' }
            : { right: 'clamp(0.75rem, 2.5vw, 2rem)', left: 'auto' }),
          bottom: 'var(--raazi-support-bottom, 78px)',
          zIndex: 2147483647,
          display: 'flex',
          visibility: 'visible',
          opacity: 1,
        }}
        aria-label={isUrdu ? 'عطیات دیں (صدقہ و زکوٰۃ)' : 'Donate Now (Zakat & Sadaqah)'}
        title={isUrdu ? 'عطیات دیں (صدقہ و زکوٰۃ)' : 'Donate Now (Zakat & Sadaqah)'}
      >
        <Heart className="w-5 h-5 fill-white/30 text-white shrink-0 animate-pulse" />
        <span className={cn('text-xs font-bold tracking-wide text-white', isUrdu ? 'font-urdu text-sm' : 'uppercase tracking-wider')}>
          {isUrdu ? 'عطیات دیں' : 'Donate'}
        </span>
      </Link>
    </div>
  )
}
