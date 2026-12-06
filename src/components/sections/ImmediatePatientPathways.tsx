'use client'

import Link from 'next/link'
import {
  ShieldAlert, Stethoscope, Microscope, HeartHandshake,
  ArrowRight, Phone, Clock, MapPin, CheckCircle2, Sparkles, Activity,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface ImmediatePatientPathwaysProps {
  locale: string
}

export function ImmediatePatientPathways({ locale }: ImmediatePatientPathwaysProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const pathways = [
    {
      id: 'services',
      icon: <Activity className="h-7 w-7" />,
      iconColor: '#0B4F9E',
      iconBg: 'bg-blue-50 dark:bg-sky-950/40',
      borderColor: 'border-[#E4E8EE] dark:border-zinc-800',
      hoverBorder: 'hover:border-[#0B4F9E]/50 dark:hover:border-sky-400/50',
      glowColor: 'rgba(11, 79, 158, 0.22)',
      borderGlowColor: 'rgba(14, 165, 233, 0.75)',
      accentBar: '#0B4F9E',
      badgeEn: 'Clinical Specialties',
      badgeUr: 'طبی شعبہ جات',
      badgeBg: 'bg-blue-50 text-[#0B4F9E] border-blue-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
      titleEn: 'Our Services',
      titleUr: 'ہماری طبی خدمات',
      descEn: 'Comprehensive medical care under one roof — 24/7 emergency, advanced diagnostics, general & laparoscopic surgery, and in-patient wards.',
      descUr: 'ایک ہی چھت تلے تمام طبی سہولیات — ۲۴/۷ ایمرجنسی، جدید تشخیصی لیب، جدید سرجری اور وارڈز۔',
      href: '/services',
      ctaEn: 'Explore Services',
      ctaUr: 'تمام خدمات دیکھیں',
      infoEn: 'Campus Blocks · Comprehensive Care',
      infoUr: 'کیمپس بلاکس · مکمل طبی دیکھ بھال',
    },
    {
      id: 'consultants',
      icon: <Stethoscope className="h-7 w-7" />,
      iconColor: '#052E5C',
      iconBg: 'bg-sky-50 dark:bg-sky-950/40',
      borderColor: 'border-[#E4E8EE] dark:border-zinc-800',
      hoverBorder: 'hover:border-[#052E5C]/50 dark:hover:border-sky-500/50',
      glowColor: 'rgba(5, 46, 92, 0.22)',
      borderGlowColor: 'rgba(59, 130, 246, 0.7)',
      accentBar: '#052E5C',
      badgeEn: 'Specialists',
      badgeUr: 'ماہر کنسلٹنٹس',
      badgeBg: 'bg-sky-50 text-[#052E5C] border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
      titleEn: 'Our Consultants',
      titleUr: 'ہمارے ماہر معالجین',
      descEn: 'Specialist Doctors — Verified senior professors, FCPS/MRCP consultants in Medicine, Paediatrics, Gynae, Ortho, and specialized clinical disciplines.',
      descUr: 'امراض قلب، بچوں، خواتین، ہڈی و جوڑ اور جنرل میڈیسن کے مستند پروفیسر اور کنسلٹنٹ ڈاکٹرز۔',
      href: '/doctors',
      ctaEn: 'View Consultants',
      ctaUr: 'کنسلٹنٹس دیکھیں',
      infoEn: 'OPD Clinics · Mon–Sat 8:00 AM – 10:00 PM',
      infoUr: 'او پی ڈی کلینکس · پیر تا ہفتہ صبح ۸ تا رات ۱۰ بجے',
    },
    {
      id: 'timings',
      icon: <Clock className="h-7 w-7" />,
      iconColor: '#0D9488',
      iconBg: 'bg-teal-50 dark:bg-teal-950/40',
      borderColor: 'border-[#E4E8EE] dark:border-zinc-800',
      hoverBorder: 'hover:border-teal-500/50 dark:hover:border-teal-400/50',
      glowColor: 'rgba(13, 148, 136, 0.22)',
      borderGlowColor: 'rgba(20, 184, 166, 0.75)',
      accentBar: '#0D9488',
      badgeEn: 'OPD & Clinic Hours',
      badgeUr: 'او پی ڈی شیڈول',
      badgeBg: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
      titleEn: 'Doctor Timings',
      titleUr: 'ڈاکٹرز کے اوقات کار',
      descEn: 'Check OPD & Consultant Schedules — View weekly shift timings, morning & evening clinic slots, and designated block locations.',
      descUr: 'او پی ڈی اور کنسلٹنٹ کلینکس کے ہفتہ وار اوقات، مارننگ و ایوننگ شفٹ اور بلاک کی تفصیلات۔',
      href: '/doctor-timings',
      ctaEn: 'View Timings',
      ctaUr: 'اوقات کار دیکھیں',
      infoEn: 'Mon–Sat 8:00 AM – 10:00 PM + Sunday Clinic',
      infoUr: 'پیر تا ہفتہ صبح ۸ تا رات ۱۰ + اتوار کلینک',
      external: false,
    },
    {
      id: 'portal',
      icon: <HeartHandshake className="h-7 w-7" />,
      iconColor: '#C8102E',
      iconBg: 'bg-red-50 dark:bg-red-950/40',
      borderColor: 'border-red-200/80 dark:border-red-900/40',
      hoverBorder: 'hover:border-[#C8102E]/60',
      glowColor: 'rgba(200, 16, 46, 0.22)',
      borderGlowColor: 'rgba(239, 68, 68, 0.75)',
      accentBar: '#C8102E',
      badgeEn: 'Official Portal',
      badgeUr: 'آفیشل پورٹل',
      badgeBg: 'bg-red-50 text-[#C8102E] border-red-200 dark:bg-red-950/60 dark:border-red-800',
      titleEn: 'Patient Portal',
      titleUr: 'مریض پورٹل',
      descEn: 'Access Online Lab Reports & Diagnostic Results — Direct access to certified pathology and imaging reports on the official hospital portal.',
      descUr: 'آن لائن تصدیق شدہ لیب رپورٹس اور تشخیصی نتائج حاصل کرنے کے لیے ہسپتال کا آفیشل پورٹل دیکھیں۔',
      href: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx',
      ctaEn: 'Online Lab Report ↗',
      ctaUr: 'آن لائن لیب رپورٹ ↗',
      infoEn: 'Official Lab Results Portal',
      infoUr: 'آفیشل لیب رپورٹس پورٹل',
      external: true,
    },
  ]

  return (
    <section
      className="pt-8 sm:pt-12 pb-14 sm:pb-20 bg-white dark:bg-[#0B0C10] border-b border-[#E4E8EE] dark:border-zinc-800 transition-colors"
      aria-label={isUrdu ? 'بنیادی طبی خدمات' : 'Core Hospital Services'}
    >
      <div className="container-site">
        {/* Section Header */}
        <div className={cn('mb-10 sm:mb-12 max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
          <span className={cn('inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B4F9E] dark:text-sky-400 mb-3', isUrdu && 'font-urdu tracking-normal')}>
            <span className="h-px w-5 bg-[#0B4F9E] dark:bg-sky-400 inline-block" />
            {isUrdu ? 'طبی نگہداشت کے بنیادی شعبے' : 'Core Hospital Services'}
          </span>
          <h2
            className={cn(
              'text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#0E1626] dark:text-white tracking-tight leading-tight',
              isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
            )}
          >
            {isUrdu ? 'مریضوں کے لیے چار بنیادی طبی شعبے' : 'Essential Care for Every Patient'}
          </h2>
          <p className={cn('text-[0.9375rem] text-neutral-500 dark:text-zinc-400 mt-3 leading-relaxed', isUrdu && 'font-urdu text-sm leading-relaxed')}>
            {isUrdu
              ? 'چاہے ہنگامی امداد درکار ہو، ماہر ڈاکٹر سے مشورہ، ٹیسٹ کروانا ہو یا مالی معاونت — راضی ہسپتال ہر قدم پر آپ کے ساتھ ہے۔'
              : 'Clear, direct access to the care you need: 24/7 emergency, specialist clinics, diagnostics, or patient welfare.'}
          </p>
        </div>

        {/* 4 Cards Grid with InteractiveTiltCard & Specular Sheen */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {pathways.map((card, i) => {
            const cardInner = (
              <InteractiveTiltCard
                maxTilt={6}
                glowColor={card.glowColor}
                borderGlowColor={card.borderGlowColor}
                className={cn(
                  'h-full relative flex flex-col rounded-3xl border bg-[#FAFAF7] dark:bg-[#121216] overflow-hidden',
                  'transition-all duration-300',
                  card.borderColor,
                  card.hoverBorder,
                  isRTL && 'text-right'
                )}
              >
                {/* Accent top bar */}
                <div
                  className="h-[3px] w-full shrink-0 transition-all duration-300"
                  style={{ background: card.accentBar, opacity: 0.7 }}
                />
                {/* Accent bar full-width reveal on hover */}
                <div
                  className="h-[3px] w-full shrink-0 -mt-[3px] scale-x-0 group-hover:scale-x-100 transition-transform duration-400 origin-left"
                  style={{ background: card.accentBar }}
                  aria-hidden
                />

                <div className="p-6 flex flex-col flex-1 relative z-10">
                  {/* Top: Icon + Badge */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div
                      className={cn(
                        'h-14 w-14 rounded-2xl flex items-center justify-center border shrink-0',
                        'transition-all duration-200 group-hover:scale-105 group-hover:shadow-md',
                        card.iconBg
                      )}
                      style={{ color: card.iconColor, borderColor: `${card.iconColor}40` }}
                    >
                      {card.icon}
                    </div>
                    <span className={cn(
                      'text-[10px] font-bold px-2.5 py-1 rounded-full border mt-0.5 transition-transform duration-200 group-hover:scale-105',
                      card.badgeBg,
                      isUrdu && 'font-urdu text-[10px]'
                    )}>
                      {isUrdu ? card.badgeUr : card.badgeEn}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    className={cn(
                      'text-lg font-bold text-[#0E1626] dark:text-zinc-100 leading-snug mb-3 transition-colors duration-200 group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400',
                      isUrdu ? 'font-urdu-heading text-base leading-[1.6]' : 'font-heading'
                    )}
                  >
                    {isUrdu ? card.titleUr : card.titleEn}
                  </h3>

                  {/* Description */}
                  <p className={cn('text-sm text-neutral-500 dark:text-zinc-400 leading-relaxed flex-1', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                    {isUrdu ? card.descUr : card.descEn}
                  </p>

                  {/* Card Footer */}
                  <div className="mt-6 pt-5 border-t border-[#E4E8EE]/80 dark:border-zinc-800 space-y-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 dark:text-zinc-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className={isUrdu ? 'font-urdu text-[10px]' : ''}>{isUrdu ? card.infoUr : card.infoEn}</span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 text-xs font-bold transition-all duration-200 group-hover:gap-3"
                      style={{ color: card.iconColor }}
                    >
                      <span>{isUrdu ? card.ctaUr : card.ctaEn}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </InteractiveTiltCard>
            )

            if (card.external) {
              return (
                <a
                  key={card.id}
                  href={card.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] rounded-3xl"
                >
                  {cardInner}
                </a>
              )
            }

            return (
              <Link
                key={card.id}
                href={localizedHref(card.href)}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] rounded-3xl"
              >
                {cardInner}
              </Link>
            )
          })}
        </div>

        {/* Bottom trust strip */}
        <div className="mt-10 flex items-center flex-wrap gap-6 text-xs text-neutral-400">
          {[
            { en: 'PMDC Verified Consultants', ur: 'پی ایم ڈی سی تصدیق شدہ' },
            { en: 'PHC Licensed (Category-I)', ur: 'پی ایچ سی کیٹیگری-۱ لائسنس یافتہ' },
            { en: 'Alkhidmat Zakat Welfare', ur: 'الخدمت زکوٰۃ فلاح' },
          ].map((t) => (
            <span key={t.en} className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span className={isUrdu ? 'font-urdu text-[11px]' : ''}>{isUrdu ? t.ur : t.en}</span>
            </span>
          ))}
        </div>

      </div>
    </section>
  )
}
