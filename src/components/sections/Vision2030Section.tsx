'use client'

import { cn } from '@/lib/utils'
import { VISION_2030_PROJECTS } from '@/lib/data/impact'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'
import { Sparkles, Building2, CheckCircle2 } from 'lucide-react'

interface Vision2030SectionProps {
  locale: string
}

export function Vision2030Section({ locale }: Vision2030SectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  return (
    <section className="py-10 sm:py-16 bg-[#F8FAFC] dark:bg-[#0A0D14] border-b border-line dark:border-zinc-800 text-neutral-900 dark:text-zinc-100 overflow-hidden relative">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-brand-blue-500/5 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="container-site max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className={cn('mb-10 sm:mb-12 max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
          <div className="inline-flex items-center gap-2 py-1 px-3 rounded-full bg-blue-500/10 border border-blue-500/20 text-[#0061af] dark:text-sky-400 text-xs font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'مستقبل کا روڈ میپ' : 'Strategic Expansion & Future Horizon'}</span>
          </div>
          <h2 className={cn(
            'text-2xl sm:text-4xl font-extrabold text-[#0E1626] dark:text-white tracking-tight',
            isUrdu ? 'font-urdu-heading leading-[1.8]' : 'font-heading'
          )}>
            {isUrdu ? 'ویژن ۲۰۳۰: ۵۰۰ بستروں پر مشتمل ٹرشری ہب' : 'Vision 2030: Comprehensive 500-Bed Tertiary Hub'}
          </h2>
          <p className={cn(
            'text-xs sm:text-sm text-neutral-600 dark:text-zinc-400 mt-2 leading-relaxed',
            isUrdu && 'font-urdu'
          )}>
            {isUrdu
              ? 'الخدمت راضی ہسپتال کا توسیعی منصوبہ جس کے تحت راولپنڈی میں بین الاقوامی معیار کی جدید ترین ٹرشری کیئر سہولیات فراہم کی جائیں گی۔'
              : 'Our strategic development milestones expanding clinical capacity, cutting-edge surgical suites, and specialized tertiary care for North Punjab.'}
          </p>
        </div>

        {/* 3-Column Projects Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {VISION_2030_PROJECTS.map((proj, idx) => (
            <InteractiveTiltCard
              key={idx}
              maxTilt={6}
              glowColor="rgba(11, 79, 158, 0.22)"
              borderGlowColor="rgba(56, 189, 248, 0.6)"
              className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0061af] dark:hover:border-sky-700 transition-all flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-xl"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="py-0.5 px-2.5 rounded-full bg-blue-50 dark:bg-sky-950/80 border border-blue-200 dark:border-sky-800 text-[10px] font-bold text-[#0061af] dark:text-sky-300">
                    {proj.badge}
                  </span>
                  <span className="text-xs font-mono font-bold text-neutral-400">
                    #{idx + 1}
                  </span>
                </div>
                <h3 className={cn(
                  'font-bold text-sm sm:text-base text-[#0E1626] dark:text-white leading-snug group-hover:text-[#0061af] dark:group-hover:text-sky-400 transition-colors',
                  isUrdu && 'font-urdu-heading'
                )}>
                  {isUrdu ? proj.titleUr : proj.titleEn}
                </h3>
                <p className={cn('text-xs text-neutral-600 dark:text-zinc-400 mt-2 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? proj.descUr : proj.descEn}
                </p>
              </div>
            </InteractiveTiltCard>
          ))}
        </div>

      </div>
    </section>
  )
}
