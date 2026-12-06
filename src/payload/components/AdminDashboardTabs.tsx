'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutTemplate,
  CalendarClock,
  Building,
  Stethoscope,
  ExternalLink,
} from 'lucide-react'

interface AdminDashboardTabsProps {
  current?: 'cms' | 'content-studio' | 'schedule-manager' | 'reception'
  variant?: 'full' | 'compact'
  userRole?: string
}

export function AdminDashboardTabs({ current, variant = 'full', userRole }: AdminDashboardTabsProps) {
  const pathname = usePathname() || ''

  // Determine active tab
  const activeTab: 'cms' | 'content-studio' | 'schedule-manager' | 'reception' =
    current ||
    (pathname.includes('/content-studio')
      ? 'content-studio'
      : pathname.includes('/schedule-manager')
      ? 'schedule-manager'
      : pathname.includes('/clinical-reception-portal') || pathname.includes('/portal/appointments')
      ? 'reception'
      : 'cms')

  const tabs = [
    {
      id: 'cms' as const,
      label: 'Digital Ops Center',
      sublabel: 'Payload CMS Database',
      href: '/raazi-operations',
      icon: Building,
      badge: 'Core CMS',
    },
    {
      id: 'content-studio' as const,
      label: 'Website Content Studio',
      sublabel: 'Visual Page Editor',
      href: '/raazi-operations/content-studio',
      icon: LayoutTemplate,
      badge: 'Visual CMS',
    },
    {
      id: 'schedule-manager' as const,
      label: 'Doctor Schedule Manager',
      sublabel: 'Roster & OPD Timings',
      href: '/raazi-operations/schedule-manager',
      icon: CalendarClock,
      badge: 'Doctor Roster',
    },
    {
      id: 'reception' as const,
      label: 'Reception & Queue Desk',
      sublabel: 'Live Tokens & Triage',
      href: '/clinical-reception-portal',
      icon: Stethoscope,
      badge: 'Operations',
      external: true,
    },
  ]

  if (userRole === 'schedule_manager') {
    return null
  }

  const visibleTabs = tabs

  if (variant === 'compact') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '2px 4px',
          backgroundColor: '#070B14',
          borderRadius: '10px',
          border: '1px solid #16233B',
          overflowX: 'auto',
          maxWidth: '100%',
        }}
      >
        <span
          style={{
            fontSize: '9px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#64748B',
            padding: '0 6px',
            whiteSpace: 'nowrap',
          }}
        >
          CONSOLE:
        </span>
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id
          const Icon = tab.icon

          return (
            <Link
              key={tab.id}
              href={tab.href}
              target={tab.external ? '_blank' : undefined}
              rel={tab.external ? 'noopener noreferrer' : undefined}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#ffffff' : '#94a3b8',
                backgroundColor: isActive ? '#0B4F9E' : 'transparent',
                border: isActive ? '1px solid #1d68c4' : '1px solid transparent',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon style={{ width: 12, height: 12, color: isActive ? '#ffffff' : '#64748b' }} />
              <span>{tab.label}</span>
              {tab.external && <ExternalLink style={{ width: 10, height: 10, opacity: 0.6 }} />}
            </Link>
          )
        })}

        <Link
          href="/raazi-operations/content-studio"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 8px',
            borderRadius: '6px',
            fontSize: '10px',
            fontWeight: 700,
            color: '#ffffff',
            backgroundColor: '#0284c7',
            border: '1px solid #38bdf8',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
          title="Open Visual CMS Studio"
        >
          <LayoutTemplate style={{ width: 11, height: 11 }} />
          <span>Visual CMS</span>
        </Link>
      </div>
    )
  }

  return (
    <div
      style={{
        margin: '0 0 20px 0',
        padding: '8px',
        backgroundColor: '#0a101d',
        borderRadius: '16px',
        border: '1px solid #1c2b44',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.35)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 8px 8px 8px',
          marginBottom: '6px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#38bdf8',
            }}
          >
            SWITCH DASHBOARD CONSOLE
          </span>
          <span
            style={{
              fontSize: '11px',
              color: '#64748b',
            }}
          >
            · 1-Click Administrative Navigation
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Link
            href="/raazi-operations/content-studio"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0B4F9E 100%)',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '11px',
              fontWeight: 800,
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(2, 132, 199, 0.45)',
              border: '1px solid #38bdf8',
            }}
            title="Launch Visual CMS"
          >
            <LayoutTemplate style={{ width: 13, height: 13, color: '#e0f2fe' }} />
            <span>Open Visual CMS</span>
          </Link>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              fontSize: '11px',
              fontWeight: 600,
              color: '#94a3b8',
              textDecoration: 'none',
            }}
          >
            <span>Public Site</span>
            <ExternalLink style={{ width: 11, height: 11 }} />
          </a>
        </div>
      </div>

      {/* Segmented Tabs Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '8px',
        }}
      >
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id
          const Icon = tab.icon

          return (
            <Link
              key={tab.id}
              href={tab.href}
              target={tab.external ? '_blank' : undefined}
              rel={tab.external ? 'noopener noreferrer' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '12px',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                backgroundColor: isActive
                  ? '#0B4F9E'
                  : 'rgba(255, 255, 255, 0.03)',
                border: isActive
                  ? '1px solid #38bdf8'
                  : '1px solid rgba(255, 255, 255, 0.06)',
                boxShadow: isActive
                  ? '0 4px 14px rgba(11, 79, 158, 0.45)'
                  : 'none',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: isActive
                    ? 'rgba(255, 255, 255, 0.2)'
                    : 'rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  flexShrink: 0,
                }}
              >
                <Icon style={{ width: 18, height: 18 }} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: isActive ? 700 : 600,
                      color: isActive ? '#ffffff' : '#e2e8f0',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {tab.label}
                  </span>
                  {isActive && (
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: '#38bdf8',
                        flexShrink: 0,
                      }}
                    />
                  )}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: isActive ? '#bae6fd' : '#64748b',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {tab.sublabel}
                </div>
              </div>

              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  backgroundColor: isActive
                    ? 'rgba(255, 255, 255, 0.25)'
                    : 'rgba(255, 255, 255, 0.06)',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  flexShrink: 0,
                  letterSpacing: '0.04em',
                }}
              >
                {tab.badge}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default AdminDashboardTabs
