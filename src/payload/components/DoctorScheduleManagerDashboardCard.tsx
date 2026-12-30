'use client'

import React from 'react'
import Link from 'next/link'
import {
  Building2,
  CalendarClock,
  Users,
  Stethoscope,
  FileText,
  Briefcase,
  Layers,
  Image as ImageIcon,
  Bell,
  Sliders,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  BookOpen,
  HelpCircle,
  Save,
  Edit,
  LayoutTemplate,
} from 'lucide-react'

export function DoctorScheduleManagerDashboardCard() {
  return (
    <div style={{ marginTop: '16px', marginBottom: '24px' }}>
      <div
        style={{
          backgroundColor: '#0c111d',
          borderRadius: '16px',
          border: '1px solid #1e293b',
          padding: '24px 28px',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Top Header Row: Hospital Identity & Primary Command Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                backgroundColor: '#0B4F9E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 2px 10px rgba(11, 79, 158, 0.4)',
                flexShrink: 0,
              }}
            >
              <Building2 style={{ width: 24, height: 24, color: '#ffffff' }} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc', margin: 0, letterSpacing: '-0.01em' }}>
                  Al-Khidmat Raazi Hospital — Digital Operations Center
                </h2>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#34d399',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: '#10b981',
                      display: 'inline-block',
                    }}
                  />
                  <span>System Operational · Asia/Karachi (UTC+5)</span>
                </div>
              </div>
              <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0 0', lineHeight: 1.5 }}>
                Centralized medical administration: manage doctor OPD schedules, review patient roster traffic, and publish authoritative clinical content.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              href="/clinical-reception-portal"
              target="_blank"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '8px',
                backgroundColor: '#0B4F9E',
                border: '1px solid #1565c0',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: '0 2px 6px rgba(11, 79, 158, 0.3)',
                transition: 'background-color 0.15s ease',
              }}
            >
              <Users style={{ width: 15, height: 15 }} />
              <span>OPD Reception Desk</span>
              <ArrowRight style={{ width: 14, height: 14, opacity: 0.8 }} />
            </Link>

            <Link
              href="/raazi-operations/schedule-manager"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '8px',
                backgroundColor: '#0284c7',
                border: '1px solid #0369a1',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                transition: 'background-color 0.15s ease',
              }}
            >
              <CalendarClock style={{ width: 15, height: 15, color: '#ffffff' }} />
              <span>Doctor Schedule Manager (CMS)</span>
            </Link>

            <Link
              href="/raazi-operations/content-studio"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0B4F9E 100%)',
                border: '1px solid #38bdf8',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 2px 8px rgba(2, 132, 199, 0.45)',
                transition: 'all 0.15s ease',
              }}
              title="Open Website Content Studio (Visual CMS)"
            >
              <LayoutTemplate style={{ width: 15, height: 15, color: '#e0f2fe' }} />
              <span>Website Content Studio (Visual CMS)</span>
            </Link>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid #334155',
                color: '#94a3b8',
                fontSize: '13px',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
            >
              <span>Public Portal</span>
              <ExternalLink style={{ width: 14, height: 14 }} />
            </a>
          </div>
        </div>

        {/* Master Census Statistics (4-Card Metric Row) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '12px',
            paddingTop: '16px',
            borderTop: '1px solid #1e293b',
          }}
        >
          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '10px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Stethoscope style={{ width: 16, height: 16, color: '#38bdf8' }} />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Consultant Faculty</span>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>152 Doctors</div>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Authoritative clinic profiles</span>
          </div>

          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '10px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Building2 style={{ width: 16, height: 16, color: '#38bdf8' }} />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Clinical Specialties</span>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>25 Departments</div>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Outpatient & diagnostic units</span>
          </div>

          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '10px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <CalendarClock style={{ width: 16, height: 16, color: '#38bdf8' }} />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Digital Roster</span>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>78 Sessions</div>
            <span style={{ fontSize: '12px', color: '#64748b' }}>1,164 active booking slots</span>
          </div>

          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '10px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FileText style={{ width: 16, height: 16, color: '#38bdf8' }} />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Managed Pages</span>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>16 Pages</div>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Bilingual English & Urdu</span>
          </div>
        </div>

        {/* Operational Command Center (Two Organized Panels) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '14px',
            paddingTop: '16px',
            borderTop: '1px solid #1e293b',
          }}
        >
          {/* Panel 1: Clinical Master Records */}
          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '12px', padding: '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Clinical Master Data
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Medical Roster & Units</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Link
                href="/admin/collections/doctors"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Stethoscope style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Doctor Profiles (152)</span>
              </Link>

              <Link
                href="/admin/collections/departments"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Building2 style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Departments (25)</span>
              </Link>

              <Link
                href="/admin/collections/services"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Layers style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Clinical Services (25)</span>
              </Link>

              <Link
                href="/admin/collections/facilities"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <ShieldCheck style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Facilities & Rooms</span>
              </Link>

              <Link
                href="/admin/collections/search"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Search style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Search Index</span>
              </Link>
            </div>
          </div>

          {/* Panel 2: Hospital Content & Communications */}
          <div style={{ backgroundColor: '#111827', border: '1px solid #1e293b', borderRadius: '12px', padding: '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Content & Public Comms
              </span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Bilingual Pages & Announcements</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Link
                href="/raazi-operations/content-studio"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  background: 'linear-gradient(135deg, #0c2340 0%, #163660 100%)',
                  border: '1px solid #38bdf8',
                  color: '#e0f2fe',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <LayoutTemplate style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Visual CMS Studio</span>
              </Link>

              <Link
                href="/admin/collections/pages"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <FileText style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Website Pages (16)</span>
              </Link>

              <Link
                href="/admin/collections/careers"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Briefcase style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Careers & Vacancies</span>
              </Link>

              <Link
                href="/admin/collections/media"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <ImageIcon style={{ width: 14, height: 14, color: '#38bdf8' }} />
                <span>Media Library</span>
              </Link>

              <Link
                href="/admin/globals/emergency-banner"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Bell style={{ width: 14, height: 14, color: '#ef4444' }} />
                <span>Emergency Banner</span>
              </Link>

              <Link
                href="/admin/globals/site-settings"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                  fontSize: '12px',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                <Sliders style={{ width: 14, height: 14, color: '#94a3b8' }} />
                <span>Helplines & Settings</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Admin Handbook & Content Operations Guide Panel */}
        <div
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e3a5f',
            borderRadius: '12px',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen style={{ width: 18, height: 18, color: '#38bdf8' }} />
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.01em' }}>
                Admin Operations Handbook: What To Edit Where & How To Save
              </span>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                padding: '2px 8px',
                borderRadius: '6px',
                border: '1px solid rgba(56, 189, 248, 0.2)',
              }}
            >
              CMS Staff Guidelines
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '12px',
              fontSize: '12px',
            }}
          >
            {/* Guide Card A: Doctor Schedules & OPD Slots */}
            <div
              style={{
                backgroundColor: '#111827',
                border: '1px solid #1e293b',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8', fontWeight: 700 }}>
                <CalendarClock style={{ width: 15, height: 15 }} />
                <span>Doctor OPD Rosters & Slots</span>
              </div>
              <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.5 }}>
                Use <strong style={{ color: '#ffffff' }}>Doctor Schedule Manager</strong> to adjust clinic days (<code style={{ color: '#38bdf8' }}>M T W T F S S</code>) and shift hours.
              </p>
              <span style={{ color: '#94a3b8', lineHeight: 1.4 }}>
                <strong style={{ color: '#f59e0b' }}>How to Save:</strong> Press <code style={{ color: '#f59e0b' }}>Ctrl+S</code> or click &quot;Save All Changes&quot; in the Schedule Manager. Shifts immediately regenerate public booking slots.
              </span>
            </div>

            {/* Guide Card B: Doctor Profiles & Credentials */}
            <div
              style={{
                backgroundColor: '#111827',
                border: '1px solid #1e293b',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#34d399', fontWeight: 700 }}>
                <Stethoscope style={{ width: 15, height: 15 }} />
                <span>Doctor Profiles & Credentials</span>
              </div>
              <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.5 }}>
                Use <strong style={{ color: '#ffffff' }}>Doctor Profiles</strong> collection to update PMDC numbers, qualifications, room assignments, designations, and clinical bios.
              </p>
              <span style={{ color: '#94a3b8', lineHeight: 1.4 }}>
                <strong style={{ color: '#34d399' }}>How to Save:</strong> Click the &quot;Save&quot; button in the bottom right of the doctor editor. Choose &quot;Publish&quot; to push updates live.
              </span>
            </div>

            {/* Guide Card C: Website Content & Bilingual Pages */}
            <div
              style={{
                backgroundColor: '#111827',
                border: '1px solid #1e293b',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a78bfa', fontWeight: 700 }}>
                <FileText style={{ width: 15, height: 15 }} />
                <span>Website Content & Pages</span>
              </div>
              <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.5 }}>
                Use <strong style={{ color: '#ffffff' }}>Website Pages</strong> to modify English and Urdu copy, hospital facilities, patient statistics, and mission statements.
              </p>
              <span style={{ color: '#94a3b8', lineHeight: 1.4 }}>
                <strong style={{ color: '#a78bfa' }}>How to Save:</strong> Save drafts for review or click &quot;Publish&quot;. Edge cache tags are automatically purged upon save.
              </span>
            </div>

            {/* Guide Card D: Emergency Banners & Hotlines */}
            <div
              style={{
                backgroundColor: '#111827',
                border: '1px solid #1e293b',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f87171', fontWeight: 700 }}>
                <Bell style={{ width: 15, height: 15 }} />
                <span>Emergency Alerts & Helplines</span>
              </div>
              <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.5 }}>
                Use <strong style={{ color: '#ffffff' }}>Emergency Banner</strong> to display urgent hospital notices or weather alerts across the entire public website.
              </p>
              <span style={{ color: '#94a3b8', lineHeight: 1.4 }}>
                <strong style={{ color: '#f87171' }}>How to Save:</strong> Toggle banner active status, enter announcement text, and click &quot;Save Changes&quot;.
              </span>
            </div>
          </div>
        </div>

        {/* Operational Assurance & Infrastructure Status Footer */}
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid #1e293b',
            borderRadius: '10px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '12px',
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 style={{ width: 15, height: 15, color: '#10b981', flexShrink: 0 }} />
            <span>
              <strong>Edge Cache Invalidation:</strong> Published changes automatically purge edge cache tags and reflect on the public site instantly without build redeployment.
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock style={{ width: 15, height: 15, color: '#38bdf8', flexShrink: 0 }} />
            <span>OPD Roster Synchronized: Timings formatted with exact minutes.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DoctorScheduleManagerDashboardCard
