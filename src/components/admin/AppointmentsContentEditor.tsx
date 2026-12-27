'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Calendar,
  ExternalLink,
  Save,
  Sliders,
  Type,
  ListChecks,
  Clock,
  ShieldCheck,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Stethoscope,
  CalendarClock,
  UserPlus,
  FileText,
  Building2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { AppointmentSettingsPanel } from './AppointmentSettingsPanel'
import { AppointmentBackupBar } from './AppointmentBackupBar'
import { BuildingTokenSettingsPanel } from '@/components/appointments/BuildingTokenSettingsPanel'
import type {
  ApptStepItem,
  ApptSpecialtyItem,
  ApptTimingRow,
} from '@/components/appointments/AppointmentsPageLive'

export interface AppointmentsStudioFields {
  appointmentHeroBreadcrumbEn: string
  appointmentHeroBreadcrumbUr: string
  appointmentHeroTitleEn: string
  appointmentHeroTitleUr: string
  appointmentHeroSubtitleEn: string
  appointmentHeroSubtitleUr: string
  appointmentHeroHoursEn: string
  appointmentHeroHoursUr: string
  appointmentHelpline: string
  appointmentWhatsApp: string
  appointmentPolicyEn: string
  appointmentPolicyUr: string
  appointmentArrivalNoteEn: string
  appointmentArrivalNoteUr: string
  appointmentGuidelinesTitleEn: string
  appointmentGuidelinesTitleUr: string
  appointmentGuidelinesBodyEn: string
  appointmentGuidelinesBodyUr: string
  appointmentSteps: ApptStepItem[]
  appointmentSpecialties: ApptSpecialtyItem[]
  appointmentTimings: ApptTimingRow[]
}

interface Props {
  fields: AppointmentsStudioFields
  onChange: <K extends keyof AppointmentsStudioFields>(key: K, value: AppointmentsStudioFields[K]) => void
  onSave: () => void
  saving: boolean
}

type SubPane = 'controls' | 'buildings' | 'hero' | 'steps' | 'directory' | 'policy'

