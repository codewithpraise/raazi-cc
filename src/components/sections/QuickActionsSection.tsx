'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import {
  Stethoscope, Microscope, Scan, Baby, Eye, Brain, Bone,
  HeartPulse, Scissors, Ear, Smile, Activity, Zap, ArrowRight,
} from 'lucide-react'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface QuickActionsSectionProps {
  locale: string
}

interface DeptCard {
  href: string
  icon: React.ReactNode
  nameEn: string
  nameUr: string
  descEn: string
  descUr: string
  color: string
  bgColor: string
  glowColor: string
  borderGlowColor: string
}

const DEPARTMENTS: DeptCard[] = [
  {
    href: '/departments/cardiology',
    icon: <HeartPulse className="h-6 w-6" aria-hidden />,
    nameEn: 'Cardiology',        nameUr: 'امراض قلب',
    descEn: 'Heart & circulation', descUr: 'دل اور گردش خون',
    color: 'text-rose-600 dark:text-rose-400', bgColor: 'bg-rose-50/60 dark:bg-rose-950/20',
    glowColor: 'rgba(225, 29, 72, 0.22)',
    borderGlowColor: 'rgba(244, 63, 94, 0.7)',
  },
  {
    href: '/departments/neurology',
    icon: <Brain className="h-6 w-6" aria-hidden />,
    nameEn: 'Neurology',          nameUr: 'اعصابی امراض',
    descEn: 'Brain & nervous system', descUr: 'دماغ اور اعصاب',
    color: 'text-purple-600 dark:text-purple-400', bgColor: 'bg-purple-50/60 dark:bg-purple-950/20',
    glowColor: 'rgba(147, 51, 234, 0.22)',
    borderGlowColor: 'rgba(168, 85, 247, 0.7)',
  },
  {
    href: '/departments/pediatrics',
    icon: <Baby className="h-6 w-6" aria-hidden />,
    nameEn: 'Pediatrics',         nameUr: 'بچوں کی طب',
    descEn: "Children's health",  descUr: 'بچوں کی صحت',
    color: 'text-sky-600 dark:text-sky-400', bgColor: 'bg-sky-50/60 dark:bg-sky-950/20',
    glowColor: 'rgba(2, 132, 199, 0.22)',
    borderGlowColor: 'rgba(56, 189, 248, 0.7)',
  },
  {
    href: '/departments/orthopedics',
    icon: <Bone className="h-6 w-6" aria-hidden />,
    nameEn: 'Orthopedics',        nameUr: 'ہڈیوں کے امراض',
    descEn: 'Bones & joints',     descUr: 'ہڈیاں اور جوڑ',
    color: 'text-amber-600 dark:text-amber-400', bgColor: 'bg-amber-50/60 dark:bg-amber-950/20',
    glowColor: 'rgba(217, 119, 6, 0.22)',
    borderGlowColor: 'rgba(251, 191, 36, 0.7)',
  },
  {
    href: '/departments/ophthalmology',
    icon: <Eye className="h-6 w-6" aria-hidden />,
    nameEn: 'Ophthalmology',      nameUr: 'امراض چشم',
    descEn: 'Eye care',           descUr: 'آنکھوں کی دیکھ بھال',
    color: 'text-teal-600 dark:text-teal-400', bgColor: 'bg-teal-50/60 dark:bg-teal-950/20',
    glowColor: 'rgba(13, 148, 136, 0.22)',
    borderGlowColor: 'rgba(45, 212, 191, 0.7)',
  },
  {
    href: '/departments/dermatology',
    icon: <Activity className="h-6 w-6" aria-hidden />,
    nameEn: 'Dermatology',        nameUr: 'امراض جلد',
    descEn: 'Skin conditions',    descUr: 'جلد کی بیماریاں',
    color: 'text-orange-600 dark:text-orange-400', bgColor: 'bg-orange-50/60 dark:bg-orange-950/20',
    glowColor: 'rgba(234, 88, 12, 0.22)',
    borderGlowColor: 'rgba(251, 146, 60, 0.7)',
  },
  {
    href: '/departments/diagnostic-centre',
    icon: <Microscope className="h-6 w-6" aria-hidden />,
    nameEn: 'Diagnostics',        nameUr: 'تشخیص',
    descEn: 'Lab & pathology',    descUr: 'لیب اور پیتھالوجی',
    color: 'text-green-600 dark:text-green-400', bgColor: 'bg-green-50/60 dark:bg-green-950/20',
    glowColor: 'rgba(22, 163, 74, 0.22)',
    borderGlowColor: 'rgba(74, 222, 128, 0.7)',
  },
  {
    href: '/departments/radiology',
    icon: <Scan className="h-6 w-6" aria-hidden />,
    nameEn: 'Radiology',          nameUr: 'ریڈیالوجی',
    descEn: 'Imaging & X-Ray',   descUr: 'امیجنگ اور ایکس ریے',
    color: 'text-indigo-600 dark:text-indigo-400', bgColor: 'bg-indigo-50/60 dark:bg-indigo-950/20',
    glowColor: 'rgba(79, 70, 229, 0.22)',
    borderGlowColor: 'rgba(129, 140, 248, 0.7)',
  },
  {
    href: '/departments/psychiatry',
    icon: <Zap className="h-6 w-6" aria-hidden />,
    nameEn: 'Psychiatry',         nameUr: 'نفسیاتی امراض',
    descEn: 'Mental health',      descUr: 'ذہنی صحت',
    color: 'text-violet-600 dark:text-violet-400', bgColor: 'bg-violet-50/60 dark:bg-violet-950/20',
    glowColor: 'rgba(124, 58, 237, 0.22)',
    borderGlowColor: 'rgba(167, 139, 250, 0.7)',
  },
  {
    href: '/departments/surgery',
    icon: <Scissors className="h-6 w-6" aria-hidden />,
    nameEn: 'General Surgery',    nameUr: 'عام جراحی',
    descEn: 'Surgical procedures', descUr: 'جراحی طریقہ کار',
    color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-50/60 dark:bg-red-950/20',
    glowColor: 'rgba(220, 38, 38, 0.22)',
    borderGlowColor: 'rgba(248, 113, 113, 0.7)',
  },
  {
    href: '/departments/ent',
    icon: <Ear className="h-6 w-6" aria-hidden />,
    nameEn: 'ENT',                nameUr: 'کان ناک گلا',
    descEn: 'Ear, Nose & Throat', descUr: 'کان، ناک اور گلے کے امراض',
    color: 'text-cyan-600 dark:text-cyan-400', bgColor: 'bg-cyan-50/60 dark:bg-cyan-950/20',
    glowColor: 'rgba(8, 145, 178, 0.22)',
    borderGlowColor: 'rgba(34, 211, 238, 0.7)',
  },
  {
    href: '/departments/dental',
    icon: <Smile className="h-6 w-6" aria-hidden />,
    nameEn: 'Dental',             nameUr: 'دندان',
    descEn: 'Dental care',        descUr: 'دانتوں کی دیکھ بھال',
    color: 'text-lime-600 dark:text-lime-400', bgColor: 'bg-lime-50/60 dark:bg-lime-950/20',
    glowColor: 'rgba(101, 163, 13, 0.22)',
    borderGlowColor: 'rgba(163, 230, 53, 0.7)',
  },
]

