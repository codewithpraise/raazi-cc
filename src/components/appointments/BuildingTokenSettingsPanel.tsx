'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Building2,
  Hash,
  Layers,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Save,
  Tv,
  ChevronDown,
  ChevronUp,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import {
  DEFAULT_TOKEN_CONFIG,
  normalizeTokenConfig,
  formatTokenSample,
  type TokenConfig,
  type TokenScope,
  type TokenResetCycle,
} from '@/lib/appointments/buildings-types'
import { normalizeAppointmentControls } from '@/lib/appointments/controls-types'

interface BuildingTokenSettingsPanelProps {
  theme?: 'light' | 'dark'
  onSaved?: (next: TokenConfig) => void
}

const KNOWN_DEPARTMENTS = [
  'General & Laparoscopic Surgery',
  'Obstetrics & Gynaecology (Maternity Complex)',
  'Pediatrics & Neonatal Intensive Care (NICU)',
  'Pediatric Surgery',
  'Cardiology & Interventional Cardiology',
  'Orthopaedics & Trauma Surgery',
  'General Medicine & Allied',
  'Ophthalmology (Eye Care)',
  'Ear, Nose & Throat (ENT) Surgery',
  'Radiology & Diagnostic Imaging',
  'Gastroenterology & Hepatology',
  'Dermatology & Cosmetology',
  'Dental Surgery & Maxillofacial',
  'Nephrology & Dialysis Unit',
  'Urology & Renal Transplantation',
  'Neurosurgery & Spine Center',
  'Neurology & Stroke Care',
  'Physiotherapy & Rehabilitation',
  'Anaesthesiology & Pain Medicine',
  'Clinical Psychology & Behavioral Sciences',
  'Psychiatry & Mental Health',
  'Rheumatology & Autoimmune Disorders',
  'Pulmonology & Respiratory Medicine',
  'Plastic & Reconstructive Surgery',
  'Medical Oncology & Cancer Care',
  'Audiology & Speech Therapy',
  'Clinical Nutrition & Dietetics',
  'Haematology & Clinical Pathology',
  'Emergency & Outpatient Services',
]

