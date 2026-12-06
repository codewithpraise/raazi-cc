'use client'

import { Phone, Navigation, AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TriageResult } from '@/lib/business-logic/triage-search'

interface EmergencyTriageCardProps {
  triage: TriageResult
  locale: string
  onDismiss?: () => void
  className?: string
}

export function EmergencyTriageCard({
  triage,
  locale,
  onDismiss,
  className,
}: EmergencyTriageCardProps) {
  if (!triage.isEmergency) return null

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'relative rounded-2xl border-2 border-red-500 bg-red-600 text-white p-4 sm:p-5 shadow-xl',
        'animate-in fade-in slide-in-from-top-2 duration-300',
        className
      )}
    >
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="absolute top-3 end-3 p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          aria-label={isUrdu ? 'بند کریں' : 'Dismiss emergency alert'}
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className={cn('flex items-start gap-3 sm:gap-4', isRTL && 'text-right')}>
        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-6 w-6 text-white animate-pulse" aria-hidden />
        </div>

        <div className="flex-1 min-w-0 pe-6">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white text-red-700 uppercase tracking-wider">
              {isUrdu ? 'فوری طبی الرٹ' : 'Immediate Medical Alert'}
            </span>
            <span className={cn('text-xs text-red-100 font-medium', isUrdu && 'font-urdu text-[11px]')}>
              {isUrdu ? triage.symptomDetectedUr : triage.symptomDetectedEn}
            </span>
          </div>

          <h3 className={cn(
            'text-base sm:text-lg font-bold text-white mt-1 leading-snug',
            isUrdu && 'font-urdu text-urdu-base leading-[2.6]'
          )}>
            {isUrdu
              ? 'یہ علامت ہنگامی طبی معائنے کی متقاضی ہے۔ تاخیر نہ کریں!'
              : 'This symptom requires immediate emergency care. Do not wait!'}
          </h3>

          <p className={cn(
            'text-xs sm:text-sm text-red-100 mt-1 leading-relaxed',
            isUrdu && 'font-urdu text-urdu-sm leading-[2.4]'
          )}>
            {isUrdu ? triage.guidanceUr : triage.guidanceEn}
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={`tel:${triage.dialNumber}`}
              className={cn(
                'btn btn-md bg-white hover:bg-rose-50 text-[#C8102E] font-bold shadow-md hover:shadow-[0_0_24px_rgba(255,255,255,0.7)] rounded-xl transition-all active:scale-95',
                'focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2',
                isUrdu && 'font-urdu text-urdu-sm py-2.5'
              )}
            >
              <Phone className="h-4 w-4 shrink-0 text-[#C8102E]" aria-hidden />
              <span>{isUrdu ? `ابھی کال کریں (${triage.callNumber})` : `Call Emergency: ${triage.callNumber}`}</span>
            </a>

            <a
              href="https://maps.google.com/?q=Alkhidmat+Raazi+Hospital+Emergency+Rawalpindi"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'btn btn-md bg-white/15 hover:bg-[#E01E3C] hover:shadow-[0_0_24px_rgba(224,30,60,0.7)] text-white border border-white/30 font-semibold rounded-xl transition-all active:scale-95',
                isUrdu && 'font-urdu text-urdu-sm py-2.5'
              )}
            >
              <Navigation className="h-4 w-4 shrink-0" aria-hidden />
              <span>{isUrdu ? 'ایمرجنسی کا راستہ دیکھیں' : 'Emergency Directions'}</span>
            </a>
          </div>

          <div className="mt-3 text-[11px] text-red-200 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-white/70 shrink-0" />
            <span>
              {isUrdu
                ? `داخلی راستہ: ${triage.emergencyEntranceUr}`
                : `Entrance: ${triage.emergencyEntranceEn}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
