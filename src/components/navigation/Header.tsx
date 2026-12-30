'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Phone, Search, Heart, Menu, X,
  MapPin, ChevronRight, ChevronDown, Stethoscope, ArrowRight,
  ShieldCheck, Clock, FileText, CheckCircle2, Sparkles, Building2,
  AlertCircle, ExternalLink, Activity, Home, Briefcase, Calendar,
  HelpCircle, UserCheck, Shield, Award, Camera, HeartHandshake,
  Sun, Moon, Users
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { mergeLiveApiDoctorsResponse } from '@/lib/business-logic/live-doctor-merge'
import { searchCatalog, type SearchResultItem } from '@/lib/business-logic/search-engine'
import { StealthStaffAccessModal } from './StealthStaffAccessModal'
import {
  useLiveStudioContent,
  pickStudioString,
  formatTelHref,
  formatWhatsAppHref,
  formatWhatsAppDisplay,
  resolveDoorstepCards,
  splitPhoneAndExt,
} from '@/lib/cms/live-studio-client'

// ─── Desktop Nav Items ────────────────────────────────────────────────────────
interface NavItem {
  key: string
  href: string
  labelEn: string
  labelUr: string
  badgeEn?: string
  badgeUr?: string
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: 'home',
    href: '/',
    labelEn: 'Home',
    labelUr: 'مرکز',
  },
  {
    key: 'doctors',
    href: '/doctors',
    labelEn: 'Consultants',
    labelUr: 'کنسلٹنٹس',
  },
  {
    key: 'services',
    href: '/services',
    labelEn: 'Services',
    labelUr: 'طبی خدمات',
  },
  {
    key: 'portal',
    href: '/portal',
    labelEn: 'Patient Portal',
    labelUr: 'مریض پورٹل',
  },
  {
    key: 'homeservices',
    href: '/e-services',
    labelEn: 'Home Services',
    labelUr: 'ہوم سروسز',
  },
  {
    key: 'career',
    href: '/career',
    labelEn: 'Careers',
    labelUr: 'کیریئرز',
  },
]

// ─── Specialties Dropdown (Find Doctor Subpages) ──────────────────────────────
export const DOCTOR_SPECIALTIES_NAV = [
  { slug: 'Cardiology', labelEn: 'Cardiology', labelUr: 'امراض قلب' },
  { slug: 'Peads', labelEn: 'Paediatrics & NICU', labelUr: 'امراض اطفال' },
  { slug: 'Obs & Gyane', labelEn: 'Obs & Gynaecology', labelUr: 'امراض نسواں و زچگی' },
  { slug: 'General Surgery', labelEn: 'General & Laparoscopic Surgery', labelUr: 'جنرل سرجری' },
  { slug: 'Orthopedic', labelEn: 'Orthopaedics & Trauma', labelUr: 'ہڈی و جوڑ' },
  { slug: 'Medicine', labelEn: 'Internal Medicine', labelUr: 'شعبہ میڈیسن' },
  { slug: 'Ophthalmology', labelEn: 'Ophthalmology (Eye)', labelUr: 'امراض چشم' },
  { slug: 'ENT', labelEn: 'ENT (Ear, Nose, Throat)', labelUr: 'کان ناک گلا' },
  { slug: 'Urology', labelEn: 'Urology', labelUr: 'یورالوجی' },
  { slug: 'Gastroenterology', labelEn: 'Gastroenterology', labelUr: 'معدہ و جگر' },
  { slug: 'Neurology', labelEn: 'Neurology & Neurosurgery', labelUr: 'امراض دماغ و اعصاب' },
  { slug: 'Dermatology', labelEn: 'Dermatology', labelUr: 'امراض جلد' },
  { slug: 'Dentistry', labelEn: 'Dentistry', labelUr: 'ڈینٹل سرجری' },
  { slug: 'Physiotherapy', labelEn: 'Physiotherapy & Rehab', labelUr: 'فزیوتھراپی' },
  { slug: 'Psychiatry', labelEn: 'Psychiatry & Psychology', labelUr: 'نفسیات' },
  { slug: 'Radiology', labelEn: 'Radiology & Imaging', labelUr: 'ریڈیالوجی' },
]

// ─── 4 Core Services Dropdown Options ─────────────────────────────────────────
export const SERVICES_DROPDOWN_OPTIONS = [
  {
    href: '/emergency',
    labelEn: '24/7 Emergency',
    labelUr: 'ایمرجنسی سروس ۲۴/۷',
    descEn: 'Acute trauma, resuscitation & emergency care',
    descUr: 'چوبیس گھنٹے ہنگامی طبی امداد اور ٹراما نگہداشت',
    badgeEn: '24/7',
    badgeUr: '۲۴/۷',
    icon: Activity,
  },
  {
    href: '/services/diagnostic-centre',
    labelEn: 'Diagnostic Pathology & Labs',
    labelUr: 'تشخیصی پیتھالوجی لیب ۲۴/۷',
    descEn: 'Automated 2-hr results, X-Ray, Ultrasound & Echo',
    descUr: 'خودکار لیب ٹیسٹ، ڈیجیٹل ایکسرے اور الٹراساؤنڈ',
    badgeEn: '24/7',
    badgeUr: '۲۴/۷',
    icon: Clock,
  },
  {
    href: '/services/radiology',
    labelEn: 'Radiology & Imaging',
    labelUr: 'ریڈیالوجی و میڈیکل امیجنگ',
    descEn: 'Digital X-ray, obstetric & color Doppler ultrasound',
    descUr: 'ڈیجیٹل ایکسرے، کلر ڈوپلر اور الٹراساؤنڈ سروسز',
    badgeEn: 'Imaging',
    badgeUr: 'امیجنگ',
    icon: ShieldCheck,
  },
  {
    href: '/services/pharmacy',
    labelEn: '24/7 Clinical Pharmacy',
    labelUr: '۲۴/۷ کلینیکل فارمیسی',
    descEn: 'Verified temperature-controlled medications',
    descUr: 'مستند ادویات اور فارماسسٹ کی زیر نگرانی ترسیل',
    badgeEn: '24/7',
    badgeUr: '۲۴/۷',
    icon: FileText,
  },
]

// ─── Home Services Dropdown Options (R2.4) ──────────────────────────────────
export const HOME_SERVICES_DROPDOWN_OPTIONS = [
  {
    href: 'https://wa.me/923011106666',
    labelEn: 'Home Sampling',
    labelUr: 'ہوم سیمپلنگ',
    subtextEn: 'WhatsApp: 0301-1106666',
    subtextUr: 'واٹس ایپ: 0301-1106666',
    icon: Clock,
  },
  {
    href: 'https://wa.me/923011106666',
    labelEn: 'Medicine Home Delivery',
    labelUr: 'ادویات کی ہوم ڈلیوری',
    subtextEn: 'WhatsApp: 0301-1106666',
    subtextUr: 'واٹس ایپ: 0301-1106666',
    icon: FileText,
  },
]
// Legacy alias to avoid breaking any external imports
export const ESERVICES_DROPDOWN_OPTIONS = HOME_SERVICES_DROPDOWN_OPTIONS


