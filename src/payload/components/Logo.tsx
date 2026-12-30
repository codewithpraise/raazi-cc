import React from 'react'

export function Logo() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '2px 4px',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          background: '#ffffff',
          borderRadius: 10,
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 3,
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <img
          src="/media/branding/alkhidmat-raazi-hospital-logo.png"
          alt="Al-Khidmat Raazi Hospital Logo"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
          onError={(e) => {
            // Elegant SVG fallback if static path ever hiccups
            const target = e.currentTarget
            target.style.display = 'none'
            if (target.parentElement) {
              target.parentElement.innerHTML = `
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#0B4F9E"/>
                  <path d="M12 6v12M6 12h12" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
                </svg>
              `
            }
          }}
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
        <div
          style={{
            fontWeight: 800,
            fontSize: 14,
            color: 'var(--theme-text, #ffffff)',
            letterSpacing: '-0.01em',
          }}
        >
          Al-Khidmat Raazi
        </div>
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: '#38bdf8',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Hospital CMS
        </div>
      </div>
    </div>
  )
}

export default Logo
