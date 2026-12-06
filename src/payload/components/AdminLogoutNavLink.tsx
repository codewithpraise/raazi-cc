'use client'

import React, { useState } from 'react'
import { LogOut } from 'lucide-react'

export function AdminLogoutNavLink() {
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/schedule/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/admin-users/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/appointments/staff/me', { method: 'DELETE' })
    } catch {}
    if (typeof window !== 'undefined') {
      sessionStorage.clear()
      window.location.href = '/raazi-operations/login'
    }
  }

  return (
    <div style={{ padding: '4px 16px', margin: '8px 0 4px 0' }}>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          width: '100%',
          padding: '8px 12px',
          borderRadius: '8px',
          backgroundColor: 'rgba(225, 29, 72, 0.12)',
          border: '1px solid rgba(225, 29, 72, 0.35)',
          color: '#fda4af',
          fontSize: '13px',
          fontWeight: 700,
          cursor: loggingOut ? 'wait' : 'pointer',
          transition: 'all 0.15s ease',
          textAlign: 'left',
        }}
        title="Log out from Admin CMS"
      >
        <LogOut style={{ width: 16, height: 16, color: '#f43f5e', flexShrink: 0 }} />
        <span style={{ flex: 1, letterSpacing: '-0.01em' }}>
          {loggingOut ? 'Signing Out...' : 'Log Out Admin'}
        </span>
        <span
          style={{
            fontSize: '9px',
            fontWeight: 800,
            backgroundColor: 'rgba(244, 63, 94, 0.25)',
            color: '#fecdd3',
            padding: '2px 6px',
            borderRadius: '4px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Exit
        </span>
      </button>
    </div>
  )
}

export default AdminLogoutNavLink