export function Header() {
  const pathname = usePathname()
  const router = useRouter()

  const isUrdu = pathname.startsWith('/ur')
  const isRTL = isUrdu

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isServicesMenuOpen, setIsServicesMenuOpen] = useState(false)
  const [activeNavDropdown, setActiveNavDropdown] = useState<string | null>(null)
  const [isDark, setIsDark] = useState(false)
  const [themePolicy, setThemePolicy] = useState<string>('allow_toggle')
  const [isScrolled, setIsScrolled] = useState(false)
  const [isNavVisible, setIsNavVisible] = useState(true)

  // Sidebar Subpage Accordion State: controls which dropdown sections are open
  const [openSidebarSections, setOpenSidebarSections] = useState<Record<string, boolean>>({
    doctors: false,
    services: false,
    portal: false,
    homeservices: false,
    essential: false,
    hospital: false,
    legal: false,
  })

  const toggleSidebarSection = (key: string) => {
    setOpenSidebarSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const navDropdownTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const handleNavDropdownEnter = (key: string) => {
    if (navDropdownTimeoutRef.current) {
      clearTimeout(navDropdownTimeoutRef.current)
      navDropdownTimeoutRef.current = null
    }
    setActiveNavDropdown(key)
  }

  const handleNavDropdownLeave = () => {
    if (navDropdownTimeoutRef.current) {
      clearTimeout(navDropdownTimeoutRef.current)
    }
    navDropdownTimeoutRef.current = setTimeout(() => {
      setActiveNavDropdown(null)
    }, 180)
  }

  // Click/tap toggle for touch \u0026 pointer devices (Windows touchscreen laptops, tablets)
  const handleNavDropdownToggle = (key: string) => {
    if (navDropdownTimeoutRef.current) {
      clearTimeout(navDropdownTimeoutRef.current)
      navDropdownTimeoutRef.current = null
    }
    setActiveNavDropdown((prev) => (prev === key ? null : key))
  }

  // Cleanup timeout
  useEffect(() => {
    return () => {
      if (navDropdownTimeoutRef.current) {
        clearTimeout(navDropdownTimeoutRef.current)
      }
    }
  }, [])

   // Close dropdowns on outside click (preserves clicks on links/buttons inside dropdowns)
  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (headerRef.current && headerRef.current.contains(e.target as Node)) {
        return
      }
      setActiveNavDropdown(null)
      setIsServicesMenuOpen(false)
    }
    if (isServicesMenuOpen || activeNavDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside, { passive: true })
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [isServicesMenuOpen, activeNavDropdown])

  // Initialize and persist dark mode respecting CMS themePolicy
  useEffect(() => {
    try {
      const policy = document.documentElement.getAttribute('data-theme-policy') || 'allow_toggle'
      setThemePolicy(policy)

      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const applyTheme = () => {
        if (policy === 'force_dark') {
          setIsDark(true)
          document.documentElement.classList.add('dark')
          return
        }
        if (policy === 'force_light') {
          setIsDark(false)
          document.documentElement.classList.remove('dark')
          return
        }

        const stored = localStorage.getItem('raazi-theme')
        // Default is strictly light across all devices/laptops; only go dark if the user explicitly changed it
        const activeDark = stored === 'dark'
        setIsDark(activeDark)
        if (activeDark) {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      }

      applyTheme()

      const handleSystemChange = (e: MediaQueryListEvent) => {
        if (policy !== 'allow_toggle') return
        const stored = localStorage.getItem('raazi-theme')
        // Only react if user has not explicitly set a preference, maintaining light default
        if (stored === 'dark') {
          setIsDark(true)
          document.documentElement.classList.add('dark')
        } else if (stored === 'light') {
          setIsDark(false)
          document.documentElement.classList.remove('dark')
        }
      }

      mediaQuery.addEventListener('change', handleSystemChange)
      return () => mediaQuery.removeEventListener('change', handleSystemChange)
    } catch {
      // restricted storage fallback
    }
  }, [])

  const toggleDarkMode = () => {
    if (themePolicy === 'force_light' || themePolicy === 'force_dark') return
    try {
      if (isDark) {
        document.documentElement.classList.remove('dark')
        localStorage.setItem('raazi-theme', 'light')
        setIsDark(false)
      } else {
        document.documentElement.classList.add('dark')
        localStorage.setItem('raazi-theme', 'dark')
        setIsDark(true)
      }
    } catch {
      setIsDark(!isDark)
    }
  }

  // Scroll visibility management: keep fixed navbar visible during scrolling
  useEffect(() => {
    const onScroll = () => {
      const currentScrollY = window.pageYOffset || document.documentElement.scrollTop || window.scrollY || 0
      setIsScrolled(currentScrollY > 10)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setIsMenuOpen(false)
    setIsSearchOpen(false)
    setIsServicesMenuOpen(false)
    setActiveNavDropdown(null)
  }, [pathname])

  // Close all menus when global event is fired (e.g. stealth staff access modal opened)
  useEffect(() => {
    const handleCloseAll = () => {
      setIsMenuOpen(false)
      setIsSearchOpen(false)
      setIsServicesMenuOpen(false)
      setActiveNavDropdown(null)
    }
    window.addEventListener('close-all-menus', handleCloseAll)
    return () => window.removeEventListener('close-all-menus', handleCloseAll)
  }, [])

  // Fetch live doctors when search modal opens so renames/CMS edits show immediately
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | undefined>(undefined)
  const studio = useLiveStudioContent()

  const topBarEmergencyBadge = pickStudioString(
    studio,
    'topBarEmergencyBadgeEn',
    'topBarEmergencyBadgeUr',
    isUrdu,
    isUrdu ? 'ایمرجنسی — ۲۴/۷' : 'Emergency — 24/7'
  )
  const topBarPhoneDisplay =
    (typeof studio?.topBarPhone === 'string' && studio.topBarPhone.trim()) ||
    (typeof studio?.emergencyPhone === 'string' && studio.emergencyPhone.trim()) ||
    '051-111-122-333'
  const topBarPhoneHref = formatTelHref(topBarPhoneDisplay)
  const topBarWhatsappDisplay = formatWhatsAppDisplay(
    studio?.contactWhatsApp || studio?.whatsappOfficialUrl,
    '0300-5551943'
  )
  const topBarWhatsappHref = formatWhatsAppHref(
    studio?.contactWhatsApp || studio?.whatsappOfficialUrl || '0300-5551943'
  )
  const hmisLabUrl =
    (typeof studio?.hmisLabUrl === 'string' && studio.hmisLabUrl.trim()) ||
    (typeof studio?.portalHmisUrl === 'string' && studio.portalHmisUrl.trim()) ||
    'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx'

  const liveNavPrimary = Array.isArray(studio?.navPrimaryItems) ? studio.navPrimaryItems : []
  const navLabel = (key: string, fallbackEn: string, fallbackUr: string) => {
    const found = liveNavPrimary.find((n: any) => n?.key === key)
    if (found) {
      const lbl = isUrdu ? (found.labelUr || fallbackUr) : (found.labelEn || fallbackEn)
      if (lbl) return String(lbl)
    }
    return isUrdu ? fallbackUr : fallbackEn
  }

  const liveSpecialtiesNav =
    Array.isArray(studio?.specialtiesNavList) && studio.specialtiesNavList.length > 0
      ? studio.specialtiesNavList.filter((s: any) => s && s.enabled !== false)
      : DOCTOR_SPECIALTIES_NAV

  const liveServicesDropdown =
    Array.isArray(studio?.clinicalServicesDropdown) && studio.clinicalServicesDropdown.length > 0
      ? studio.clinicalServicesDropdown.map((srv: any, i: number) => {
          const def = SERVICES_DROPDOWN_OPTIONS[i] || SERVICES_DROPDOWN_OPTIONS[0]!
          return {
            ...def,
            href: srv.href || def.href,
            labelEn: srv.labelEn || def.labelEn,
            labelUr: srv.labelUr || def.labelUr,
            descEn: srv.descEn || def.descEn,
            descUr: srv.descUr || def.descUr,
            badgeEn: srv.badge || def.badgeEn,
            badgeUr: srv.badge || def.badgeUr,
          }
        })
      : SERVICES_DROPDOWN_OPTIONS

  const liveDoorstepCards = resolveDoorstepCards(studio)
  const liveHomeServicesDropdown =
    Array.isArray(studio?.homeServicesDropdown) && studio.homeServicesDropdown.length > 0
      ? studio.homeServicesDropdown.map((item: any, i: number) => {
          const icons = [Clock, FileText, Phone]
          return {
            href: item.href || 'https://wa.me/923011106666',
            labelEn: item.labelEn || 'Home Service',
            labelUr: item.labelUr || 'ہوم سروس',
            subtextEn: item.subtextEn || '',
            subtextUr: item.subtextUr || '',
            icon: icons[i % icons.length] || Clock,
          }
        })
      : HOME_SERVICES_DROPDOWN_OPTIONS

  useEffect(() => {
    if (!isSearchOpen || liveDoctors !== undefined) return
    let cancelled = false
    fetch('/api/public/doctors', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return
        setLiveDoctors(mergeLiveApiDoctorsResponse(DOCTORS_DATA, data))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isSearchOpen, liveDoctors])

  // Focus search input on modal open
  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
  }, [isSearchOpen])

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMenuOpen])

  // Keyboard shortcut listener (Ctrl+K and Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
        return
      }
      if (e.key === 'Escape') {
        setIsServicesMenuOpen(false)
        setActiveNavDropdown(null)
        setIsSearchOpen(false)
        if (isMenuOpen) {
          setIsMenuOpen(false)
          menuButtonRef.current?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isMenuOpen, isSearchOpen, isServicesMenuOpen, activeNavDropdown])

  // Language switch target URLs — strip leading /ur or /en segment so Next.js [locale] internal paths never produce /ur/en/...
  const rawPath = pathname.replace(/^\/(ur|en)(?=\/|$)/, '') || '/'
  const enTarget = rawPath.startsWith('/clinical-reception-portal') ? '/portal/appointments' : rawPath
  const urTarget = rawPath.startsWith('/clinical-reception-portal')
    ? '/ur/portal/appointments'
    : rawPath === '/'
    ? '/ur'
    : `/ur${rawPath}`

  const localizedHref = (href: string) => (isUrdu ? `/ur${href}` : href)

  const isActive = (href: string) => {
    const target = localizedHref(href)
    if (href === '/portal') {
      return pathname === target || pathname === localizedHref('/portal/login')
    }
    return pathname === target || (target !== '/' && target !== '/ur' && pathname.startsWith(`${target}/`))
  }

  // Live search suggestions for search modal (synced with live /api/public/doctors)
  const liveFilteredSuggestions = useMemo(() => {
    return searchCatalog(searchQuery, {
      limit: 8,
      locale: isUrdu ? 'ur' : 'en',
      doctors: liveDoctors && liveDoctors.length > 0 ? liveDoctors : DOCTORS_DATA,
    })
  }, [searchQuery, isUrdu, liveDoctors])

  useEffect(() => {
    setSelectedIndex(0)
  }, [liveFilteredSuggestions])

  const handleSearchSubmit = (e: React.FormEvent | null, term?: string) => {
    e?.preventDefault()
    const q = term ?? searchQuery
    if (q.trim()) {
      router.push(localizedHref(`/search?q=${encodeURIComponent(q.trim())}`))
      setIsSearchOpen(false)
      setSearchQuery('')
    }
  }

  return (
    <>
      <header
        ref={headerRef}
        data-header="sticky"
        className="sticky-header sticky top-0 z-[100] w-full bg-white dark:bg-[#0B0C10] border-b border-[#E4E8EE] dark:border-zinc-800 transition-colors shadow-xs"
        style={{ position: 'sticky', top: 0, zIndex: 100 }}
      >
        
        {/* ── TOP ANNOUNCEMENT & CONTACT BAR ── */}
        <div className={cn('bg-[#052E5C] text-white text-xs px-3 sm:px-6 lg:px-8 border-b border-white/10', isUrdu ? 'py-2.5 leading-relaxed' : 'py-1.5')}>
          <div className="container-site max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
            {/* Left 24/7 indicators */}
            <div className="flex items-center gap-2 sm:gap-4 min-w-0 py-0.5 text-[11px] sm:text-xs">
              <span className="flex items-center gap-1.5 text-rose-300 font-semibold whitespace-nowrap shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse shrink-0" />
                <span className="sm:hidden">{isUrdu ? 'ایمرجنسی ۲۴/۷' : '24/7 ER'}</span>
                <span className="hidden sm:inline">{topBarEmergencyBadge}</span>
              </span>
              <span className="text-white/30 shrink-0 hidden sm:inline">|</span>
              <span className="text-sky-200 font-medium whitespace-nowrap shrink-0 hidden sm:inline">
                {isUrdu ? 'تشخیصی لیب — ۲۴/۷' : 'Diagnostic — 24/7'}
              </span>
              <span className="text-white/30 shrink-0 hidden md:inline">|</span>
              <span className="text-emerald-200 font-medium whitespace-nowrap shrink-0 hidden md:inline-flex">
                {isUrdu ? 'فارمیسی — ۲۴/۷' : 'Pharmacy — 24/7'}
              </span>
            </div>

            {/* Right: Hotline, Language & Theme */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0 text-[11px] sm:text-xs">
              <a
                href={topBarPhoneHref}
                className="btn-tactile-surface font-mono font-bold tracking-tight sm:tracking-wider text-white hover:text-sky-200 flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
                title="Hospital UAN Hotline"
              >
                <Phone className="h-3 w-3 text-rose-400 shrink-0" />
                <span>{topBarPhoneDisplay}</span>
              </a>

              <span className="text-white/30 hidden sm:inline">|</span>

              {/* WhatsApp direct chat link */}
              <a
                href={topBarWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface font-mono font-bold tracking-wider text-emerald-300 hover:text-emerald-100 hidden sm:flex items-center gap-1.5 transition-colors"
                title={isUrdu ? 'واٹس ایپ ہیلپ لائن' : 'Official WhatsApp Helpline'}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>WA: {topBarWhatsappDisplay}</span>
              </a>

              <span className="text-white/30 hidden sm:inline">|</span>

              {/* Feedback Button */}
              <Link
                href={localizedHref('/feedback')}
                className="btn-tactile-surface inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 hover:text-white border border-amber-300/40 text-[10px] sm:text-[11px] font-semibold transition-all shrink-0 active:scale-95"
                title={isUrdu ? 'فیڈبیک و تجاویز' : 'Feedback'}
              >
                <span>{isUrdu ? 'فیڈبیک' : 'Feedback'}</span>
              </Link>

              <span className="text-white/30 hidden sm:inline">|</span>

              {/* Language Switcher */}
              <Link
                href={isUrdu ? enTarget : urTarget}
                className="btn-tactile-surface font-semibold text-white/90 hover:text-white transition-colors"
              >
                {isUrdu ? 'English' : 'اردو'}
              </Link>

              {/* Dark mode button */}
              <button
                type="button"
                onClick={toggleDarkMode}
                className="btn-tactile-surface text-white/80 hover:text-white transition-colors p-0.5 rounded cursor-pointer active:scale-90"
                aria-label="Toggle dark mode"
              >
                {isDark ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-sky-200" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── MAIN NAVIGATION BAR ── */}
        <div className="container-site max-w-7xl 2xl:max-w-[90rem] mx-auto px-3 sm:px-4 lg:px-5 xl:px-6 2xl:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 xl:gap-3 min-w-0">
          
          {/* Logo & Hospital Title */}
          <Link
            href={localizedHref('/')}
            className="flex items-center gap-2 sm:gap-3 shrink-0 focus-visible:outline-none"
          >
            <div
              className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl bg-white p-1 border border-neutral-200 shadow-xs flex items-center justify-center shrink-0"
            >
              <Image
                src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                alt="Al-Khidmat Raazi Hospital Rawalpindi"
                width={48}
                height={48}
                priority
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
            <div className={cn('flex flex-col shrink-0', isRTL ? 'text-right' : 'text-left')}>
              <span className={cn(
                'font-extrabold text-[#0E1626] dark:text-white text-xs sm:text-base leading-tight tracking-tight whitespace-nowrap',
                isUrdu ? 'font-urdu text-sm sm:text-lg' : 'font-heading'
              )}>
                {isUrdu ? 'الخدمت رازی ہسپتال' : 'Al-Khidmat Raazi Hospital'}
              </span>
              <span className={cn(
                'text-[9px] sm:text-[11px] font-semibold tracking-wider whitespace-nowrap hidden xs:inline',
                isUrdu ? 'font-urdu' : 'uppercase'
              )}>
                {isUrdu ? (
                  <>
                    <span className="text-black dark:text-white">راولپنڈی</span>
                    <span className="text-[#0061af] dark:text-sky-400"> · غیر منافع بخش طبی خدمت</span>
                  </>
                ) : (
                  <>
                    <span className="text-black dark:text-white">Rawalpindi</span>
                    <span className="text-[#0061af] dark:text-sky-400"> · Not-for-Profit</span>
                  </>
                )}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Row (hidden below lg - R2.1a single line whitespace-nowrap) */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 whitespace-nowrap shrink-0" aria-label="Main Navigation">
            {/* 1. Home */}
            <Link
              href={localizedHref('/')}
              className={cn(
                'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
                isActive('/')
                  ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                  : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                isUrdu && 'font-urdu text-sm'
              )}
            >
              {navLabel('home', 'Home', 'مرکز')}
            </Link>

            {/* 2. Find Doctor (with Specialties Dropdown) */}
            <div
              className="relative"
              onMouseEnter={() => handleNavDropdownEnter('doctors')}
              onMouseLeave={handleNavDropdownLeave}
            >
              <div className="flex items-center">
                <Link
                  href={localizedHref('/doctors')}
                  className={cn(
                    'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-l-xl text-xs font-bold transition-all flex items-center whitespace-nowrap',
                    isActive('/doctors')
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                      : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="whitespace-nowrap">{navLabel('doctors', 'Consultants', 'کنسلٹنٹس')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleNavDropdownToggle('doctors')}
                  aria-expanded={activeNavDropdown === 'doctors'}
                  aria-label={isUrdu ? 'کنسلٹنٹس ڈراپ ڈاؤن' : 'Toggle consultants dropdown'}
                  className={cn(
                    'btn-tactile-surface p-1.5 rounded-r-xl text-xs transition-all cursor-pointer shrink-0 -ml-0.5',
                    activeNavDropdown === 'doctors'
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60'
                      : 'text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60'
                  )}
                >
                  <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', activeNavDropdown === 'doctors' && 'rotate-180')} />
                </button>
              </div>

              {/* Specialties Hover Menu */}
              <AnimatePresence>
                {activeNavDropdown === 'doctors' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      'absolute top-full mt-1 w-80 rounded-2xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 shadow-xl p-3 z-50',
                      isRTL ? 'right-0' : 'left-0'
                    )}
                  >
                    <div className="pb-2 mb-2 border-b border-neutral-100 dark:border-zinc-800 flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800 dark:text-white">
                        {isUrdu ? 'طبی شعبہ جات' : 'Clinical Specialties'}
                      </span>
                      <Link
                        href={localizedHref('/doctors')}
                        className="text-[11px] font-bold text-[#0061af] dark:text-sky-400 hover:underline"
                      >
                        {isUrdu ? 'تمام دیکھیں ↗' : 'View All ↗'}
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-1 max-h-72 overflow-y-auto custom-modal-scrollbar text-xs">
                      {liveSpecialtiesNav.map((spec: any) => (
                        <Link
                          key={spec.slug}
                          href={localizedHref(`/doctors?specialty=${encodeURIComponent(spec.slug)}`)}
                          className="p-1.5 rounded-lg hover:bg-neutral-50 dark:hover:bg-zinc-800/70 text-neutral-700 dark:text-zinc-300 hover:text-[#0061af] dark:hover:text-sky-400 truncate transition-colors"
                        >
                          {isUrdu ? spec.labelUr : spec.labelEn}
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Services (with 7 Core Services Dropdown) */}
            <div
              className="relative"
              onMouseEnter={() => handleNavDropdownEnter('services')}
              onMouseLeave={handleNavDropdownLeave}
            >
              <div className="flex items-center">
                <Link
                  href={localizedHref('/services')}
                  className={cn(
                    'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-l-xl text-xs font-bold transition-all flex items-center whitespace-nowrap',
                    isActive('/services')
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                      : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span>{navLabel('services', 'Services', 'طبی خدمات')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleNavDropdownToggle('services')}
                  aria-expanded={activeNavDropdown === 'services'}
                  aria-label={isUrdu ? 'طبی خدمات ڈراپ ڈاؤن' : 'Toggle services dropdown'}
                  className={cn(
                    'btn-tactile-surface p-1.5 rounded-r-xl text-xs transition-all cursor-pointer shrink-0 -ml-0.5',
                    activeNavDropdown === 'services'
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60'
                      : 'text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60'
                  )}
                >
                  <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', activeNavDropdown === 'services' && 'rotate-180')} />
                </button>
              </div>

              {/* 7 Services Hover Menu — Expanded width, zero horizontal scrollbar */}
              <AnimatePresence>
                {activeNavDropdown === 'services' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      'absolute top-full mt-1.5 w-[420px] sm:w-[460px] max-w-[calc(100vw-2rem)] max-h-[min(460px,calc(100vh-110px))] rounded-2xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 shadow-xl p-3 sm:p-3.5 z-50 flex flex-col overflow-hidden',
                      isRTL ? 'right-0' : 'left-0'
                    )}
                  >
                    <div className="pb-2.5 mb-2 border-b border-neutral-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
                      <span className="text-xs font-bold text-neutral-800 dark:text-white">
                        {isUrdu ? 'بنیادی ہسپتال خدمات' : 'Core Hospital Services'}
                      </span>
                      <Link
                        href={localizedHref('/services')}
                        className="text-[11px] font-bold text-[#0061af] dark:text-sky-400 hover:underline"
                      >
                        {isUrdu ? 'تمام خدمات ↗' : 'All Services ↗'}
                      </Link>
                    </div>
                    <div className="space-y-1 overflow-y-auto overflow-x-hidden max-h-[360px] custom-modal-scrollbar pr-1 w-full [scrollbar-width:thin]">
                      {liveServicesDropdown.map((srv: any) => (
                        <Link
                          key={srv.href}
                          href={localizedHref(srv.href)}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-zinc-800/70 transition-colors w-full min-w-0"
                        >
                          <div className="h-8.5 w-8.5 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-[#0061af] dark:text-sky-400 flex items-center justify-center shrink-0">
                            <srv.icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1 overflow-hidden">
                            <div className="text-xs font-bold text-neutral-900 dark:text-white flex items-center justify-between gap-2">
                              <span className="truncate">{isUrdu ? srv.labelUr : srv.labelEn}</span>
                              <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400 shrink-0">
                                {isUrdu ? srv.badgeUr : srv.badgeEn}
                              </span>
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-zinc-400 truncate mt-0.5">
                              {isUrdu ? srv.descUr : srv.descEn}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. Patient Portal */}
            <Link
              href={localizedHref('/portal')}
              className={cn(
                'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
                isActive('/portal')
                  ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                  : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                isUrdu && 'font-urdu text-sm'
              )}
            >
              {navLabel('portal', 'Patient Portal', 'مریض پورٹل')}
            </Link>

            {/* 5. Home Services (Home Sampling & Medicine Delivery - R2.1c, R2.4) */}
            <div
              className="relative"
              onMouseEnter={() => handleNavDropdownEnter('homeservices')}
              onMouseLeave={handleNavDropdownLeave}
            >
              <div className="flex items-center">
                <Link
                  href={localizedHref('/e-services')}
                  className={cn(
                    'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-l-xl text-xs font-bold transition-all flex items-center whitespace-nowrap cursor-pointer',
                    isActive('/e-services') || activeNavDropdown === 'homeservices'
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                      : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="whitespace-nowrap">{navLabel('homeservices', 'Home Services', 'ہوم سروسز')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleNavDropdownToggle('homeservices')}
                  aria-expanded={activeNavDropdown === 'homeservices'}
                  aria-label={isUrdu ? 'ہوم سروسز ڈراپ ڈاؤن' : 'Toggle home services dropdown'}
                  className={cn(
                    'btn-tactile-surface p-1.5 rounded-r-xl text-xs transition-all cursor-pointer shrink-0 -ml-0.5',
                    activeNavDropdown === 'homeservices'
                      ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60'
                      : 'text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60'
                  )}
                >
                  <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', activeNavDropdown === 'homeservices' && 'rotate-180')} />
                </button>
              </div>

              <AnimatePresence>
                {activeNavDropdown === 'homeservices' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      'absolute top-full mt-1 w-72 rounded-2xl bg-white dark:bg-[#121216] border border-[#E4E8EE] dark:border-zinc-800 shadow-xl p-2.5 z-50',
                      isRTL ? 'right-0' : 'left-0'
                    )}
                  >
                    {liveHomeServicesDropdown.map((item: any) => (
                      <a
                        key={`${item.labelEn}-${item.href}`}
                        href={item.href}
                        target={String(item.href).startsWith('http') ? '_blank' : undefined}
                        rel={String(item.href).startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-zinc-800/70 transition-colors group cursor-pointer"
                      >
                        <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <item.icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-neutral-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {isUrdu ? item.labelUr : item.labelEn}
                          </div>
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            {isUrdu ? item.subtextUr : item.subtextEn}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 opacity-40 text-neutral-400 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                      </a>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 6. Careers */}
            <Link
              href={localizedHref('/career')}
              className={cn(
                'btn-tactile-surface px-2 xl:px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
                isActive('/career')
                  ? 'text-[#0061af] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/60 shadow-2xs'
                  : 'text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                isUrdu && 'font-urdu text-sm'
              )}
            >
              {navLabel('career', 'Careers', 'کیریئرز')}
            </Link>
          </nav>

          {/* Action cluster on right */}
          <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            
            {/* Search Icon-Only Button (R2.1b - smaller footprint, opens search experience) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="btn-tactile-surface flex items-center justify-center h-9 w-9 rounded-xl text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              aria-label={isUrdu ? 'تلاش کریں' : 'Search catalog'}
              title={isUrdu ? 'تلاش کریں' : 'Search'}
            >
              <Search className="w-4 h-4 shrink-0" />
            </button>

            {/* Appointment Button: Visible on xl+ to maintain clean single-line header without overflow on smaller desktop */}
            <Link
              href={localizedHref('/appointments')}
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }
              }}
              className={cn(
                'group btn-awwwards-glass hidden xl:inline-flex items-center gap-1.5 h-9 px-2.5 xl:px-3 rounded-xl text-xs font-bold text-[#0061af] dark:text-sky-300 transition-all duration-200 shrink-0 whitespace-nowrap',
                isUrdu && 'font-urdu text-xs'
              )}
              title={isUrdu ? 'ملاقات کا وقت لیں' : 'Appointment'}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="whitespace-nowrap">{isUrdu ? 'اپوائنٹمنٹ' : 'Appointment'}</span>
            </Link>

            {/* Lab Report Button: Visible on xl+ or tablets, hidden on lg to guarantee zero header overflow */}
            <a
              href={hmisLabUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'group btn-awwwards-primary hidden xl:inline-flex items-center gap-1.5 h-9 px-2.5 xl:px-3 rounded-xl text-xs font-bold text-white transition-all duration-200 shrink-0',
                isUrdu && 'font-urdu text-xs'
              )}
              title={isUrdu ? 'آن لائن لیب رپورٹ حاصل کریں' : 'Access Online Lab Reports'}
            >
              <FileText className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span>{isUrdu ? 'لیب رپورٹ' : 'Lab Report'}</span>
              <ExternalLink className="w-3 h-3 opacity-80 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            {/* Mobile / Sidebar Hamburger Trigger */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="btn-awwwards-glass flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-xl text-neutral-800 dark:text-white cursor-pointer active:scale-95 shrink-0 lg:ms-1"
              aria-label={isUrdu ? 'مینو کھولیں' : 'Open Navigation Sidebar'}
            >
              <Menu className="w-5 h-5 transition-transform duration-200 hover:rotate-90" />
            </button>

          </div>
        </div>

      </header>

      {/* ── INTERACTIVE SIDEBAR DRAWER (WITH COLLAPSIBLE SUBPAGE DROPDOWNS) ── */}
      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-[150] flex justify-end">
            
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
              aria-hidden="true"
            />

            {/* Sidebar Drawer Panel */}
            <motion.aside
              initial={{ x: isRTL ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? '-100%' : '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'relative w-full max-w-sm sm:max-w-md h-full bg-white dark:bg-[#121216] border-s border-[#E4E8EE] dark:border-zinc-800 shadow-2xl flex flex-col z-10 overflow-hidden',
                isRTL && 'border-s-0 border-e'
              )}
              aria-label="Navigation Sidebar"
            >
              
              {/* Sidebar Header */}
              <div className="p-4 sm:p-5 border-b border-[#E4E8EE] dark:border-zinc-800 flex items-center justify-between bg-neutral-50 dark:bg-zinc-900/60">
                <div className="flex items-center gap-3">
                  <div
                    data-staff-trigger="true"
                    className="h-10 w-10 rounded-xl bg-white p-1 border border-neutral-200 shadow-xs flex items-center justify-center cursor-pointer select-none active:scale-95 transition-transform"
                    title="Raazi Hospital Staff Trigger"
                  >
                    <Image
                      src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                      alt="Al-Khidmat Raazi Hospital Logo"
                      width={40}
                      height={40}
                      priority
                      unoptimized
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className={cn('text-sm font-bold text-neutral-900 dark:text-white', isUrdu && 'font-urdu-heading')}>
                      {isUrdu ? 'الخدمت رازی ہسپتال' : 'Al-Khidmat Raazi Hospital'}
                    </h2>
                    <span className="text-[10px] text-neutral-500 dark:text-zinc-400 block font-mono">
                      Rawalpindi
                    </span>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  className="btn-tactile-surface p-2 rounded-xl bg-neutral-200/60 dark:bg-zinc-800 hover:bg-neutral-300 dark:hover:bg-zinc-700 text-neutral-700 dark:text-zinc-200 transition-colors cursor-pointer active:scale-90"
                  aria-label="Close sidebar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>


              {/* Scrollable Nav Items with Dropdown Subpages */}
              <div className="flex-1 overflow-y-auto custom-modal-scrollbar p-4 space-y-2">
                
                {/* 1. Direct Link: Home */}
                <Link
                  href={localizedHref('/')}
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-xl font-bold text-xs transition-colors',
                    isActive('/')
                      ? 'bg-blue-50 dark:bg-sky-950/60 text-[#0061af] dark:text-sky-300'
                      : 'text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <Home className="w-4 h-4 text-[#0061af] shrink-0" />
                  <span>{isUrdu ? 'مرکز (ہوم پیج)' : 'Home'}</span>
                </Link>

                {/* Appointment (Priority CTA in Mobile Drawer) */}
                <Link
                  href={localizedHref('/appointments')}
                  onClick={() => {
                    setIsMenuOpen(false)
                    if (typeof window !== 'undefined') {
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                  }}
                  className={cn(
                    'group btn-awwwards-glass flex items-center justify-between p-3 rounded-xl font-bold text-xs active:scale-98 text-[#0061af] dark:text-sky-300 transition-all duration-200',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#0061af] group-hover:scale-110 transition-transform duration-200 shrink-0" />
                    <span className="whitespace-nowrap">{isUrdu ? 'اپوائنٹمنٹ' : 'Appointment'}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
                </Link>

                {/* Lab Report (Direct Link in Mobile Drawer - R2.5) */}
                <a
                  href="http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'group btn-awwwards-primary flex items-center justify-between p-3 rounded-xl font-bold text-xs text-white transition-all duration-200',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-white group-hover:scale-110 transition-transform duration-200 shrink-0" />
                    <span>{isUrdu ? 'آن لائن لیب رپورٹ حاصل کریں' : 'Online Lab Reports'}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
                </a>

                {/* 24/7 Emergency & Trauma (Priority Link in Mobile Drawer) */}
                <Link
                  href={localizedHref('/emergency')}
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'group btn-awwwards-crimson flex items-center justify-between p-3 rounded-xl font-bold text-xs text-white transition-all duration-200 active:scale-98',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-white group-hover:scale-110 transition-transform duration-200 shrink-0" />
                    <span>{isUrdu ? 'ایمرجنسی و ٹراما سینٹر (۲۴/۷)' : '24/7 Emergency & Trauma'}</span>
                  </span>
                  <span className="font-mono text-[10px] bg-white/20 px-1.5 py-0.5 rounded">{topBarPhoneDisplay}</span>
                </Link>

                {/* Feedback (Priority Link in Mobile Drawer) */}
                <Link
                  href={localizedHref('/feedback')}
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'group flex items-center justify-between p-3 rounded-xl font-bold text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all duration-200 active:scale-98',
                    isUrdu && 'font-urdu text-sm'
                  )}
                >
                  <span className="flex items-center">
                    <span>{isUrdu ? 'فیڈبیک' : 'Feedback'}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-all duration-200" />
                </Link>

                {/* 2. DROPDOWN: Find Doctor & Specialties */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('doctors')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Stethoscope className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'ڈاکٹرز و طبی شعبہ جات' : 'Find Doctor & Specialties'}</span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.doctors && 'rotate-180 text-[#0061af]'
                    )} />
                  </button>

                  {/* Subpages Container */}
                  <AnimatePresence>
                    {openSidebarSections.doctors && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80"
                      >
                        {/* Primary link: All Consultants Directory */}
                        <Link
                          href={localizedHref('/doctors')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 dark:bg-sky-950/40 text-[#0061af] dark:text-sky-300 font-bold text-xs hover:bg-blue-100 dark:hover:bg-sky-950/80 transition-colors"
                        >
                          <span>{isUrdu ? 'تمام کنسلٹنٹس ڈائریکٹری' : 'All Consultants Directory'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>

                        {/* Doctor Timings Link */}
                        <Link
                          href={localizedHref('/doctor-timings')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{isUrdu ? 'او پی ڈی شفٹ و ڈاکٹرز کے اوقات' : 'Doctor Timings & OPD Schedule'}</span>
                          </span>
                          <span className="font-mono text-[9px] text-neutral-400">8AM–10PM</span>
                        </Link>

                        {/* Top Specialties Sub-List */}
                        <div className="pt-1.5 mt-1 border-t border-neutral-100 dark:border-zinc-800">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-zinc-500 px-2 block mb-1">
                            {isUrdu ? 'شعبہ وار براؤز کریں' : 'Filter by Specialty'}
                          </span>
                          <div className="grid grid-cols-1 gap-0.5 max-h-56 overflow-y-auto custom-modal-scrollbar">
                            {liveSpecialtiesNav.map((spec: any) => (
                              <Link
                                key={spec.slug}
                                href={localizedHref(`/doctors?specialty=${encodeURIComponent(spec.slug)}`)}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center justify-between px-2 py-1.5 rounded-md text-neutral-600 dark:text-zinc-400 hover:text-[#0061af] dark:hover:text-sky-300 hover:bg-neutral-50 dark:hover:bg-zinc-800/40 text-xs transition-colors"
                              >
                                <span>{isUrdu ? spec.labelUr : spec.labelEn}</span>
                                <ChevronRight className="w-3 h-3 opacity-40" />
                              </Link>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 3. DROPDOWN: Clinical Services */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('services')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Activity className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'طبی خدمات و شعبہ جات' : 'Clinical Services'}</span>
                      <span className="font-mono text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                        24/7
                      </span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.services && 'rotate-180 text-[#0061af]'
                    )} />
                  </button>

                  <AnimatePresence>
                    {openSidebarSections.services && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80"
                      >
                        <Link
                          href={localizedHref('/services')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 dark:bg-sky-950/40 text-[#0061af] dark:text-sky-300 font-bold text-xs hover:bg-blue-100 transition-colors"
                        >
                          <span>{isUrdu ? 'تمام طبی خدمات کا جائزہ' : 'All Hospital Services Overview'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>

                        <Link
                          href={localizedHref('/departments')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Stethoscope className="w-3.5 h-3.5 text-[#0061af] shrink-0" />
                            <span>{isUrdu ? 'طبی شعبہ جات ڈائریکٹری' : 'Clinical Departments Directory'}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>

                        {liveServicesDropdown.map((srv: any) => (
                          <Link
                            key={srv.href}
                            href={localizedHref(srv.href)}
                            onClick={() => setIsMenuOpen(false)}
                            className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-xs transition-colors"
                          >
                            <span className="flex items-center gap-2">
                              <srv.icon className="w-3.5 h-3.5 text-[#0061af] shrink-0" />
                              <span className="font-semibold">{isUrdu ? srv.labelUr : srv.labelEn}</span>
                            </span>
                            <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-500">
                              {srv.badgeEn}
                            </span>
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Essential Care (Moved from homepage to drawer per R2.3 & R2.5) */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('essential')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{isUrdu ? 'ضروری طبی نگہداشت (Essential Care)' : 'Essential Patient Care'}</span>
                      <span className="font-mono text-[9px] px-1.5 py-0.2 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                        24/7
                      </span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.essential && 'rotate-180 text-rose-500'
                    )} />
                  </button>

                  <AnimatePresence>
                    {openSidebarSections.essential && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80 text-xs"
                      >
                        <Link
                          href={localizedHref('/emergency')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-rose-700 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/30 font-bold hover:bg-rose-100 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>{isUrdu ? 'ایمرجنسی و ٹراما سینٹر (۲۴/۷)' : '24/7 Emergency & Trauma'}</span>
                          </span>
                          <span className="font-mono text-[9px]">051-111-122-333</span>
                        </Link>
                        <Link
                          href={localizedHref('/services/diagnostic-centre')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'تشخیصی پیتھالوجی لیب و ایکسرے' : 'Pathology Labs & Diagnostics'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/services/pharmacy')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? '۲۴/۷ کلینیکل فارمیسی' : '24/7 Clinical Pharmacy'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/services/radiology')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'ریڈیالوجی و میڈیکل امیجنگ' : 'Radiology & Medical Imaging'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 4. DROPDOWN: Home Services (R2.4 & R2.5) */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('homeservices')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{isUrdu ? 'ہوم سروسز (گھر پر سہولیات)' : 'Home Services'}</span>
                      <span className="font-mono text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                        Doorstep
                      </span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.homeservices && 'rotate-180 text-emerald-600'
                    )} />
                  </button>

                  <AnimatePresence>
                    {openSidebarSections.homeservices && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80 text-xs"
                      >
                        <Link
                          href={localizedHref('/e-services')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs hover:bg-emerald-100 transition-colors"
                        >
                          <span>{isUrdu ? 'تمام ہوم سروسز کا جائزہ' : 'All Home Services Overview'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>

                        {liveDoorstepCards.map((dc, dcIdx) => {
                          const { phone: dcPhone, ext: dcExt } = splitPhoneAndExt(dc.phone)
                          const targetHref = dcPhone ? formatTelHref(dc.phone) : formatWhatsAppHref(dc.whatsapp)
                          const isExternal = targetHref.startsWith('http')
                          const displayNum = dcPhone || dc.whatsapp
                          const Icons = [Clock, FileText, Phone]
                          const DcIcon = Icons[dcIdx % Icons.length] || Phone
                          return (
                            <div key={dc.id || dcIdx} className="space-y-1">
                              <a
                                href={targetHref}
                                target={isExternal ? '_blank' : undefined}
                                rel={isExternal ? 'noopener noreferrer' : undefined}
                                onClick={() => setIsMenuOpen(false)}
                                className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                              >
                                <span className="flex items-center gap-2">
                                  <DcIcon className={cn('w-3.5 h-3.5', dcIdx === 2 ? 'text-blue-600' : 'text-emerald-600')} />
                                  <span>{isUrdu ? dc.titleUr : dc.titleEn}{displayNum ? ` (${displayNum})` : ''}</span>
                                </span>
                                {dcExt ? (
                                  <span className="text-[10px] text-neutral-400">{dcExt}</span>
                                ) : (
                                  <ExternalLink className="w-3.5 h-3.5 opacity-40 text-neutral-400" />
                                )}
                              </a>
                              {dcPhone && dc.whatsapp && (
                                <a
                                  href={formatWhatsAppHref(dc.whatsapp)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setIsMenuOpen(false)}
                                  className="flex items-center justify-between px-2 py-1 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 text-[11px] font-semibold transition-colors"
                                >
                                  <span>{isUrdu ? dc.titleUr : dc.titleEn} WA ({dc.whatsapp})</span>
                                  <ExternalLink className="w-3 h-3 opacity-50" />
                                </a>
                              )}
                            </div>
                          )
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 5. DROPDOWN: Patient Portal & Guide */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('portal')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <HeartHandshake className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'مریض پورٹل و رہنمائی' : 'Patient Portal & Guide'}</span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.portal && 'rotate-180 text-[#0061af]'
                    )} />
                  </button>

                  <AnimatePresence>
                    {openSidebarSections.portal && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80 text-xs"
                      >
                        <Link
                          href={localizedHref('/portal')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 dark:bg-sky-950/40 text-[#0061af] dark:text-sky-300 font-bold text-xs hover:bg-blue-100 transition-colors"
                        >
                          <span>{isUrdu ? 'پورٹل ڈیش بورڈ' : 'Patient Portal Dashboard'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>

                        {/* Legacy Lab Report Link */}
                        <a
                          href={hmisLabUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setIsMenuOpen(false)}
                          className="group btn-awwwards-emerald flex items-center justify-between p-2.5 rounded-xl text-white font-bold text-xs transition-all duration-200 active:scale-98"
                        >
                          <span className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-emerald-100 transition-transform duration-200 group-hover:scale-110" />
                            <span>{isUrdu ? 'آن لائن لیب رپورٹ پورٹل' : 'Online Lab Reports Portal'}</span>
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </a>

                        {/* Appointments */}
                        <Link
                          href={localizedHref('/appointments')}
                          onClick={() => {
                            setIsMenuOpen(false)
                            if (typeof window !== 'undefined') {
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }
                          }}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{isUrdu ? 'اپوائنٹمنٹ و ٹوکن رہنمائی' : 'Book Appointment / Token Desk'}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>

                        {/* Patient Guide */}
                        <Link
                          href={localizedHref('/patient-guide')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{isUrdu ? 'ہسپتال آمد سے قبل رہنمائی' : 'Patient & Visitor Guide'}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>

                        {/* Patient Rights */}
                        <Link
                          href={localizedHref('/legal/patient-rights')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Shield className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{isUrdu ? 'مریض کے حقوق اور چارٹر' : 'Patient Rights & Charter'}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>

                        {/* Complaints */}
                        <Link
                          href={localizedHref('/legal/complaints')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <AlertCircle className="w-3.5 h-3.5 text-neutral-400" />
                            <span>{isUrdu ? 'شکایات و آراء سیل' : 'Complaints & Feedback'}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* ── SECTIONS REMOVED FROM NAVBAR: FULLY STRUCTURED IN SIDEBAR ── */}
                <div className="pt-2 pb-1 space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-zinc-500">
                    {isUrdu ? 'ہسپتال کے اہم شعبے و معلومات' : 'Hospital Overview & Information'}
                  </div>

                  {/* About Us */}
                  <Link
                    href={localizedHref('/about')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Building2 className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'ہمارے بارے میں (ویژن و مشن)' : 'About Al-Khidmat Raazi'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Our Management (BB.1) */}
                  <Link
                    href={localizedHref('/management')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'ہماری انتظامیہ' : 'Our Management'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Campus Blocks & Map */}
                  <Link
                    href={localizedHref('/locations')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{isUrdu ? 'کیمپس بلاکس و لوکیشن نقشہ (R-1 تا R-10)' : 'Campus Locations & Map (R-1 to R-10)'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Clinical Departments Directory */}
                  <Link
                    href={localizedHref('/departments')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Stethoscope className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'طبی شعبہ جات ڈائریکٹری' : 'Clinical Departments Directory'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Careers */}
                  <Link
                    href={localizedHref('/career')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Briefcase className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>{isUrdu ? 'کیریئر و ملازمت کے مواقع' : 'Careers & Opportunities'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Contact Us */}
                  <Link
                    href={localizedHref('/contact')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{isUrdu ? 'رابطہ و ایمرجنسی ہاٹ لائن' : 'Contact & Emergency Helpline'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Impact & Welfare (Vision 2030) */}
                  <Link
                    href={localizedHref('/impact')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <HeartHandshake className="w-4 h-4 text-blue-500 shrink-0" />
                      <span>{isUrdu ? 'امپیکٹ رپورٹ و ویژن ۲۰۳۰' : 'Impact & Vision 2030'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Clinical Photo Gallery */}
                  <Link
                    href={localizedHref('/gallery')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Camera className="w-4 h-4 text-purple-500 shrink-0" />
                      <span>{isUrdu ? 'کلینیکل فوٹو گیلری' : 'Clinical Photo Gallery'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* News and Articles */}
                  <Link
                    href={localizedHref('/news')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span>{isUrdu ? 'خبریں اور مضامین' : 'News & Articles'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Licenses & Accreditations (PHC & ISO) */}
                  <Link
                    href={localizedHref('/licenses')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>{isUrdu ? 'پی ایچ سی و آئی ایس او لائسنس' : 'Licenses & Accreditations (PHC & ISO)'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>

                  {/* Donation Policy & Meezan Bank Accounts */}
                  <Link
                    href={localizedHref('/legal/donation-policy')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{isUrdu ? 'عطیات، زکوٰۃ و میزان بینک اکاؤنٹس' : 'Donation Policy & Meezan Bank'}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                  </Link>
                </div>

                {/* 6. DROPDOWN: Legal & Compliance */}
                <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSidebarSection('legal')}
                    className={cn(
                      'w-full flex items-center justify-between p-3 font-bold text-xs bg-neutral-50 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 text-neutral-900 dark:text-white transition-colors cursor-pointer',
                      isUrdu && 'font-urdu text-sm'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#0061af] shrink-0" />
                      <span>{isUrdu ? 'قانونی پالیسیز و ڈسکلیمر' : 'Legal & Compliance'}</span>
                    </span>
                    <ChevronDown className={cn(
                      'w-4 h-4 text-neutral-400 transition-transform duration-200',
                      openSidebarSections.legal && 'rotate-180 text-[#0061af]'
                    )} />
                  </button>

                  <AnimatePresence>
                    {openSidebarSections.legal && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-2 space-y-1 bg-white dark:bg-[#121216] border-t border-neutral-200/80 dark:border-zinc-800/80 text-xs"
                      >
                        <Link
                          href={localizedHref('/legal/privacy')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'پرائیویسی پالیسی' : 'Privacy Policy'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/terms')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'استعمال کی شرائط' : 'Terms of Service'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/patient-rights')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'حقوق مریضاں' : 'Patient Rights'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/medical-disclaimer')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'طبی ڈسکلیمر' : 'Medical Disclaimer'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/emergency-disclaimer')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'ہنگامی ڈسکلیمر' : 'Emergency Disclaimer'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/complaints')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'شکایات کا ازالہ' : 'Complaints & Grievances'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/accessibility')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'رسائی و سہولیات' : 'Accessibility Statement'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        <Link
                          href={localizedHref('/legal/donation-policy')}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center justify-between p-2 rounded-lg text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800/60 font-semibold transition-colors"
                        >
                          <span>{isUrdu ? 'عطیات و زکوٰۃ پالیسی' : 'Donation & Zakat Policy'}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Direct Donate & WhatsApp Buttons in Sidebar */}
                <div className="pt-2 space-y-2">
                  <Link
                    href={localizedHref('/donate')}
                    onClick={() => setIsMenuOpen(false)}
                    className="group btn-awwwards-crimson flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition-all active:scale-98"
                  >
                    <Heart className="w-4 h-4 fill-white transition-transform duration-200 group-hover:scale-110" />
                    <span>{isUrdu ? 'عطیات دیں (صدقہ و زکوٰۃ)' : 'Donate Now (Zakat Eligible)'}</span>
                  </Link>

                  <a
                    href={topBarWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs shadow-md transition-all active:scale-98"
                  >
                    <svg viewBox="0 0 32 32" className="w-4 h-4 fill-white shrink-0">
                      <path d="M16 3C8.82 3 3 8.82 3 16c0 2.58.75 4.98 2.05 7L3 29l6.23-1.99C11.16 28.28 13.51 29 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z" />
                    </svg>
                    <span>
                      {isUrdu ? `واٹس ایپ پر فوری رابطہ (${topBarWhatsappDisplay})` : `WhatsApp Chat (${topBarWhatsappDisplay})`}
                    </span>
                  </a>
                </div>

              </div>

              {/* Sidebar Footer: UAN dialer + Language + Theme */}
              <div className="p-4 border-t border-[#E4E8EE] dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900/60 flex items-center justify-between text-xs">
                <a
                  href={topBarPhoneHref}
                  className="btn-tactile-surface flex items-center gap-1.5 font-mono font-bold text-[#0061af] dark:text-sky-400 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C8102E]" />
                  <span>{topBarPhoneDisplay}</span>
                </a>

                <div className="flex items-center gap-3">
                  <Link
                    href={isUrdu ? enTarget : urTarget}
                    onClick={() => setIsMenuOpen(false)}
                    className="btn-tactile-surface font-bold text-neutral-700 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white"
                  >
                    {isUrdu ? 'English' : 'اردو'}
                  </Link>
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    className="btn-tactile-surface p-1 rounded text-neutral-600 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-800 cursor-pointer active:scale-90"
                    aria-label="Toggle theme"
                  >
                    {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-sky-400" />}
                  </button>
                </div>
              </div>

            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── COMMAND PALETTE SEARCH MODAL (CTRL+K) ── */}
      <AnimatePresence>
        {isSearchOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hospital Search"
            className="fixed inset-0 z-[160] flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl bg-white dark:bg-[#121216] rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Search input field */}
              <div className="p-4 border-b border-[#E4E8EE] dark:border-zinc-800 flex items-center gap-3">
                <Search className="w-5 h-5 text-neutral-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearchSubmit(e)
                    }
                  }}
                  placeholder={
                    isUrdu
                      ? 'ڈاکٹر کا نام، شعبہ، بیماری یا سروس تلاش کریں…'
                      : 'Search doctors, departments, timings, or services...'
                  }
                  className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none placeholder-neutral-400"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="text-xs px-2 py-1 rounded-md bg-neutral-100 dark:bg-zinc-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  ESC
                </button>
              </div>

              {/* Suggestions List */}
              <div className="p-2 max-h-80 overflow-y-auto custom-modal-scrollbar space-y-1">
                {liveFilteredSuggestions.length > 0 ? (
                  liveFilteredSuggestions.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.url.startsWith('http')) {
                          window.open(item.url, '_blank', 'noopener,noreferrer')
                        } else {
                          router.push(localizedHref(item.url))
                        }
                        setIsSearchOpen(false)
                        setSearchQuery('')
                      }}
                      className={cn(
                        'w-full p-2.5 rounded-xl text-start flex items-center justify-between text-xs transition-colors cursor-pointer',
                        idx === selectedIndex
                          ? 'bg-blue-50 dark:bg-sky-950/60 text-[#0061af] dark:text-sky-300 font-bold'
                          : 'text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/60'
                      )}
                    >
                      <div>
                        <div className="font-semibold">{isUrdu ? item.titleUr : item.titleEn.replace(/^MS\s+/i, 'Ms ')}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-zinc-400 truncate max-w-md">
                          {isUrdu ? item.subtitleUr : item.subtitleEn}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0 ms-2" />
                    </button>
                  ))
                ) : (
                  <div className="py-8 text-center text-xs text-neutral-500 dark:text-zinc-400">
                    {searchQuery.trim()
                      ? (isUrdu ? 'کوئی نتیجہ نہیں ملا' : 'No matching results found.')
                      : (isUrdu ? 'کوئی بھی ڈاکٹر یا شعبہ تلاش کرنے کے لیے ٹائپ کریں' : 'Type to search doctors, specialties, or clinical wards.')}
                  </div>
                )}
              </div>

              {/* Search Modal Footer */}
              <div className="p-3 bg-neutral-50 dark:bg-zinc-900/60 border-t border-[#E4E8EE] dark:border-zinc-800 flex items-center justify-between text-[11px] text-neutral-500 dark:text-zinc-400">
                <span>
                  {isUrdu ? 'مکمل تلاش کے لیے Enter دبائیں' : 'Press Enter for comprehensive search'}
                </span>
                <span className="font-mono">{isUrdu ? 'کنسلٹنٹس اور ماہرین' : 'Consultants & Specialists'}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── STEALTH HOSPITAL STAFF ACCESS GATEWAY ── */}
      <StealthStaffAccessModal locale={isUrdu ? 'ur' : 'en'} />
    </>
  )
}
