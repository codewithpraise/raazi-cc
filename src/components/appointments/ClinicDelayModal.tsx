'use client'

import React, { useState, useEffect } from 'react'
import { AlertTriangle, Clock, X, Copy, CheckCircle2, Radio, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import type { ClinicDelayNotice, BuildingTokenConfig } from '@/lib/appointments/buildings-types'

interface ClinicDelayModalProps {
  open: boolean
  onClose: () => void
  buildings: BuildingTokenConfig[]
  doctors: Array<{ id: number; name: string; department_name?: string }>
  activeDelays: ClinicDelayNotice[]
  waitingPhones?: Array<{ token: string; phone?: string; doctorName?: string }>
  onUpdated: (nextDelays: ClinicDelayNotice[]) => void
}

export function ClinicDelayModal({
  open,
  onClose,
  buildings,
  doctors,
  activeDelays,
  waitingPhones = [],
  onUpdated,
}: ClinicDelayModalProps) {
  const [scope, setScope] = useState<'building' | 'doctor'>('building')
  const [targetCode, setTargetCode] = useState(buildings[0]?.code || 'R-6')
  const [status, setStatus] = useState<'delayed' | 'emergency' | 'paused'>('delayed')
  const [delayMinutes, setDelayMinutes] = useState(20)
  const [messageEn, setMessageEn] = useState('')
  const [messageUr, setMessageUr] = useState('')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const label =
    scope === 'building'
      ? buildings.find((b) => b.code === targetCode)?.nameEn || targetCode
      : doctors.find((d) => String(d.id) === targetCode)?.name || targetCode

  async function submit(modeAction: 'set' | 'clear', overrideScope?: 'building' | 'doctor', overrideTarget?: string) {
    setSaving(true)
    setErr(null)
    try {
      const res = await safeApiFetch('/api/appointments/staff/clinic-delay', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: modeAction,
          scope: overrideScope || scope,
          targetCode: overrideTarget || targetCode,
          label,
          status,
          delayMinutes,
          messageEn,
          messageUr,
        }),
      })
      if (!res.ok || !res.data?.success) {
        setErr(res.data?.error || 'Could not update broadcast.')
        return
      }
      onUpdated(Array.isArray(res.data.clinicDelays) ? res.data.clinicDelays : [])
      if (modeAction === 'set') {
        setMessageEn('')
        setMessageUr('')
      }
    } finally {
      setSaving(false)
    }
  }

  const bulkMsg = `Al-Khidmat Raazi Hospital Update: ${label} is ${
    status === 'emergency'
      ? 'temporarily paused while the consultant attends an emergency.'
      : status === 'paused'
      ? 'temporarily paused. Please check with Reception.'
      : `running approx. ${delayMinutes} min late.`
  } ${messageEn ? messageEn + ' ' : ''}Thank you for your patience. Helpline: 051-111-122-333`

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="Broadcast Delay or Clinic Alert"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-xl max-h-[calc(100dvh-3rem)] flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-4 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/95 dark:bg-zinc-900/95">
          <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 dark:text-white">
            <Radio className="w-4 h-4 text-amber-500" />
            <span>Broadcast Delay / Clinic Alert</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delay alert modal"
            className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs flex-1 overflow-y-auto">
          <p className="text-neutral-500 dark:text-zinc-400">
            Immediately displays on <strong>waiting-room TV screens</strong> and the <strong>online appointments page</strong> in English &amp; Urdu.
          </p>

          {err && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-semibold">
              {err}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(['building', 'doctor'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => {
                  setScope(sc)
                  setTargetCode(sc === 'building' ? (buildings[0]?.code || 'R-6') : String(doctors[0]?.id || ''))
                }}
                className={cn(
                  'py-2 rounded-xl border font-bold cursor-pointer',
                  scope === sc ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]' : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300'
                )}
              >
                {sc === 'building' ? 'Entire Building' : 'Specific Doctor'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1 text-neutral-600 dark:text-zinc-400">Target</label>
              <select
                value={targetCode}
                onChange={(e) => setTargetCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900"
              >
                {scope === 'building'
                  ? buildings.map((b) => <option key={b.code} value={b.code}>{b.code} — {b.nameEn}</option>)
                  : doctors.map((d) => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1 text-neutral-600 dark:text-zinc-400">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'delayed' | 'emergency' | 'paused')}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900"
              >
                <option value="delayed">Running Late</option>
                <option value="emergency">In Emergency / OT</option>
                <option value="paused">Temporarily Paused</option>
              </select>
            </div>
          </div>

          {status === 'delayed' && (
            <div className="flex flex-wrap gap-2">
              {[15, 20, 30, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDelayMinutes(m)}
                  className={cn(
                    'px-3 py-1.5 rounded-full border font-mono font-bold cursor-pointer inline-flex items-center gap-1',
                    delayMinutes === m ? 'bg-amber-500 text-white border-amber-500' : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300'
                  )}
                >
                  <Clock className="w-3 h-3" /> +{m}m
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input value={messageEn} onChange={(e) => setMessageEn(e.target.value)} placeholder="Optional custom note (EN)" className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900" />
            <input value={messageUr} onChange={(e) => setMessageUr(e.target.value)} placeholder="اختیاری اردو پیغام" dir="rtl" className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 font-urdu text-right" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                const phoneList = waitingPhones.map((w) => w.phone).filter(Boolean).join(', ')
                navigator.clipboard?.writeText(phoneList ? `${bulkMsg}\n\nWaiting phones: ${phoneList}` : bulkMsg)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              }}
              className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-800"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Alert' : 'Copy Update Message'}</span>
            </button>
            <button
              type="button"
              disabled={saving || !targetCode}
              onClick={() => submit('set')}
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{saving ? 'Broadcasting...' : 'Broadcast Live'}</span>
            </button>
          </div>

          {activeDelays.length > 0 && (
            <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 space-y-2">
              <div className="font-bold text-neutral-700 dark:text-zinc-300">Active Broadcasts ({activeDelays.length})</div>
              {activeDelays.map((d) => (
                <div key={d.key} className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-amber-950 dark:text-amber-100 truncate">{d.messageEn}</div>
                    <div className="text-[10px] text-amber-700 dark:text-amber-300">By {d.updatedBy}</div>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submit('clear', d.scope, d.targetCode)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-amber-300 text-rose-600 font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 flex justify-start">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 font-semibold cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
