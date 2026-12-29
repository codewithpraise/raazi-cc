'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Power,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Sliders,
  FileText,
  Layers,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'

interface AppointmentSettingsPanelProps {
  theme?: 'dark' | 'light'
  onUpdated?: (next: AppointmentSystemControls) => void
}

export function AppointmentSettingsPanel({
  theme = 'dark',
  onUpdated,
}: AppointmentSettingsPanelProps) {
  const isDark = theme === 'dark'
  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [showReceiptEdit, setShowReceiptEdit] = useState(false)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text })
    setTimeout(() => setNotice(null), 4000)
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
        const next = normalizeAppointmentControls(res.data.controls || res.data.runtime)
        setControls(next)
      }
    } catch {} finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function savePatch(patch: Partial<AppointmentSystemControls> & { state?: 'enabled' | 'paused' }, successMsg = 'Settings saved.') {
    setSaving(true)
    try {
      const res = await safeApiFetch('/api/appointments/staff/runtime-control', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(patch),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || res.error || 'Could not update setting (check permissions).', 'err')
        return
      }
      const next = normalizeAppointmentControls(res.data.controls || res.data.runtime || { ...controls, ...patch })
      setControls(next)
      onUpdated?.(next)
      flash(successMsg)
    } finally {
      setSaving(false)
    }
  }

  const cardCls = isDark
    ? 'rounded-2xl bg-[#060A14] border border-[#17243B]'
    : 'rounded-2xl bg-white border border-neutral-200 dark:bg-[#121215] dark:border-zinc-800'
  const inputCls = isDark
    ? 'w-full px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white'
    : 'w-full px-3 py-2 rounded-lg bg-neutral-50 border border-neutral-300 dark:bg-zinc-900 dark:border-zinc-700 text-xs text-neutral-900 dark:text-white'
  const labelCls = isDark ? 'text-xs font-bold text-white' : 'text-xs font-bold text-neutral-900 dark:text-white'
  const mutedCls = isDark ? 'text-[11px] text-slate-400' : 'text-[11px] text-neutral-500 dark:text-zinc-400'

  const isPaused = controls.publicBookingState === 'paused'

  const ToggleRow = ({
    label,
    desc,
    checked,
    onChange,
    danger = false,
  }: {
    label: string
    desc: string
    checked: boolean
    onChange: (next: boolean) => void
    danger?: boolean
  }) => (
    <div className={cn('py-3 flex items-center justify-between gap-4 border-b last:border-0', isDark ? 'border-[#132037]' : 'border-neutral-100 dark:border-zinc-800')}>
      <div>
        <div className={labelCls}>{label}</div>
        <div className={mutedCls}>{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={saving || loading}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-40',
          checked ? (danger ? 'bg-[#C8102E]' : 'bg-[#0B4F9E]') : isDark ? 'bg-slate-700' : 'bg-neutral-300 dark:bg-zinc-700'
        )}
      >
        <span className={cn('inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5', checked ? 'translate-x-5.5' : 'translate-x-0.5')} />
      </button>
    </div>
  )

  return (
    <div className="space-y-4">
      {notice && (
        <div className={cn('px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2', notice.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500' : 'bg-rose-500/10 border-rose-500/40 text-rose-500')}>
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Primary Quick Controls (Always clean & uncrowded) */}
      <div className={cn(cardCls, 'p-5 space-y-1')}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-500">
            <Sliders className="w-4 h-4" />
            <span>Essential Booking Switches</span>
          </div>
          <button type="button" onClick={load} className="p-1.5 text-neutral-400 hover:text-sky-500 cursor-pointer" title="Reload settings">
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>

        <ToggleRow
          label="Turn Off / Pause Online Appointments"
          desc="Shows a calm EN/UR unavailable page instructing patients to visit OPD reception directly. Existing tokens still work."
          checked={isPaused}
          danger
          onChange={(pause) => {
            const nextState = pause ? 'paused' : 'enabled'
            if (pause && !confirm('Pause public online appointments now? Visitors will see the unavailable notice.')) return
            savePatch(
              { state: nextState, publicBookingState: nextState, reason: controls.pauseReasonEn },
              pause ? 'Public online appointments paused.' : 'Public online appointments resumed!'
            )
          }}
        />

        <ToggleRow
          label="Hide Department Selection Step"
          desc="When ON: Step 1 is Doctor (4-step flow). When OFF: Step 1 is Department (5-step flow)."
          checked={controls.hideDepartmentStep}
          onChange={(v) => savePatch({ hideDepartmentStep: v }, v ? 'Department step hidden — Doctor is now Step 1.' : 'Department step restored as Step 1.')}
        />

        <ToggleRow
          label="Require Staff Acceptance Before Issuing Token #"
          desc="ON (recommended): Online requests show Pending with no Token # until reception clicks Accept & Issue Token. Walk-in/phone desk bookings still receive tokens immediately."
          checked={controls.requireStaffApprovalForToken}
          onChange={(v) => savePatch({ requireStaffApprovalForToken: v }, v ? 'Token issuance now requires staff acceptance.' : 'Online bookings will auto-issue tokens.')}
        />

        <ToggleRow
          label="Auto-Expire Unaccepted Requests After Slot Time"
          desc="Automatically marks unaccepted pending requests as Expired once their booked time passes, freeing the slot for other patients."
          checked={controls.autoExpirePendingRequests}
          onChange={(v) => savePatch({ autoExpirePendingRequests: v }, v ? 'Auto-expiry enabled.' : 'Auto-expiry paused.')}
        />

        <ToggleRow
          label="Allow Staff Walk-In Booking While Paused"
          desc="Lets authorized reception desk keep issuing unified queue tokens even during online maintenance."
          checked={controls.allowStaffWalkinWhenPaused}
          onChange={(v) => savePatch({ allowStaffWalkinWhenPaused: v })}
        />

        <ToggleRow
          label="Top Maintenance / Advisory Banner"
          desc="Display a dismissible notice bar above the appointment page (e.g. planned maintenance window)."
          checked={controls.maintenanceBannerEnabled}
          onChange={(v) => savePatch({ maintenanceBannerEnabled: v })}
        />

        {/* Expiry, Polling, Acceptance Copy & Quick-Decline Builder */}
        <div className="pt-4 mt-2 border-t border-neutral-200/20 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
            Request Expiry, Notifications &amp; Pending Queue Rules
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={mutedCls}>Expire Unaccepted Request At</label>
              <select
                value={controls.expirePendingBasis}
                onChange={(e) => savePatch({ expirePendingBasis: e.target.value === 'slot_start' ? 'slot_start' : 'slot_end' }, 'Expiry basis updated.')}
                className={cn(inputCls, 'mt-1')}
              >
                <option value="slot_end">Slot End Time (Recommended)</option>
                <option value="slot_start">Slot Start Time (Strict)</option>
              </select>
            </div>
            <div>
              <label className={mutedCls}>Expiry Grace Window (0–120 min)</label>
              <input
                type="number"
                min={0}
                max={120}
                value={controls.requestExpiryGraceMinutes}
                onChange={(e) => setControls((c) => ({ ...c, requestExpiryGraceMinutes: Math.max(0, Math.min(120, parseInt(e.target.value, 10) || 0)) }))}
                className={cn(inputCls, 'mt-1 tabular-nums')}
              />
            </div>
            <div>
              <label className={mutedCls}>Auto-Check Poll Interval (10–120s)</label>
              <input
                type="number"
                min={10}
                max={120}
                value={controls.pendingPollSeconds}
                onChange={(e) => setControls((c) => ({ ...c, pendingPollSeconds: Math.max(10, Math.min(120, parseInt(e.target.value, 10) || 15)) }))}
                className={cn(inputCls, 'mt-1 tabular-nums')}
              />
            </div>
            <div>
              <label className={mutedCls}>Max Pending / Phone / Day (1–10)</label>
              <input
                type="number"
                min={1}
                max={10}
                value={controls.maxPendingPerPhonePerDay}
                onChange={(e) => setControls((c) => ({ ...c, maxPendingPerPhonePerDay: Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 3)) }))}
                className={cn(inputCls, 'mt-1 tabular-nums')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className={mutedCls}>Pending Screen Headline (EN)</label>
              <input value={controls.pendingHeadlineEn} onChange={(e) => setControls((c) => ({ ...c, pendingHeadlineEn: e.target.value }))} className={cn(inputCls, 'mt-1')} />
            </div>
            <div dir="rtl">
              <label className={mutedCls}>زیرِ جائزہ عنوان (اردو)</label>
              <input value={controls.pendingHeadlineUr} onChange={(e) => setControls((c) => ({ ...c, pendingHeadlineUr: e.target.value }))} className={cn(inputCls, 'mt-1 font-urdu')} />
            </div>
            <div>
              <label className={mutedCls}>Pending Guidance Message (EN — no SMS promises)</label>
              <textarea rows={2} value={controls.pendingMessageEn} onChange={(e) => setControls((c) => ({ ...c, pendingMessageEn: e.target.value }))} className={cn(inputCls, 'mt-1')} />
            </div>
            <div dir="rtl">
              <label className={mutedCls}>انتظار پیغام (اردو)</label>
              <textarea rows={2} value={controls.pendingMessageUr} onChange={(e) => setControls((c) => ({ ...c, pendingMessageUr: e.target.value }))} className={cn(inputCls, 'mt-1 font-urdu')} />
            </div>
            <div>
              <label className={mutedCls}>Review Time SLA Note (EN)</label>
              <input value={controls.pendingSlaEn} onChange={(e) => setControls((c) => ({ ...c, pendingSlaEn: e.target.value }))} className={cn(inputCls, 'mt-1')} />
            </div>
            <div>
              <label className={mutedCls}>Expired Request Message (EN)</label>
              <input value={controls.expiredMessageEn} onChange={(e) => setControls((c) => ({ ...c, expiredMessageEn: e.target.value }))} className={cn(inputCls, 'mt-1')} />
            </div>
            <div className="md:col-span-2">
              <label className={mutedCls}>Quick Decline Reasons for Reception (one per line)</label>
              <textarea
                rows={3}
                value={(controls.quickDeclineReasons || []).join('\n')}
                onChange={(e) =>
                  setControls((c) => ({
                    ...c,
                    quickDeclineReasons: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  }))
                }
                className={cn(inputCls, 'mt-1 font-mono text-[11px]')}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                savePatch(
                  {
                    requestExpiryGraceMinutes: controls.requestExpiryGraceMinutes,
                    pendingPollSeconds: controls.pendingPollSeconds,
                    maxPendingPerPhonePerDay: controls.maxPendingPerPhonePerDay,
                    pendingHeadlineEn: controls.pendingHeadlineEn,
                    pendingHeadlineUr: controls.pendingHeadlineUr,
                    pendingMessageEn: controls.pendingMessageEn,
                    pendingMessageUr: controls.pendingMessageUr,
                    pendingSlaEn: controls.pendingSlaEn,
                    expiredMessageEn: controls.expiredMessageEn,
                    quickDeclineReasons: controls.quickDeclineReasons,
                  },
                  'Approval, expiry & pending copy saved.'
                )
              }
              className="px-4 py-2 rounded-lg bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              Save Expiry &amp; Pending Rules
            </button>
          </div>
        </div>

        {/* Unavailable Page Copy Editor (only shown when paused or editing banner) */}
        {(isPaused || controls.maintenanceBannerEnabled) && (
          <div className="pt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className={mutedCls}>Unavailable Message (English)</label>
              <textarea rows={2} value={controls.pauseReasonEn} onChange={(e) => setControls((c) => ({ ...c, pauseReasonEn: e.target.value }))} className={inputCls} />
            </div>
            <div className="space-y-1" dir="rtl">
              <label className={mutedCls}>بند ہونے کا پیغام (اردو)</label>
              <textarea rows={2} value={controls.pauseReasonUr} onChange={(e) => setControls((c) => ({ ...c, pauseReasonUr: e.target.value }))} className={cn(inputCls, 'font-urdu')} />
            </div>
            <div className="space-y-1">
              <label className={mutedCls}>Expected Return ETA (optional)</label>
              <input value={controls.pauseReturnEta || ''} onChange={(e) => setControls((c) => ({ ...c, pauseReturnEta: e.target.value || null }))} placeholder="e.g. Tomorrow 8:00 AM" className={inputCls} />
            </div>
            {controls.maintenanceBannerEnabled && (
              <div className="space-y-1">
                <label className={mutedCls}>Top Banner Text (English)</label>
                <input value={controls.maintenanceBannerTextEn} onChange={(e) => setControls((c) => ({ ...c, maintenanceBannerTextEn: e.target.value }))} placeholder="Planned maintenance Sunday 11 PM–1 AM" className={inputCls} />
              </div>
            )}
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  savePatch({
                    pauseReasonEn: controls.pauseReasonEn,
                    pauseReasonUr: controls.pauseReasonUr,
                    pauseReturnEta: controls.pauseReturnEta,
                    maintenanceBannerTextEn: controls.maintenanceBannerTextEn,
                    maintenanceBannerTextUr: controls.maintenanceBannerTextUr,
                  })
                }
                className="px-4 py-2 rounded-lg bg-[#0B4F9E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Save Notice Copy</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Form & Section Visibility Toggles */}
      <div className={cn(cardCls, 'overflow-hidden')}>
        <button type="button" onClick={() => setShowMore((v) => !v)} className="w-full p-4 flex items-center justify-between text-left cursor-pointer">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-500">
            <Layers className="w-4 h-4" />
            <span>More Toggles — Form Fields & Page Sections</span>
          </span>
          {showMore ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
        </button>
        {showMore && (
          <div className="px-5 pb-4 border-t border-neutral-200/20">
            {(
              [
                ['requireCnicForAdults', 'Require CNIC for Adults (18+)', 'Guardian CNIC / B-Form accepted for minors.'],
                ['requireAddress', 'Require Address Online', 'Leave OFF to keep guest booking fast (address stays optional).'],
                ['requireGuardianForAdults', 'Require Father/Husband Name for Adults', 'Always required for minors (<18).'],
                ['showMrnLookup', 'Show "Have an MR#?" Toggle', 'Lets returning patients attach their hospital MR number.'],
                ['showPatientType', 'Show Patient Type Selector', 'General, Follow-Up, Panel / Corporate, Zakat / Welfare, Staff.'],
                ['showAddressField', 'Show Address Field', 'Hide completely if collected only at counter.'],
                ['showEmailField', 'Show Optional Email Field', 'Inside optional expandable section.'],
                ['showRequestorField', 'Show Booked-By Attendant Field', 'Helpful when family books for parents/children.'],
                ['showLiveScheduleTab', 'Show "Live Queue" Tab', 'Public live delay/queue lookup tab.'],
                ['showSavedConsultationsTab', 'Show "My Tokens" Tab', 'Tokens saved locally on the patient device.'],
                ['showEmergencyStrip', 'Show Emergency Walk-In Strip', 'Directs emergencies to 24/7 ER Gate 1.'],
                ['enableBrowserNotifications', 'Browser Acceptance Alerts', 'Shows "Notify Me" opt-in button on Pending requests (zero SMS needed).'],
                ['showWhatsappShare', 'Show WhatsApp Share Button', 'Lets patients save their link/token on WhatsApp for family.'],
                ['showCalendarButton', 'Show Add to Calendar (.ics)', 'Downloads a tentative or confirmed calendar reminder.'],
                ['showChecklist', 'Show "What to Bring" Checklist', 'Helpful preparation checklist & 7-day lab note below confirmed tokens.'],
                ['staffAlertSoundOnPending', 'Staff Desk Alert Chime', 'Plays a soft chime in Reception Portal when a new online request arrives.'],
                ['showHowItWorks', 'Show "How It Works" Section', 'Steps guide below the booking wizard.'],
                ['showSpecialtyDirectory', 'Show Specialty Directory Below Wizard', 'Clinical departments grid on /appointments.'],
              ] as const
            ).map(([key, lbl, desc]) => (
              <ToggleRow
                key={key}
                label={lbl}
                desc={desc}
                checked={controls.sectionToggles[key]}
                onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, [key]: v } })}
              />
            ))}
            <div className="pt-4 mt-3 border-t border-neutral-200/20 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={mutedCls}>Slot Hold Timer (60–600 sec)</label>
                <input
                  type="number"
                  min={60}
                  max={600}
                  value={controls.slotHoldSeconds}
                  onChange={(e) => setControls((c) => ({ ...c, slotHoldSeconds: Math.max(60, Math.min(600, parseInt(e.target.value, 10) || 180)) }))}
                  className={cn(inputCls, 'mt-1 tabular-nums')}
                />
              </div>
              <div>
                <label className={mutedCls}>Arrival Grace Window (5–60 min)</label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={controls.arrivalGraceMinutes}
                  onChange={(e) => setControls((c) => ({ ...c, arrivalGraceMinutes: Math.max(5, Math.min(60, parseInt(e.target.value, 10) || 15)) }))}
                  className={cn(inputCls, 'mt-1 tabular-nums')}
                />
              </div>
              <div>
                <label className={mutedCls}>Max Advance Booking (1–30 days)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={controls.maxAdvanceDays}
                  onChange={(e) => setControls((c) => ({ ...c, maxAdvanceDays: Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 7)) }))}
                  className={cn(inputCls, 'mt-1 tabular-nums')}
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    savePatch(
                      {
                        slotHoldSeconds: controls.slotHoldSeconds,
                        arrivalGraceMinutes: controls.arrivalGraceMinutes,
                        maxAdvanceDays: controls.maxAdvanceDays,
                      },
                      'Queue & timing limits saved.'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Save Queue Limits
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Receipt Branding, Logos & Hotlines */}
      <div className={cn(cardCls, 'overflow-hidden')}>
        <button type="button" onClick={() => setShowReceiptEdit((v) => !v)} className="w-full p-4 flex items-center justify-between text-left cursor-pointer">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-500">
            <FileText className="w-4 h-4" />
            <span>Hospital Receipt Text, Hotlines & Logos</span>
          </span>
          {showReceiptEdit ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
        </button>
        {showReceiptEdit && (
          <div className="px-5 pb-5 pt-3 border-t border-neutral-200/20 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className={mutedCls}>Hospital Title</label><input value={controls.receiptConfig.hospitalName} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, hospitalName: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>Address</label><input value={controls.receiptConfig.address} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, address: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>Website & Social Line</label><input value={controls.receiptConfig.websiteAndSocial} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, websiteAndSocial: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>UAN Line</label><input value={controls.receiptConfig.uan} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, uan: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>Home Sampling Hotline</label><input value={controls.receiptConfig.homeSamplingHotline} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, homeSamplingHotline: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>Medicine Delivery Hotline</label><input value={controls.receiptConfig.medicineDeliveryHotline} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, medicineDeliveryHotline: e.target.value } }))} className={inputCls} /></div>
              <div><label className={mutedCls}>Default Unconfigured Fee Label</label><input value={controls.receiptConfig.defaultFeeLabel} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, defaultFeeLabel: e.target.value } }))} className={inputCls} /></div>
              <div dir="rtl"><label className={mutedCls}>اردو ۷ روزہ ٹیسٹ ہدایت</label><input value={controls.receiptConfig.urduNote} onChange={(e) => setControls((c) => ({ ...c, receiptConfig: { ...c.receiptConfig, urduNote: e.target.value } }))} className={cn(inputCls, 'font-urdu')} /></div>
            </div>

            <div className="pt-1">
              <ToggleRow label="Show Left Hospital Logo (Raazi Swirl)" desc="Hide or show the red swirl logo on top-left of Hospital Receipts." checked={controls.sectionToggles.receiptShowLeftLogo} onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, receiptShowLeftLogo: v } })} />
              <ToggleRow label="Show Right Emblem (Alkhidmat Foundation)" desc="Hide or show the blue Alkhidmat logo on top-right of Hospital Receipts." checked={controls.sectionToggles.receiptShowRightLogo} onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, receiptShowRightLogo: v } })} />
              <ToggleRow label="Show Vitals Section (Time / VCO / Pulse / BP / Temp / Weight)" desc="Blank writable lines for OPD nurse station." checked={controls.sectionToggles.showVitalsOnReceipt} onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, showVitalsOnReceipt: v } })} />
              <ToggleRow label="Show Urdu 7-Day Test Note" desc="Display the Urdu lab-test validity note above signature." checked={controls.sectionToggles.showUrduNoteOnReceipt} onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, showUrduNoteOnReceipt: v } })} />
              <ToggleRow label="Show Home Sampling & Medicine Delivery Footer" desc="Display the hotline strip at bottom of receipt." checked={controls.sectionToggles.showHomeServicesFooter} onChange={(v) => savePatch({ sectionToggles: { ...controls.sectionToggles, showHomeServicesFooter: v } })} />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => savePatch({ receiptConfig: controls.receiptConfig }, 'Receipt branding & hotlines saved.')}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                Save Receipt Copy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
