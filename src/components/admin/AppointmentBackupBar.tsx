'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  ShieldCheck,
  AlertTriangle,
  Download,
  RefreshCw,
  Database,
  RotateCcw,
  CheckCircle2,
  Cloud,
  Upload,
  Lock,
  Fingerprint,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import type { AppointmentHealthStatus, BackupSnapshotSummary } from '@/lib/appointments/controls-types'

export function AppointmentBackupBar({ onRestored }: { onRestored?: () => void }) {
  const [health, setHealth] = useState<AppointmentHealthStatus | null>(null)
  const [backups, setBackups] = useState<BackupSnapshotSummary[]>([])
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [verifyInfo, setVerifyInfo] = useState<{ primaryOk: boolean; vaultMatch: boolean; latestSnapshotChecksumOk: boolean; primarySha256?: string | null } | null>(null)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const uploadRef = useRef<HTMLInputElement | null>(null)

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 6000)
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
        flash(res.data.message || '3-2-1 backup snapshot saved.')
        await refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyIntegrity() {
    setBusy(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/backups', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'verify' }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || 'Integrity check denied or failed.', 'err')
      } else {
        setVerifyInfo(res.data)
        setExpanded(true)
        const allOk = res.data.primaryOk && res.data.vaultMatch && res.data.latestSnapshotChecksumOk
        flash(
          allOk ? 'SHA-256 integrity verified across primary, vault & latest snapshot.' : 'Integrity check flagged a mismatch — take a fresh snapshot.',
          allOk ? 'ok' : 'err'
        )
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
      flash('Downloaded verified JSON backup to this computer.')
    } catch {
      flash('Failed to download backup JSON.', 'err')
    }
  }

  async function handleUploadRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!confirm(`Restore appointment data from "${file.name}"? The current state will automatically be backed up first.`)) return
    setBusy(true)
    try {
      const txt = await file.text()
      const parsed = JSON.parse(txt)
      const res = await safeApiFetch('/api/appointments/staff/backups', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'restore', backupData: parsed }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || 'Restore failed — invalid backup file.', 'err')
      } else {
        flash(`Restored ${res.data.restoredCount ?? ''} appointment(s) from uploaded file.`)
        await refresh()
        onRestored?.()
      }
    } catch {
      flash('Could not parse JSON backup file.', 'err')
    } finally {
      setBusy(false)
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

  async function handleRestoreNeon() {
    if (!confirm('Restore appointments from Neon Cloud DB vault? Current server state will automatically be saved first.')) return
    setBusy(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/backups', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'restore_neon' }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || 'Neon restore failed.', 'err')
      } else {
        flash(`Restored ${res.data.restoredCount ?? ''} appointment(s) from Neon Cloud DB.`)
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
            3-2-1 Data Safety: {health ? (health.healthy ? 'Protected' : 'Needs Attention') : 'Checking...'}
          </span>
          {health && (
            <span className="text-neutral-500 dark:text-zinc-400 font-mono text-[11px] tabular-nums">
              · {health.appointmentCount} appts · {health.backupCount} snaps
              {health.lastBackupAt ? ` · ${new Date(health.lastBackupAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' })}` : ''}
            </span>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" disabled={busy} onClick={handleCreateSnapshot} className="px-3 py-1.5 rounded-full bg-[#0B4F9E] text-white hover:bg-[#083c78] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
            <Cloud className="h-3.5 w-3.5" />
            <span>Backup All (3-2-1)</span>
          </button>
          <button type="button" disabled={busy} onClick={handleVerifyIntegrity} className="px-3 py-1.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
            <Fingerprint className="h-3.5 w-3.5 text-indigo-500" />
            <span>Verify SHA-256</span>
          </button>
          <button type="button" onClick={handleDownloadCurrent} className="px-3 py-1.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            <span>JSON</span>
          </button>
          <button type="button" disabled={busy} onClick={() => uploadRef.current?.click()} className="px-3 py-1.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-amber-600" />
            <span>Restore File</span>
          </button>
          <input ref={uploadRef} type="file" accept="application/json,.json" onChange={handleUploadRestore} className="hidden" />
          <button type="button" onClick={refresh} className="p-1.5 text-neutral-400 hover:text-[#0B4F9E] cursor-pointer" title="Recheck health">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact 4-layer status strip */}
      {health && (
        <div className="px-4 pb-2.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold">
          <span className={cn('px-2 py-0.5 rounded-full border inline-flex items-center gap-1', health.primaryOk ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-700')}>
            <Database className="w-3 h-3" /> Disk {health.primaryOk ? 'OK' : 'ERR'}
          </span>
          <span className={cn('px-2 py-0.5 rounded-full border inline-flex items-center gap-1', health.vaultSynced ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-700')}>
            <ShieldCheck className="w-3 h-3" /> Vault {health.vaultSynced ? 'Synced' : 'Stale'}
          </span>
          <span className={cn('px-2 py-0.5 rounded-full border inline-flex items-center gap-1', health.neonConfigured ? (health.neonLastOk ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300') : 'bg-neutral-100 border-neutral-300 text-neutral-500')}>
            <Cloud className="w-3 h-3" /> Neon DB {health.neonConfigured ? (health.neonLastOk ? 'Synced' : 'Ready') : 'Not Set'}
          </span>
          <span className={cn('px-2 py-0.5 rounded-full border inline-flex items-center gap-1', health.r2Configured ? (health.r2LastOk ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300') : 'bg-neutral-100 border-neutral-300 text-neutral-500')}>
            <Lock className="w-3 h-3" /> R2 AES-256 {health.r2Configured ? (health.r2LastOk ? 'Encrypted & Synced' : 'Ready') : 'Not Set'}
          </span>
        </div>
      )}

      {msg && (
        <div className={cn('mx-4 mb-3 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5', msg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300')}>
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      {expanded && (
        <div className="border-t border-neutral-200 dark:border-zinc-800 px-4 py-3 space-y-3 text-xs">
          {verifyInfo && (
            <div className="rounded-xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 p-3 flex flex-wrap gap-4 text-[11px] font-mono">
              <span>Primary: {verifyInfo.primaryOk ? 'OK' : 'FAIL'}</span>
              <span>Vault Match: {verifyInfo.vaultMatch ? 'OK' : 'DIFF'}</span>
              <span>Snapshot Checksum: {verifyInfo.latestSnapshotChecksumOk ? 'OK' : 'CHECK'}</span>
              {verifyInfo.primarySha256 && <span className="text-neutral-500">SHA256: {verifyInfo.primarySha256.slice(0, 16)}...</span>}
            </div>
          )}

          {health?.warnings && health.warnings.length > 0 && (
            <div className="text-amber-700 dark:text-amber-300 space-y-0.5">
              {health.warnings.map((w, i) => <div key={i}>• {w}</div>)}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-neutral-700 dark:text-zinc-300">Server Snapshots (Latest {backups.length})</div>
            {health?.neonConfigured && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRestoreNeon}
                className="px-3 py-1 rounded-full border border-sky-400 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/30 font-semibold inline-flex items-center gap-1 cursor-pointer text-[11px]"
              >
                <RotateCcw className="w-3 h-3" /> Restore from Neon Cloud DB
              </button>
            )}
          </div>
          {backups.length === 0 ? (
            <p className="text-neutral-500 text-[11px]">No server snapshots listed yet — click Backup All (3-2-1) before major updates.</p>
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
          <p className="text-[10px] text-neutral-500 dark:text-zinc-400">
            All Cloudflare R2 uploads are compressed and encrypted with AES-256-GCM before leaving the server. Restores automatically create a <code>before_restore</code> safety snapshot first.
          </p>
        </div>
      )}
    </div>
  )
}
