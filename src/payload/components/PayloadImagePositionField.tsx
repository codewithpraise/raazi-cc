'use client'

import React from 'react'
import { useField, FieldLabel } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'
import type { StudioImagePosition, StudioImageSize } from '@/lib/cms/dynamic-sections'

const POSITIONS: Array<{
  pos: StudioImagePosition
  label: string
  hint: string
}> = [
  { pos: 'top', label: 'Top of Card', hint: 'Banner above title & content' },
  { pos: 'below-title', label: 'Under Title', hint: 'Between title & body text' },
  { pos: 'left', label: 'Left Side', hint: 'Images left, text right' },
  { pos: 'right', label: 'Right Side', hint: 'Text left, images right' },
  { pos: 'bottom', label: 'Below Text', hint: 'Cleanly beneath content' },
  { pos: 'none', label: 'Hide Photos', hint: 'Keep uploaded photos saved' },
]

const SIZES: Array<{
  size: StudioImageSize
  label: string
  hint: string
}> = [
  { size: 'compact', label: 'Compact Frame', hint: 'Smaller posters (3–4 across) / 1/3 split' },
  { size: 'balanced', label: 'Balanced Posters', hint: 'Large centered auto-fit cards (3 across)' },
  { size: 'full', label: 'Extra Large / Wide', hint: 'Maximum width & height (2-up posters / 50-50 split)' },
]

function MiniWireframe({ pos, active }: { pos: StudioImagePosition; active: boolean }) {
  const imgColor = active ? '#0B4F9E' : '#64748b'
  const lineColor = active ? '#0f172a' : '#94a3b8'
  const subColor = active ? '#475569' : '#cbd5e1'

  const box: React.CSSProperties = {
    width: '52px',
    height: '34px',
    borderRadius: '6px',
    border: active ? '1.5px solid #0B4F9E' : '1px solid #cbd5e1',
    backgroundColor: active ? '#eff6ff' : '#f8fafc',
    padding: '4px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  }

  if (pos === 'left' || pos === 'right') {
    const imgBlock = (
      <div style={{ width: '16px', height: '100%', borderRadius: '3px', backgroundColor: imgColor, flexShrink: 0 }} />
    )
    const textLines = (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '3px' }}>
        <div style={{ height: '3px', width: '100%', borderRadius: '2px', backgroundColor: lineColor }} />
        <div style={{ height: '2.5px', width: '80%', borderRadius: '2px', backgroundColor: subColor }} />
        <div style={{ height: '2.5px', width: '65%', borderRadius: '2px', backgroundColor: subColor }} />
      </div>
    )
    return (
      <div style={{ ...box, flexDirection: 'row', alignItems: 'stretch', gap: '4px' }}>
        {pos === 'left' ? (
          <>
            {imgBlock}
            {textLines}
          </>
        ) : (
          <>
            {textLines}
            {imgBlock}
          </>
        )}
      </div>
    )
  }

  if (pos === 'none') {
    return (
      <div style={{ ...box, justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed' }}>
        <div style={{ height: '3px', width: '30px', borderRadius: '2px', backgroundColor: subColor }} />
        <div style={{ height: '2.5px', width: '22px', borderRadius: '2px', backgroundColor: subColor }} />
      </div>
    )
  }

  const imgStrip = <div style={{ width: '100%', height: '10px', borderRadius: '3px', backgroundColor: imgColor }} />
  const headingLine = <div style={{ width: '65%', height: '3px', borderRadius: '2px', backgroundColor: lineColor }} />
  const bodyLine = <div style={{ width: '90%', height: '2.5px', borderRadius: '2px', backgroundColor: subColor }} />

  return (
    <div style={{ ...box, justifyContent: 'space-between' }}>
      {pos === 'top' && (
        <>
          {imgStrip}
          {headingLine}
          {bodyLine}
        </>
      )}
      {pos === 'below-title' && (
        <>
          {headingLine}
          {imgStrip}
          {bodyLine}
        </>
      )}
      {pos === 'bottom' && (
        <>
          {headingLine}
          {bodyLine}
          {imgStrip}
        </>
      )}
    </div>
  )
}

export const PayloadImagePositionField: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue } = useField<string>({ path })
  const current = (value || 'bottom') as StudioImagePosition

  return (
    <div style={{ marginBottom: '16px' }}>
      <FieldLabel htmlFor={path} label={field.label || 'Image Position on Public Page'} />
      <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 10px 0' }}>
        Choose exactly where your uploaded photo(s) appear on the public page and article card.
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
          gap: '8px',
        }}
      >
        {POSITIONS.map((item) => {
          const isActive = current === item.pos
          return (
            <button
              key={item.pos}
              type="button"
              onClick={() => setValue(item.pos)}
              title={item.hint}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 8px',
                borderRadius: '10px',
                border: isActive ? '2px solid #0B4F9E' : '1px solid #d1d5db',
                backgroundColor: isActive ? '#eff6ff' : '#ffffff',
                color: isActive ? '#0B4F9E' : '#1e293b',
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.12s ease',
              }}
            >
              <MiniWireframe pos={item.pos} active={isActive} />
              <span style={{ fontSize: '12px', fontWeight: 700, lineHeight: 1.2 }}>{item.label}</span>
              <span style={{ fontSize: '10px', color: '#64748b', lineHeight: 1.25 }}>{item.hint}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const PayloadImageSizeField: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue } = useField<string>({ path })
  const current = (value || 'balanced') as StudioImageSize

  return (
    <div style={{ marginBottom: '16px' }}>
      <FieldLabel htmlFor={path} label={field.label || 'Image Frame Width / Size'} />
      <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 8px 0' }}>
        Adjust how wide the picture gallery appears relative to surrounding text.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {SIZES.map((item) => {
          const isActive = current === item.size
          return (
            <button
              key={item.size}
              type="button"
              onClick={() => setValue(item.size)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: isActive ? '2px solid #0B4F9E' : '1px solid #d1d5db',
                backgroundColor: isActive ? '#0B4F9E' : '#ffffff',
                color: isActive ? '#ffffff' : '#1e293b',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700 }}>{item.label}</div>
              <div style={{ fontSize: '10px', opacity: isActive ? 0.85 : 0.65 }}>{item.hint}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default PayloadImagePositionField
