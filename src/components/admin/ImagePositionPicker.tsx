'use client'

import React from 'react'
import { EyeOff, Image as ImageIcon, Maximize2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type {
  StudioGalleryImage,
  StudioImagePosition,
  StudioImageSize,
} from '@/lib/cms/dynamic-sections'
import { normalizeImagePosition, normalizeImageSize } from '@/lib/cms/dynamic-sections'

export const IMAGE_POSITION_OPTIONS: Array<{
  pos: StudioImagePosition
  label: string
  shortLabel: string
  hint: string
}> = [
  { pos: 'top', label: 'Top of Card', shortLabel: 'Top', hint: 'Full gallery above title & text' },
  { pos: 'below-title', label: 'Under Title', shortLabel: 'Under Title', hint: 'Right between heading & body text' },
  { pos: 'left', label: 'Left Side', shortLabel: 'Left', hint: 'Pictures on left, text on right' },
  { pos: 'right', label: 'Right Side', shortLabel: 'Right', hint: 'Text on left, pictures on right' },
  { pos: 'bottom', label: 'Below Text', shortLabel: 'Bottom', hint: 'Pictures cleanly beneath text' },
  { pos: 'none', label: 'Hide Photos', shortLabel: 'Hide', hint: 'Keep uploaded photos saved but hidden' },
]

export const IMAGE_SIZE_OPTIONS: Array<{
  size: StudioImageSize
  label: string
  hint: string
}> = [
  { size: 'compact', label: 'Compact', hint: 'Smaller cards (3–4 across) or 1/3 side split' },
  { size: 'balanced', label: 'Balanced Posters', hint: 'Large centered auto-fit cards (3 across for hiring/news)' },
  { size: 'full', label: 'Extra Large', hint: 'Maximum width & height (2 big cards per row / 50-50 split)' },
]

function WireframeDiagram({
  pos,
  active,
  accent,
}: {
  pos: StudioImagePosition
  active: boolean
  accent: 'emerald' | 'rose' | 'sky'
}) {
  const imgCls = active
    ? accent === 'emerald'
      ? 'bg-emerald-400/90 border-emerald-200/80'
      : accent === 'rose'
      ? 'bg-rose-400/90 border-rose-200/80'
      : 'bg-sky-400/90 border-sky-200/80'
    : 'bg-sky-500/45 border-sky-400/35'

  const lineCls = active ? 'bg-white/80' : 'bg-slate-500/60'
  const subLineCls = active ? 'bg-white/45' : 'bg-slate-600/50'

  if (pos === 'none') {
    return (
      <div className="w-12 h-8 rounded border border-dashed border-slate-500/60 bg-slate-900/70 p-1 flex flex-col justify-center items-center gap-0.5 relative">
        <div className="w-8 h-1 rounded-full bg-slate-600/60" />
        <div className="w-6 h-1 rounded-full bg-slate-600/40" />
        <EyeOff className="w-2.5 h-2.5 text-slate-400 absolute bottom-0.5 right-0.5" />
      </div>
    )
  }

  if (pos === 'top') {
    return (
      <div className="w-12 h-8 rounded border border-slate-600/60 bg-slate-900/80 p-1 flex flex-col gap-0.5">
        <div className={cn('w-full h-2.5 rounded-[2px] border', imgCls)} />
        <div className={cn('w-7 h-1 rounded-full', lineCls)} />
        <div className={cn('w-9 h-1 rounded-full', subLineCls)} />
      </div>
    )
  }

  if (pos === 'below-title') {
    return (
      <div className="w-12 h-8 rounded border border-slate-600/60 bg-slate-900/80 p-1 flex flex-col gap-0.5">
        <div className={cn('w-7 h-1 rounded-full', lineCls)} />
        <div className={cn('w-full h-2.5 rounded-[2px] border', imgCls)} />
        <div className={cn('w-9 h-1 rounded-full', subLineCls)} />
      </div>
    )
  }

  if (pos === 'left') {
    return (
      <div className="w-12 h-8 rounded border border-slate-600/60 bg-slate-900/80 p-1 grid grid-cols-12 gap-0.5 items-center">
        <div className={cn('col-span-5 h-full rounded-[2px] border', imgCls)} />
        <div className="col-span-7 flex flex-col gap-0.5">
          <div className={cn('w-full h-1 rounded-full', lineCls)} />
          <div className={cn('w-4/5 h-1 rounded-full', subLineCls)} />
          <div className={cn('w-3/5 h-1 rounded-full', subLineCls)} />
        </div>
      </div>
    )
  }

  if (pos === 'right') {
    return (
      <div className="w-12 h-8 rounded border border-slate-600/60 bg-slate-900/80 p-1 grid grid-cols-12 gap-0.5 items-center">
        <div className="col-span-7 flex flex-col gap-0.5">
          <div className={cn('w-full h-1 rounded-full', lineCls)} />
          <div className={cn('w-4/5 h-1 rounded-full', subLineCls)} />
          <div className={cn('w-3/5 h-1 rounded-full', subLineCls)} />
        </div>
        <div className={cn('col-span-5 h-full rounded-[2px] border', imgCls)} />
      </div>
    )
  }

  // bottom
  return (
    <div className="w-12 h-8 rounded border border-slate-600/60 bg-slate-900/80 p-1 flex flex-col gap-0.5">
      <div className={cn('w-7 h-1 rounded-full', lineCls)} />
      <div className={cn('w-9 h-1 rounded-full', subLineCls)} />
      <div className={cn('w-full h-2.5 rounded-[2px] border mt-auto', imgCls)} />
    </div>
  )
}

export function QuickPositionPills({
  value,
  onChange,
  accent = 'sky',
}: {
  value?: StudioImagePosition | string | null
  onChange: (pos: StudioImagePosition) => void
  accent?: 'emerald' | 'rose' | 'sky'
}) {
  const activePos = normalizeImagePosition(value, 'bottom')
  const activeCls =
    accent === 'emerald'
      ? 'bg-emerald-600 text-white border-emerald-400'
      : accent === 'rose'
      ? 'bg-rose-600 text-white border-rose-400'
      : 'bg-sky-600 text-white border-sky-400'

  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Image position">
      {IMAGE_POSITION_OPTIONS.map((opt) => {
        const isActive = activePos === opt.pos
        return (
          <button
            key={opt.pos}
            type="button"
            title={opt.hint}
            onClick={() => onChange(opt.pos)}
            className={cn(
              'px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap',
              isActive
                ? activeCls
                : 'bg-[#080f1d] text-slate-300 border-[#1c2e4c] hover:bg-[#12203a] hover:text-white'
            )}
          >
            {opt.shortLabel}
          </button>
        )
      })}
    </div>
  )
}

