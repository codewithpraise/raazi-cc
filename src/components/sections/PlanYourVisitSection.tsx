'use client'

import Link from 'next/link'
import { ArrowRight, ChevronRight, CheckCircle2, Compass } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PATIENT_GUIDE_STEPS } from '@/lib/data/patient-guide'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface PlanYourVisitSectionProps {
  locale: string
}

const STEP_THEMES = [
  {
    badgeBg: 'bg-sky-50 dark:bg-sky-500/15',
    badgeBorder: 'border-sky-200 dark:border-sky-500/30',
    badgeText: 'text-sky-700 dark:text-sky-300',
    glowColor: 'from-sky-500/20 to-transparent',
    accentText: 'text-sky-600 dark:text-sky-400',
    accentBorder: 'hover:border-sky-400/60 dark:hover:border-sky-500/50',
    accentShadow: 'hover:shadow-[0_16px_36px_rgba(14,165,233,0.12)] dark:hover:shadow-[0_20px_45px_rgba(14,165,233,0.18)]',
    numBg: 'bg-sky-600 dark:bg-sky-500 text-white shadow-sky-600/30',
  },
  {
    badgeBg: 'bg-blue-50 dark:bg-blue-500/15',
    badgeBorder: 'border-blue-200 dark:border-blue-500/30',
    badgeText: 'text-blue-700 dark:text-blue-300',
    glowColor: 'from-blue-500/20 to-transparent',
    accentText: 'text-blue-600 dark:text-blue-400',
    accentBorder: 'hover:border-blue-400/60 dark:hover:border-blue-500/50',
    accentShadow: 'hover:shadow-[0_16px_36px_rgba(59,130,246,0.12)] dark:hover:shadow-[0_20px_45px_rgba(59,130,246,0.18)]',
    numBg: 'bg-blue-600 dark:bg-blue-500 text-white shadow-blue-600/30',
  },
  {
    badgeBg: 'bg-purple-50 dark:bg-purple-500/15',
    badgeBorder: 'border-purple-200 dark:border-purple-500/30',
    badgeText: 'text-purple-700 dark:text-purple-300',
    glowColor: 'from-purple-500/20 to-transparent',
    accentText: 'text-purple-600 dark:text-purple-400',
    accentBorder: 'hover:border-purple-400/60 dark:hover:border-purple-500/50',
    accentShadow: 'hover:shadow-[0_16px_36px_rgba(168,85,247,0.12)] dark:hover:shadow-[0_20px_45px_rgba(168,85,247,0.18)]',
    numBg: 'bg-purple-600 dark:bg-purple-500 text-white shadow-purple-600/30',
  },
  {
    badgeBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    badgeBorder: 'border-emerald-200 dark:border-emerald-500/30',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    glowColor: 'from-emerald-500/20 to-transparent',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBorder: 'hover:border-emerald-400/60 dark:hover:border-emerald-500/50',
    accentShadow: 'hover:shadow-[0_16px_36px_rgba(16,185,129,0.12)] dark:hover:shadow-[0_20px_45px_rgba(16,185,129,0.18)]',
    numBg: 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-emerald-600/30',
  },
  {
    badgeBg: 'bg-amber-50 dark:bg-amber-500/15',
    badgeBorder: 'border-amber-200 dark:border-amber-500/30',
    badgeText: 'text-amber-700 dark:text-amber-300',
    glowColor: 'from-amber-500/20 to-transparent',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBorder: 'hover:border-amber-400/60 dark:hover:border-amber-500/50',
    accentShadow: 'hover:shadow-[0_16px_36px_rgba(245,158,11,0.12)] dark:hover:shadow-[0_20px_45px_rgba(245,158,11,0.18)]',
    numBg: 'bg-amber-600 dark:bg-amber-500 text-white shadow-amber-600/30',
  },
]

