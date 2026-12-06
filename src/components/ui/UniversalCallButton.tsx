'use client'

import { useState } from 'react'
import { Phone, Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

interface UniversalCallButtonProps {
  dialableNumber: string
  displayNumber?: string
  labelEn?: string
  labelUr?: string
  locale?: string
  className?: string
  variant?: 'pill' | 'button' | 'link'
  showIcon?: boolean
}

export function UniversalCallButton({
  dialableNumber,
  displayNumber = '(051) 111-122-333',
  labelEn = 'Call Ambulance / ER',
  labelUr = 'ابھی کال کریں',
  locale = 'en',
  className,
  variant = 'button',
  showIcon = true,
}: UniversalCallButtonProps) {
  const isUrdu = locale === 'ur'
  const [copied, setCopied] = useState(false)

  const handleCall = async (e: React.MouseEvent) => {
    // 1. Copy phone number to clipboard so PC users have the number ready instantly
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(displayNumber || dialableNumber)
        setCopied(true)
        setTimeout(() => setCopied(false), 2800)
      }
    } catch {
      // Fallback
    }

    // 2. Trigger telephone protocol for mobile / VoIP dialers
    try {
      window.location.href = `tel:${dialableNumber.replace(/\s+/g, '')}`
    } catch {
      // Browser prevented navigation
    }
  }

  if (variant === 'link') {
    return (
      <a
        href={`tel:${dialableNumber.replace(/\s+/g, '')}`}
        onClick={handleCall}
        className={cn(
          'inline-flex items-center gap-1 font-mono transition-colors cursor-pointer select-none',
          copied ? 'text-emerald-500 font-bold' : '',
          className
        )}
        title={copied ? (isUrdu ? 'نمبر کاپی ہو گیا!' : 'Number Copied to Clipboard!') : (isUrdu ? 'کال کریں یا کاپی کریں' : 'Click to Call or Copy')}
      >
        {copied ? (
          <Check className="h-3 w-3 text-emerald-500 shrink-0" />
        ) : showIcon ? (
          <Phone className="h-3 w-3 shrink-0" />
        ) : null}
        <span>{copied ? (isUrdu ? 'کاپی ہو گیا' : 'Copied!') : displayNumber}</span>
      </a>
    )
  }

  return (
    <a
      href={`tel:${dialableNumber.replace(/\s+/g, '')}`}
      onClick={handleCall}
      className={cn(
        'group relative overflow-hidden inline-flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer select-none',
        'hover:-translate-y-0.5 active:translate-y-0 active:scale-95',
        copied
          ? 'bg-emerald-600 text-white shadow-[0_0_24px_rgba(16,185,129,0.6)] scale-[1.02]'
          : 'hover:shadow-[0_8px_24px_rgba(0,0,0,0.18)]',
        className
      )}
      title={copied ? (isUrdu ? 'فون نمبر کاپی ہو گیا ہے!' : 'Number Copied to Clipboard!') : (isUrdu ? 'کال کریں یا کاپی کریں' : 'Click to Call or Copy')}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-white shrink-0 scale-105" />
          <span className={cn('font-bold relative z-10 whitespace-nowrap', isUrdu && 'font-urdu text-xs')}>
            <span className="hidden sm:inline">{isUrdu ? 'نمبر کاپی ہو گیا!' : 'Copied! Connecting...'}</span>
            <span className="sm:hidden">{isUrdu ? 'کاپی ہو گیا' : 'Copied!'}</span>
          </span>
        </>
      ) : (
        <>
          {showIcon && (
            <Phone className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:scale-105" />
          )}
          <span className="relative z-10">{isUrdu ? labelUr : labelEn}</span>
        </>
      )}
    </a>
  )
}

