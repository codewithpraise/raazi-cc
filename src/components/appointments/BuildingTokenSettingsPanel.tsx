'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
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
  Plus,
  Trash2,
  MapPin,
  Clock,
  Shield,
  Download,
  Upload,
  PauseCircle,
  ArrowRightLeft,
  UserCog,
  Search,
  Accessibility,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import {
  DEFAULT_BUILDINGS,
  DEFAULT_TOKEN_CONFIG,
  normalizeTokenConfig,
  formatTokenSample,
  makeDefaultDeptConfig,
  getDeptShortCode,
  type TokenConfig,
  type TokenScope,
  type TokenResetCycle,
  type BuildingTokenConfig,
  type DepartmentConfig,
} from '@/lib/appointments/buildings-types'
import { normalizeAppointmentControls } from '@/lib/appointments/controls-types'

interface BuildingTokenSettingsPanelProps {
  theme?: 'light' | 'dark'
  onSaved?: (next: TokenConfig) => void
}

interface LiteDoctor {
  id: number
  name: string
  department_name?: string
}

export function BuildingTokenSettingsPanel({
  theme = 'light',
  onSaved,
}: BuildingTokenSettingsPanelProps) {
  const isDark = theme === 'dark'
  const [config, setConfig] = useState<TokenConfig>(DEFAULT_TOKEN_CONFIG)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [expandedBuilding, setExpandedBuilding] = useState<string | null>('R-6')
  const [buildingTab, setBuildingTab] = useState<Record<string, 'details' | 'wayfinding' | 'departments'>>({})
  const [showAddBuilding, setShowAddBuilding] = useState(false)
  const [newBldCode, setNewBldCode] = useState('')
  const [newBldPrefix, setNewBldPrefix] = useState('')
  const [newBldNameEn, setNewBldNameEn] = useState('')
  const [newBldNameUr, setNewBldNameUr] = useState('')
  const [newDeptName, setNewDeptName] = useState<Record<string, string>>({})
  const [showDocOverrides, setShowDocOverrides] = useState(false)
  const [doctors, setDoctors] = useState<LiteDoctor[]>([])
  const [docSearch, setDocSearch] = useState('')
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const importRef = useRef<HTMLInputElement | null>(null)

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text })
    setTimeout(() => setNotice(null), 5000)
  }

  const updateConfig = (updater: (prev: TokenConfig) => TokenConfig) => {
    setDirty(true)
    setConfig(updater)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [cRes, dRes] = await Promise.all([
        safeApiFetch('/api/appointments/staff/runtime-control', {
          method: 'GET',
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }),
        safeApiFetch('/api/appointments/doctors', { cache: 'no-store' }),
      ])
      if (cRes.ok && (cRes.data?.controls || cRes.data?.runtime)) {
        const norm = normalizeAppointmentControls(cRes.data.controls || cRes.data.runtime)
        setConfig(normalizeTokenConfig(norm.tokenConfig))
        setDirty(false)
      }
      if (dRes.ok && Array.isArray(dRes.data?.doctors)) {
        setDoctors(
          dRes.data.doctors.map((d: any) => ({
            id: Number(d.id),
            name: String(d.name || ''),
            department_name: String(d.department_name || d.specialty || ''),
          }))
        )
      }
    } catch {} finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function save(nextCfg: TokenConfig = config, msg = 'All building, department & token settings saved live!') {
    setSaving(true)
    try {
      const synced: TokenConfig = {
        ...nextCfg,
        buildings: nextCfg.buildings.map((b) => ({
          ...b,
          departments: b.departmentConfigs.map((d) => d.nameEn),
        })),
      }
      const res = await safeApiFetch('/api/appointments/staff/runtime-control', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ tokenConfig: synced }),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || res.error || 'Could not save settings (check permissions).', 'err')
        return
      }
      const norm = normalizeAppointmentControls(res.data.controls || res.data.runtime || {})
      setConfig(norm.tokenConfig)
      setDirty(false)
      onSaved?.(norm.tokenConfig)
      flash(msg)
    } finally {
      setSaving(false)
    }
  }

  function updateBuilding(code: string, patch: Partial<BuildingTokenConfig>) {
    updateConfig((c) => ({
      ...c,
      buildings: c.buildings.map((b) => (b.code === code ? { ...b, ...patch } : b)),
    }))
  }

  function updateDept(buildingCode: string, deptId: string, patch: Partial<DepartmentConfig>) {
    updateConfig((c) => ({
      ...c,
      buildings: c.buildings.map((b) => {
        if (b.code !== buildingCode) return b
        const nextDepts = b.departmentConfigs.map((d) => (d.id === deptId ? { ...d, ...patch } : d))
        return { ...b, departmentConfigs: nextDepts, departments: nextDepts.map((d) => d.nameEn) }
      }),
    }))
  }

  function moveDept(fromCode: string, dept: DepartmentConfig, toCode: string) {
    if (!toCode || fromCode === toCode) return
    updateConfig((c) => ({
      ...c,
      buildings: c.buildings.map((b) => {
        if (b.code === fromCode) {
          const rest = b.departmentConfigs.filter((d) => d.id !== dept.id)
          return { ...b, departmentConfigs: rest, departments: rest.map((d) => d.nameEn) }
        }
        if (b.code === toCode) {
          if (b.departmentConfigs.some((x) => x.nameEn.toLowerCase() === dept.nameEn.toLowerCase())) return b
          const moved: DepartmentConfig = { ...dept, buildingCode: toCode }
          const next = [...b.departmentConfigs, moved]
          return { ...b, departmentConfigs: next, departments: next.map((d) => d.nameEn) }
        }
        return b
      }),
    }))
    flash(`Moved "${dept.nameEn}" to ${toCode}. Click Save to publish live.`)
  }

  function addDepartment(buildingCode: string) {
    const nm = (newDeptName[buildingCode] || '').trim()
    if (nm.length < 2) {
      flash('Enter a department name (at least 2 characters).', 'err')
      return
    }
    const target = config.buildings.find((b) => b.code === buildingCode)
    if (target?.departmentConfigs.some((d) => d.nameEn.toLowerCase() === nm.toLowerCase())) {
      flash('That department already exists in this building.', 'err')
      return
    }
    const created = makeDefaultDeptConfig(buildingCode, nm)
    updateConfig((c) => ({
      ...c,
      buildings: c.buildings.map((b) => {
        if (b.code !== buildingCode) return b
        const next = [...b.departmentConfigs, created]
        return { ...b, departmentConfigs: next, departments: next.map((d) => d.nameEn) }
      }),
    }))
    setNewDeptName((prev) => ({ ...prev, [buildingCode]: '' }))
    flash(`Added "${nm}" to ${buildingCode} (${created.shortCode}). Click Save to publish.`)
  }

  function deleteDepartment(buildingCode: string, deptId: string, deptName: string) {
    if (!confirm(`Remove "${deptName}" from ${buildingCode}?`)) return
    updateConfig((c) => ({
      ...c,
      buildings: c.buildings.map((b) => {
        if (b.code !== buildingCode) return b
        const rest = b.departmentConfigs.filter((d) => d.id !== deptId)
        return { ...b, departmentConfigs: rest, departments: rest.map((d) => d.nameEn) }
      }),
    }))
  }

  function handleAddBuilding() {
    const code = newBldCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12)
    if (!code || !newBldNameEn.trim()) {
      flash('Building code (e.g. R-12) and English name are required.', 'err')
      return
    }
    if (config.buildings.some((b) => b.code === code)) {
      flash(`Building "${code}" already exists.`, 'err')
      return
    }
    const prefix = (newBldPrefix.trim() || code.replace(/[^A-Z0-9]/g, '')).toUpperCase().slice(0, 8)
    const created: BuildingTokenConfig = {
      code,
      prefix,
      nameEn: newBldNameEn.trim(),
      nameUr: newBldNameUr.trim() || newBldNameEn.trim(),
      categoryEn: 'Custom Hospital Building',
      categoryUr: '',
      enabled: true,
      bookingPaused: false,
      pauseNoteEn: '',
      pauseNoteUr: '',
      startNumber: 1,
      counterLabel: `${code} Desk`,
      hasEmergency247: false,
      isConfirmed: false,
      isCustom: true,
      doctorCountSeed: 0,
      addressEn: 'Chandni Chowk, Satellite Town, Rawalpindi',
      addressUr: 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
      phone: '051-111-122-333',
      mapsUrl: '',
      nearestGate: '',
      parkingNote: '',
      wheelchairAccess: true,
      wheelchairNote: '',
      hoursEn: '',
      hoursUr: '',
      tokenCutoffEn: '',
      tokenCutoffUr: '',
      breakNoteEn: '',
      breakNoteUr: '',
      alertBannerEn: '',
      alertBannerUr: '',
      departments: [],
      departmentConfigs: [],
    }
    updateConfig((c) => ({ ...c, buildings: [...c.buildings, created] }))
    setExpandedBuilding(code)
    setBuildingTab((t) => ({ ...t, [code]: 'details' }))
    setShowAddBuilding(false)
    setNewBldCode('')
    setNewBldPrefix('')
    setNewBldNameEn('')
    setNewBldNameUr('')
    flash(`Added building ${code}. Add departments & save when ready.`)
  }

  function handleExportConfig() {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `raazi-buildings-config-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    flash('Exported campus buildings & departments JSON.')
  }

  async function handleImportConfig(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const norm = normalizeTokenConfig(parsed)
      updateConfig(() => norm)
      flash(`Imported ${norm.buildings.length} buildings. Click Save All Changes to apply live.`)
    } catch {
      flash('Invalid JSON configuration file.', 'err')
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
    sample: formatTokenSample(
      { ...config, mode: 'per_building' },
      { buildingCode: bc, deptName: bc === 'R-5' ? 'Obstetrics & Gynaecology' : bc === 'R-6' ? 'Cardiology' : 'Pediatrics' }
    ),
  }))

  const filteredDoctors = doctors
    .filter((d) => !docSearch.trim() || d.name.toLowerCase().includes(docSearch.toLowerCase()) || (d.department_name || '').toLowerCase().includes(docSearch.toLowerCase()))
    .slice(0, 35)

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

      {/* Top Sticky-Feel Control Bar */}
      <div className={cn(cardCls, 'flex flex-wrap items-center justify-between gap-4')}>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
            <Building2 className="w-4 h-4" />
            <span>Buildings, Departments &amp; Token Engine</span>
            {dirty && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                Unsaved changes
              </span>
            )}
          </div>
          <p className={mutedCls}>
            Full self-service control — add/edit/pause buildings, customize departments, move clinics, set cutoffs/fees/Maps pins, and switch token modes live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportConfig}
            className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-zinc-800 cursor-pointer"
            title="Export buildings JSON"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" /> Export
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-zinc-800 cursor-pointer"
            title="Import buildings JSON"
          >
            <Upload className="w-3.5 h-3.5 text-amber-600" /> Import
          </button>
          <input ref={importRef} type="file" accept="application/json,.json" onChange={handleImportConfig} className="hidden" />
          <Link
            href="/queue-display"
            target="_blank"
            className={cn(
              'px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors',
              isDark
                ? 'border-[#22304A] bg-[#0F1728] text-sky-300 hover:bg-[#16233B]'
                : 'border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-neutral-800 dark:text-zinc-200 hover:bg-neutral-100'
            )}
          >
            <Tv className="w-3.5 h-3.5 text-emerald-500" /> TV Board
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
            className={cn(
              'px-4 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm',
              dirty ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#0B4F9E] hover:bg-sky-600'
            )}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : dirty ? 'Save All Changes' : 'Saved Live'}</span>
          </button>
        </div>
      </div>

      {/* OPTION A vs OPTION B */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() =>
            updateConfig((c) => ({
              ...c,
              mode: 'combined',
              scope: c.scope.startsWith('per_building') ? 'hospital_date' : c.scope,
            }))
          }
          className={cn(
            'text-left p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-2.5',
            config.mode === 'combined'
              ? isDark
                ? 'bg-[#0B4F9E]/20 border-sky-400'
                : 'bg-sky-50/70 dark:bg-[#0B4F9E]/20 border-[#0B4F9E]'
              : isDark
              ? 'bg-[#0B111E] border-[#1B263B] hover:border-[#2B3D5E]'
              : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E]/40'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={cn('text-sm font-black inline-flex items-center gap-2', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
              <Layers className="w-4 h-4 text-[#0B4F9E] dark:text-sky-400" />
              Option A · Combined Hospital Queue
            </span>
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase', config.mode === 'combined' ? 'bg-[#0B4F9E] text-white' : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500')}>
              {config.mode === 'combined' ? 'Active' : 'Select'}
            </span>
          </div>
          <p className={mutedCls}>One unified sequence across Raazi (hospital-wide or per doctor).</p>
          <div className="flex flex-wrap gap-1.5">
            {combinedSamples.map((s) => (
              <span key={s} className="px-2.5 py-1 rounded-lg bg-[#052E5C] text-white font-mono text-xs font-bold tabular-nums">{s}</span>
            ))}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            updateConfig((c) => ({
              ...c,
              mode: 'per_building',
              scope: c.scope.startsWith('per_building') ? c.scope : 'per_building_date',
              padDigits: c.padDigits === 2 ? 3 : c.padDigits,
            }))
          }
          className={cn(
            'text-left p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-2.5',
            config.mode === 'per_building'
              ? isDark
                ? 'bg-emerald-950/35 border-emerald-400'
                : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-600'
              : isDark
              ? 'bg-[#0B111E] border-[#1B263B] hover:border-[#2B3D5E]'
              : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-emerald-500/40'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={cn('text-sm font-black inline-flex items-center gap-2', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
              <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Option B · Separate Per-Building Tokens
            </span>
            <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase', config.mode === 'per_building' ? 'bg-emerald-600 text-white' : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500')}>
              {config.mode === 'per_building' ? 'Active' : 'Select'}
            </span>
          </div>
          <p className={mutedCls}>Every building gets its own counter, prefix, and starting number.</p>
          <div className="flex flex-wrap gap-1.5">
            {sepSamples.map((x) => (
              <span key={x.code} className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-mono text-xs font-bold tabular-nums">{x.sample}</span>
            ))}
          </div>
        </button>
      </div>

      {/* Format Customizer */}
      <div className={cn(cardCls, 'space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
            <Hash className="w-4 h-4" /> Token Format &amp; Numbering Rules
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-bold tabular-nums">
            <Sparkles className="w-3 h-3" />
            Live Sample: {formatTokenSample(config, { buildingCode: config.defaultBuildingCode || 'R-6', deptName: 'Cardiology', shift: 'M' })}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className={labelCls}>Counter Scope</label>
            <select value={config.scope} onChange={(e) => updateConfig((c) => ({ ...c, scope: e.target.value as TokenScope }))} className={inputCls}>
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
              <label className={labelCls}>Combined Prefix (Optional)</label>
              <input
                value={config.combinedPrefix}
                onChange={(e) => updateConfig((c) => ({ ...c, combinedPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) }))}
                placeholder="e.g. RH"
                className={cn(inputCls, 'font-mono uppercase')}
              />
            </div>
          )}
          <div>
            <label className={labelCls}>Separator</label>
            <select value={config.separator} onChange={(e) => updateConfig((c) => ({ ...c, separator: e.target.value as '-' | '/' | '' }))} className={inputCls}>
              <option value="-">Hyphen (R6-001)</option>
              <option value="/">Slash (R6/001)</option>
              <option value="">None (R6001)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Zero-Pad Digits</label>
            <select value={config.padDigits} onChange={(e) => updateConfig((c) => ({ ...c, padDigits: Number(e.target.value) as 2 | 3 | 4 }))} className={inputCls}>
              <option value={2}>2 digits (01)</option>
              <option value={3}>3 digits (001)</option>
              <option value={4}>4 digits (0001)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Reset Cycle (PKT)</label>
            <select value={config.resetCycle} onChange={(e) => updateConfig((c) => ({ ...c, resetCycle: e.target.value as TokenResetCycle }))} className={inputCls}>
              <option value="daily">Daily at Midnight</option>
              <option value="per_shift">Per Shift (Morning / Eve)</option>
              <option value="never">Never (Continuous)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-neutral-200/30 dark:border-zinc-800/80 text-xs">
          {([
            ['includeDeptCode', 'Include Dept Short Code'],
            ['includeShiftCode', 'Include Shift Code (M / E)'],
            ['showBuildingOnReceipt', 'Show Building on Printed Receipts'],
            ['showBuildingOnBooking', 'Show Building on Booking Cards'],
          ] as const).map(([key, lbl]) => (
            <label key={key} className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={Boolean(config[key])} onChange={(e) => updateConfig((c) => ({ ...c, [key]: e.target.checked }))} className="accent-[#0B4F9E] h-4 w-4 rounded" />
              <span className={isDark ? 'text-slate-200' : 'text-neutral-700 dark:text-zinc-200'}>{lbl}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Campus Buildings Manager — Full Self-Service Expandable Cards */}
      <div className={cn(cardCls, 'space-y-4')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={cn('text-xs font-extrabold uppercase tracking-wider', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
              Campus Buildings &amp; Inner Departments ({config.buildings.length})
            </h3>
            <p className={mutedCls}>Click any building to customize its name, prefix, Maps URL, hours, cutoff, alerts, accessibility, and departments inside it.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={config.defaultBuildingCode} onChange={(e) => updateConfig((c) => ({ ...c, defaultBuildingCode: e.target.value }))} className={cn(inputCls, 'w-auto')}>
              {config.buildings.map((b) => (
                <option key={b.code} value={b.code}>Fallback: {b.code}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAddBuilding((v) => !v)}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Building
            </button>
          </div>
        </div>

        {/* Inline Add Building Form */}
        {showAddBuilding && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Add New Campus Building</span>
              <button type="button" onClick={() => setShowAddBuilding(false)} className="text-neutral-400 hover:text-neutral-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input value={newBldCode} onChange={(e) => setNewBldCode(e.target.value.toUpperCase())} placeholder="Code (e.g. R-12)" className={cn(inputCls, 'font-mono uppercase')} />
              <input value={newBldPrefix} onChange={(e) => setNewBldPrefix(e.target.value.toUpperCase())} placeholder="Prefix (e.g. R12)" className={cn(inputCls, 'font-mono uppercase')} />
              <input value={newBldNameEn} onChange={(e) => setNewBldNameEn(e.target.value)} placeholder="Building Name (English)" className={inputCls} />
              <input value={newBldNameUr} onChange={(e) => setNewBldNameUr(e.target.value)} placeholder="بلڈنگ کا نام (اردو)" className={cn(inputCls, 'font-urdu text-right')} dir="rtl" />
            </div>
            <button type="button" onClick={handleAddBuilding} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              Create Building
            </button>
          </div>
        )}

        {/* Expandable Building Accordion List */}
        <div className="space-y-2.5">
          {config.buildings.map((b) => {
            const isOpen = expandedBuilding === b.code
            const tab = buildingTab[b.code] || 'departments'
            return (
              <div
                key={b.code}
                className={cn(
                  'rounded-2xl border overflow-hidden transition-colors',
                  !b.enabled ? 'opacity-60' : '',
                  isDark ? 'border-[#1F2E49] bg-[#070D19]' : 'border-neutral-200 dark:border-zinc-800 bg-neutral-50/40 dark:bg-zinc-900/40'
                )}
              >
                {/* Collapsed Summary Row */}
                <button
                  type="button"
                  onClick={() => setExpandedBuilding(isOpen ? null : b.code)}
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer hover:bg-neutral-100/60 dark:hover:bg-zinc-800/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-[#052E5C] text-white font-mono text-xs font-bold shrink-0">{b.code}</span>
                    <div className="min-w-0">
                      <div className={cn('text-xs sm:text-sm font-bold flex flex-wrap items-center gap-1.5', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>
                        <span>{b.nameEn}</span>
                        {b.hasEmergency247 && <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[9px] font-bold">24/7 ER</span>}
                        {b.bookingPaused && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-bold inline-flex items-center gap-0.5"><PauseCircle className="w-2.5 h-2.5" /> Booking Paused</span>}
                        {!b.mapsUrl && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-bold inline-flex items-center gap-0.5"><AlertTriangle className="w-2.5 h-2.5" /> Maps Pending</span>}
                        {b.alertBannerEn && <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[9px] font-bold">Alert Active</span>}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        {b.departmentConfigs.length} departments · Prefix <span className="font-mono font-bold">{b.prefix}</span> · Sample{' '}
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatTokenSample(config, { buildingCode: b.code, deptName: b.departmentConfigs[0]?.nameEn || 'OPD' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/queue-display?building=${encodeURIComponent(b.code)}`}
                      target="_blank"
                      onClick={(e) => e.stopPropagation()}
                      className="px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-zinc-700 text-[10px] font-bold text-[#0B4F9E] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-zinc-800"
                    >
                      TV →
                    </Link>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                  </div>
                </button>

                {/* Expanded Full Editor */}
                {isOpen && (
                  <div className={cn('p-4 border-t space-y-4', isDark ? 'border-[#1B263B]' : 'border-neutral-200 dark:border-zinc-800')}>
                    {/* Inner Sub-tabs */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-xl border border-neutral-300 dark:border-zinc-700 overflow-hidden text-[11px] font-bold">
                        {([
                          ['departments', `Departments (${b.departmentConfigs.length})`, Layers],
                          ['details', 'Identity & Token Rules', Building2],
                          ['wayfinding', 'Maps, Hours & Alerts', MapPin],
                        ] as const).map(([k, lbl, Icon]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setBuildingTab((t) => ({ ...t, [b.code]: k }))}
                            className={cn(
                              'px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer transition-colors',
                              tab === k ? 'bg-[#0B4F9E] text-white' : 'text-neutral-600 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800'
                            )}
                          >
                            <Icon className="w-3.5 h-3.5" /> {lbl}
                          </button>
                        ))}
                      </div>
                      {b.isCustom && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!confirm(`Delete custom building ${b.code}?`)) return
                            updateConfig((c) => ({ ...c, buildings: c.buildings.filter((x) => x.code !== b.code) }))
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete Building
                        </button>
                      )}
                    </div>

                    {/* TAB 1: DEPARTMENTS INSIDE THIS BUILDING */}
                    {tab === 'departments' && (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={newDeptName[b.code] || ''}
                            onChange={(e) => setNewDeptName((p) => ({ ...p, [b.code]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && addDepartment(b.code)}
                            placeholder={`Add new department inside ${b.code} (e.g. Diabetes Clinic)...`}
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() => addDepartment(b.code)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Dept
                          </button>
                        </div>

                        {b.departmentConfigs.length === 0 ? (
                          <p className={mutedCls}>No departments listed inside {b.code} yet. Add one above or move a department here from another block.</p>
                        ) : (
                          <div className="space-y-2">
                            {b.departmentConfigs.map((d) => (
                              <div key={d.id} className={cn('rounded-xl border p-3 space-y-2.5', isDark ? 'border-[#1B263B] bg-[#0B111E]' : 'border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215]')}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <input
                                      value={d.shortCode}
                                      onChange={(e) => updateDept(b.code, d.id, { shortCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || getDeptShortCode(d.nameEn) })}
                                      className="w-14 px-1.5 py-1 rounded-lg bg-[#052E5C] text-white font-mono text-[11px] font-bold text-center uppercase"
                                      title="Custom token short code"
                                    />
                                    <input
                                      value={d.nameEn}
                                      onChange={(e) => updateDept(b.code, d.id, { nameEn: e.target.value })}
                                      className={cn(inputCls, 'w-56 sm:w-64 font-bold')}
                                      title="Department name (English)"
                                    />
                                    <input
                                      value={d.nameUr}
                                      onChange={(e) => updateDept(b.code, d.id, { nameUr: e.target.value })}
                                      placeholder="اردو نام"
                                      dir="rtl"
                                      className={cn(inputCls, 'w-36 font-urdu text-right')}
                                    />
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap text-[11px]">
                                    <label className="inline-flex items-center gap-1 cursor-pointer">
                                      <input type="checkbox" checked={d.enabled} onChange={(e) => updateDept(b.code, d.id, { enabled: e.target.checked })} className="accent-[#0B4F9E]" />
                                      <span>Active</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 cursor-pointer">
                                      <input type="checkbox" checked={d.bookingEnabled} onChange={(e) => updateDept(b.code, d.id, { bookingEnabled: e.target.checked })} className="accent-emerald-600" />
                                      <span>Online Booking</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 cursor-pointer" title="Masks specialty name on public waiting-room TV screens">
                                      <input type="checkbox" checked={d.isSensitive} onChange={(e) => updateDept(b.code, d.id, { isSensitive: e.target.checked })} className="accent-amber-600" />
                                      <Shield className="w-3 h-3 text-amber-500" /> Private TV
                                    </label>
                                    <button type="button" onClick={() => deleteDepartment(b.code, d.id, d.nameEn)} className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer" title="Remove department">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]">
                                  <div>
                                    <label className="text-[10px] text-neutral-500 block mb-0.5">Floor / Wing</label>
                                    <input value={d.floorWing} onChange={(e) => updateDept(b.code, d.id, { floorWing: e.target.value })} placeholder="e.g. Ground Floor" className={inputCls} />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-neutral-500 block mb-0.5">Room / Counter</label>
                                    <input value={d.roomCounter} onChange={(e) => updateDept(b.code, d.id, { roomCounter: e.target.value })} placeholder="e.g. Desk 2" className={inputCls} />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-neutral-500 block mb-0.5">Last Token Cutoff</label>
                                    <input value={d.tokenCutoff} onChange={(e) => updateDept(b.code, d.id, { tokenCutoff: e.target.value })} placeholder="e.g. 1:30 PM" className={inputCls} />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-neutral-500 block mb-0.5">Fee Label</label>
                                    <input value={d.feeLabel} onChange={(e) => updateDept(b.code, d.id, { feeLabel: e.target.value })} placeholder="Payable at Counter" className={inputCls} />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-neutral-500 block mb-0.5">Daily Cap (0=Off)</label>
                                    <input type="number" min={0} max={1000} value={d.dailyCap} onChange={(e) => updateDept(b.code, d.id, { dailyCap: Math.max(0, Math.min(1000, parseInt(e.target.value, 10) || 0)) })} className={cn(inputCls, 'font-mono tabular-nums')} />
                                  </div>
                                  <div>
                                    <label className="text-[10px] text-neutral-500 mb-0.5 inline-flex items-center gap-1"><ArrowRightLeft className="w-2.5 h-2.5" /> Move to Block</label>
                                    <select value={b.code} onChange={(e) => moveDept(b.code, d, e.target.value)} className={inputCls}>
                                      {config.buildings.map((tb) => (
                                        <option key={tb.code} value={tb.code}>{tb.code}</option>
                                      ))}
                                    </select>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input value={d.prepNoteEn} onChange={(e) => updateDept(b.code, d.id, { prepNoteEn: e.target.value })} placeholder="Patient prep note EN (optional, e.g. Bring fasting blood report)" className={inputCls} />
                                  <input value={d.prepNoteUr} onChange={(e) => updateDept(b.code, d.id, { prepNoteUr: e.target.value })} placeholder="مریض تیاری ہدایت (اردو)" dir="rtl" className={cn(inputCls, 'font-urdu text-right')} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 2: BUILDING IDENTITY & TOKEN RULES */}
                    {tab === 'details' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div><label className={labelCls}>Building Name (EN)</label><input value={b.nameEn} onChange={(e) => updateBuilding(b.code, { nameEn: e.target.value })} className={inputCls} /></div>
                          <div><label className={labelCls}>Building Name (UR)</label><input value={b.nameUr} onChange={(e) => updateBuilding(b.code, { nameUr: e.target.value })} dir="rtl" className={cn(inputCls, 'font-urdu text-right')} /></div>
                          <div><label className={labelCls}>Token Prefix</label><input value={b.prefix} onChange={(e) => updateBuilding(b.code, { prefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) })} className={cn(inputCls, 'font-mono font-bold uppercase')} /></div>
                          <div><label className={labelCls}>Starting Token #</label><input type="number" min={1} max={9999} value={b.startNumber} onChange={(e) => updateBuilding(b.code, { startNumber: Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1)) })} className={cn(inputCls, 'font-mono tabular-nums')} /></div>
                          <div><label className={labelCls}>Category (EN)</label><input value={b.categoryEn} onChange={(e) => updateBuilding(b.code, { categoryEn: e.target.value })} className={inputCls} /></div>
                          <div><label className={labelCls}>Category (UR)</label><input value={b.categoryUr} onChange={(e) => updateBuilding(b.code, { categoryUr: e.target.value })} dir="rtl" className={cn(inputCls, 'font-urdu text-right')} /></div>
                          <div><label className={labelCls}>Default Counter Label</label><input value={b.counterLabel} onChange={(e) => updateBuilding(b.code, { counterLabel: e.target.value })} className={inputCls} /></div>
                          <div><label className={labelCls}>Building Direct Phone</label><input value={b.phone} onChange={(e) => updateBuilding(b.code, { phone: e.target.value })} placeholder="051-111-122-333" className={cn(inputCls, 'font-mono')} /></div>
                        </div>

                        <div className="flex flex-wrap gap-5 pt-2 text-xs">
                          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={b.enabled} onChange={(e) => updateBuilding(b.code, { enabled: e.target.checked })} className="accent-[#0B4F9E]" /> Active on Platform</label>
                          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={b.hasEmergency247} onChange={(e) => updateBuilding(b.code, { hasEmergency247: e.target.checked })} className="accent-rose-600" /> Has 24/7 Emergency</label>
                          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={b.bookingPaused} onChange={(e) => updateBuilding(b.code, { bookingPaused: e.target.checked })} className="accent-amber-600" /> Pause Online Booking for {b.code} Only</label>
                          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={b.wheelchairAccess} onChange={(e) => updateBuilding(b.code, { wheelchairAccess: e.target.checked })} className="accent-emerald-600" /><Accessibility className="w-3.5 h-3.5 text-emerald-500" /> Wheelchair Accessible</label>
                        </div>

                        {b.bookingPaused && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                            <input value={b.pauseNoteEn} onChange={(e) => updateBuilding(b.code, { pauseNoteEn: e.target.value })} placeholder="Pause message EN (shown to online patients)" className={inputCls} />
                            <input value={b.pauseNoteUr} onChange={(e) => updateBuilding(b.code, { pauseNoteUr: e.target.value })} placeholder="عارضی بندش پیغام (اردو)" dir="rtl" className={cn(inputCls, 'font-urdu text-right')} />
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 3: WAYFINDING, HOURS, CUTOFF & LIVE ALERT */}
                    {tab === 'wayfinding' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div><label className={labelCls}>Google Maps URL (official pin)</label><input value={b.mapsUrl} onChange={(e) => updateBuilding(b.code, { mapsUrl: e.target.value, isConfirmed: Boolean(e.target.value.trim()) })} placeholder="https://maps.app.goo.gl/..." className={cn(inputCls, 'font-mono')} /></div>
                          <div><label className={labelCls}>Nearest Gate / Entrance Note</label><input value={b.nearestGate} onChange={(e) => updateBuilding(b.code, { nearestGate: e.target.value })} placeholder="e.g. Gate 2, Satellite Town" className={inputCls} /></div>
                          <div><label className={labelCls}>Address (EN)</label><input value={b.addressEn} onChange={(e) => updateBuilding(b.code, { addressEn: e.target.value })} className={inputCls} /></div>
                          <div><label className={labelCls}>Address (UR)</label><input value={b.addressUr} onChange={(e) => updateBuilding(b.code, { addressUr: e.target.value })} dir="rtl" className={cn(inputCls, 'font-urdu text-right')} /></div>
                          <div><label className={labelCls}>Parking / Drop-Off Note</label><input value={b.parkingNote} onChange={(e) => updateBuilding(b.code, { parkingNote: e.target.value })} placeholder="e.g. Patient drop-off ramp at front" className={inputCls} /></div>
                          <div><label className={labelCls}>Wheelchair / Ramp Note</label><input value={b.wheelchairNote} onChange={(e) => updateBuilding(b.code, { wheelchairNote: e.target.value })} placeholder="e.g. Free wheelchairs at reception" className={inputCls} /></div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200/40 dark:border-zinc-800">
                          <div><label className={labelCls}><Clock className="w-3 h-3 inline mr-1" />OPD Hours (EN)</label><input value={b.hoursEn} onChange={(e) => updateBuilding(b.code, { hoursEn: e.target.value })} placeholder="e.g. Mon–Sat 8am–10pm" className={inputCls} /></div>
                          <div><label className={labelCls}>Last Token Cutoff (EN)</label><input value={b.tokenCutoffEn} onChange={(e) => updateBuilding(b.code, { tokenCutoffEn: e.target.value })} placeholder="e.g. 9:30 PM" className={inputCls} /></div>
                          <div><label className={labelCls}>Break / Jummah Note (EN)</label><input value={b.breakNoteEn} onChange={(e) => updateBuilding(b.code, { breakNoteEn: e.target.value })} placeholder="e.g. Fri break 1:00–2:15 PM" className={inputCls} /></div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-sky-500/5 border border-sky-500/20">
                          <div><label className={labelCls}>Live Alert Banner EN (TV + Booking)</label><input value={b.alertBannerEn} onChange={(e) => updateBuilding(b.code, { alertBannerEn: e.target.value })} placeholder="e.g. Lift maintenance today — use Gate 2 ramp" className={inputCls} /></div>
                          <div><label className={labelCls}>Live Alert Banner UR</label><input value={b.alertBannerUr} onChange={(e) => updateBuilding(b.code, { alertBannerUr: e.target.value })} placeholder="مثال: لفٹ مرمت کے باعث گیٹ ۲ کا ریمپ استعمال کریں" dir="rtl" className={cn(inputCls, 'font-urdu text-right')} /></div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Collapsible Doctor -> Building Override Manager */}
      <div className={cn(cardCls, 'p-0 overflow-hidden')}>
        <button
          type="button"
          onClick={() => setShowDocOverrides((v) => !v)}
          className="w-full p-4 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-2">
            <UserCog className="w-4 h-4" /> Pin / Reassign Specific Doctors to a Building ({Object.keys(config.doctorBuildingOverrides).length} pinned)
          </span>
          {showDocOverrides ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
        </button>
        {showDocOverrides && (
          <div className={cn('px-5 pb-5 pt-3 border-t space-y-3', isDark ? 'border-[#1B263B]' : 'border-neutral-200 dark:border-zinc-800')}>
            <div className="relative max-w-md">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input value={docSearch} onChange={(e) => setDocSearch(e.target.value)} placeholder="Search doctor name or specialty..." className={cn(inputCls, 'pl-8')} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto">
              {filteredDoctors.map((doc) => {
                const key = String(doc.id)
                const val = config.doctorBuildingOverrides[key] || ''
                return (
                  <div key={doc.id} className={cn('rounded-xl border p-2.5 flex items-center justify-between gap-2', isDark ? 'border-[#1B263B] bg-[#070B13]' : 'border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900')}>
                    <div className="min-w-0">
                      <div className={cn('text-xs font-bold truncate', isDark ? 'text-white' : 'text-neutral-900 dark:text-white')}>{doc.name}</div>
                      <div className="text-[10px] text-neutral-500 truncate">{doc.department_name}</div>
                    </div>
                    <select
                      value={val}
                      onChange={(e) => {
                        const nextOv = { ...config.doctorBuildingOverrides }
                        if (!e.target.value) delete nextOv[key]
                        else nextOv[key] = e.target.value
                        updateConfig((c) => ({ ...c, doctorBuildingOverrides: nextOv }))
                      }}
                      className="px-2 py-1 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-bold shrink-0"
                    >
                      <option value="">Auto</option>
                      {config.buildings.map((b) => (
                        <option key={b.code} value={b.code}>{b.code}</option>
                      ))}
                    </select>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Reset defaults footer */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            if (!confirm('Reset all building records to default 9 official Raazi blocks? Remember to click Save afterward to apply.')) return
            updateConfig((c) => ({ ...c, buildings: DEFAULT_BUILDINGS.map((b) => ({ ...b, departments: [...b.departments], departmentConfigs: b.departmentConfigs.map((d) => ({ ...d })) })) }))
          }}
          className="text-[11px] text-neutral-500 hover:text-rose-600 underline cursor-pointer"
        >
          Reset campus buildings to official 9 defaults
        </button>
      </div>
    </div>
  )
}
