'use client'

import { useState, useEffect } from 'react'
import { Clock, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getHospitalOperationalStatus, type HospitalOperationalStatus } from '@/lib/business-logic/hospital-status'

interface LiveHospitalStatusProps {
  locale: string
  variant?: 'compact' | 'badge' | 'detailed'
  className?: string
}

export function LiveHospitalStatus({
  locale,
  variant = 'compact',
  className,
}: LiveHospitalStatusProps) {
  const isUrdu = locale === 'ur'
  const [status, setStatus] = useState<HospitalOperationalStatus>(() => getHospitalOperationalStatus())

  useEffect(() => {
    // Update every 60 seconds
    const interval = setInterval(() => {
      setStatus(getHospitalOperationalStatus())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  // Micro ECG trace for live operational status
  const ecgWave = (strokeColorClass: string) => (
    <svg
      className={cn('w-3.5 h-2.5 shrink-0', strokeColorClass)}
      viewBox="0 0 20 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 5h3l1.5-3.5 2.5 7 2-5 1.5 2.5H19" className="animate-ecg-trace" />
    </svg>
  )

  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-1.5 text-xs select-none',
          status.isOpdOpen ? 'text-emerald-300' : 'text-amber-300',
          className
        )}
        title={isUrdu ? status.statusDetailUr : status.statusDetailEn}
      >
        {status.isOpdOpen ? (
          ecgWave('text-emerald-400')
        ) : (
          <Clock className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
        )}
        <span className={cn('font-medium whitespace-nowrap', isUrdu ? 'font-urdu text-[11px]' : 'text-[11px]')}>
          {isUrdu ? status.statusBadgeUr : status.statusBadgeEn}
        </span>
      </div>
    )
  }

  if (variant === 'badge') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border shadow-xs',
          status.isOpdOpen
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
            : 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
          className
        )}
      >
        {status.isOpdOpen ? (
          ecgWave('text-emerald-600 dark:text-emerald-400')
        ) : (
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
        )}
        <span className={cn('font-semibold', isUrdu && 'font-urdu text-[12px]')}>
          {isUrdu ? status.statusBadgeUr : status.statusBadgeEn}
        </span>
        <span className="opacity-30">|</span>
        <span className={cn('opacity-90', isUrdu && 'font-urdu text-[11px]')}>
          {isUrdu ? status.statusDetailUr : status.statusDetailEn}
        </span>
      </div>
    )
  }

  // Detailed hero variant
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl border backdrop-blur-sm',
        status.isOpdOpen
          ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950 dark:bg-emerald-950/30 dark:border-emerald-800/60 dark:text-emerald-200'
          : 'bg-amber-50/70 border-amber-200/80 text-amber-950 dark:bg-amber-950/30 dark:border-amber-800/60 dark:text-amber-200',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <div className={cn(
          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[9px] font-mono font-bold tracking-wider shrink-0',
          status.isOpdOpen
            ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-700 dark:text-emerald-300'
            : 'bg-amber-500/10 border-amber-400/30 text-amber-700 dark:text-amber-300'
        )}>
          {status.isOpdOpen ? (
            ecgWave('text-emerald-600 dark:text-emerald-400')
          ) : (
            <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          )}
          <span>{status.isOpdOpen ? 'OPD LIVE' : 'OFF-PEAK'}</span>
        </div>
        <div>
          <div className={cn('font-semibold text-xs sm:text-sm leading-tight', isUrdu && 'font-urdu text-xs sm:text-sm leading-snug text-right')}>
            {isUrdu ? status.statusBadgeUr : status.statusBadgeEn}
            <span className="mx-1.5 opacity-40 font-normal">·</span>
            <span className="font-normal opacity-90">
              {isUrdu ? status.statusDetailUr : status.statusDetailEn}
            </span>
          </div>
        </div>
      </div>

      <div className={cn(
        'flex items-center gap-2 text-[11px] sm:text-xs font-medium text-red-700 bg-red-100/80 dark:bg-red-950/60 dark:text-red-300 border border-red-200/60 dark:border-red-900/40 px-2.5 py-1 rounded-lg shrink-0',
        isUrdu && 'font-urdu text-[11px]'
      )}>
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isUrdu ? '۲۴/۷ ایمرجنسی و ایمبولینس فعال' : '24/7 Emergency Active'}</span>
      </div>
    </div>
  )
}
