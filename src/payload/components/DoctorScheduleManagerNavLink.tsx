'use client'

import React from 'react'
import Link from 'next/link'
import { CalendarClock } from 'lucide-react'

export function DoctorScheduleManagerNavLink() {
  return (
    <div style={{ padding: '4px 16px', margin: '4px 0' }}>
      <Link
        href="/raazi-operations/schedule-manager"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px',
          borderRadius: '8px',
          backgroundColor: '#161f30',
          border: '1px solid #1e293b',
          color: '#e2e8f0',
          textDecoration: 'none',
          fontSize: '13px',
          fontWeight: 600,
          transition: 'all 0.15s ease',
        }}
      >
        <CalendarClock style={{ width: 16, height: 16, color: '#38bdf8', flexShrink: 0 }} />
        <span style={{ flex: 1, letterSpacing: '-0.01em' }}>Doctor Schedule Manager</span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            backgroundColor: '#1e293b',
            color: '#94a3b8',
            padding: '2px 6px',
            borderRadius: '4px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Roster
        </span>
      </Link>
    </div>
  )
}

export default DoctorScheduleManagerNavLink
