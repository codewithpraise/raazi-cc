'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Building2, Stethoscope, Activity, Zap, Heart, MapPin,
  FileText, Phone, MessageSquare, ShieldCheck, HelpCircle,
  BookOpen, Layers, Newspaper, ArrowRight, LayoutGrid, Sparkles, ExternalLink, Users
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface AllPagesSectionProps {
  locale: string
  onOpenModal?: () => void
}

interface PageItem {
  id: string
  titleEn: string
  titleUr: string
  descEn: string
  descUr: string
  href: string
  category: 'clinical' | 'guide' | 'welfare' | 'about'
  icon: any
  badgeEn?: string
  badgeUr?: string
}

const PAGES_DIRECTORY: PageItem[] = [
  // ── Clinical Care ──
  {
    id: 'p-home',
    titleEn: 'Hospital Home',
    titleUr: 'مرکزی ہسپتال ہوم پیج',
    descEn: 'Hospital overview, doctor directory, and 24/7 emergency care',
    descUr: 'ہسپتال کی معلومات، ڈاکٹرز کی فہرست، اور چوبیس گھنٹے ایمرجنسی',
    href: '/',
    category: 'clinical',
    icon: Building2,
    badgeEn: 'Home',
    badgeUr: 'مرکزی',
  },
  {
    id: 'p-doctors',
    titleEn: 'Doctors & Specialists Directory',
    titleUr: 'ماہر معالجین و کنسلٹنٹس ڈائریکٹری',
    descEn: 'PM&DC verified specialists, clinic hours, qualifications',
    descUr: 'پی ایم ڈی سی تصدیق شدہ ماہرین، او پی ڈی شیڈول و فیس',
    href: '/doctors',
    category: 'clinical',
    icon: Stethoscope,
    badgeEn: 'Specialists',
    badgeUr: 'ماہرین',
  },
  {
    id: 'p-departments',
    titleEn: 'Clinical Departments',
    titleUr: 'طبی و جراحی شعبہ جات',
    descEn: '28+ inpatient & outpatient medical wings and OT facilities',
    descUr: '۲۸ سے زائد کلینیکل، او پی ڈی، وارڈز اور آپریشن تھیٹرز',
    href: '/departments',
    category: 'clinical',
    icon: Layers,
    badgeEn: '28 Wings',
    badgeUr: '۲۸ شعبے',
  },
  {
    id: 'p-services',
    titleEn: 'Specialties & Clinical Care',
    titleUr: 'طبی خدمات و تشخیصی سہولیات',
    descEn: 'Comprehensive surgical, medical, and pediatric specialties',
    descUr: 'سرجیکل، میڈیکل اور شعبہ اطفال کی جامع سہولیات',
    href: '/services',
    category: 'clinical',
    icon: Activity,
  },
  {
    id: 'p-emergency',
    titleEn: '24/7 Emergency Care',
    titleUr: 'چوبیس گھنٹے ایمرجنسی و لائف سپورٹ',
    descEn: '24/7 emergency care, ICU ambulance, and trauma surgery',
    descUr: 'ٹراما کیئر، لائف سپورٹ، ایمبولینس روانگی اور فوری آپریشن',
    href: '/emergency',
    category: 'clinical',
    icon: Zap,
    badgeEn: '24/7 Rapid',
    badgeUr: '۲۴ گھنٹے فعال',
  },
  {
    id: 'p-diagnostics',
    titleEn: 'Diagnostic Pathology & Imaging',
    titleUr: 'تشخیصی پیتھالوجی لیب و الٹراساؤنڈ',
    descEn: 'Fully automated diagnostic lab, 2-hr reports, X-ray & ECG',
    descUr: 'خودکار کمپیوٹرائزڈ لیبارٹری، اسی روز مستند نتائج اور ایکسرے',
    href: '/services/diagnostic-centre',
    category: 'clinical',
    icon: Activity,
    badgeEn: 'Same Day',
    badgeUr: 'اسی روز نتائج',
  },

  // ── Patient Guides & Access ──
  {
    id: 'p-appointments',
    titleEn: 'Online Appointment Booking',
    titleUr: 'آن لائن او پی ڈی اپوائنٹمنٹ',
    descEn: 'Request an OPD consultation online and receive your token upon acceptance',
    descUr: 'آن لائن او پی ڈی درخواست دیں اور منظوری کے بعد اپنا ٹوکن حاصل کریں',
    href: '/appointments',
    category: 'guide',
    icon: Phone,
    badgeEn: 'Instant',
    badgeUr: 'فوری بکنگ',
  },
  {
    id: 'p-patient-guide',
    titleEn: 'Patient Admission & OPD Guide',
    titleUr: 'رہنمائے مریض و ہسپتال داخلہ',
    descEn: 'Step-by-step guide for visits, check-in, billing, and discharge',
    descUr: 'ہسپتال آمد، فیس کاؤنٹر، وارڈ داخلہ اور ڈسچارج کا طریقہ',
    href: '/patient-guide',
    category: 'guide',
    icon: BookOpen,
  },
  {
    id: 'p-locations',
    titleEn: 'Campus Locations & Directions',
    titleUr: 'ہسپتال کے مقامات اور نقشہ',
    descEn: 'Interactive maps, parking, wheelchair routes in Rawalpindi',
    descUr: 'گوگل میپس لوکیشن، پارکنگ سہولت اور وہیل چیئر رسائی',
    href: '/locations',
    category: 'guide',
    icon: MapPin,
  },
  {
    id: 'p-patient-rights',
    titleEn: 'Patient Rights & Responsibilities',
    titleUr: 'حقوق مریض و باضابطہ ذمہ داریاں',
    descEn: 'PHC clinical standards, informed consent, ethical charter',
    descUr: 'پنجاب ہیلتھ کیئر کمیشن چارٹر، رازداری اور باوقار علاج',
    href: '/legal/patient-rights',
    category: 'guide',
    icon: ShieldCheck,
  },
  {
    id: 'p-complaints',
    titleEn: 'Patient Advocacy & Grievance',
    titleUr: 'مریضوں کی شکایات و تجاویز سیل',
    descEn: 'Direct clinical ombudsman review, 48-hr complaint resolution',
    descUr: 'شکایات کا فوری ازالہ، طبی انتظامیہ کی براہ راست نگرانی',
    href: '/legal/complaints',
    category: 'guide',
    icon: MessageSquare,
  },
  {
    id: 'p-accessibility',
    titleEn: 'Universal Accessibility Standards',
    titleUr: 'خصوصی افراد کے لیے سہولیات',
    descEn: 'Wheelchair ramps, tactile signage, screen-reader compliance',
    descUr: 'وہیل چیئر ریمپ، لفٹس اور بصارت و سماعت سے محروم افراد کی مدد',
    href: '/legal/accessibility',
    category: 'guide',
    icon: HelpCircle,
  },

  // ── Welfare & Zakat ──
  {
    id: 'p-donate',
    titleEn: 'Alkhidmat Patient Welfare & Zakat',
    titleUr: 'الخدمت زکوٰۃ و مریض ویلفیئر فنڈ',
    descEn: 'Shariah compliant healthcare relief, tax-deductible',
    descUr: 'شرعی تقاضوں کے مطابق نادار مریضوں کا مفت علاج',
    href: '/donate',
    category: 'welfare',
    icon: Heart,
    badgeEn: 'Zakat Eligible',
    badgeUr: 'زکوٰۃ اہل',
  },
  {
    id: 'p-contact',
    titleEn: 'Hospital Helpdesk & Emergency Lines',
    titleUr: 'مرکزی رابطہ و ایمرجنسی لائنز',
    descEn: 'Phone lines, verified WhatsApp channels, direct emails',
    descUr: 'فون نمبرز، باضابطہ واٹس ایپ اور ای میل سپورٹ',
    href: '/contact',
    category: 'welfare',
    icon: Phone,
  },
  {
    id: 'p-news',
    titleEn: 'Hospital News & Public Health Alerts',
    titleUr: 'ہسپتال کی خبریں و عوامی اعلانات',
    descEn: 'Free medical camps, vaccination drives, hospital developments',
    descUr: 'مفت میڈیکل کیمپس، حفاظتی ٹیکہ جات اور ہسپتال کی تازہ خبریں',
    href: '/news',
    category: 'welfare',
    icon: Newspaper,
  },

  // ── About & Governance ──
  {
    id: 'p-about',
    titleEn: 'About Al-Khidmat Raazi Hospital',
    titleUr: 'تعارف الخدمت رازی ہسپتال',
    descEn: 'Mission, governance, Shariah oversight, community trust',
    descUr: 'تاریخ، مشن، فلاحی منشور اور انتظامیہ کا تعارف',
    href: '/about',
    category: 'about',
    icon: Building2,
  },
  {
    id: 'p-management',
    titleEn: 'Our Management & Leadership',
    titleUr: 'ہمارا انتظام و ہسپتال قیادت',
    descEn: 'Chairman, Medical Superintendent, and Management Committee',
    descUr: 'چیئرمین، میڈیکل سپرنٹنڈنٹ اور اراکینِ انتظامیہ',
    href: '/management',
    category: 'about',
    icon: Users,
    badgeEn: 'Leadership',
    badgeUr: 'قیادت',
  },
  {
    id: 'p-privacy',
    titleEn: 'Medical Privacy & HIPAA Charter',
    titleUr: 'طبی رازداری و ڈیٹا تحفظ پالیسی',
    descEn: 'Strict patient confidentiality, digital health record security',
    descUr: 'مریضوں کے طبی ریکارڈ اور رپورٹس کی مکمل رازداری',
    href: '/legal/privacy',
    category: 'about',
    icon: FileText,
  },
  {
    id: 'p-terms',
    titleEn: 'Terms of Service',
    titleUr: 'ہسپتال کے ضوابط و شرائط',
    descEn: 'Guidelines for hospital admission, patient safety, and digital services',
    descUr: 'ہسپتال کے باضابطہ قوانین اور آن لائن خدمات کی شرائط',
    href: '/legal/terms',
    category: 'about',
    icon: FileText,
  },
  {
    id: 'p-medical-disclaimer',
    titleEn: 'Medical Disclaimer',
    titleUr: 'طبی انتباہ و قانونی ڈس کلیمر',
    descEn: 'Informational guidelines, medicine precautions, and patient safety',
    descUr: 'طبی رہنمائی کے حدود، ادویات کا درست استعمال اور احتیاط',
    href: '/legal/medical-disclaimer',
    category: 'about',
    icon: ShieldCheck,
  },
]