export interface ImagePositionPickerProps {
  position?: StudioImagePosition | string | null
  size?: StudioImageSize | string | null
  onPositionChange: (nextPos: StudioImagePosition) => void
  onSizeChange?: (nextSize: StudioImageSize) => void
  accent?: 'emerald' | 'rose' | 'sky'
  label?: string
  showSizeControl?: boolean
  previewTitle?: string
  previewText?: string
  previewImages?: StudioGalleryImage[]
  showMiniPreview?: boolean
}

/**
 * Interactive 6-way visual wireframe image placement + frame width picker
 * with a live instant miniature section layout preview.
 */
export function ImagePositionPicker({
  position,
  size,
  onPositionChange,
  onSizeChange,
  accent = 'sky',
  label = 'Where Should Pictures Appear in This Section?',
  showSizeControl = true,
  previewTitle,
  previewText,
  previewImages,
  showMiniPreview = true,
}: ImagePositionPickerProps) {
  const currentPos = normalizeImagePosition(position, 'bottom')
  const currentSize = normalizeImageSize(size, 'balanced')
  const hasImgs = Array.isArray(previewImages) && previewImages.length > 0

  const activeBorderCls =
    accent === 'emerald'
      ? 'bg-emerald-950/60 border-emerald-400 text-white shadow-sm ring-1 ring-emerald-400/30'
      : accent === 'rose'
      ? 'bg-rose-950/60 border-rose-400 text-white shadow-sm ring-1 ring-rose-400/30'
      : 'bg-sky-950/60 border-sky-400 text-white shadow-sm ring-1 ring-sky-400/30'

  const sizeBtnCls =
    accent === 'emerald'
      ? 'bg-emerald-600 text-white border-emerald-400'
      : accent === 'rose'
      ? 'bg-rose-600 text-white border-rose-400'
      : 'bg-sky-600 text-white border-sky-400'

  const thumbsNode = hasImgs ? (
    <div
      className={cn(
        'flex flex-wrap justify-center gap-2',
        currentSize === 'full' ? 'w-full' : ''
      )}
    >
      {previewImages!.slice(0, 4).map((img, i) => (
        <div
          key={img.id + i}
          className={cn(
            'rounded-md overflow-hidden border border-slate-300 bg-white shrink-0',
            currentSize === 'compact' ? 'w-12 h-15' : currentSize === 'full' ? 'w-20 h-24' : 'w-16 h-20'
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.url} alt="" className="w-full h-full object-contain" />
        </div>
      ))}
      {previewImages!.length > 4 && (
        <span className="self-center px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
          +{previewImages!.length - 4}
        </span>
      )}
    </div>
  ) : (
    <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-dashed border-slate-300 bg-slate-100 text-slate-500 text-[10px] font-semibold">
      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
      <span>Image Area</span>
    </div>
  )

  return (
    <div className="p-3.5 rounded-xl bg-[#070d18] border border-[#1a2b48] space-y-3">
      {/* Header row + Frame Width selector */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
          {label}
        </span>

        {showSizeControl && onSizeChange && currentPos !== 'none' && (
          <div className="flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3 text-slate-400" />
            <span className="text-[10px] font-semibold text-slate-400">Size:</span>
            <div className="inline-flex rounded-lg bg-[#050912] p-0.5 border border-[#1b2b48]">
              {IMAGE_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  title={opt.hint}
                  onClick={() => onSizeChange(opt.size)}
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer border',
                    currentSize === opt.size
                      ? sizeBtnCls
                      : 'border-transparent text-slate-400 hover:text-white'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6 Visual Wireframe Position Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {IMAGE_POSITION_OPTIONS.map((opt) => {
          const isActive = currentPos === opt.pos
          return (
            <button
              key={opt.pos}
              type="button"
              title={opt.hint}
              onClick={() => onPositionChange(opt.pos)}
              className={cn(
                'p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col items-center gap-1.5 text-center',
                isActive
                  ? activeBorderCls
                  : 'bg-[#0b1322] border-[#192844] text-slate-300 hover:bg-[#111d34] hover:border-[#284270]'
              )}
            >
              <WireframeDiagram pos={opt.pos} active={isActive} accent={accent} />
              <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
            </button>
          )
        })}
      </div>

      {currentPos === 'none' && hasImgs && (
        <p className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-700/40 rounded-lg px-2.5 py-1.5">
          {previewImages!.length} uploaded picture(s) are safely kept in this editor and hidden from public visitors until you pick Top, Under Title, Left, Right, or Bottom.
        </p>
      )}

      {/* Live Mini Preview of exact arranged position */}
      {showMiniPreview && (previewTitle || previewText || hasImgs) && (
        <div className="rounded-xl bg-white text-slate-900 border border-slate-200 p-3 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Live Card Arrangement Preview</span>
            <span className="font-mono text-sky-700">
              {IMAGE_POSITION_OPTIONS.find((o) => o.pos === currentPos)?.label} · {currentSize}
            </span>
          </div>

          {currentPos === 'none' ? (
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-900 line-clamp-1">
                {previewTitle || 'Section Heading'}
              </div>
              <div className="text-[11px] text-slate-600 line-clamp-2">
                {previewText || 'Text-only display (photos currently hidden).'}
              </div>
            </div>
          ) : currentPos === 'left' || currentPos === 'right' ? (
            <div className="grid grid-cols-12 gap-3 items-center">
              {currentPos === 'left' && (
                <div className="col-span-5 bg-slate-50 rounded-lg p-1.5 border border-slate-200">
                  {thumbsNode}
                </div>
              )}
              <div className="col-span-7 space-y-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {previewTitle || 'Section Heading'}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2">
                  {previewText || 'Description text aligned beside the pictures.'}
                </div>
              </div>
              {currentPos === 'right' && (
                <div className="col-span-5 bg-slate-50 rounded-lg p-1.5 border border-slate-200">
                  {thumbsNode}
                </div>
              )}
            </div>
          ) : currentPos === 'top' ? (
            <div className="space-y-2">
              {thumbsNode}
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {previewTitle || 'Section Heading'}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2">
                  {previewText || 'Description text appears below the banner.'}
                </div>
              </div>
            </div>
          ) : currentPos === 'below-title' ? (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900 line-clamp-1">
                {previewTitle || 'Section Heading'}
              </div>
              {thumbsNode}
              <div className="text-[11px] text-slate-600 line-clamp-2">
                {previewText || 'Description text appears cleanly underneath the pictures.'}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {previewTitle || 'Section Heading'}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2">
                  {previewText || 'Description text appears above the pictures.'}
                </div>
              </div>
              {thumbsNode}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
