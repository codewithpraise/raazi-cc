'use client'

import React from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Image as ImageIcon,
  Layers,
  RotateCcw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { QuickPositionPills } from '@/components/admin/ImagePositionPicker'
import type { StudioImagePosition } from '@/lib/cms/dynamic-sections'

export interface PageBlueprintSubItem {
  id: string
  title: string
  imageCount: number
  imagePosition: StudioImagePosition
  editDomId?: string
  onPositionChange: (pos: StudioImagePosition) => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
}

export interface PageBlueprintBlock {
  id: string
  label: string
  description: string
  imageCount?: number
  imagePosition?: StudioImagePosition
  onPositionChange?: (pos: StudioImagePosition) => void
  editDomId?: string
  subItems?: PageBlueprintSubItem[]
}

interface PageLayoutBlueprintProps {
  pagePath: '/career' | '/news'
  accent: 'emerald' | 'rose'
  blocks: PageBlueprintBlock[]
  isDefaultOrder: boolean
  onMoveBlock: (index: number, direction: 'up' | 'down') => void
  onResetOrder: () => void
}

function scrollToEditor(domId?: string) {
  if (!domId || typeof document === 'undefined') return
  const el = document.getElementById(domId)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

/**
 * Top-of-tab interactive Page Blueprint showing every block & section on `/career` or `/news`
 * in live vertical page order, with 1-click block reordering, inline 6-way image placement,
 * photo counters, and instant jump-to-editor buttons.
 */
export function PageLayoutBlueprint({
  pagePath,
  accent,
  blocks,
  isDefaultOrder,
  onMoveBlock,
  onResetOrder,
}: PageLayoutBlueprintProps) {
  const accentTag =
    accent === 'emerald'
      ? 'text-emerald-300 bg-emerald-950/60 border-emerald-700/50'
      : 'text-rose-300 bg-rose-950/60 border-rose-700/50'
  const indexBadge =
    accent === 'emerald'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
      : 'bg-rose-500/20 text-rose-300 border-rose-500/30'

  return (
    <div className="p-5 rounded-2xl bg-[#060B17] border border-[#1a2c4b] space-y-4 shadow-md">
      <div className="flex items-start justify-between flex-wrap gap-3 pb-3 border-b border-[#162541]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Layers className={cn('w-4 h-4', accent === 'emerald' ? 'text-emerald-400' : 'text-rose-400')} />
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Visual Page Map — Place Sections & Pictures Anywhere on {pagePath}
            </h4>
            <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold border', accentTag)}>
              Top-to-Bottom Live Order
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Use ↑ / ↓ to move entire blocks (including Hiring Posters, Vacancies, CV Box, Announcements, or Bulletins) anywhere on the page, or click a position pill to place images inside any section immediately.
          </p>
        </div>

        {!isDefaultOrder && (
          <button
            type="button"
            onClick={onResetOrder}
            className="px-2.5 py-1.5 rounded-lg bg-[#111c33] hover:bg-[#192949] border border-[#243b63] text-[11px] font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Default Page Order</span>
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {blocks.map((block, idx) => (
          <div
            key={block.id}
            className="rounded-xl bg-[#0b1324] border border-[#1b2c4c] p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    'w-6 h-6 rounded-lg border text-[11px] font-mono font-extrabold flex items-center justify-center shrink-0',
                    indexBadge
                  )}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white">{block.label}</span>
                    {typeof block.imageCount === 'number' && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono border',
                          block.imageCount > 0
                            ? 'bg-sky-950/60 text-sky-300 border-sky-700/50'
                            : 'bg-slate-900 text-slate-400 border-slate-700/60'
                        )}
                      >
                        <ImageIcon className="w-2.5 h-2.5" />
                        {block.imageCount === 0
                          ? '0 photos'
                          : block.imageCount === 1
                          ? '1 photo'
                          : `${block.imageCount} photos`}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{block.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {block.onPositionChange && (
                  <QuickPositionPills
                    value={block.imagePosition || 'bottom'}
                    onChange={block.onPositionChange}
                    accent={accent === 'emerald' ? 'emerald' : 'sky'}
                  />
                )}

                <div className="flex items-center gap-1 border-l border-[#1c2e4c] pl-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveBlock(idx, 'up')}
                    title="Move block higher on page"
                    className="p-1 rounded-md bg-[#121e35] hover:bg-[#1a2b4b] text-slate-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === blocks.length - 1}
                    onClick={() => onMoveBlock(idx, 'down')}
                    title="Move block lower on page"
                    className="p-1 rounded-md bg-[#121e35] hover:bg-[#1a2b4b] text-slate-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {block.editDomId && (
                    <button
                      type="button"
                      onClick={() => scrollToEditor(block.editDomId)}
                      className="px-2 py-1 rounded-md bg-[#121e35] hover:bg-[#1b2d50] text-[10px] font-bold text-sky-300 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Edit</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {block.subItems && block.subItems.length > 0 && (
              <div className="pl-8 space-y-1.5 border-t border-[#162541] pt-2">
                {block.subItems.map((sub, sIdx) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between flex-wrap gap-2 py-1 px-2.5 rounded-lg bg-[#070d1a] border border-[#15233d]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono text-slate-400">#{sIdx + 1}</span>
                      <span className="text-[11px] font-semibold text-slate-200 truncate max-w-[230px]">
                        {sub.title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        ({sub.imageCount} {sub.imageCount === 1 ? 'photo' : 'photos'})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <QuickPositionPills
                        value={sub.imagePosition}
                        onChange={sub.onPositionChange}
                        accent={accent === 'emerald' ? 'emerald' : 'rose'}
                      />
                      {(sub.onMoveUp || sub.onMoveDown) && (
                        <div className="flex items-center gap-0.5 pl-1 border-l border-[#1c2e4c]">
                          <button
                            type="button"
                            disabled={!sub.canMoveUp}
                            onClick={sub.onMoveUp}
                            className="p-0.5 rounded bg-[#121e35] hover:bg-[#1a2b4b] text-slate-300 disabled:opacity-25 cursor-pointer"
                            title="Move earlier"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={!sub.canMoveDown}
                            onClick={sub.onMoveDown}
                            className="p-0.5 rounded bg-[#121e35] hover:bg-[#1a2b4b] text-slate-300 disabled:opacity-25 cursor-pointer"
                            title="Move later"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      {sub.editDomId && (
                        <button
                          type="button"
                          onClick={() => scrollToEditor(sub.editDomId)}
                          className="px-1.5 py-0.5 rounded bg-[#121e35] hover:bg-[#1b2d50] text-[10px] font-bold text-sky-300 cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