export function AllPagesSection({ locale, onOpenModal }: AllPagesSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [activeTab, setActiveTab] = useState<'all' | 'clinical' | 'guide' | 'welfare' | 'about'>('all')

  const lh = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const filteredPages = activeTab === 'all'
    ? PAGES_DIRECTORY
    : PAGES_DIRECTORY.filter((p) => p.category === activeTab)

  return (
    <section
      id="all-pages-section"
      className="py-10 sm:py-16 bg-white dark:bg-[#09090B] border-t border-b border-neutral-200 dark:border-[#27272A] relative overflow-hidden transition-colors"
      aria-label={isUrdu ? 'ہسپتال کی تمام سروسز و صفحات کی فہرست' : 'Complete Hospital Directory & Services'}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className={cn('flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-neutral-200 dark:border-[#27272A]', isRTL && 'text-right')}>
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-400 text-xs font-semibold mb-3 border border-blue-200 dark:border-zinc-700">
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'ہسپتال کی تمام سروسز' : 'All Hospital Services'}</span>
            </div>
            <h2
              className={cn(
                'text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight',
                isUrdu && 'font-urdu text-xl sm:text-2xl lg:text-3xl leading-snug'
              )}
            >
              {isUrdu ? 'رازی ہسپتال مکمل ڈائریکٹری و تمام صفحات' : 'Complete Platform Directory & All Hospital Pages'}
            </h2>
            <p className={cn('mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed', isUrdu && 'font-urdu text-xs sm:text-sm')}>
              {isUrdu
                ? 'ایک ہی جگہ سے ہسپتال کے تمام طبی شعبہ جات، ڈاکٹرز، داخلہ گائیڈز، زکوٰۃ پورٹل اور رابطہ چینلز تک فوری رسائی حاصل کریں۔'
                : 'Find every medical department, doctor, patient guide, charity support, and contact detail in one place.'}
            </p>
          </div>

          {/* Action Trigger Button */}
          {onOpenModal && (
            <button
              type="button"
              onClick={onOpenModal}
              className={cn(
                'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#052E5C] dark:bg-zinc-800 hover:bg-[#0B4F9E] dark:hover:bg-zinc-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all duration-200 active:scale-98 shrink-0',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>{isUrdu ? 'تمام صفحات تلاش کریں' : 'Search All Pages'}</span>
            </button>
          )}
        </div>

        {/* Category Pill Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
          {[
            { id: 'all', labelEn: 'All Pages', labelUr: 'تمام صفحات', count: PAGES_DIRECTORY.length },
            { id: 'clinical', labelEn: 'Clinical Care', labelUr: 'طبی شعبہ جات', count: 6 },
            { id: 'guide', labelEn: 'Patient Guides', labelUr: 'رہنمائے مریض', count: 6 },
            { id: 'welfare', labelEn: 'Welfare & Zakat', labelUr: 'ویلفیئر و زکوٰۃ', count: 3 },
            { id: 'about', labelEn: 'Governance & Policies', labelUr: 'انتظامیہ و پالیسی', count: 4 },
          ].map((tab) => {
            const isSelected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 select-none',
                  isSelected
                    ? 'bg-[#052E5C] dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-xs'
                    : 'bg-neutral-100 dark:bg-zinc-900 hover:bg-neutral-200 dark:hover:bg-zinc-800 text-neutral-700 dark:text-zinc-300 border border-neutral-200 dark:border-zinc-800',
                  isUrdu && 'font-urdu text-xs'
                )}
              >
                <span>{isUrdu ? tab.labelUr : tab.labelEn}</span>
                <span className={cn('px-1.5 py-0.2 rounded-full text-[10px] font-mono', isSelected ? 'bg-white/20 dark:bg-zinc-900/20' : 'bg-neutral-200 dark:bg-zinc-800')}>
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Directory Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredPages.map((page) => {
            const Icon = page.icon
            return (
              <Link
                key={page.id}
                href={lh(page.href)}
                className={cn(
                  'group p-4 sm:p-5 rounded-2xl bg-neutral-50 dark:bg-[#121215] border border-neutral-200/90 dark:border-[#27272A] hover:border-[#0B4F9E]/40 dark:hover:border-zinc-500 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between',
                  isRTL && 'text-right'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="h-9 w-9 rounded-xl bg-white dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 text-[#0B4F9E] dark:text-sky-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Icon className="h-4 w-4" />
                    </div>

                    {page.badgeEn && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-300 border border-blue-200 dark:border-zinc-700">
                        {isUrdu ? page.badgeUr : page.badgeEn}
                      </span>
                    )}
                  </div>

                  <h3 className={cn('font-bold text-slate-900 dark:text-white text-sm sm:text-base group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors', isUrdu && 'font-urdu text-sm')}>
                    {isUrdu ? page.titleUr : page.titleEn}
                  </h3>

                  <p className={cn('mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed line-clamp-2', isUrdu && 'font-urdu text-[11px]')}>
                    {isUrdu ? page.descUr : page.descEn}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-200/70 dark:border-zinc-800/80 flex items-center justify-between text-xs font-semibold text-[#0B4F9E] dark:text-sky-400">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
                    {page.href}
                  </span>
                  <div className={cn('flex items-center gap-1 group-hover:translate-x-0.5 transition-transform', isRTL && 'group-hover:-translate-x-0.5')}>
                    <span>{isUrdu ? 'صفحہ دیکھیں' : 'Visit Page'}</span>
                    <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>

      </div>
    </section>
  )
}
