'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Search, ArrowRight, Command, ExternalLink, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CommandPaletteItem {
  id: string
  label: string
  subtitle?: string
  group: string
  icon: React.ComponentType<{ className?: string }>
  keywords?: string[]
  external?: boolean
  onSelect: () => void
}

interface StudioCommandPaletteProps {
  open: boolean
  onClose: () => void
  items: CommandPaletteItem[]
}

export function StudioCommandPalette({ open, onClose, items }: StudioCommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((it) => {
      if (it.label.toLowerCase().includes(q)) return true
      if (it.subtitle && it.subtitle.toLowerCase().includes(q)) return true
      if (it.group.toLowerCase().includes(q)) return true
      if (it.keywords && it.keywords.some((k) => k.toLowerCase().includes(q))) return true
      return false
    })
  }, [items, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length))
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault()
        filtered[activeIndex]!.onSelect()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, filtered, activeIndex, onClose])

  if (!open) return null

  const grouped = filtered.reduce<Record<string, CommandPaletteItem[]>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group]!.push(item)
    return acc
  }, {})

  let flatCursor = -1

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Command Palette"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#0B111E] border border-[#223250] shadow-[0_32px_80px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#19263E]">
          <Search className="h-4 w-4 text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page, password settings, appointments, walk-in desk..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            aria-label="Close quick jump"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching tabs or actions for &quot;{query}&quot;.
            </div>
          ) : (
            Object.entries(grouped).map(([group, list]) => (
              <div key={group} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {group}
                </div>
                {list.map((it) => {
                  flatCursor += 1
                  const myIdx = flatCursor
                  const active = myIdx === activeIndex
                  const Icon = it.icon
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(myIdx)}
                      onClick={() => {
                        it.onSelect()
                        onClose()
                      }}
                      className={cn(
                        'w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer',
                        active ? 'bg-[#0B4F9E] text-white' : 'text-slate-200 hover:bg-[#121D32]'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                            active ? 'bg-white/15 text-white' : 'bg-[#121D32] text-sky-400 border border-[#1E2E4A]'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{it.label}</div>
                          {it.subtitle && (
                            <div className={cn('text-[11px] truncate', active ? 'text-sky-100/80' : 'text-slate-400')}>
                              {it.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                      {it.external ? (
                        <ExternalLink className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-white' : 'text-slate-500')} />
                      ) : (
                        <ArrowRight className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-white' : 'text-slate-600')} />
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 border-t border-[#19263E] bg-[#080C15] flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#131D31] border border-[#223250] font-mono text-slate-300">↑↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#131D31] border border-[#223250] font-mono text-slate-300">↵</kbd>
              Open
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#131D31] border border-[#223250] font-mono text-slate-300">Esc</kbd>
              Close
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Command className="h-3 w-3" /> Quick Jump
          </span>
        </div>
      </div>
    </div>
  )
}
