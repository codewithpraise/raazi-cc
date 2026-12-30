'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Search, Stethoscope, Activity, Zap, Heart,
  Building2, MapPin, FileText, Phone, MessageSquare,
  ShieldCheck, HelpCircle, BookOpen, Layers, Newspaper,
  Clock, ArrowRight, ExternalLink, Sparkles, LayoutGrid, Camera, Award, Users
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SitePage {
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
  isEmergency?: boolean
  isExternal?: boolean
}

export const ALL_SITE_PAGES: SitePage[] = [
  // ── 1. Clinical Pathways & Services ─────────────────────────────────
  {
    id: 'page-home',
    titleEn: 'Hospital Home',
    titleUr: 'مرکزی ہسپتال ہوم پیج',
    descEn: 'Overview of services, doctors, and 24/7 hospital emergency',
    descUr: 'استقبالیہ، ڈاکٹرز اور چوبیس گھنٹے ایمرجنسی سہولیات',
    href: '/',
    category: 'clinical',
    icon: Building2,
    badgeEn: 'Home',
    badgeUr: 'مرکزی صفحہ',
  },
  {
    id: 'page-doctors',
    titleEn: 'Find Doctors & Consultants',
    titleUr: 'ڈاکٹرز و کنسلٹنٹس ڈائریکٹری',
    descEn: '130+ verified PM&DC specialists across 28 disciplines',
    descUr: '۱۳۰+ مستند پی ایم ڈی سی ماہر معالجین',
    href: '/doctors',
    category: 'clinical',
    icon: Stethoscope,
    badgeEn: '130+ Verified',
    badgeUr: '۱۳۰+ تصدیق شدہ',
  },
  {
    id: 'page-appointments',
    titleEn: 'Book OPD Consultation',
    titleUr: 'او پی ڈی اپوائنٹمنٹ بکنگ',
    descEn: 'Schedule in-person clinic visits with hospital specialists',
    descUr: 'ماہر ڈاکٹرز سے معائنے کے لیے وقت کا تعین',
    href: '/appointments',
    category: 'clinical',
    icon: Clock,
    badgeEn: 'Instant OPD',
    badgeUr: 'فوری بکنگ',
  },
  {
    id: 'page-emergency',
    titleEn: '24/7 Emergency & Trauma Care',
    titleUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما سینٹر',
    descEn: 'Immediate resuscitation, cardiac emergency care, and ambulance dispatch',
    descUr: 'فوری طبی ردعمل، بیڈ سائیڈ لائف سپورٹ اور ایمبولینس',
    href: '/emergency',
    category: 'clinical',
    icon: Zap,
    badgeEn: '24/7 Active',
    badgeUr: '۲۴/۷ فعال',
    isEmergency: true,
  },
  {
    id: 'page-departments',
    titleEn: 'Clinical Specialties & Departments',
    titleUr: 'طبی شعبہ جات و مراکز',
    descEn: 'Cardiology, Pediatrics, Gynae, Orthopedics, and Surgery suites',
    descUr: 'امراض قلب، اطفال، خواتین، ہڈی و جوڑ اور جنرل سرجری',
    href: '/departments',
    category: 'clinical',
    icon: Layers,
    badgeEn: '28 Specialties',
    badgeUr: '۲۸ شعبے',
  },
  {
    id: 'page-diagnostic',
    titleEn: 'Diagnostic Pathology & Imaging',
    titleUr: 'تشخیصی لیبارٹری و امیجنگ سینٹر',
    descEn: 'Automated 5-part hematology, digital DR X-ray, and 4D ultrasound',
    descUr: 'خودکار لیب ٹیسٹ، ڈیجیٹل ایکسرے اور الٹراساؤنڈ',
    href: '/services/diagnostic-centre',
    category: 'clinical',
    icon: Activity,
    badgeEn: 'Same-Day Reports',
    badgeUr: 'اسی روز رپورٹ',
  },
  {
    id: 'page-lab-portal',
    titleEn: 'Online Lab Reports Portal',
    titleUr: 'آن لائن لیب رپورٹ پورٹل',
    descEn: 'Official digital portal to check and download laboratory test reports',
    descUr: 'رازی ہسپتال کے باضابطہ پورٹل پر لیب ٹیسٹ رپورٹ دیکھیں',
    href: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx',
    category: 'clinical',
    icon: FileText,
    badgeEn: 'Official Portal',
    badgeUr: 'باضابطہ پورٹل',
    isExternal: true,
  },
  {
    id: 'page-services',
    titleEn: 'Comprehensive Hospital Services',
    titleUr: 'جامع ہسپتال سہولیات',
    descEn: 'Inpatient wards, ICUs, Day Care, and 24/7 Pharmacy',
    descUr: 'ان پیشنٹ وارڈز، آئی سی یو، ڈے کیئر اور چوبیس گھنٹے فارمیسی',
    href: '/services',
    category: 'clinical',
    icon: ShieldCheck,
  },
  {
    id: 'page-gallery',
    titleEn: 'Clinical Facilities & Photo Gallery',
    titleUr: 'طبی سہولیات و تصویری گیلری',
    descEn: 'High-definition photographs of laminar OTs, neonatal NICU incubators, and campus blocks',
    descUr: 'جدید آپریشن تھیٹرز، این آئی سی یو، ڈائیلاسز یونٹ اور کیمپس عمارات کی حقیقی تصاویر',
    href: '/gallery',
    category: 'clinical',
    icon: Camera,
    badgeEn: '50+ Photos',
    badgeUr: '۵۰+ تصاویر',
  },

  // ── 2. Patient Guide & Locations ────────────────────────────────────
  {
    id: 'page-guide',
    titleEn: 'Patient & Attendant Guide',
    titleUr: 'مریض و تیماردار رہنمائی گائیڈ',
    descEn: 'Five-stage visit guide: preparation, arrival, tokens, and discharge',
    descUr: 'آمد، پرچی کاؤنٹر، معائنہ اور ڈسچارج کا مرحلہ وار طریقہ کار',
    href: '/patient-guide',
    category: 'guide',
    icon: BookOpen,
    badgeEn: 'Step-by-Step',
    badgeUr: 'مرحلہ وار',
  },
  {
    id: 'page-locations',
    titleEn: 'Campus Directory & Facilities',
    titleUr: 'ہسپتال کیمپس و سہولیات کا نیٹ ورک',
    descEn: 'Main Hospital, Children’s Wing, and Satellite Medical Centre',
    descUr: 'مین کیمپس، بچوں کا ہسپتال اور سیٹلائٹ کلینک',
    href: '/locations',
    category: 'guide',
    icon: MapPin,
    badgeEn: '3 Facilities',
    badgeUr: '۳ مراکز',
  },
  {
    id: 'page-main-campus',
    titleEn: 'Main Hospital (Chandni Chowk)',
    titleUr: 'مرکزی ہسپتال (چاندنی چوک مری روڈ)',
    descEn: 'Multi-specialty inpatient complex and emergency trauma bays',
    descUr: 'مرکزی کلینیکل کمپلیکس اور ہنگامی نگہداشت وارڈز',
    href: '/locations/main-hospital',
    category: 'guide',
    icon: Building2,
  },
  {
    id: 'page-children-hospital',
    titleEn: 'Alkhidmat Children’s Hospital',
    titleUr: 'الخدمت رازی چلڈرن ہسپتال',
    descEn: 'Dedicated pediatric facility with Neonatal Intensive Care (NICU)',
    descUr: 'نوزائیدہ بچوں کا انتہائی نگہداشت وارڈ اور اطفال او پی ڈی',
    href: '/locations/children-hospital',
    category: 'guide',
    icon: Sparkles,
    badgeEn: 'Pediatric & NICU',
    badgeUr: 'اطفال و نرسری',
  },
  {
    id: 'page-medical-centre',
    titleEn: 'Raazi Satellite Medical Centre',
    titleUr: 'رازی میڈیکل سینٹر (سیٹلائٹ ٹاؤن)',
    descEn: 'High-frequency outpatient clinic and morning/evening consultant OPD',
    descUr: 'سیٹلائٹ کلینک اور صبح و شام کنسلٹنٹ او پی ڈی',
    href: '/locations/polyclinic-2',
    category: 'guide',
    icon: Building2,
  },
  {
    id: 'page-faq',
    titleEn: 'Frequently Asked Questions (FAQ)',
    titleUr: 'عمومی سوالات و جوابات',
    descEn: 'Timings, consultation fees, test collection, and visiting hours',
    descUr: 'اوقات کار، او پی ڈی فیس، نمونہ جات اور ملاقات کے اوقات',
    href: '/patient-guide',
    category: 'guide',
    icon: HelpCircle,
  },

  // ── 3. Welfare, Zakat & Community ───────────────────────────────────
  {
    id: 'page-donate',
    titleEn: 'Donate & Zakat Portal',
    titleUr: 'عطیات و زکوٰۃ پورٹل',
    descEn: 'Shariah-vetted healthcare welfare, surgery, and dialysis subsidy',
    descUr: 'شرعی مریض فلاحی فنڈ، بڑے آپریشنز اور ادویات کی کفالت',
    href: '/donate',
    category: 'welfare',
    icon: Heart,
    badgeEn: 'Shariah Vetted',
    badgeUr: 'زکوٰۃ اہل',
  },
  {
    id: 'page-news',
    titleEn: 'Hospital News & Clinical Updates',
    titleUr: 'ہسپتال کی خبریں و اعلانات',
    descEn: 'Diagnostic upgrades, free medical camps, and community initiatives',
    descUr: 'جدید مشینری کی تنصیب، مفت میڈیکل کیمپس اور اعلانات',
    href: '/news',
    category: 'welfare',
    icon: Newspaper,
    badgeEn: 'Latest',
    badgeUr: 'تازہ ترین',
  },
  {
    id: 'page-impact',
    titleEn: 'Raazi Impact Report 2024–2025',
    titleUr: 'سالانہ کارکردگی و امپیکٹ رپورٹ',
    descEn: '20 years of clinical relief, 90,027 safe births, PKR 11.8B subsidy, and Vision 2030 roadmap',
    descUr: '۲۰ سالہ طبی خدمات، ۱۱.۸ ارب روپے سبسڈی، ۹۰ ہزار سے زائد ولادتیں اور ویژن ۲۰۳۰',
    href: '/impact',
    category: 'welfare',
    icon: Sparkles,
    badgeEn: 'Official PDF',
    badgeUr: 'پی ڈی ایف رپورٹ',
  },

  // ── 4. Governance, About & Institutional ────────────────────────────
  {
    id: 'page-licenses',
    titleEn: 'Regulatory Licenses & Accreditations',
    titleUr: 'قانونی لائسنس اور کوالٹی سرٹیفیکیشن',
    descEn: 'Punjab Healthcare Commission Category I #39521, ISO 9001:2015, and CPSP accreditation',
    descUr: 'پنجاب ہیلتھ کیئر کمیشن باضابطہ لائسنس کیٹیگری ۱ اور آئی ایس او ۹۰۰۱ تصدیق نامے',
    href: '/licenses',
    category: 'about',
    icon: Award,
    badgeEn: 'PHC Certified',
    badgeUr: 'پی ایچ سی تصدیق',
  },
  {
    id: 'page-about',
    titleEn: 'About Al-Khidmat Raazi Hospital',
    titleUr: 'ہمارا تعارف اور طبی مشن',
    descEn: 'Non-profit healthcare philosophy, clinical ethics, and history',
    descUr: 'غیر منافع بخش طبی فلسفہ، اخلاقیات اور راولپنڈی میں تاریخ',
    href: '/about',
    category: 'about',
    icon: ShieldCheck,
  },
  {
    id: 'page-management',
    titleEn: 'Our Management & Leadership',
    titleUr: 'ہمارا انتظام و ہسپتال قیادت',
    descEn: 'Chairman, Medical Superintendent, and Management Committee',
    descUr: 'چیئرمین، میڈیکل سپرنٹنڈنٹ اور اراکینِ انتظامیہ',
    href: '/management',
    category: 'about',
    icon: Users,
    badgeEn: 'Governance',
    badgeUr: 'انتظامیہ',
  },
  {
    id: 'page-contact',
    titleEn: 'Contact, Helplines & Location',
    titleUr: 'رابطہ، ہیلپ لائن اور پتہ',
    descEn: '24/7 telephone lines, email departments, and map directions',
    descUr: 'چوبیس گھنٹے فون نمبرز، شعبہ جاتی ای میل اور گوگل میپس',
    href: '/contact',
    category: 'about',
    icon: Phone,
  },
  {
    id: 'page-complaints',
    titleEn: 'Patient Feedback & Grievance Cell',
    titleUr: 'شکایات، تجاویز اور مریضوں کی رائے',
    descEn: 'Direct administrative review for clinical service feedback',
    descUr: 'انتظامیہ کو براہِ راست فیڈ بیک اور شکایات کا شفاف حل',
    href: '/legal/complaints',
    category: 'about',
    icon: MessageSquare,
  },
  {
    id: 'page-search',
    titleEn: 'Universal Structured Search',
    titleUr: 'جامع کلینیکل تلاش',
    descEn: 'Full hospital database search across symptoms, tests, and faculty',
    descUr: 'علامات، ڈاکٹرز، ٹیسٹ اور شعبہ جات کی مکمل تلاش',
    href: '/search',
    category: 'about',
    icon: Search,
  },
]

