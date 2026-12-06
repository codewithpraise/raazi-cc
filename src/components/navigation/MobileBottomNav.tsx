'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Stethoscope, Users, Clock, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLiveStudioContent } from '@/lib/cms/live-studio-client'

interface MobileBottomNavProps {
  locale: string
}

interface BottomNavItem {
  id: string
  labelEn: string
  labelUr: string
  href: string
  icon: typeof Home
  isActive: boolean
  badge?: string
  external: boolean
}

export function MobileBottomNav({ locale }: MobileBottomNavProps) {
  const pathname = usePathname() || ''
  const isUrdu = locale === 'ur'
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const localized = (href: string) => (isUrdu ? (href ? `/ur${href}` : '/ur') : href || '/')

  const isHomeActive =
    pathname === `/${locale}` ||
    pathname === '/' ||
    pathname === `/${locale}/` ||
    pathname === '' ||
    pathname === '/ur' ||
    pathname === '/en'

  const studio = useLiveStudioContent()
  const liveBottomItems: any[] = Array.isArray(studio?.mobileBottomNavItems) ? studio.mobileBottomNavItems : []
  const pickBottomItem = (id: string, defEn: string, defUr: string, defHref: string) => {
    const found = liveBottomItems.find((it) => it?.id === id)
    return {
      labelEn: (found?.labelEn && String(found.labelEn).trim()) || defEn,
      labelUr: (found?.labelUr && String(found.labelUr).trim()) || defUr,
      href: (found?.href && String(found.href).trim()) || defHref,
    }
  }
  const bHome = pickBottomItem('home', 'Home', 'مرکز', '')
  const bCons = pickBottomItem('consultants', 'Consultants', 'کنسلٹنٹس', '/doctors')
  const bSrv = pickBottomItem('services', 'Services', 'طبی خدمات', '/services')
  const bPortal = pickBottomItem('portal', 'Patient Portal', 'مریض پورٹل', '/portal')
  const bHomeSrv = pickBottomItem('homeservices', 'Home Services', 'ہوم سروسز', '/e-services')

  const navItems: BottomNavItem[] = [
    {
      id: 'home',
      labelEn: bHome.labelEn,
      labelUr: bHome.labelUr,
      href: localized(bHome.href === '/' ? '' : bHome.href),
      icon: Home,
      isActive: isHomeActive,
      external: false,
    },
    {
      id: 'consultants',
      labelEn: bCons.labelEn,
      labelUr: bCons.labelUr,
      href: localized(bCons.href),
      icon: Users,
      isActive: pathname.includes('/doctors') || pathname.includes('/doctor-timings') || pathname.includes('/timings'),
      external: false,
    },
    {
      id: 'services',
      labelEn: bSrv.labelEn,
      labelUr: bSrv.labelUr,
      href: localized(bSrv.href),
      icon: Stethoscope,
      isActive: pathname.includes('/services') && !pathname.includes('/e-services'),
      external: false,
    },
    {
      id: 'portal',
      labelEn: bPortal.labelEn,
      labelUr: bPortal.labelUr,
      href: localized(bPortal.href),
      icon: ExternalLink,
      isActive: pathname === localized('/portal') || pathname === localized('/portal/login'),
      external: false,
    },
    {
      id: 'homeservices',
      labelEn: bHomeSrv.labelEn,
      labelUr: bHomeSrv.labelUr,
      href: localized(bHomeSrv.href),
      icon: Clock,
      isActive: pathname.includes('/e-services'),
      external: false,
    },
  ]

  // Render container unconditionally so SSR markup is consistent, but client state hydrates reliably
  return (
    <nav
      id="mobile-bottom-nav"
      aria-label={isUrdu ? 'موبائل نیویگیشن بار' : 'Mobile Bottom Navigation Bar'}
      className={cn(
        // Exclusively visible on mobile/tablet viewports (< lg), hidden on PC desktop
        'fixed bottom-0 inset-x-0 z-[100] w-full lg:hidden select-none print:hidden',
        'transform-gpu translate-z-0 will-change-transform',
        // Frosted glass background extending into iOS/Android safe-area inset
        'bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-2xl saturate-150',
        'border-t border-slate-200/90 dark:border-white/10',
        'shadow-[0_-4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_-8px_32px_rgba(0,0,0,0.7)]',
        'transition-all duration-200 ease-out'
      )}
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="relative w-full h-[50px]">
        {/* 5-Column Navigation Grid */}
        <div className="grid grid-cols-5 items-stretch h-full px-0.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isItemActive = item.isActive

            const itemContent = (
              <span
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 w-full h-full py-0.5 px-0.5',
                  'rounded-lg transition-all duration-150 ease-out select-none',
                  'active:scale-90 cursor-pointer',
                  isItemActive
                    ? 'text-[#0B4F9E] dark:text-sky-400 font-bold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-medium'
                )}
              >
                {/* Active Top Glow Pill */}
                {isItemActive && (
                  <span
                    className="absolute top-0 inset-x-2.5 h-[2px] rounded-full bg-[#0B4F9E] dark:bg-sky-400 shadow-[0_0_8px_rgba(11,79,158,0.7)]"
                    aria-hidden="true"
                  />
                )}

                {/* Icon Container */}
                <span className="relative flex items-center justify-center w-5 h-5 shrink-0">
                  <Icon
                    className={cn(
                      'transition-all duration-150',
                      isItemActive ? 'w-[18px] h-[18px] scale-105 drop-shadow-xs' : 'w-[17px] h-[17px]'
                    )}
                    strokeWidth={isItemActive ? 2.3 : 1.9}
                  />

                  {/* Optional indicator badge (placed safely off-corner without overlapping icon) */}
                  {item.badge && (
                    <span
                      dir="ltr"
                      className="absolute -top-1 -end-3 z-10 bg-[#C8102E] text-white text-[7px] font-bold font-mono px-1 py-[0.5px] rounded-full leading-none shadow-xs border border-white dark:border-[#090D16] pointer-events-none"
                    >
                      {item.badge}
                    </span>
                  )}

                  {/* External indicator for Portal */}
                  {item.external && (
                    <span
                      className="absolute -top-0.5 -end-1 text-[8px] font-bold text-sky-600 dark:text-sky-400 leading-none select-none"
                      aria-hidden="true"
                    >
                      ↗
                    </span>
                  )}
                </span>

                {/* Tab Label */}
                <span
                  className={cn(
                    'leading-tight truncate max-w-full text-center transition-colors px-0.5',
                    isUrdu
                      ? 'font-urdu text-[9.5px] min-[375px]:text-[10px]'
                      : 'text-[8.5px] min-[360px]:text-[9px] min-[390px]:text-[9.5px] tracking-tight',
                    isItemActive
                      ? 'text-[#0B4F9E] dark:text-sky-400 font-bold'
                      : 'text-slate-600 dark:text-zinc-400'
                  )}
                >
                  {isUrdu ? item.labelUr : item.labelEn}
                </span>
              </span>
            )

            if (item.external) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] rounded-xl"
                  aria-label={isUrdu ? `${item.labelUr} (بیرونی لیب پورٹل)` : `${item.labelEn} (External Lab Portal)`}
                >
                  {itemContent}
                </a>
              )
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-center w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] rounded-xl"
                aria-label={isUrdu ? item.labelUr : item.labelEn}
                aria-current={isItemActive ? 'page' : undefined}
              >
                {itemContent}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