export function QuickActionsSection({ locale }: QuickActionsSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu

  return (
    <section
      className="py-10 sm:py-16 bg-white dark:bg-[#0B0C10] border-b border-[#E4E8EE] dark:border-zinc-800 transition-colors"
      aria-labelledby="departments-quick-heading"
    >
      <div className="container-site">
        {/* Section header */}
        <div className="mb-10 sm:mb-12 flex items-end justify-between gap-4">
          <div className={isRTL ? 'text-right' : ''}>
            <span className={cn('text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B4F9E] dark:text-sky-400 block mb-2', isUrdu && 'font-urdu tracking-normal text-[10px]')}>
              {isUrdu ? 'ہمارے شعبے' : 'Our Departments'}
            </span>
            <h2
              id="departments-quick-heading"
              className={cn(
                'text-2xl sm:text-3xl font-bold text-[#0E1626] dark:text-white tracking-tight',
                isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
              )}
            >
              {isUrdu ? 'وہ خدمت تلاش کریں جو آپ کو چاہیے' : 'Find the care you need'}
            </h2>
          </div>
          <Link
            href={locale === 'ur' ? '/ur/departments' : '/departments'}
            className={cn(
              'group hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E4E8EE] dark:border-zinc-800 hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/50 text-xs font-bold text-[#052E5C] dark:text-sky-300 hover:bg-[#F0F4F8] dark:hover:bg-zinc-800/80 transition-all duration-300 shrink-0 hover:shadow-[0_4px_16px_rgba(11,79,158,0.15)] hover:-translate-y-0.5 active:translate-y-0',
              isUrdu && 'font-urdu text-xs'
            )}
          >
            <span>{isUrdu ? 'تمام شعبے' : 'All Departments'}</span>
            <ArrowRight className={cn('h-3.5 w-3.5 text-[#0B4F9E] dark:text-sky-400 group-hover:translate-x-1 transition-transform', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
          </Link>
        </div>

        {/* Department grid with InteractiveTiltCard and rich neon cursor tracking */}
        <div
          className={cn(
            'grid gap-3 sm:gap-4',
            'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
          )}
          role="list"
        >
          {DEPARTMENTS.map((dept) => (
            <Link
              key={dept.href}
              href={locale === 'ur' ? `/ur${dept.href}` : dept.href}
              role="listitem"
              className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] rounded-2xl"
            >
              <InteractiveTiltCard
                maxTilt={8}
                glowColor={dept.glowColor}
                borderGlowColor={dept.borderGlowColor}
                className={cn(
                  'h-full flex flex-col items-center gap-3 rounded-2xl p-4 sm:p-5',
                  'border border-[#E4E8EE] dark:border-zinc-800/80 bg-white dark:bg-[#121216]',
                  'hover:border-transparent transition-all duration-300',
                  'hover:shadow-[0_12px_28px_rgba(5,46,92,0.12)] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.5)]',
                  dept.bgColor
                )}
              >
                {/* Icon with subtle halo */}
                <div className="relative">
                  <div
                    className={cn(
                      'absolute inset-0 rounded-xl blur-md opacity-0 group-hover:opacity-70 transition-opacity duration-300 pointer-events-none',
                      dept.bgColor
                    )}
                  />
                  <div className={cn(
                    'h-12 w-12 rounded-xl flex items-center justify-center relative z-10',
                    'bg-white dark:bg-zinc-800 shadow-sm border border-slate-100 dark:border-zinc-700',
                    'group-hover:scale-105 transition-transform duration-200 ease-out',
                    'group-hover:shadow-md',
                    dept.color
                  )}>
                    {dept.icon}
                  </div>
                </div>

                {/* Name & Description with color lift */}
                <div className="text-center w-full px-1 relative z-10">
                  <div className={cn(
                    'font-bold text-[#0E1626] dark:text-zinc-100 transition-colors duration-200 group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400',
                    isUrdu ? 'font-urdu text-sm leading-snug' : 'text-sm leading-tight'
                  )}>
                    {isUrdu ? dept.nameUr : dept.nameEn}
                  </div>
                  <div className={cn(
                    'mt-0.5 text-neutral-500 dark:text-zinc-400 group-hover:text-neutral-700 dark:group-hover:text-zinc-300 transition-colors',
                    isUrdu ? 'font-urdu text-[11px] leading-normal' : 'text-xs leading-tight'
                  )}>
                    {isUrdu ? dept.descUr : dept.descEn}
                  </div>
                </div>
              </InteractiveTiltCard>
            </Link>
          ))}
        </div>

      </div>
    </section>
  )
}

