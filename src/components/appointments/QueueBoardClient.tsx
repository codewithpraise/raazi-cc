'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Volume2, VolumeX, RefreshCw, Maximize2, Building2, Clock, CheckCircle2, AlertTriangle, Accessibility } from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch } from '@/lib/api-client'
import { DEFAULT_BUILDINGS } from '@/lib/appointments/buildings-types'

interface BoardRow {
  token_number: string
  building_code: string
  building_name: string
  doctor_name: string
  department_name: string
  room_number: string
  status: string
  priority_flag?: boolean
  called_at?: string | null
  called_by_counter?: string | null
  start_time: string
}

interface BoardBuildingMeta {
  code: string
  prefix: string
  nameEn: string
  nameUr?: string
  enabled?: boolean
  bookingPaused?: boolean
  pauseNoteEn?: string
  pauseNoteUr?: string
  alertBannerEn?: string
  alertBannerUr?: string
  hoursEn?: string
  tokenCutoffEn?: string
  wheelchairAccess?: boolean
  hasEmergency247?: boolean
}

interface BoardDelayNotice {
  key: string
  scope: 'building' | 'doctor'
  targetCode: string
  label: string
  delayMinutes: number
  status: 'delayed' | 'emergency' | 'paused'
  messageEn: string
  messageUr: string
}

/**
 * High-contrast waiting-room TV queue display (ZERO patient PII exposed).
 * Open full-screen at /queue-display (combined) or /queue-display?building=R-6.
 */