export function BuildingTokenSettingsPanel({
  theme = 'light',
  onSaved,
}: BuildingTokenSettingsPanelProps) {
  const isDark = theme === 'dark'
  const [config, setConfig] = useState<TokenConfig>(DEFAULT_TOKEN_CONFIG)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDeptOverrides, setShowDeptOverrides] = useState(false)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text })
    setTimeout(() => setNotice(null), 4500)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/runtime-control', {
        method: 'GET',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })
      if (res.ok && (res.data?.controls || res.data?.runtime)) {
        const norm = normalizeAppointmentControls(res.data.controls || res.data.runtime)
        setConfig(normalizeTokenConfig(norm.tokenConfig))
      }
    } catch {} finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function save(nextCfg: TokenConfig = config, msg = 'Building & token settings saved live!') {
    setSaving(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/runtime-control', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ tokenConfig: nextCfg }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || res.error || 'Could not save settings (check permissions).', 'err')
        return
      }
      const norm = normalizeAppointmentControls(res.data.controls || res.data.runtime || {})
      setConfig(norm.tokenConfig)
      onSaved?.(norm.tokenConfig)
      flash(msg)
    } finally {
      setSaving(false)
    }
  }

  const cardCls = isDark
    ? 'rounded-2xl bg-[#0B111E] border border-[#1B263B] p-5'
    : 'rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 p-5 shadow-xs'
  const inputCls = isDark
    ? 'w-full px-3 py-2 rounded-xl bg-[#070B13] border border-[#22304A] text-xs text-white focus:outline-none focus:border-sky-500'
    : 'w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-300 dark:border-zinc-700 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-[#0B4F9E]'
  const labelCls = isDark
    ? 'block text-[11px] font-semibold text-slate-300 mb-1'
    : 'block text-[11px] font-semibold text-neutral-600 dark:text-zinc-400 mb-1'
  const mutedCls = isDark ? 'text-[11px] text-slate-400' : 'text-[11px] text-neutral-500 dark:text-zinc-400'

  const combinedSamples = [1, 2, 3].map((n) => formatTokenSample({ ...config, mode: 'combined' }, { seq: n, deptName: 'Cardiology' }))
  const sepSamples = ['R-5', 'R-6', 'R-10'].map((bc) => ({
    code: bc,
    sample: formatTokenSample({ ...config, mode: 'per_building' }, { buildingCode: bc, deptName: bc === 'R-5' ? 'Gynaecology' : bc === 'R-6' ? 'Cardiology' : 'Pediatrics' }),
  }))

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border text-xs font-bold flex items-center gap-2',
            notice.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-rose-300'
          )}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Header + Quick Save + TV Display */}
      <div className={cn(cardCls, 'flex flex-wrap items-center justify-between gap-4')}>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
            <Building2 className="w-4 h-4" />
            <span>Multi-Building Token &amp; Prefix Engine</span>
          </div>
          <p className={mutedCls}>
            Switch between <strong>Option A (Combined)</strong> and <strong>Option B (Separate per Building)</strong> anytime. Concurrent multi-PC locks prevent duplicate tokens.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/queue-display"
            target="_blank"
            className={cn(
              'px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors',
              isDark
                ? 'border-[#22304A] bg-[#0F1728] text-sky-300 hover:bg-[#16233B]'
                : 'border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100'
            )}
          >
            <Tv className="w-3.5 h-3.5 text-emerald-500" />
            <span>Open TV Queue Board</span>
          </Link>
          <button
            type="button"
            onClick={load}
            className="p-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-500 hover:text-[#0B4F9E] cursor-pointer"
            title="Reload from server"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
          <button
            type="button"
            onClick={() => save()}
            disabled={saving || loading}
            className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Token Rules'}</span>
          </button>
        </div>
      </div>

      {/* OPTION A vs OPTION B GIANT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() =>
            setConfig((c) => ({
              ...c,
              mode: 'combined',
              scope: c.scope.startsWith('per_building') ? 'hospital_date' : c.scope,
            }))
          }
          className={cn(
            'text-left p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3',
            config.mode === 'combined'
              ? isDark
                ? 'bg-[#0B4F9E]/20 border-sky-400 shadow-lg shadow-[#0B4F9E]/20'
                : 'bg-sky-50/70 dark:bg-[#0B4F9E]/20 border-[#0B4F9E] shadow-sm'
              : isDark
              ? 'bg-[#0B111E] border-[#1B263B] hover:border-[#2B3D5E]'
              : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E]/40'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#0B4F9E] dark:text-sky-400" />
              <span className={cn('text-sm font-black', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
                Option A · Combined Hospital Queue
              </span>
            </div>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase',
                config.mode === 'combined' ? 'bg-[#0B4F9E] text-white' : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500'
              )}
            >
              {config.mode === 'combined' ? 'Active' : 'Select'}
            </span>
          </div>
          <p className={mutedCls}>
            All Raazi buildings share one unified sequence (either hospital-wide or per consultant). Simple when one central desk routes everyone.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {combinedSamples.map((s) => (
              <span key={s} className="px-2.5 py-1 rounded-lg bg-[#052E5C] text-white font-mono text-xs font-bold tracking-wider">
                {s}
              </span>
            ))}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setConfig((c) => ({
              ...c,
              mode: 'per_building',
              scope: c.scope.startsWith('per_building') ? c.scope : 'per_building_date',
              padDigits: c.padDigits === 2 ? 3 : c.padDigits,
            }))
          }
          className={cn(
            'text-left p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3',
            config.mode === 'per_building'
              ? isDark
                ? 'bg-emerald-950/35 border-emerald-400 shadow-lg shadow-emerald-950/40'
                : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-600 shadow-sm'
              : isDark
              ? 'bg-[#0B111E] border-[#1B263B] hover:border-[#2B3D5E]'
              : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-emerald-500/40'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className={cn('text-sm font-black', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
                Option B · Separate Per-Building Tokens
              </span>
            </div>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase',
                config.mode === 'per_building' ? 'bg-emerald-600 text-white' : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500'
              )}
            >
              {config.mode === 'per_building' ? 'Active' : 'Select'}
            </span>
          </div>
          <p className={mutedCls}>
            Every building (R-1 to R-11) has its own independent counter, custom prefix, and starting number — patients immediately know which building to go to.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {sepSamples.map((x) => (
              <span key={x.code} className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-mono text-xs font-bold tracking-wider">
                {x.sample}
              </span>
            ))}
          </div>
        </button>
      </div>

      {/* Format Customizer */}
      <div className={cn(cardCls, 'space-y-4')}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
            <Hash className="w-4 h-4" />
            <span>Token Format &amp; Numbering Rules</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-bold">
            <Sparkles className="w-3 h-3" />
            <span>
              Live Sample:{' '}
              {formatTokenSample(config, {
                buildingCode: config.defaultBuildingCode || 'R-6',
                deptName: 'Cardiology',
                shift: 'M',
              })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className={labelCls}>Counter Scope</label>
            <select
              value={config.scope}
              onChange={(e) => setConfig((c) => ({ ...c, scope: e.target.value as TokenScope }))}
              className={inputCls}
            >
              {config.mode === 'combined' ? (
                <>
                  <option value="per_doctor_date">Per Doctor (01, 02...)</option>
                  <option value="hospital_date">Hospital-Wide (001, 002...)</option>
                </>
              ) : (
                <>
                  <option value="per_building_date">Per Building (R5-001, R6-001)</option>
                  <option value="per_building_doctor_date">Per Building + Doctor</option>
                  <option value="per_building_dept_date">Per Building + Dept</option>
                </>
              )}
            </select>
          </div>

          {config.mode === 'combined' && (
            <div>
              <label className={labelCls}>Optional Combined Prefix</label>
              <input
                value={config.combinedPrefix}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    combinedPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8),
                  }))
                }
                placeholder="e.g. RH or OPD"
                className={cn(inputCls, 'font-mono uppercase')}
              />
            </div>
          )}

          <div>
            <label className={labelCls}>Separator</label>
            <select
              value={config.separator}
              onChange={(e) => setConfig((c) => ({ ...c, separator: e.target.value as '-' | '/' | '' }))}
              className={inputCls}
            >
              <option value="-">Hyphen (R6-001)</option>
              <option value="/">Slash (R6/001)</option>
              <option value="">None (R6001)</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>Zero-Pad Digits</label>
            <select
              value={config.padDigits}
              onChange={(e) => setConfig((c) => ({ ...c, padDigits: Number(e.target.value) as 2 | 3 | 4 }))}
              className={inputCls}
            >
              <option value={2}>2 digits (01)</option>
              <option value={3}>3 digits (001)</option>
              <option value={4}>4 digits (0001)</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>Reset Cycle (PKT)</label>
            <select
              value={config.resetCycle}
              onChange={(e) => setConfig((c) => ({ ...c, resetCycle: e.target.value as TokenResetCycle }))}
              className={inputCls}
            >
              <option value="daily">Daily at Midnight</option>
              <option value="per_shift">Per Shift (Morning / Eve)</option>
              <option value="never">Never (Continuous)</option>
            </select>
          </div>

          {config.mode === 'combined' && (
            <div>
              <label className={labelCls}>Starting Number</label>
              <input
                type="number"
                min={1}
                max={9999}
                value={config.startNumber}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    startNumber: Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1)),
                  }))
                }
                className={cn(inputCls, 'font-mono tabular-nums')}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-neutral-200/30 dark:border-zinc-800/80 text-xs">
          {([
            ['includeDeptCode', 'Include Dept Short Code (e.g. CAR, PED, GYN)'],
            ['includeShiftCode', 'Include Shift Code (M / E)'],
            ['showBuildingOnReceipt', 'Show Building Block on Printed Receipts'],
            ['showBuildingOnBooking', 'Show Building Block on Public Booking Cards'],
          ] as const).map(([key, lbl]) => (
            <label key={key} className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(config[key])}
                onChange={(e) => setConfig((c) => ({ ...c, [key]: e.target.checked }))}
                className="accent-[#0B4F9E] h-4 w-4 rounded"
              />
              <span className={isDark ? 'text-slate-200' : 'text-neutral-700 dark:text-zinc-200'}>{lbl}</span>
            </label>
          ))}
        </div>
        {config.includeDeptCode && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
            Privacy reminder: Department codes appear on public TV queue boards and printed slips. Avoid revealing sensitive clinics (e.g. Psychiatry/Oncology) or payer/Zakat categories in waiting-room prefixes.
          </p>
        )}
      </div>

      {/* Campus Buildings Table (All 9 Official Blocks from Repo) */}
      <div className={cn(cardCls, 'space-y-3')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={cn('text-xs font-extrabold uppercase tracking-wider', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
              Campus Buildings &amp; Prefix Assignments ({config.buildings.length} Blocks)
            </h3>
            <p className={mutedCls}>
              Grounded directly in <code>locations.ts</code> and the 151-doctor seed (0 unassigned consultants).
            </p>
          </div>
          <select
            value={config.defaultBuildingCode}
            onChange={(e) => setConfig((c) => ({ ...c, defaultBuildingCode: e.target.value }))}
            className={cn(inputCls, 'w-auto')}
            aria-label="Fallback building"
          >
            {config.buildings.map((b) => (
              <option key={b.code} value={b.code}>
                Fallback: {b.code} ({b.prefix})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className={cn('border-b text-left', isDark ? 'border-[#1B263B] text-slate-400' : 'border-neutral-200 dark:border-zinc-800 text-neutral-500')}>
                <th className="py-2 pr-3 font-bold">Block</th>
                <th className="py-2 pr-3 font-bold min-w-[190px]">Building &amp; Departments</th>
                <th className="py-2 pr-3 font-bold w-24">Prefix</th>
                <th className="py-2 pr-3 font-bold w-20">Start #</th>
                <th className="py-2 pr-3 font-bold w-36">Counter Label</th>
                <th className="py-2 pr-3 font-bold">Live Sample</th>
                <th className="py-2 text-right font-bold">Active</th>
              </tr>
            </thead>
            <tbody className={cn('divide-y', isDark ? 'divide-[#152035]' : 'divide-neutral-100 dark:divide-zinc-800/80')}>
              {config.buildings.map((b, idx) => (
                <tr key={b.code} className={cn(!b.enabled && 'opacity-50')}>
                  <td className="py-3 pr-3 align-top">
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex w-fit px-2 py-0.5 rounded-md bg-[#052E5C] text-white font-mono text-[11px] font-bold">
                        {b.code}
                      </span>
                      <span className="text-[10px] text-neutral-400 tabular-nums">{b.doctorCountSeed} docs</span>
                    </div>
                  </td>
                  <td className="py-3 pr-3 align-top space-y-1">
                    <div className={cn('font-bold flex items-center gap-1.5 flex-wrap', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
                      <span>{b.nameEn}</span>
                      {b.hasEmergency247 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[9px] font-bold">24/7 ER</span>
                      )}
                      {!b.isConfirmed && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-bold inline-flex items-center gap-0.5">
                          <AlertTriangle className="w-2.5 h-2.5" /> Maps Pending
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {b.departments.slice(0, 4).map((d) => (
                        <span
                          key={d}
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9px] font-medium',
                            isDark ? 'bg-[#121D32] text-slate-300' : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300'
                          )}
                        >
                          {d.replace(/\s*\(.*?\)/g, '')}
                        </span>
                      ))}
                      {b.departments.length > 4 && (
                        <span className="text-[9px] text-neutral-400">+{b.departments.length - 4} more</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <input
                      value={b.prefix}
                      onChange={(e) => {
                        const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
                        setConfig((c) => {
                          const next = [...c.buildings]
                          next[idx] = { ...b, prefix: clean }
                          return { ...c, buildings: next }
                        })
                      }}
                      className={cn(inputCls, 'font-mono font-bold uppercase')}
                    />
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={b.startNumber}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1))
                        setConfig((c) => {
                          const next = [...c.buildings]
                          next[idx] = { ...b, startNumber: v }
                          return { ...c, buildings: next }
                        })
                      }}
                      className={cn(inputCls, 'font-mono tabular-nums')}
                    />
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <input
                      value={b.counterLabel}
                      onChange={(e) => {
                        setConfig((c) => {
                          const next = [...c.buildings]
                          next[idx] = { ...b, counterLabel: e.target.value }
                          return { ...c, buildings: next }
                        })
                      }}
                      className={inputCls}
                    />
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <div className="space-y-1">
                      <span className="inline-block px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-bold">
                        {formatTokenSample(config, { buildingCode: b.code, deptName: b.departments[0] || 'OPD' })}
                      </span>
                      <Link
                        href={`/queue-display?building=${encodeURIComponent(b.code)}`}
                        target="_blank"
                        className="block text-[10px] text-[#0B4F9E] dark:text-sky-400 hover:underline"
                      >
                        TV Board →
                      </Link>
                    </div>
                  </td>
                  <td className="py-3 text-right align-top">
                    <input
                      type="checkbox"
                      checked={b.enabled}
                      onChange={(e) => {
                        setConfig((c) => {
                          const next = [...c.buildings]
                          next[idx] = { ...b, enabled: e.target.checked }
                          return { ...c, buildings: next }
                        })
                      }}
                      className="accent-[#0B4F9E] h-4 w-4 cursor-pointer"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Department -> Building Override Matrix */}
      <div className={cn(cardCls, 'p-0 overflow-hidden')}>
        <button
          type="button"
          onClick={() => setShowDeptOverrides((v) => !v)}
          className="w-full p-4 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Advanced: Department → Building Fallback Overrides
          </span>
          {showDeptOverrides ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
        </button>
        {showDeptOverrides && (
          <div className={cn('px-5 pb-5 pt-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5', isDark ? 'border-[#1B263B]' : 'border-neutral-200 dark:border-zinc-800')}>
            {KNOWN_DEPARTMENTS.map((dept) => {
              const key = dept.toLowerCase()
              const val = config.departmentBuildingOverrides[key] || ''
              return (
                <div key={dept} className="space-y-1">
                  <label className={cn('block text-[10px] font-semibold truncate', isDark ? 'text-slate-300' : 'text-neutral-600 dark:text-zinc-300')} title={dept}>
                    {dept}
                  </label>
                  <select
                    value={val}
                    onChange={(e) => {
                      const nextOv = { ...config.departmentBuildingOverrides }
                      if (!e.target.value) delete nextOv[key]
                      else nextOv[key] = e.target.value
                      setConfig((c) => ({ ...c, departmentBuildingOverrides: nextOv }))
                    }}
                    className={inputCls}
                  >
                    <option value="">Auto (Doctor/Schedule Block)</option>
                    {config.buildings.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} — {b.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