export function AppointmentsContentEditor({ fields, onChange, onSave, saving }: Props) {
  const [pane, setPane] = useState<SubPane>('controls')

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-[#22304A] bg-[#070B13] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/40 transition-colors'
  const labelCls = 'block text-[11px] font-semibold text-slate-300 mb-1.5'
  const urLabelCls = 'block text-[11px] font-semibold text-slate-300 mb-1.5 font-urdu text-right'
  const cardCls = 'rounded-2xl bg-[#0B111E] border border-[#1B263B] p-5 space-y-4'

  const subTabs: { id: SubPane; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'controls', label: 'Controls & Safety', icon: Sliders },
    { id: 'buildings', label: 'Buildings & Tokens', icon: Building2 },
    { id: 'hero', label: 'Hero & Helplines', icon: Type },
    { id: 'steps', label: 'Steps & Guidelines', icon: ListChecks },
    { id: 'directory', label: 'Departments & Timings', icon: Clock },
    { id: 'policy', label: 'Policies & Arrival Note', icon: FileText },
  ]

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir
    if (target < 0 || target >= arr.length) return arr
    const next = [...arr]
    const tmp = next[idx]!
    next[idx] = next[target]!
    next[target] = tmp
    return next
  }

  return (
    <div className="space-y-5">
      {/* Studio Header Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0D1628] via-[#0B1220] to-[#090F1A] border border-[#1E2E4A] p-5 sm:p-6 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-300 text-[10px] font-bold uppercase tracking-wider">
              <Calendar className="h-3.5 w-3.5" />
              <span>Tab 18 · Appointments Studio (/appointments)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Appointments Booking, Page Content & Safety Studio
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Edit every heading, hotline, booking policy, step card, department floor badge, timing row, pause screen, receipt text, logo toggle, queue timer, and backup right here. Changes sync live to <code className="text-sky-300">/appointments</code> and <code className="text-sky-300">/ur/appointments</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/appointments"
              target="_blank"
              className="px-3 py-2 rounded-xl border border-[#223250] bg-[#0B1220] hover:bg-[#131F35] text-xs font-semibold text-sky-300 hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <span>View Live</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-[#0B4F9E]/30 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Page Copy'}</span>
            </button>
          </div>
        </div>

        {/* Operational Quick Launch Bar */}
        <div className="mt-4 pt-4 border-t border-[#1B2842] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Link
            href="/clinical-reception-portal"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#090F1C] hover:bg-[#101B30] border border-[#1B2A44] text-xs transition-colors group"
          >
            <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white group-hover:text-sky-300 truncate">Reception & Queue Desk</div>
              <div className="text-[10px] text-slate-400 truncate">Check-in, tokens, PDFs & live delays</div>
            </div>
          </Link>
          <Link
            href="/clinical-reception-portal?tab=walkin"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#090F1C] hover:bg-[#101B30] border border-[#1B2A44] text-xs transition-colors group"
          >
            <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <UserPlus className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white group-hover:text-emerald-300 truncate">Staff Walk-In Booking</div>
              <div className="text-[10px] text-slate-400 truncate">Unified queue with online bookings</div>
            </div>
          </Link>
          <Link
            href="/raazi-operations/schedule-manager"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#090F1C] hover:bg-[#101B30] border border-[#1B2A44] text-xs transition-colors group"
          >
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white group-hover:text-amber-300 truncate">Consultant Schedule Manager</div>
              <div className="text-[10px] text-slate-400 truncate">Doctor days, timings & rooms</div>
            </div>
          </Link>
        </div>

        {/* Sub-pane Segmented Switcher */}
        <div className="mt-4 flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#070B13] border border-[#18243A]">
          {subTabs.map((t) => {
            const Icon = t.icon
            const active = pane === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPane(t.id)}
                className={cn(
                  'px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[#0B4F9E] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-[#10192A]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* PANE 1: Controls, Toggles, Receipt Branding & Backups */}
      {pane === 'controls' && (
        <div className="space-y-4">
          <AppointmentBackupBar />
          <AppointmentSettingsPanel theme="dark" />
        </div>
      )}

      {pane === 'buildings' && (
        <BuildingTokenSettingsPanel theme="dark" />
      )}

      {/* PANE 2: Hero Header Copy & Helplines */}
      {pane === 'hero' && (
        <div className={cardCls}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <Type className="h-4 w-4" />
            <span>Page Hero Banner & Direct Helplines</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Breadcrumb Label (English)</label>
              <input value={fields.appointmentHeroBreadcrumbEn} onChange={(e) => onChange('appointmentHeroBreadcrumbEn', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>بریڈکرمب عنوان (اردو)</label>
              <input dir="rtl" value={fields.appointmentHeroBreadcrumbUr} onChange={(e) => onChange('appointmentHeroBreadcrumbUr', e.target.value)} className={cn(inputCls, 'font-urdu')} />
            </div>

            <div>
              <label className={labelCls}>Main Heading (English)</label>
              <input value={fields.appointmentHeroTitleEn} onChange={(e) => onChange('appointmentHeroTitleEn', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>مرکزی عنوان (اردو)</label>
              <input dir="rtl" value={fields.appointmentHeroTitleUr} onChange={(e) => onChange('appointmentHeroTitleUr', e.target.value)} className={cn(inputCls, 'font-urdu')} />
            </div>

            <div>
              <label className={labelCls}>Subtitle Description (English)</label>
              <textarea rows={3} value={fields.appointmentHeroSubtitleEn} onChange={(e) => onChange('appointmentHeroSubtitleEn', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>ذیلی تفصیل (اردو)</label>
              <textarea dir="rtl" rows={3} value={fields.appointmentHeroSubtitleUr} onChange={(e) => onChange('appointmentHeroSubtitleUr', e.target.value)} className={cn(inputCls, 'font-urdu leading-loose')} />
            </div>

            <div>
              <label className={labelCls}>Hero Hours Badge (English)</label>
              <input value={fields.appointmentHeroHoursEn} onChange={(e) => onChange('appointmentHeroHoursEn', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>اوقات کار بیج (اردو)</label>
              <input dir="rtl" value={fields.appointmentHeroHoursUr} onChange={(e) => onChange('appointmentHeroHoursUr', e.target.value)} className={cn(inputCls, 'font-urdu')} />
            </div>

            <div>
              <label className={labelCls}>Direct Appointment Hotline Phone</label>
              <input value={fields.appointmentHelpline} onChange={(e) => onChange('appointmentHelpline', e.target.value)} placeholder="051-111-122-333" className={cn(inputCls, 'font-mono font-bold text-rose-300')} />
            </div>
            <div>
              <label className={labelCls}>Official WhatsApp Booking Number / Link</label>
              <input value={fields.appointmentWhatsApp} onChange={(e) => onChange('appointmentWhatsApp', e.target.value)} placeholder="+923005551943" className={cn(inputCls, 'font-mono font-bold text-emerald-300')} />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#052E5C] border border-sky-400/20 text-white space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">Live Header Preview</div>
            <div className="text-base font-black">{fields.appointmentHeroTitleEn || 'Outpatient Appointment Coordination'}</div>
            <div className="text-xs text-white/80 line-clamp-2">{fields.appointmentHeroSubtitleEn}</div>
            <div className="text-[11px] font-mono text-sky-200 pt-1">{fields.appointmentHelpline} · {fields.appointmentHeroHoursEn}</div>
          </div>
        </div>
      )}

      {/* PANE 3: How It Works Steps & Patient Guidelines */}
      {pane === 'steps' && (
        <div className="space-y-4">
          <div className={cardCls}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">&quot;How the Process Works&quot; Steps</h3>
                <p className="text-[11px] text-slate-400">Appears below the booking wizard when &quot;Show How It Works&quot; toggle is enabled.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange('appointmentSteps', [
                    ...fields.appointmentSteps,
                    {
                      num: String(fields.appointmentSteps.length + 1).padStart(2, '0'),
                      en: 'New Step Title',
                      ur: 'نیا مرحلہ',
                      descEn: 'Short helpful instruction.',
                      descUr: 'مختصر رہنما ہدایت۔',
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-3">
              {fields.appointmentSteps.map((st, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#070B13] border border-[#1B263B] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0B4F9E]/30 text-sky-300 font-mono text-xs font-bold">
                      Step {st.num || String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => onChange('appointmentSteps', moveItem(fields.appointmentSteps, idx, -1))} className="p-1 text-slate-400 hover:text-white cursor-pointer" title="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => onChange('appointmentSteps', moveItem(fields.appointmentSteps, idx, 1))} className="p-1 text-slate-400 hover:text-white cursor-pointer" title="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => onChange('appointmentSteps', fields.appointmentSteps.filter((_, i) => i !== idx))} className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer" title="Remove step"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-2">
                      <label className={labelCls}>#</label>
                      <input value={st.num} onChange={(e) => { const next = [...fields.appointmentSteps]; next[idx] = { ...st, num: e.target.value }; onChange('appointmentSteps', next) }} className={cn(inputCls, 'font-mono text-center')} />
                    </div>
                    <div className="md:col-span-5">
                      <label className={labelCls}>Title (English)</label>
                      <input value={st.en} onChange={(e) => { const next = [...fields.appointmentSteps]; next[idx] = { ...st, en: e.target.value }; onChange('appointmentSteps', next) }} className={inputCls} />
                    </div>
                    <div className="md:col-span-5">
                      <label className={urLabelCls}>عنوان (اردو)</label>
                      <input dir="rtl" value={st.ur} onChange={(e) => { const next = [...fields.appointmentSteps]; next[idx] = { ...st, ur: e.target.value }; onChange('appointmentSteps', next) }} className={cn(inputCls, 'font-urdu')} />
                    </div>
                    <div className="md:col-span-6">
                      <label className={labelCls}>Description (English)</label>
                      <textarea rows={2} value={st.descEn} onChange={(e) => { const next = [...fields.appointmentSteps]; next[idx] = { ...st, descEn: e.target.value }; onChange('appointmentSteps', next) }} className={inputCls} />
                    </div>
                    <div className="md:col-span-6">
                      <label className={urLabelCls}>تفصیل (اردو)</label>
                      <textarea dir="rtl" rows={2} value={st.descUr} onChange={(e) => { const next = [...fields.appointmentSteps]; next[idx] = { ...st, descUr: e.target.value }; onChange('appointmentSteps', next) }} className={cn(inputCls, 'font-urdu leading-loose')} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={cardCls}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Essential Patient Guidelines Box</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Box Heading (English)</label>
                <input value={fields.appointmentGuidelinesTitleEn} onChange={(e) => onChange('appointmentGuidelinesTitleEn', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={urLabelCls}>عنوان (اردو)</label>
                <input dir="rtl" value={fields.appointmentGuidelinesTitleUr} onChange={(e) => onChange('appointmentGuidelinesTitleUr', e.target.value)} className={cn(inputCls, 'font-urdu')} />
              </div>
              <div>
                <label className={labelCls}>Guidelines Body (English)</label>
                <textarea rows={3} value={fields.appointmentGuidelinesBodyEn} onChange={(e) => onChange('appointmentGuidelinesBodyEn', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={urLabelCls}>ہدایات (اردو)</label>
                <textarea dir="rtl" rows={3} value={fields.appointmentGuidelinesBodyUr} onChange={(e) => onChange('appointmentGuidelinesBodyUr', e.target.value)} className={cn(inputCls, 'font-urdu leading-loose')} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PANE 4: Departments Directory & Operating Hours */}
      {pane === 'directory' && (
        <div className="space-y-4">
          <div className={cardCls}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Hospital Clinical Departments Grid</h3>
                <p className="text-[11px] text-slate-400">Shown below the wizard with clinic room/floor labels and deep links to filtered consultants.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange('appointmentSpecialties', [
                    ...fields.appointmentSpecialties,
                    { en: 'New Specialty', ur: 'نیا شعبہ', floorEn: 'Floor 1 · Clinic', floorUr: 'پہلی منزل' },
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Department</span>
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {fields.appointmentSpecialties.map((sp, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#070B13] border border-[#1B263B] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500">#{idx + 1}</span>
                    <button type="button" onClick={() => onChange('appointmentSpecialties', fields.appointmentSpecialties.filter((_, i) => i !== idx))} className="text-rose-400 hover:text-rose-300 cursor-pointer" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={sp.en} placeholder="Specialty EN" onChange={(e) => { const n = [...fields.appointmentSpecialties]; n[idx] = { ...sp, en: e.target.value }; onChange('appointmentSpecialties', n) }} className={inputCls} />
                    <input dir="rtl" value={sp.ur} placeholder="شعبہ اردو" onChange={(e) => { const n = [...fields.appointmentSpecialties]; n[idx] = { ...sp, ur: e.target.value }; onChange('appointmentSpecialties', n) }} className={cn(inputCls, 'font-urdu')} />
                    <input value={sp.floorEn} placeholder="Floor / Room EN" onChange={(e) => { const n = [...fields.appointmentSpecialties]; n[idx] = { ...sp, floorEn: e.target.value }; onChange('appointmentSpecialties', n) }} className={cn(inputCls, 'font-mono')} />
                    <input dir="rtl" value={sp.floorUr} placeholder="منزل / کمرہ اردو" onChange={(e) => { const n = [...fields.appointmentSpecialties]; n[idx] = { ...sp, floorUr: e.target.value }; onChange('appointmentSpecialties', n) }} className={cn(inputCls, 'font-urdu')} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={cardCls}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">OPD & Diagnostic Center Timings Card</h3>
                <p className="text-[11px] text-slate-400">Dark-blue operating hours card displayed beneath the specialty directory.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange('appointmentTimings', [
                    ...fields.appointmentTimings,
                    { dayEn: 'Service Name', dayUr: 'سروس کا نام', timeEn: 'Mon – Sat · 8:00 AM – 8:00 PM', timeUr: 'پیر تا ہفتہ · صبح ۸ تا رات ۸' },
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Row</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {fields.appointmentTimings.map((row, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#070B13] border border-[#1B263B] grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <input value={row.dayEn} placeholder="Label EN" onChange={(e) => { const n = [...fields.appointmentTimings]; n[idx] = { ...row, dayEn: e.target.value }; onChange('appointmentTimings', n) }} className={cn(inputCls, 'md:col-span-3')} />
                  <input dir="rtl" value={row.dayUr} placeholder="نام اردو" onChange={(e) => { const n = [...fields.appointmentTimings]; n[idx] = { ...row, dayUr: e.target.value }; onChange('appointmentTimings', n) }} className={cn(inputCls, 'md:col-span-3 font-urdu')} />
                  <input value={row.timeEn} placeholder="Hours EN" onChange={(e) => { const n = [...fields.appointmentTimings]; n[idx] = { ...row, timeEn: e.target.value }; onChange('appointmentTimings', n) }} className={cn(inputCls, 'md:col-span-3')} />
                  <div className="md:col-span-3 flex items-center gap-1.5">
                    <input dir="rtl" value={row.timeUr} placeholder="اوقات اردو" onChange={(e) => { const n = [...fields.appointmentTimings]; n[idx] = { ...row, timeUr: e.target.value }; onChange('appointmentTimings', n) }} className={cn(inputCls, 'font-urdu')} />
                    <button type="button" onClick={() => onChange('appointmentTimings', fields.appointmentTimings.filter((_, i) => i !== idx))} className="p-2 text-rose-400 hover:text-rose-300 shrink-0 cursor-pointer" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PANE 5: Policy & Arrival Strip */}
      {pane === 'policy' && (
        <div className={cardCls}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <FileText className="h-4 w-4" />
            <span>Scheduling Policy & Reception Arrival Note</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Appointments Scheduling Policy (English)</label>
              <textarea rows={3} value={fields.appointmentPolicyEn} onChange={(e) => onChange('appointmentPolicyEn', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>اپوائنٹمنٹ پالیسی (اردو)</label>
              <textarea dir="rtl" rows={3} value={fields.appointmentPolicyUr} onChange={(e) => onChange('appointmentPolicyUr', e.target.value)} className={cn(inputCls, 'font-urdu leading-loose')} />
            </div>
            <div>
              <label className={labelCls}>Extra Arrival / Counter Note (English, optional)</label>
              <textarea rows={2} value={fields.appointmentArrivalNoteEn} onChange={(e) => onChange('appointmentArrivalNoteEn', e.target.value)} placeholder="e.g. Gate 2 Counter 1 issues printed OPD slips..." className={inputCls} />
            </div>
            <div>
              <label className={urLabelCls}>اضافی ہدایت برائے آمد (اردو، اختیاری)</label>
              <textarea dir="rtl" rows={2} value={fields.appointmentArrivalNoteUr} onChange={(e) => onChange('appointmentArrivalNoteUr', e.target.value)} placeholder="مثلاً گیٹ ۲ کاؤنٹر ۱ سے پرچی حاصل کریں" className={cn(inputCls, 'font-urdu leading-loose')} />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save All Appointment Copy'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