export function QueueBoardClient() {
  const sp = useSearchParams()
  const initialBuilding = (sp.get('building') || 'ALL').toUpperCase()
  const [building, setBuilding] = useState(initialBuilding)
  const [nowCalling, setNowCalling] = useState<BoardRow[]>([])
  const [waiting, setWaiting] = useState<BoardRow[]>([])
  const [buildings, setBuildings] = useState<BoardBuildingMeta[]>(() =>
    DEFAULT_BUILDINGS.map((b) => ({ code: b.code, prefix: b.prefix, nameEn: b.nameEn, nameUr: b.nameUr, wheelchairAccess: b.wheelchairAccess, hasEmergency247: b.hasEmergency247 }))
  )
  const [clinicDelays, setClinicDelays] = useState<BoardDelayNotice[]>([])
  const [mode, setMode] = useState<'combined' | 'per_building'>('combined')
  const [pktClock, setPktClock] = useState('')
  const [soundOn, setSoundOn] = useState(false)
  const [lastUpdated, setLastUpdated] = useState('')
  const [syncedOk, setSyncedOk] = useState(false)
  const lastCallSigRef = useRef<string>('')

  const playChime = useCallback(() => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(660, ctx.currentTime)
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16)
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.56)
    } catch {}
  }, [])

  const fetchBoard = useCallback(async () => {
    try {
      const res = await safeApiFetch(`/api/appointments/queue-board?building=${encodeURIComponent(building)}&t=${Date.now()}`)
      if (res.ok && res.data?.success) {
        const calling: BoardRow[] = Array.isArray(res.data.nowCalling) ? res.data.nowCalling : []
        const waitList: BoardRow[] = Array.isArray(res.data.waiting) ? res.data.waiting : []
        setNowCalling(calling)
        setWaiting(waitList)
        if (res.data.tokenConfig?.mode) setMode(res.data.tokenConfig.mode)
        if (Array.isArray(res.data.tokenConfig?.buildings) && res.data.tokenConfig.buildings.length > 0) {
          setBuildings(res.data.tokenConfig.buildings)
        }
        if (Array.isArray(res.data.clinicDelays)) {
          setClinicDelays(res.data.clinicDelays)
        }
        setLastUpdated(new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', second: '2-digit' }))
        setSyncedOk(true)
        const sig = calling.map((c) => `${c.token_number}:${c.called_at}`).join('|')
        if (soundOn && lastCallSigRef.current && sig !== lastCallSigRef.current && calling.length > 0) {
          playChime()
        }
        lastCallSigRef.current = sig
      } else {
        setSyncedOk(false)
      }
    } catch {
      setSyncedOk(false)
    }
  }, [building, soundOn, playChime])

  useEffect(() => {
    fetchBoard()
    const id = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) fetchBoard()
    }, 4000)
    return () => clearInterval(id)
  }, [fetchBoard])

  useEffect(() => {
    const tick = () => {
      setPktClock(
        new Date().toLocaleTimeString('en-US', {
          timeZone: 'Asia/Karachi',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      )
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const activeBldMeta = buildings.find((b) => b.code === building)

  return (
    <div className="min-h-screen bg-[#050811] text-white flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 bg-[#071226] border-b border-[#1A2E52] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
            <img src="/media/branding/alkhidmat-raazi-hospital-logo.png" alt="Al-Khidmat Raazi Hospital" className="h-full w-full object-contain" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Al-Khidmat Raazi Hospital — Live Queue</h1>
            <p className="text-xs text-sky-300 flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>
                {building === 'ALL'
                  ? `All Buildings (${mode === 'per_building' ? 'Per-Building Prefixes' : 'Combined Queue'})`
                  : activeBldMeta?.nameEn
                    ? `${building} · ${activeBldMeta.nameEn}`
                    : building}
              </span>
              <span>·</span>
              <span className="font-urdu text-sm sm:text-base leading-relaxed">براہ کرم اپنا ٹوکن نمبر اسکرین پر دیکھیں</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="queue-building-select"
            name="building"
            aria-label="Filter queue display by building"
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0D1A33] border border-[#223B69] text-xs font-bold text-white"
          >
            <option value="ALL">All Buildings</option>
            {buildings.map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} — {b.nameEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setSoundOn((v) => !v)
              if (!soundOn) playChime()
            }}
            className={cn(
              'px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer',
              soundOn ? 'bg-emerald-600 border-emerald-400 text-white' : 'bg-[#0D1A33] border-[#223B69] text-slate-300'
            )}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundOn ? 'Chime ON' : 'Chime OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            className="p-2 rounded-xl bg-[#0D1A33] border border-[#223B69] text-slate-300 hover:text-white cursor-pointer"
            title="Full screen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <div className="px-3.5 py-2 rounded-xl bg-[#0B4F9E] font-mono text-sm font-black tabular-nums">{pktClock}</div>
        </div>
      </header>

      {/* Live Clinic Delay / Building Alert Banners (Zero PII) */}
      {(clinicDelays.length > 0 || activeBldMeta?.alertBannerEn || activeBldMeta?.bookingPaused) && (
        <div className="px-6 py-2.5 bg-amber-500/15 border-b border-amber-400/40 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs sm:text-sm">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
          {clinicDelays.map((d) => (
            <div key={d.key} className="text-amber-100 font-semibold">
              <span>{d.messageEn}</span>
              {d.messageUr && <span className="font-urdu mr-2 ml-2 text-amber-200">{d.messageUr}</span>}
            </div>
          ))}
          {activeBldMeta?.alertBannerEn && (
            <div className="text-sky-100 font-semibold">
              <span>{activeBldMeta.alertBannerEn}</span>
              {activeBldMeta.alertBannerUr && <span className="font-urdu ml-2 text-sky-200">{activeBldMeta.alertBannerUr}</span>}
            </div>
          )}
          {activeBldMeta?.bookingPaused && (
            <div className="text-amber-200 font-semibold">
              {activeBldMeta.pauseNoteEn || `${activeBldMeta.code}: Walk-in desk only right now.`}
            </div>
          )}
        </div>
      )}

      {/* Main Split Board */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* NOW CALLING */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.18em] text-emerald-400">
            <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse" />
            <span>Now Calling · ابھی بلایا جا رہا ہے</span>
          </div>
          {nowCalling.length === 0 ? (
            <div className="flex-1 min-h-[260px] rounded-3xl border-2 border-dashed border-[#1B2C4B] bg-[#080F1E] flex flex-col items-center justify-center text-slate-500 p-8 text-center">
              <CheckCircle2 className="w-12 h-12 mb-3 opacity-30" />
              <div className="text-lg font-bold text-slate-300">Waiting for Next Token Call</div>
              <div className="text-xs mt-1">Tokens appear here immediately when reception calls a patient.</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {nowCalling.map((c, idx) => (
                <div
                  key={`${c.token_number}-${idx}`}
                  className={cn(
                    'rounded-3xl p-6 border-2 flex flex-col justify-between gap-3',
                    idx === 0
                      ? 'sm:col-span-2 bg-gradient-to-br from-[#0B4F9E] to-[#052E5C] border-sky-400 shadow-2xl shadow-[#0B4F9E]/40'
                      : 'bg-[#0C172B] border-emerald-500/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold font-mono">{c.building_code}</span>
                    <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">{c.called_by_counter || c.room_number}</span>
                  </div>
                  <div className={cn('font-mono font-black tracking-tight text-white tabular-nums', idx === 0 ? 'text-7xl sm:text-8xl' : 'text-5xl')}>
                    {c.token_number}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-sky-100 border-t border-white/15 pt-3">
                    <span className="font-bold">{c.doctor_name}</span>
                    <span className="text-xs opacity-80">{c.department_name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* UPCOMING WAITING */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.18em] text-sky-400">
              <Clock className="w-4 h-4" />
              <span>Next in Queue</span>
            </div>
            <span className="text-xs font-mono text-slate-400">{waiting.length} waiting</span>
          </div>

          <div className="flex-1 rounded-3xl bg-[#080F1E] border border-[#1A2B4A] p-4 space-y-2.5 overflow-y-auto max-h-[72vh]">
            {waiting.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-500">No waiting tokens right now.</div>
            ) : (
              waiting.map((w, idx) => (
                <div
                  key={`${w.token_number}-${idx}`}
                  className="px-4 py-3 rounded-2xl bg-[#0D172B] border border-[#1C2E4F] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-3 py-1.5 rounded-xl bg-[#0B4F9E]/30 border border-sky-500/30 font-mono text-xl font-black text-white tabular-nums shrink-0">
                      {w.token_number}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{w.doctor_name}</span>
                        {w.priority_flag && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold shrink-0">Priority</span>}
                        {w.status === 'on_hold' && <span className="px-1.5 py-0.5 rounded bg-slate-600/40 text-slate-200 text-[9px] font-bold shrink-0">Hold</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {w.building_code} · {w.department_name}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-sky-300 shrink-0">
                    {w.room_number}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      <footer className="px-6 py-2.5 bg-[#07101F] border-t border-[#152440] text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex flex-wrap items-center gap-3">
          <span>Patient privacy protected — token numbers only (zero names, CNIC, or phones on public TV).</span>
          {activeBldMeta?.hoursEn && <span className="text-sky-300 font-semibold">Hours: {activeBldMeta.hoursEn}</span>}
          {activeBldMeta?.tokenCutoffEn && <span className="text-amber-300 font-semibold">Last Token: {activeBldMeta.tokenCutoffEn}</span>}
          {activeBldMeta?.wheelchairAccess && <span className="inline-flex items-center gap-1 text-emerald-300"><Accessibility className="w-3 h-3" /> Wheelchair Accessible</span>}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono">
          <RefreshCw className={cn('w-3 h-3', syncedOk ? 'text-emerald-400' : 'text-amber-400')} />{' '}
          {syncedOk && lastUpdated ? `Synced ${lastUpdated}` : 'Live feed connecting...'}
        </span>
      </footer>
    </div>
  )
}