export function PlanYourVisitSection({ locale }: PlanYourVisitSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  return (
    <section
      className="py-10 sm:py-16 bg-[#FAFAF7] dark:bg-[#09090B] border-b border-[#E4E8EE] dark:border-zinc-800 transition-colors overflow-hidden"
      aria-label={isUrdu ? 'آمد کی منصوبہ بندی' : 'Plan Your Visit'}
    >
      <div className="container-site">
        {/* Header */}
        <div className={cn('mb-12 sm:mb-16', isRTL && 'text-right')}>
          <span
            className={cn(
              'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase mb-3.5',
              'bg-[#0B4F9E]/10 dark:bg-sky-500/15 text-[#0B4F9E] dark:text-sky-300 border border-[#0B4F9E]/20 dark:border-sky-500/30',
              isUrdu && 'font-urdu tracking-normal text-xs'
            )}
          >
            <Compass className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
            {isUrdu ? 'مریض و زائرین رہنمائی' : 'Step-by-Step Patient Guide'}
          </span>
          <h2
            className={cn(
              'text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white tracking-tight',
              isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl lg:text-4xl leading-[1.7]' : 'font-heading'
            )}
          >
            {isUrdu ? 'ہسپتال آمد کی تیاری' : 'Preparing for Your Hospital Visit'}
          </h2>
          <p
            className={cn(
              'text-base text-slate-600 dark:text-zinc-400 mt-3.5 leading-relaxed max-w-2xl',
              isUrdu && 'font-urdu text-sm leading-relaxed'
            )}
          >
            {isUrdu
              ? 'پہلی بار آنے والے مریضوں کے لیے روانگی سے واپسی تک کا واضح، قابل اعتماد طریقہ کار۔'
              : 'Clear, practical instructions from leaving home to consulting your doctor, diagnostic tests, and collecting pharmacy prescriptions.'}
          </p>
        </div>

        {/* Step Timeline Grid */}
        <div className="relative">
          {/* Connector Line (Desktop) */}
          <div
            className={cn(
              'hidden lg:block absolute top-[2.75rem] h-[2px] z-0 pointer-events-none opacity-80',
              isRTL ? 'right-[4rem] left-[4rem]' : 'left-[4rem] right-[4rem]'
            )}
            style={{
              background:
                'linear-gradient(90deg, rgba(14,165,233,0.3) 0%, rgba(59,130,246,0.4) 25%, rgba(168,85,247,0.4) 50%, rgba(16,185,129,0.4) 75%, rgba(245,158,11,0.3) 100%)',
            }}
            aria-hidden
          />

          <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 relative z-10', isRTL && 'direction-rtl')}>
            {PATIENT_GUIDE_STEPS.map((step, idx) => {
              const theme = STEP_THEMES[idx] ?? STEP_THEMES[0]!
              return (
                <InteractiveTiltCard
                  key={step.stepNumber}
                  maxTilt={6}
                  glowColor={idx === 0 ? "rgba(14, 165, 233, 0.2)" : idx === 1 ? "rgba(59, 130, 246, 0.2)" : idx === 2 ? "rgba(168, 85, 247, 0.2)" : idx === 3 ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)"}
                  borderGlowColor={idx === 0 ? "rgba(56, 189, 248, 0.6)" : idx === 1 ? "rgba(96, 165, 250, 0.6)" : idx === 2 ? "rgba(192, 132, 252, 0.6)" : idx === 3 ? "rgba(52, 211, 153, 0.6)" : "rgba(251, 191, 36, 0.6)"}
                  className={cn(
                    'group relative overflow-hidden flex flex-col rounded-3xl p-5 sm:p-6 transition-all duration-300',
                    'bg-white dark:bg-[#121215] border border-slate-200/90 dark:border-zinc-800',
                    'hover:-translate-y-2 hover:shadow-xl dark:hover:shadow-[0_20px_45px_rgba(0,0,0,0.7)]',
                    theme.accentBorder,
                    theme.accentShadow,
                    isRTL && 'text-right'
                  )}
                >
                  {/* Ambient top highlight bar */}
                  <div
                    className={cn(
                      'absolute top-0 inset-x-5 h-[2px] rounded-t-full bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-300',
                      theme.glowColor
                    )}
                  />

                  {/* Step header: Number badge and index indicator */}
                  <div className={cn('flex items-center justify-between mb-5 relative z-10', isRTL && 'flex-row-reverse')}>
                    <div
                      className={cn(
                        'h-11 w-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-md transition-all duration-200 group-hover:scale-105',
                        theme.numBg
                      )}
                    >
                      {step.stepNumber}
                    </div>
                    <span
                      className={cn(
                        'text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg border',
                        'bg-slate-50 dark:bg-zinc-800/90 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-700/80'
                      )}
                    >
                      {idx + 1}/{PATIENT_GUIDE_STEPS.length}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    className={cn(
                      'font-bold text-sm text-slate-900 dark:text-white leading-snug mb-1.5 group-hover:text-[#0B4F9E] dark:group-hover:text-sky-300 transition-colors relative z-10',
                      isUrdu && 'font-urdu text-sm leading-relaxed'
                    )}
                  >
                    {isUrdu ? step.titleUr : step.titleEn}
                  </h3>

                  {/* Subtitle */}
                  <p
                    className={cn(
                      'font-semibold text-xs mb-3.5 leading-snug relative z-10',
                      theme.accentText,
                      isUrdu && 'font-urdu text-xs'
                    )}
                  >
                    {isUrdu ? step.subtitleUr : step.subtitleEn}
                  </p>

                  {/* Bullet points */}
                  <ul className="flex-1 space-y-2.5 relative z-10">
                    {(isUrdu ? step.pointsUr : step.pointsEn).slice(0, 2).map((pt, pIdx) => (
                      <li
                        key={pIdx}
                        className={cn(
                          'flex items-start gap-2 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed',
                          isRTL && 'flex-row-reverse text-right'
                        )}
                      >
                        <CheckCircle2
                          className={cn('h-3.5 w-3.5 mt-0.5 shrink-0 transition-transform group-hover:scale-105', theme.accentText)}
                        />
                        <span className={cn(isUrdu && 'font-urdu text-xs leading-normal')}>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Card footer link */}
                  <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-zinc-800/90 relative z-10">
                    <Link
                      href={lh('/patient-guide')}
                      className={cn(
                        'text-xs font-bold inline-flex items-center gap-1.5 transition-all duration-200 group-hover:gap-2.5',
                        theme.accentText,
                        isRTL && 'flex-row-reverse'
                      )}
                    >
                      <span className={isUrdu ? 'font-urdu text-xs' : ''}>
                        {isUrdu ? 'مکمل تفصیل دیکھیں' : 'View Full Step'}
                      </span>
                      <ChevronRight
                        className={cn(
                          'h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1',
                          isRTL && 'rotate-180 group-hover:-translate-x-1'
                        )}
                      />
                    </Link>
                  </div>
                </InteractiveTiltCard>
              )
            })}
          </div>
        </div>

        {/* CTA Banner — Ultra-Premium Obsidian & Sapphire Container */}
        <div
          className={cn(
            'mt-14 relative overflow-hidden rounded-3xl p-8 sm:p-10 lg:p-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6',
            'bg-gradient-to-br from-[#052E5C] via-[#0B4F9E] to-[#083D7A] dark:from-[#08172E] dark:via-[#0D2447] dark:to-[#071324]',
            'border border-blue-400/25 dark:border-sky-500/30',
            'shadow-[0_20px_50px_rgba(5,46,92,0.22)] dark:shadow-[0_25px_60px_rgba(0,0,0,0.85)]',
            isRTL && 'sm:flex-row-reverse text-right'
          )}
        >
          {/* Subtle Ambient Radial Highlight */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-30"
            style={{
              backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(56,189,248,0.4) 0%, transparent 60%)',
            }}
            aria-hidden
          />
          <div
            className="absolute top-0 right-0 w-64 h-64 rounded-full border border-white/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"
            aria-hidden
          />

          <div className="relative z-10 max-w-xl">
            <h4
              className={cn(
                'font-bold text-xl sm:text-2xl text-white leading-tight',
                isUrdu && 'font-urdu text-xl sm:text-2xl leading-snug'
              )}
            >
              {isUrdu ? 'کیا آپ کے پاس آمد سے متعلق کوئی سوال ہے؟' : 'Have questions before visiting Raazi Hospital?'}
            </h4>
            <p
              className={cn(
                'text-sm sm:text-base text-blue-100/90 dark:text-zinc-300 mt-2.5 leading-relaxed',
                isUrdu && 'font-urdu text-sm leading-relaxed'
              )}
            >
              {isUrdu
                ? 'ہمارے تفصیلی مریض رہنما میں ادویات، فاسٹنگ لیب ٹیسٹس، وہیل چیئر سہولت، پارکنگ اور زکوٰۃ ویلفیئر فنڈ کی مکمل تفصیل موجود ہے۔'
                : 'Our complete patient guide covers outpatient registration, fasting instructions for blood tests, wheelchair access, building maps, and welfare assistance.'}
            </p>
          </div>

          <Link
            href={lh('/patient-guide')}
            className={cn(
              'group relative z-10 shrink-0 inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 sm:py-4',
              'bg-white dark:bg-sky-500 text-[#052E5C] dark:text-neutral-950 font-bold text-sm sm:text-base rounded-2xl',
              'hover:bg-blue-50 dark:hover:bg-sky-400 transition-all duration-200',
              'shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
              isUrdu && 'font-urdu text-sm sm:text-base flex-row-reverse'
            )}
          >
            <span className="relative z-10">{isUrdu ? 'مکمل مریض رہنما ملاحظہ کریں' : 'View Complete Patient Guide'}</span>
            <ArrowRight
              className={cn(
                'h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 relative z-10',
                isRTL && 'rotate-180 group-hover:-translate-x-1'
              )}
            />
          </Link>
        </div>
      </div>
    </section>
  )
}
