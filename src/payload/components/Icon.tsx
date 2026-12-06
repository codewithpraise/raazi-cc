import React from 'react'

export function Icon() {
  return (
    <div
      style={{
        width: 32,
        height: 32,
        background: '#ffffff',
        borderRadius: 8,
        border: '1px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 2,
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <img
        src="/media/branding/alkhidmat-raazi-hospital-logo.png"
        alt="Raazi"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  )
}

export default Icon

