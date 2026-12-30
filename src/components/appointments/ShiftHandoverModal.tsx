'use client'

import React, { useState, useEffect } from 'react'
import { X, Download, Printer, ClipboardList } from 'lucide-react'

export interface ShiftRow {
  token_number?: string | null
  public_reference: string
  building_code?: string | null
  patient_name: string
  patient_phone?: string | null
  doctor_name?: string | null
  department_name?: string | null
  status: string
  booking_source?: string | null
  priority_flag?: boolean
  priority_reason?: string | null
  appointment_date?: string | null
  start_time?: string | null
  operational_notes?: string | null
}

function safeCsvCell(raw: unknown): string {
  let s = String(raw ?? '').replace(/\r?\n/g, ' ').trim()
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}

interface ShiftHandoverModalProps {
  open: boolean
  onClose: () => void
  rows: ShiftRow[]
  staffName: string
  counterLabel: string
  buildingFilter: string
}

export function ShiftHandoverModal({
  open,
  onClose,
  rows,
  staffName,
  counterLabel,
  buildingFilter,
}: ShiftHandoverModalProps) {
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const total = rows.length
  const online = rows.filter((r) => !r.booking_source || r.booking_source === 'online_guest').length
  const walkin = rows.filter((r) => r.booking_source === 'reception_walkin').length
  const phone = rows.filter((r) => r.booking_source === 'reception_phone').length
  const completed = rows.filter((r) => r.status === 'completed').length
  const waiting = rows.filter((r) => ['confirmed', 'checked_in', 'pending_confirmation'].includes(r.status)).length
  const onHold = rows.filter((r) => r.status === 'on_hold').length
  const noShow = rows.filter((r) => r.status === 'no_show').length
  const cancelled = rows.filter((r) => r.status.startsWith('cancelled') || r.status === 'rejected').length
  const prioritized = rows.filter((r) => r.priority_flag)
  const openHandovers = rows.filter((r) => r.status === 'on_hold' || r.status === 'pending_confirmation')

  function exportCsv() {
    const header = ['Token', 'Reference', 'Building', 'Patient', 'Doctor', 'Department', 'Source', 'Status', 'Priority', 'PriorityReason', 'Date', 'Notes']
    const lines = [header.join(',')]
    for (const r of rows) {
      lines.push(
        [
          r.token_number || '',
          r.public_reference,
          r.building_code || '',
          r.patient_name,
          r.doctor_name || '',
          r.department_name || '',
          r.booking_source || 'online_guest',
          r.status,
          r.priority_flag ? 'YES' : 'NO',
          r.priority_reason || '',
          r.appointment_date || '',
          r.operational_notes || '',
        ]
          .map(safeCsvCell)
          .join(',')
      )
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `raazi-shift-handover-${buildingFilter}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="End-of-Shift Handover and Reconciliation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[calc(100dvh-3rem)] flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto print:max-h-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-4 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/95 dark:bg-zinc-900/95 print:hidden">
          <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 dark:text-white">
            <ClipboardList className="w-4 h-4 text-[#0B4F9E]" />
            <span>End-of-Shift Handover &amp; Reconciliation</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shift summary"
            className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs flex-1 overflow-y-auto print:max-h-none print:overflow-visible">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-zinc-800">
            <div>
              <div className="font-bold text-sm text-neutral-900 dark:text-white">Al-Khidmat Raazi Hospital — Shift Summary</div>
              <div className="text-[11px] text-neutral-500">
                Operator: <strong>{staffName}</strong> · Counter: <strong>{counterLabel}</strong> · Block: <strong>{buildingFilter}</strong>
              </div>
            </div>
            <div className="text-[11px] font-mono text-neutral-500">
              {new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })} PKT
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            {[
              ['Total Tokens', total, 'text-neutral-900 dark:text-white'],
              ['Completed', completed, 'text-emerald-600'],
              ['Waiting / Active', waiting, 'text-[#0B4F9E] dark:text-sky-400'],
              ['On Hold', onHold, 'text-amber-600'],
              ['Online / Walk-In / Phone', `${online} / ${walkin} / ${phone}`, 'text-neutral-700 dark:text-zinc-200'],
              ['No-Show', noShow, 'text-orange-600'],
              ['Cancelled / Rejected', cancelled, 'text-rose-600'],
              ['Priority Overrides', prioritized.length, 'text-indigo-600'],
            ].map(([lbl, val, cls]) => (
              <div key={String(lbl)} className="rounded-xl border border-neutral-200 dark:border-zinc-800 p-3">
                <div className="text-[10px] text-neutral-500 font-semibold">{lbl}</div>
                <div className={`text-lg font-black font-mono mt-0.5 ${cls}`}>{val}</div>
              </div>
            ))}
          </div>

          {prioritized.length > 0 && (
            <div className="space-y-1.5">
              <div className="font-bold text-neutral-800 dark:text-zinc-200">Priority Triage Audit Trail ({prioritized.length})</div>
              <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 divide-y divide-neutral-100 dark:divide-zinc-800">
                {prioritized.map((p) => (
                  <div key={p.public_reference} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold">{p.token_number || p.public_reference}</span>
                    <span className="text-neutral-600 dark:text-zinc-300 truncate">{p.priority_reason || 'Flagged'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {openHandovers.length > 0 && (
            <div className="space-y-1.5">
              <div className="font-bold text-amber-700 dark:text-amber-300">Open Patients to Hand Over ({openHandovers.length})</div>
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 divide-y divide-amber-200/50 dark:divide-amber-800/50">
                {openHandovers.slice(0, 12).map((o) => (
                  <div key={o.public_reference} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span><strong className="font-mono">{o.token_number || o.public_reference}</strong> · {o.doctor_name}</span>
                    <span className="uppercase font-bold text-amber-700 dark:text-amber-300">{o.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold mb-1 text-neutral-700 dark:text-zinc-300">Shift Handover Notes (for next operator)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Token R6-014 sent for X-ray, returning after 2 PM. Fee cash drawer balanced."
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-zinc-800 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 font-semibold cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-800"
            >
              Close
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportCsv}
                className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" /> Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#0B4F9E] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#083c78]"
              >
                <Printer className="w-3.5 h-3.5" /> Print 1-Page Slip
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
