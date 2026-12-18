'use client'

import React from 'react'
import Link from 'next/link'
import {
  LayoutTemplate,
  CalendarClock,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  FileSpreadsheet,
  Building,
} from 'lucide-react'

export function WebsiteContentStudioDashboardCard() {
  const studioSections = [
    { id: 'home', label: '1. Home Page', icon: '🏠' },
    { id: 'careers', label: '2. Careers & Hiring Media', icon: '💼' },
    { id: 'news', label: '3. News & Project Galleries', icon: '📰' },
    { id: 'doctors', label: '4. Consultants', icon: '🩺' },
    { id: 'departments', label: '5. Departments', icon: '🏥' },
    { id: 'services', label: '6. Services Catalog', icon: '📋' },
    { id: 'emergency', label: '7. Emergency (R-5, R-6, R-10)', icon: '🚨' },
    { id: 'facilities', label: '8. Facilities & Hierarchy', icon: '🏢' },
    { id: 'external_links', label: '9. Lab Reports & External', icon: '🧪' },
    { id: 'settings', label: '10. Website Settings', icon: '⚙️' },
  ]

  return (
    <div style={{ marginTop: '16px', marginBottom: '24px' }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #071325 0%, #0c2340 50%, #091a33 100%)',
          borderRadius: '18px',
          border: '1.5px solid #1e427b',
          padding: '24px 28px',
          boxShadow: '0 12px 36px rgba(2, 44, 95, 0.45), 0 0 0 1px rgba(56, 189, 248, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0B4F9E 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 6px 18px rgba(2, 132, 199, 0.55)',
                flexShrink: 0,
              }}
            >
              <LayoutTemplate style={{ width: 24, height: 24, color: '#ffffff' }} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#38bdf8',
                  }}
                >
                  VISUAL CMS SUITE
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    backgroundColor: 'rgba(56, 189, 248, 0.2)',
                    color: '#bae6fd',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                  }}
                >
                  100% Page-Mirrored
                </span>
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#ffffff', margin: '3px 0 0', letterSpacing: '-0.02em' }}>
                Website Content Studio
              </h2>
            </div>
          </div>

          {/* Prominent High-Contrast Primary CTA Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              href="/raazi-operations/content-studio"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 22px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0B4F9E 100%)',
                color: '#ffffff',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '13px',
                textDecoration: 'none',
                boxShadow: '0 4px 18px rgba(2, 132, 199, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
                border: '1px solid #38bdf8',
                transition: 'all 0.15s ease',
                letterSpacing: '-0.01em',
              }}
            >
              <Sparkles style={{ width: 16, height: 16, color: '#e0f2fe' }} />
              <span>Launch Website Content Studio (Visual CMS) ↗</span>
              <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>

            <Link
              href="/raazi-operations/schedule-manager"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 16px',
                backgroundColor: 'rgba(19, 35, 64, 0.8)',
                border: '1px solid #1e3a6a',
                color: '#93c5fd',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '12px',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <CalendarClock style={{ width: 14, height: 14 }} />
              <span>Doctor Schedule Manager</span>
            </Link>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.6', color: '#cbd5e1' }}>
          Non-technical visual page editor accurately mirroring all public website sections with 1-click{' '}
          <strong>Single or Multi-Image Galleries</strong>,{' '}
          <strong>6-Way Image Positioning (Top, Under Title, Left, Right, Below, Hidden)</strong>, and{' '}
          <strong>Drag-Free Page Section Reordering</strong> across Careers, News, Home, Consultants, Services, and Emergency pages.
        </p>

        {/* Dedicated Featured Workflow Cards for Careers & News Media / Image Positioning */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(6, 78, 59, 0.28)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              borderRadius: '12px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#6ee7b7' }}>
                💼 Careers Page Media & Layout (/career)
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                Upload 4:5 hiring flyers & place images on Header, Hiring Showcase, Vacancies, CV & HR cards.
              </div>
            </div>
            <Link
              href="/raazi-operations/content-studio?tab=careers"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              Open Careers Studio →
            </Link>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(136, 19, 55, 0.28)',
              border: '1px solid rgba(251, 113, 133, 0.35)',
              borderRadius: '12px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#fda4af' }}>
                📰 News & Project Galleries (/news)
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                Add 1 or N project photos (Raazi 5 / Raazi 7) & position pictures anywhere on Header, Sections & Bulletins.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <Link
                href="/raazi-operations/content-studio?tab=news"
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#e11d48',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Open News Studio →
              </Link>
              <Link
                href="/admin/collections/news-articles"
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: '#f8fafc',
                  fontSize: '11px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                CMS Collection
              </Link>
            </div>
          </div>
        </div>

        {/* 10 Studio Quick Jump Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Quick Jump:
          </span>
          {studioSections.map((sec) => (
            <Link
              key={sec.id}
              href={`/raazi-operations/content-studio?tab=${sec.id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 700,
                textDecoration: 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{sec.icon}</span>
              <span>{sec.label}</span>
            </Link>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid rgba(30, 58, 106, 0.6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#38bdf8' }}>
            <ShieldCheck style={{ width: 14, height: 14, color: '#10b981' }} />
            <span>Single source of truth with Digital Ops Center (Payload CMS Collections & Globals)</span>
          </div>

          <a
            href="http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              color: '#93c5fd',
              textDecoration: 'none',
              marginLeft: 'auto',
            }}
          >
            <FileSpreadsheet style={{ width: 13, height: 13 }} />
            <span>Official HMIS Lab Portal</span>
            <ExternalLink style={{ width: 11, height: 11 }} />
          </a>
        </div>
      </div>
    </div>
  )
}

export default WebsiteContentStudioDashboardCard
