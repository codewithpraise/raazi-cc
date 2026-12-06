'use client'

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, CornerDownLeft, Stethoscope, Activity, Zap, Layers,
  MapPin, LayoutGrid, ShieldCheck
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { mergeLiveApiDoctorsResponse } from '@/lib/business-logic/live-doctor-merge'
import { searchCatalog, type SearchResultItem } from '@/lib/business-logic/search-engine'

interface MainSearchInputProps {
  initialQuery?: string
  locale: string
  placeholder?: string
  doctors?: Doctor[]
}

export function MainSearchInput({ initialQuery = '', locale, placeholder, doctors: initialDoctors }: MainSearchInputProps) {
  const router = useRouter()
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [query, setQuery] = useState(initialQuery)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | undefined>(initialDoctors)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (initialDoctors && initialDoctors.length > 0) {
      setLiveDoctors(initialDoctors)
    }
  }, [initialDoctors])

  useEffect(() => {
    if (initialDoctors && initialDoctors.length > 0) return
    let cancelled = false
    fetch('/api/public/doctors', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return
        setLiveDoctors(mergeLiveApiDoctorsResponse(DOCTORS_DATA, data))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [initialDoctors])

  const localizedHref = useCallback(
    (href: string) => (locale === 'ur' ? `/ur${href}` : href),
    [locale]
  )

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  // Live unified suggestions from master catalog + live /api/public/doctors
  const suggestions = useMemo(() => {
    return searchCatalog(query, {
      limit: 8,
      locale: isUrdu ? 'ur' : 'en',
      doctors: liveDoctors && liveDoctors.length > 0 ? liveDoctors : DOCTORS_DATA,
    })
  }, [query, isUrdu, liveDoctors])

  useEffect(() => {
    setSelectedIndex(0)
  }, [suggestions])

  const handleSubmit = (e: React.FormEvent | null, term?: string) => {
    e?.preventDefault()
    const targetQuery = term ?? query
    if (targetQuery.trim()) {
      router.push(localizedHref(`/search?q=${encodeURIComponent(targetQuery.trim())}`))
      setIsOpen(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = suggestions[selectedIndex]
      if (selected) {
        if (selected.url.startsWith('http')) {
          window.open(selected.url, '_blank', 'noopener,noreferrer')
        } else {
          router.push(localizedHref(selected.url))
        }
        setIsOpen(false)
      } else {
        handleSubmit(null)
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative w-full z-40">
      <form onSubmit={(e) => handleSubmit(e)} className="relative">
        <div
          className="relative flex items-center rounded-2xl bg-white dark:bg-zinc-900 p-2 border border-slate-200/90 dark:border-zinc-700 shadow-sm focus-within:border-[#0B4F9E] dark:focus-within:border-sky-500 focus-within:ring-4 focus-within:ring-[#0B4F9E]/10 dark:focus-within:ring-sky-500/20 transition-all"
        >
          <div className="ps-3 pe-2 text-slate-400 dark:text-zinc-500 shrink-0">
            <Search className="h-5 w-5" />
          </div>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={
              placeholder ??
              (isUrdu
                ? 'ڈاکٹرز، شعبہ جات، لیب ٹیسٹ یا ہسپتال کے مقامات تلاش کریں…'
                : 'Search doctors, specialties, lab tests, or hospital locations…')
            }
            className={cn(
              'w-full py-2.5 px-2 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 text-xs sm:text-sm font-medium outline-none',
              isUrdu && 'font-urdu text-xs sm:text-sm text-right'
            )}
            dir={isRTL ? 'rtl' : 'ltr'}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              className="px-2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 text-xs"
            >
              ✕
            </button>
          )}
          <button
            type="submit"
            className={cn(
              'px-5 py-2.5 rounded-xl bg-[#052E5C] hover:bg-[#0B4F9E] text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-xs hover:shadow-md shrink-0 active:scale-[0.98]',
              isUrdu && 'font-urdu text-xs'
            )}
          >
            <span>{isUrdu ? 'تلاش کریں' : 'Search'}</span>
          </button>
        </div>
      </form>

      {/* ── REAL-TIME LIVE AUTOCOMPLETE SUGGESTIONS DROPDOWN ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full mt-2 p-2 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200/90 dark:border-zinc-800 shadow-[0_24px_60px_rgba(0,0,0,0.18)] z-[100] text-xs overflow-hidden"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
              <span>
                {query.trim()
                  ? isUrdu
                    ? `قریبی نتائج (${suggestions.length}):`
                    : `Closest Matches (${suggestions.length}):`
                  : isUrdu
                  ? 'مشہور سروسز، ڈاکٹرز اور مقامات:'
                  : 'Popular Hospital Destinations:'}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                <span>Navigate</span>
                <kbd className="px-1 py-0.2 bg-slate-100 dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">↑</kbd>
                <kbd className="px-1 py-0.2 bg-slate-100 dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">↓</kbd>
                <kbd className="px-1 py-0.2 bg-slate-100 dark:bg-zinc-800 rounded border border-slate-200 dark:border-zinc-700">↵</kbd>
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-50 dark:divide-zinc-800/60 py-1">
              {suggestions.length > 0 ? (
                suggestions.map((item, idx) => {
                  const isSelected = selectedIndex === idx
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.url.startsWith('http')) {
                          window.open(item.url, '_blank', 'noopener,noreferrer')
                        } else {
                          router.push(localizedHref(item.url))
                        }
                        setIsOpen(false)
                      }}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 px-3 py-2 text-left transition-colors rounded-xl',
                        isSelected ? 'bg-slate-100/90 dark:bg-zinc-800 text-slate-900 dark:text-white' : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/50',
                        isRTL && 'text-right'
                      )}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="shrink-0 p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                          {item.type === 'location' ? (
                            <MapPin className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                          ) : item.type === 'doctor' ? (
                            <Stethoscope className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                          ) : item.type === 'emergency' ? (
                            <Zap className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                          ) : item.type === 'specialty' ? (
                            <Layers className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                          ) : item.type === 'diagnostic' ? (
                            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : item.type === 'service' ? (
                            <Activity className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                          ) : (
                            <LayoutGrid className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>
                        <div className="truncate">
                          <div className="flex items-center gap-1.5">
                            <span className={cn('font-semibold block text-xs truncate text-slate-900 dark:text-white', isUrdu && 'font-urdu text-xs')}>
                              {isUrdu ? item.titleUr : item.titleEn.replace(/^MS\s+/i, 'Ms ')}
                            </span>
                            <span
                              className={cn(
                                'px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider shrink-0',
                                item.type === 'location' && 'bg-blue-100 dark:bg-sky-950/80 text-[#0B4F9E] dark:text-sky-300',
                                item.type === 'page' && 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300',
                                item.type === 'doctor' && 'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300',
                                item.type === 'specialty' && 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300',
                                item.type === 'service' && 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300',
                                item.type === 'diagnostic' && 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300',
                                item.type === 'emergency' && 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300'
                              )}
                            >
                              {isUrdu ? item.badgeUr || item.type : item.badgeEn || item.type}
                            </span>
                          </div>
                          <span className={cn('text-[10px] text-slate-400 dark:text-zinc-400 block truncate', isUrdu && 'font-urdu text-[10px]')}>
                            {isUrdu ? item.subtitleUr : item.subtitleEn}
                          </span>
                        </div>
                      </div>

                      <CornerDownLeft
                        className={cn(
                          'h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 shrink-0 transition-opacity',
                          isSelected ? 'opacity-100 text-[#0B4F9E] dark:text-sky-400' : 'opacity-0'
                        )}
                      />
                    </button>
                  )
                })
              ) : (
                <div className="p-4 text-center text-slate-500 dark:text-zinc-400 text-xs">
                  {isUrdu
                    ? 'کوئی براہ راست نتیجہ نہیں ملا۔ انٹر دبا کر تمام ریکارڈز دیکھیں۔'
                    : 'No direct suggestion found. Press Enter to view full search results.'}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