interface AllPagesModalProps {
  isOpen: boolean
  onClose: () => void
  locale: string
}

export function AllPagesModal({ isOpen, onClose, locale }: AllPagesModalProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [filterQuery, setFilterQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<'all' | 'clinical' | 'guide' | 'welfare' | 'about'>('all')
  const filterInputRef = useRef<HTMLInputElement>(null)

  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => filterInputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    } else {
      setFilterQuery('')
      setActiveCategory('all')
    }
  }, [isOpen])

  // Lock background body scroll when popup is open so ONLY the popup page scrolls
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow
      const originalPaddingRight = document.body.style.paddingRight
      const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth
      document.body.style.overflow = 'hidden'
      if (scrollBarWidth > 0) {
        document.body.style.paddingRight = `${scrollBarWidth}px`
      }
      return () => {
        document.body.style.overflow = originalOverflow
        document.body.style.paddingRight = originalPaddingRight
      }
    }
  }, [isOpen])

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const filteredPages = useMemo(() => {
    const q = filterQuery.trim().toLowerCase()
    return ALL_SITE_PAGES.filter((page) => {
      const matchesCategory = activeCategory === 'all' || page.category === activeCategory
      if (!matchesCategory) return false

      if (!q) return true

      const matchEn = page.titleEn.toLowerCase().includes(q) || page.descEn.toLowerCase().includes(q)
      const matchUr = page.titleUr.includes(q) || page.descUr.includes(q)
      return matchEn || matchUr
    })
  }, [filterQuery, activeCategory])

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            className="relative w-full max-w-4xl max-h-[88vh] bg-white dark:bg-[#121215] rounded-3xl shadow-2xl border border-slate-200/90 dark:border-zinc-800 flex flex-col z-10 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={isUrdu ? 'الخدمت رازی سائٹ ڈائریکٹری' : 'Al-Khidmat Raazi Site Directory'}
          >
            {/* Header */}
            <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-zinc-900/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#0B4F9E] to-[#052E5C] text-white flex items-center justify-center shadow-xs shrink-0">
                  <LayoutGrid className="h-4 w-4" />
                </div>
                <div>
                  <h2 className={cn('text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight', isUrdu && 'font-urdu text-sm sm:text-base')}>
                    {isUrdu ? 'الخدمت رازی ہسپتال — تمام صفحات و خدمات' : 'Al-Khidmat Raazi — All Hospital Pages & Services'}
                  </h2>
                  <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-0.5', isUrdu && 'font-urdu text-[11px]')}>
                    {isUrdu
                      ? 'پورٹل کے تمام طبی، انتظامی اور رہنمائی کے صفحات تک ایک کلک میں رسائی'
                      : 'Explore every clinical, diagnostic, and patient welfare service in one clear hospital directory'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Bar & Category Tabs */}
            <div className="p-4 sm:px-6 sm:py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-[#121215] space-y-3 shrink-0">
              {/* Search Filter Input */}
              <div className="relative">
                <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  ref={filterInputRef}
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder={
                    isUrdu
                      ? 'صفحات، شعبہ جات یا خدمات فلٹر کریں (مثلاً ڈاکٹر، ایمرجنسی، لیب)...'
                      : 'Filter pages, clinics, or services (e.g. Doctors, Emergency, Lab)...'
                  }
                  className={cn(
                    'w-full py-2.5 ps-11 pe-8 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-xs sm:text-sm outline-none focus:bg-white dark:focus:bg-zinc-950 focus:border-[#0B4F9E] dark:focus:border-sky-400 focus:ring-2 focus:ring-[#0B4F9E]/10 transition-all',
                    isUrdu && 'font-urdu text-xs sm:text-sm text-right'
                  )}
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
                {filterQuery && (
                  <button
                    type="button"
                    onClick={() => setFilterQuery('')}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs">
                {[
                  { id: 'all', labelEn: 'All Pages', labelUr: 'تمام صفحات' },
                  { id: 'clinical', labelEn: 'Clinical Care', labelUr: 'طبی شعبہ جات' },
                  { id: 'guide', labelEn: 'Patient Guide', labelUr: 'مریض رہنمائی' },
                  { id: 'welfare', labelEn: 'Welfare & Zakat', labelUr: 'زکوٰۃ و فلاح' },
                  { id: 'about', labelEn: 'About & Support', labelUr: 'تعارف و رابطہ' },
                ].map((cat) => {
                  const active = activeCategory === cat.id
                  const count = cat.id === 'all'
                    ? ALL_SITE_PAGES.length
                    : ALL_SITE_PAGES.filter((p) => p.category === cat.id).length
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id as any)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg font-medium transition-all shrink-0 flex items-center gap-1.5',
                        active
                          ? 'bg-[#0B4F9E] text-white shadow-2xs font-semibold'
                          : 'bg-slate-100/90 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200/80 dark:hover:bg-zinc-700 hover:text-slate-900 dark:hover:text-white',
                        isUrdu && 'font-urdu text-xs'
                      )}
                    >
                      <span>{isUrdu ? cat.labelUr : cat.labelEn}</span>
                      <span className={cn('text-[10px] px-1 py-0.2 rounded-full', active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300')}>
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Grid of Pages (Isolated Scroll Container with overscroll-contain) */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 bg-slate-50/50 dark:bg-[#09090B]">
              {filteredPages.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredPages.map((page) => {
                    const Icon = page.icon
                    const cardClassName = cn(
                      'group relative overflow-hidden p-4 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200/80 dark:border-zinc-800 hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-3 text-left active:scale-[0.98]',
                      page.isEmergency && 'border-red-200/80 dark:border-red-900/50 hover:border-red-400 hover:shadow-[0_8px_30px_rgba(200,16,46,0.15)]',
                      isRTL && 'text-right'
                    )

                    const cardBody = (
                      <>
                        <div className="flex items-start justify-between gap-2.5 relative z-10">
                          <div
                            className={cn(
                              'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105',
                              page.isEmergency ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400' : 'bg-blue-50 dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-300'
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {page.badgeEn && (
                              <span
                                className={cn(
                                  'text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 group-hover:scale-105 transition-transform',
                                  page.isEmergency
                                    ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50'
                                    : page.category === 'welfare'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700'
                                )}
                              >
                                {isUrdu ? page.badgeUr : page.badgeEn}
                              </span>
                            )}
                            {page.isExternal && (
                              <ExternalLink className="h-3 w-3 text-slate-400 shrink-0" />
                            )}
                          </div>
                        </div>

                        <div className="relative z-10">
                          <h3
                            className={cn(
                              'font-bold text-slate-900 dark:text-white text-sm group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors leading-snug',
                              page.isEmergency && 'group-hover:text-red-700 dark:group-hover:text-red-400',
                              isUrdu && 'font-urdu text-sm'
                            )}
                          >
                            {isUrdu ? page.titleUr : page.titleEn}
                          </h3>
                          <p className={cn('text-[11px] text-slate-500 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed', isUrdu && 'font-urdu text-[10px]')}>
                            {isUrdu ? page.descUr : page.descEn}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-[11px] font-semibold text-[#0B4F9E] dark:text-sky-400 group-hover:underline relative z-10">
                          <span className="truncate">{page.isExternal ? (isUrdu ? 'پورٹل کھولیں' : 'Open Portal') : (isUrdu ? 'صفحہ کھولیں' : 'Open Page')}</span>
                          {page.isExternal ? (
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <ArrowRight className={cn('h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                          )}
                        </div>
                      </>
                    )

                    return page.isExternal ? (
                      <a
                        key={page.id}
                        href={page.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={onClose}
                        className={cardClassName}
                      >
                        {cardBody}
                      </a>
                    ) : (
                      <Link
                        key={page.id}
                        href={localizedHref(page.href)}
                        onClick={onClose}
                        className={cardClassName}
                      >
                        {cardBody}
                      </Link>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 dark:text-zinc-400">
                  <p className="text-sm font-medium">
                    {isUrdu ? 'کوئی صفحہ نہیں ملا۔ دوبارہ کوشش کریں۔' : 'No matching pages found. Try a different search term.'}
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 sm:px-6 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-[#121215] flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">
              <span className="font-medium">
                {isUrdu ? `کل صفحات: ${ALL_SITE_PAGES.length}` : `Total Platform Pages: ${ALL_SITE_PAGES.length}`}
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                Press <kbd className="px-1 py-0.2 bg-slate-100 dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">Esc</kbd> to close
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
