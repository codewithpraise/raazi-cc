'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import { Activity, Clock, ShieldAlert } from 'lucide-react'

export interface ClinicalTelemetryBadgeProps {
  status?: 'live' | 'standby' | 'emergency'
  label?: string
  code?: string
  variant?: 'pill' | 'capsule' | 'inline'
  className?: string
  isUrdu?: boolean
}

export function ClinicalTelemetryBadge({
  status = 'live',
  label,
  code = 'LIVE',
  variant = 'capsule',
  className,
  isUrdu = false,
}: ClinicalTelemetryBadgeProps) {
  const isLive = status === 'live'
  const isEmergency = status === 'emergency'

  // Micro ECG Waveform vector
  const ecgWave = (
    <svg
      className={cn(
        'w-3.5 h-2.5 shrink-0 transition-opacity',
        isLive && 'text-emerald-400 dark:text-emerald-400',
        isEmergency && 'text-rose-400 dark:text-rose-400',
        !isLive && !isEmergency && 'text-amber-400 dark:text-amber-400'
      )}
      viewBox="0 0 20 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M1 5h3l1.5-3.5 2.5 7 2-5 1.5 2.5H19"
        className={isLive ? 'animate-ecg-trace' : undefined}
      />
    </svg>
  )

  if (variant === 'inline') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider select-none',
          isLive && 'text-emerald-300 dark:text-emerald-400',
          isEmergency && 'text-rose-300 dark:text-rose-400',
          !isLive && !isEmergency && 'text-amber-300 dark:text-amber-400',
          className
        )}
      >
        {isLive ? ecgWave : <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />}
        {label && <span className={cn('font-semibold', isUrdu && 'font-urdu')}>{label}</span>}
      </span>
    )
  }

  if (variant === 'pill') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-mono tracking-wider backdrop-blur-md select-none',
          isLive && 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300 dark:text-emerald-400',
          isEmergency && 'bg-rose-500/10 border-rose-400/30 text-rose-300 dark:text-rose-400',
          !isLive && !isEmergency && 'bg-amber-500/10 border-amber-400/30 text-amber-300 dark:text-amber-400',
          className
        )}
      >
        {isLive ? ecgWave : <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />}
        {code && <span className="font-bold text-[9px] tracking-widest">{code}</span>}
        {label && (
          <>
            <span className="opacity-30">|</span>
            <span className={cn('font-medium', isUrdu && 'font-urdu')}>{label}</span>
          </>
        )}
      </div>
    )
  }

  // Default: 'capsule' — sleek clinical Swiss instrumentation micro-capsule
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-mono select-none backdrop-blur-sm',
        isLive && 'bg-white/10 dark:bg-zinc-800/90 border-white/15 dark:border-zinc-700/80 text-white',
        isEmergency && 'bg-rose-950/40 border-rose-500/30 text-rose-200',
        !isLive && !isEmergency && 'bg-amber-950/40 border-amber-500/30 text-amber-200',
        className
      )}
    >
      <div className="flex items-center gap-1 shrink-0">
        {isLive ? ecgWave : <Clock className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />}
        <span
          className={cn(
            'text-[9px] font-bold tracking-widest',
            isLive && 'text-emerald-300 dark:text-emerald-400',
            isEmergency && 'text-rose-300',
            !isLive && !isEmergency && 'text-amber-300'
          )}
        >
          {code}
        </span>
      </div>
      {label && (
        <>
          <span className="opacity-25 font-light">/</span>
          <span className={cn('text-slate-200 dark:text-zinc-300 font-medium text-[10px]', isUrdu && 'font-urdu')}>
            {label}
          </span>
        </>
      )}
    </div>
  )
}
