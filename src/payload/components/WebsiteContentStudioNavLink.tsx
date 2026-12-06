'use client'

import React from 'react'
import Link from 'next/link'
import { LayoutTemplate } from 'lucide-react'

export function WebsiteContentStudioNavLink() {
  return (
    <div style={{ padding: '4px 16px', margin: '4px 0' }}>
      <Link
        href="/raazi-operations/content-studio"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px',
          borderRadius: '8px',
          backgroundColor: '#0c2240',
          border: '1px solid #1e3a6a',
          color: '#e0f2fe',
          textDecoration: 'none',
          fontSize: '13px',
          fontWeight: 600,
          transition: 'all 0.15s ease',
        }}
      >
        <LayoutTemplate style={{ width: 16, height: 16, color: '#38bdf8', flexShrink: 0 }} />
        <span style={{ flex: 1, letterSpacing: '-0.01em' }}>Website Content Studio</span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            backgroundColor: '#0284c7',
            color: '#ffffff',
            padding: '2px 6px',
            borderRadius: '4px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Visual
        </span>
      </Link>
    </div>
  )
}

export default WebsiteContentStudioNavLink
