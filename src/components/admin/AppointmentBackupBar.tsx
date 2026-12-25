'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  ShieldCheck,
  AlertTriangle,
  Download,
  RefreshCw,
  Database,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import type { AppointmentHealthStatus, BackupSnapshotSummary } from '@/lib/appointments/controls-types'

export function AppointmentBackupBar({ onRestored }: { onRestored?: () => void }) {
  const [health, setHealth] = useState<AppointmentHealthStatus | null>(null)
  const [backups, setBackups] = useState<BackupSnapshotSummary[]>([])
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 5000)
  }

  const refresh = useCallback(async () => {
    try {
      const [hRes, bRes] = await Promise.all([
        safeApiFetch('/api/appointments/staff/health', { credentials: 'include', headers: getStaffAuthBearerHeaders() }),
        safeApiFetch('/api/appointments/staff/backups', { credentials: 'include', headers: getStaffAuthBearerHeaders() }),
      ])
      if (hRes.ok && hRes.data?.health) setHealth(hRes.data.health)
      if (bRes.ok && Array.isArray(bRes.data?.backups)) setBackups(bRes.data.backups)
    } catch {}
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function handleCreateSnapshot() {
    setBusy(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/backups', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'snapshot' }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || 'Could not create snapshot.', 'err')
      } else {
        flash('Safety snapshot saved to server & vault.')
        await refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleDownloadCurrent() {
    try {
      const res = await fetch('/api/appointments/staff/backups?download=current', {
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })
      if (!res.ok) {
        flash('Download denied or unavailable.', 'err')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `raazi-appointments-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      flash('Failed to download backup JSON.', 'err')
    }
  }

  async function handleRestore(backupId: string) {
    if (!confirm(`Restore appointments from ${backupId}? Current state will be auto-saved first as a safety backup.`)) return
    setBusy(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/backups', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'restore', backupId }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || 'Restore failed.', 'err')
      } else {
        flash(`Restored ${res.data.restoredCount ?? ''} appointment(s) safely.`)
        await refresh()
        onRestored?.()
      }
    } finally {
      setBusy(false)
    }
  }

  const healthy = health ? health.healthy : true

  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <button type="button" onClick={() => setExpanded((v) => !v)} className="flex items-center gap-2 font-semibold cursor-pointer text-left">
          {healthy ? (
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          )}
          <span className="text-neutral-900 dark:text-zinc-100">
            Data Safety: {health ? (health.healthy ? 'Healthy' : 'Needs Attention') : 'Checking...'}
          </span>
          {health && (
            <span className="text-neutral-500 dark:text-zinc-400 font-mono text-[11px] tabular-nums">
              · {health.appointmentCount} records · {health.backupCount} snapshots
              {health.lastBackupAt ? ` · Last: ${new Date(health.lastBackupAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' })}` : ''}
            </span>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy} onClick={handleCreateSnapshot} className="px-3 py-1.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
            <Database className="h-3.5 w-3.5 text-[#0B4F9E]" />
            <span>Snapshot Now</span>
          </button>
          <button type="button" onClick={handleDownloadCurrent} className="px-3 py-1.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            <span>Backup JSON</span>
          </button>
          <button type="button" onClick={refresh} className="p-1.5 text-neutral-400 hover:text-[#0B4F9E] cursor-pointer" title="Recheck health">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {msg && (
        <div className={cn('mx-4 mb-3 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5', msg.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{msg.text}</span>
        </div>
      )}

      {expanded && (
        <div className="border-t border-neutral-200 dark:border-zinc-800 px-4 py-3 space-y-2 text-xs">
          {health?.warnings && health.warnings.length > 0 && (
            <div className="text-amber-700 dark:text-amber-300 space-y-0.5 pb-1">
              {health.warnings.map((w, i) => <div key={i}>• {w}</div>)}
            </div>
          )}
          <div className="font-semibold text-neutral-700 dark:text-zinc-300">Server Snapshots (Latest {backups.length})</div>
          {backups.length === 0 ? (
            <p className="text-neutral-500 text-[11px]">No server snapshots listed yet — click Snapshot Now before major updates.</p>
          ) : (
            <div className="max-h-48 overflow-y-auto divide-y divide-neutral-100 dark:divide-zinc-800">
              {backups.map((b) => (
                <div key={b.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-zinc-200">{b.reason}</span>
                    <span className="text-neutral-500 tabular-nums"> · {b.appointmentCount} appts · {Math.round(b.sizeBytes / 1024)} KB · {new Date(b.createdAt).toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRestore(b.id)}
                    className="px-2.5 py-1 rounded-full border border-amber-300 text-amber-800 dark:text-amber-300 hover:bg-amber-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
