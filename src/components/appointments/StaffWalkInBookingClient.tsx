'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import {
  Search,
  ArrowLeft,
  UserCheck,
  RefreshCw,
  Stethoscope,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import { DigitalOpdToken } from './DigitalOpdToken'
import {
  PATIENT_TITLES,
  GUARDIAN_RELATIONS,
  PATIENT_GENDERS,
  PATIENT_TYPES,
  formatCnicInput,
  formatPakMobileInput,
  validatePatientIntake,
  type PatientIntakeFields,
} from '@/lib/appointments/patient-validation'
import { DEFAULT_APPOINTMENT_CONTROLS, normalizeAppointmentControls, type AppointmentSystemControls } from '@/lib/appointments/controls-types'

const INITIAL_FORM: PatientIntakeFields = {
  title: 'Mr.',
  patientName: '',
  guardianRelation: 'S/O',
  guardianName: '',
  ageMode: 'age',
  dob: '',
  ageYears: '',
  ageMonths: '',
  ageDays: '',
  gender: '',
  phone: '',
  email: '',
  cnic: '',
  isGuardianCnic: false,
  hasMrNumber: false,
  mrNumber: '',
  patientType: 'General',
  address: '',
  requestorName: '',
  consentGiven: true,
}

export function StaffWalkInBookingClient() {
  const [source, setSource] = useState<'reception_walkin' | 'reception_phone'>('reception_walkin')
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupResults, setLookupResults] = useState<any[]>([])
  const [lookupBusy, setLookupBusy] = useState(false)

  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)
  const [doctors, setDoctors] = useState<any[]>([])
  const [slots, setSlots] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [docSearch, setDocSearch] = useState('')
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<any | null>(null)
  const [form, setForm] = useState<PatientIntakeFields>(INITIAL_FORM)
  const [notes, setNotes] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<any | null>(null)

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    try {
      const [ctrlRes, docRes, slotRes] = await Promise.all([
        safeApiFetch('/api/appointments/staff/runtime-control', { credentials: 'include', headers: getStaffAuthBearerHeaders() }),
        safeApiFetch('/api/appointments/doctors?includeHidden=true', { credentials: 'include', headers: getStaffAuthBearerHeaders() }),
        safeApiFetch('/api/appointments/availability?includePending=true', { credentials: 'include', headers: getStaffAuthBearerHeaders() }),
      ])
      if (ctrlRes.ok && (ctrlRes.data?.controls || ctrlRes.data?.runtime)) {
        setControls(normalizeAppointmentControls(ctrlRes.data.controls || ctrlRes.data.runtime))
      }
      if (docRes.ok && Array.isArray(docRes.data?.doctors)) setDoctors(docRes.data.doctors)
      if (slotRes.ok && Array.isArray(slotRes.data?.slots)) setSlots(slotRes.data.slots)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCatalog()
  }, [loadCatalog])

  async function handleReturningLookup(e: React.FormEvent) {
    e.preventDefault()
    if (lookupQuery.trim().length < 4) return
    setLookupBusy(true)
    try {
      const res = await safeApiFetch(`/api/appointments/lookup-patient?q=${encodeURIComponent(lookupQuery.trim())}`, {
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })
      setLookupResults(res.ok && Array.isArray(res.data?.matches) ? res.data.matches : [])
    } finally {
      setLookupBusy(false)
    }
  }

  function applyReturningPatient(p: any) {
    const ageParts = String(p.age_display || '').match(/(\d+)\s*Y\s*(\d+)\s*M\s*(\d+)\s*D/i)
    setForm((prev) => ({
      ...prev,
      title: (p.patient_title || 'Mr.') as any,
      patientName: p.patient_name || '',
      guardianRelation: (p.guardian_relation || 'S/O') as any,
      guardianName: p.guardian_name || '',
      dob: p.dob || '',
      ageMode: p.dob ? 'dob' : 'age',
      ageYears: ageParts ? ageParts[1]! : prev.ageYears,
      ageMonths: ageParts ? ageParts[2]! : prev.ageMonths,
      ageDays: ageParts ? ageParts[3]! : prev.ageDays,
      gender: (p.gender || '') as any,
      cnic: p.cnic || '',
      isGuardianCnic: Boolean(p.is_guardian_cnic),
      phone: p.patient_phone_e164 ? formatPakMobileInput(p.patient_phone_e164) : '',
      hasMrNumber: Boolean(p.mr_number),
      mrNumber: p.mr_number || '',
      patientType: (p.patient_type || 'Follow-Up') as any,
      address: p.address || '',
      consentGiven: true,
    }))
    setLookupResults([])
  }

  const filteredDoctors = useMemo(() => {
    const q = docSearch.trim().toLowerCase()
    return doctors
      .filter((d) => !q || `${d.name} ${d.department_name}`.toLowerCase().includes(q))
      .slice(0, 60)
  }, [doctors, docSearch])

  const docSlots = useMemo(() => {
    if (!selectedDocId) return []
    return slots
      .filter((s) => Number(s.doctor_id) === Number(selectedDocId) && !s.is_past && !s.is_booked && s.available_capacity > 0)
      .slice(0, 30)
  }, [slots, selectedDocId])

  const validation = useMemo(
    () =>
      validatePatientIntake(form, {
        requireCnicForAdults: false, // Walk-in desk can register urgent patients even if CNIC forgotten (still validated if entered)
        requireAddress: false,
        requireGuardianForAdults: false,
        showEmailField: false,
        showMrnLookup: true,
        showAddressField: true,
        showRequestorField: false,
        showPatientType: true,
        requireConsent: false,
      }),
    [form]
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setShowErrors(true)
    if (!selectedSlot) {
      setError('Select a doctor and available queue slot first.')
      return
    }
    if (!validation.valid) {
      setError('Fix the highlighted patient fields before issuing a token.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await safeApiFetch('/api/appointments/staff/book', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          slot_id: selectedSlot.slot_id,
          patient_title: form.title,
          patient_name: form.patientName.trim(),
          guardian_relation: form.guardianName.trim() ? form.guardianRelation : undefined,
          guardian_name: form.guardianName.trim() || undefined,
          dob: form.ageMode === 'dob' && form.dob ? form.dob : undefined,
          age_display: validation.age.display,
          gender: form.gender,
          cnic: form.cnic.trim() ? validation.formattedCnic : undefined,
          is_guardian_cnic: form.isGuardianCnic,
          mr_number: form.hasMrNumber && form.mrNumber.trim() ? form.mrNumber.trim().toUpperCase() : undefined,
          patient_type: form.patientType,
          address: form.address.trim() || undefined,
          patient_phone: validation.normalizedPhone,
          is_minor: validation.age.isMinor,
          booking_source: source,
          operational_notes: notes.trim() || undefined,
          idempotency_key: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          consent_given: true,
        }),
      })
      if (!res.ok || !res.data?.success) {
        setError(res.data?.error || res.error || 'Could not issue token.')
        return
      }
      setResult(res.data)
      loadCatalog()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1A2942]">
          <div>
            <Link href="/clinical-reception-portal" className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline mb-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Appointment Dashboard</span>
            </Link>
            <h1 className="text-2xl font-black tracking-tight text-white">Staff Walk-In & Phone Booking Desk</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Authorized staff only · Tokens share the exact same fair, time-ordered queue with online bookings.
            </p>
          </div>
          <div className="flex gap-1.5 p-1 rounded-full bg-[#101A2C] border border-[#1E3050]">
            {([['reception_walkin', 'Walk-In'], ['reception_phone', 'Phone']] as const).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSource(id)}
                className={cn('px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer', source === id ? 'bg-[#0B4F9E] text-white' : 'text-slate-400 hover:text-white')}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {result ? (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <span>Token #{result.token_number} issued into the unified fair queue!</span>
            </div>
            <DigitalOpdToken
              data={{
                public_reference: result.public_reference,
                token_number: result.token_number,
                receipt_number: result.receipt_number,
                visit_number: result.visit_number,
                mr_number: form.mrNumber || result.appointment?.mr_number,
                patient_title: form.title,
                patient_name: form.patientName,
                guardian_relation: form.guardianRelation,
                guardian_name: form.guardianName,
                age_display: validation.age.display,
                gender: form.gender,
                cnic: validation.formattedCnic,
                patient_phone: validation.normalizedPhone,
                patient_type: form.patientType,
                address: form.address,
                department_name: result.department_name,
                doctor_name: result.doctor_name,
                room_number: result.room_number,
                fee_display: result.fee_display,
                appointment_date: result.appointment_date,
                start_time: result.start_time,
                status: result.status,
                booking_source: source,
                created_by_user: result.appointment?.created_by_user || 'Reception Desk',
              }}
              receiptConfig={controls.receiptConfig}
              isStaffView
            />
            <div className="flex justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => { setResult(null); setForm(INITIAL_FORM); setSelectedSlot(null); setNotes(''); setShowErrors(false) }}
                className="px-5 py-2.5 rounded-full bg-[#0B4F9E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" /> Register Next Patient
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Express Returning Patient Lookup */}
            <form onSubmit={handleReturningLookup} className="p-4 rounded-2xl bg-[#0D1526] border border-[#1E3050] space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Returning Patient Lookup (MR # / CNIC / Phone)</span>
              </div>
              <div className="flex gap-2">
                <input
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Enter MR#, CNIC, or 0300-XXXXXXX to auto-fill in <2s..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white font-mono"
                />
                <button type="submit" disabled={lookupBusy} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  {lookupBusy ? 'Searching...' : 'Find'}
                </button>
              </div>
              {lookupResults.length > 0 && (
                <div className="divide-y divide-[#1E3050] rounded-xl border border-[#1E3050] overflow-hidden">
                  {lookupResults.map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applyReturningPatient(m)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#13203A] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span><strong>{m.patient_title} {m.patient_name}</strong> · {m.cnic || m.patient_phone_e164} · MR: {m.mr_number || '—'}</span>
                      <span className="text-emerald-400 font-semibold">Use Details →</span>
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* Unified Slot Selection + Intake Form */}
            <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Doctor & Unified Slot Picker */}
              <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0D1526] border border-[#1E3050] space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                  <Stethoscope className="w-4 h-4" />
                  <span>1. Doctor & Next Open Slot</span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={docSearch} onChange={(e) => setDocSearch(e.target.value)} placeholder="Search doctor or dept..." className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white" />
                </div>
                {loading ? (
                  <div className="py-8 text-center text-slate-400 text-xs"><RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1" />Loading slots...</div>
                ) : (
                  <div className="max-h-52 overflow-y-auto divide-y divide-[#1A2942] rounded-xl border border-[#1A2942]">
                    {filteredDoctors.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => { setSelectedDocId(doc.id); setSelectedSlot(null) }}
                        className={cn(
                          'w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer',
                          selectedDocId === doc.id ? 'bg-[#0B4F9E] text-white' : 'hover:bg-[#13203A] text-slate-200'
                        )}
                      >
                        <span className="truncate font-semibold">{doc.name}</span>
                        <span className="text-[10px] opacity-80 shrink-0">{doc.department_name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedDocId && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> Unified Open Slots (shared with Online)
                    </div>
                    {docSlots.length === 0 ? (
                      <p className="text-xs text-amber-400">No open upcoming slots for this doctor.</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                        {docSlots.map((s) => (
                          <button
                            key={s.slot_id}
                            type="button"
                            onClick={() => setSelectedSlot(s)}
                            className={cn(
                              'px-2.5 py-2 rounded-lg border text-[11px] font-mono tabular-nums cursor-pointer',
                              selectedSlot?.slot_id === s.slot_id
                                ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                                : 'bg-[#131d31] border-[#21355a] text-slate-200 hover:border-sky-500'
                            )}
                          >
                            {s.slot_date.slice(5)} · {new Date(s.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' })}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Patient Receipt Fields */}
              <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0D1526] border border-[#1E3050] space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  2. Patient Receipt Details
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <select value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value as any }))} className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white">
                    {PATIENT_TITLES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <input value={form.patientName} onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))} placeholder="Patient Full Name *" className={cn('sm:col-span-9 px-3 py-2 rounded-xl bg-[#131d31] border text-white', showErrors && validation.errors.patientName ? 'border-rose-500' : 'border-[#21355a]')} />

                  <select value={form.guardianRelation} onChange={(e) => setForm((f) => ({ ...f, guardianRelation: e.target.value as any }))} className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white">
                    {GUARDIAN_RELATIONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <input value={form.guardianName} onChange={(e) => setForm((f) => ({ ...f, guardianName: e.target.value }))} placeholder="Father / Husband / Guardian Name" className="sm:col-span-9 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white" />

                  <input type="number" min={0} max={125} value={form.ageYears} onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageYears: e.target.value }))} placeholder="Years *" className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white tabular-nums" />
                  <input type="number" min={0} max={11} value={form.ageMonths} onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageMonths: e.target.value }))} placeholder="Mo" className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white tabular-nums" />
                  <input type="number" min={0} max={31} value={form.ageDays} onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageDays: e.target.value }))} placeholder="Days" className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white tabular-nums" />
                  <select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as any }))} className={cn('sm:col-span-6 px-3 py-2 rounded-xl bg-[#131d31] border text-white', showErrors && validation.errors.gender ? 'border-rose-500' : 'border-[#21355a]')}>
                    <option value="">Gender *</option>
                    {PATIENT_GENDERS.map((g) => <option key={g}>{g}</option>)}
                  </select>

                  <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: formatPakMobileInput(e.target.value) }))} placeholder="Mobile # (0300-1234567) *" className={cn('sm:col-span-6 px-3 py-2 rounded-xl bg-[#131d31] border text-white font-mono', showErrors && validation.errors.phone ? 'border-rose-500' : 'border-[#21355a]')} />
                  <input value={form.cnic} onChange={(e) => setForm((f) => ({ ...f, cnic: formatCnicInput(e.target.value) }))} placeholder="CNIC # (XXXXX-XXXXXXX-X)" className="sm:col-span-6 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white font-mono" />

                  <input value={form.mrNumber} onChange={(e) => setForm((f) => ({ ...f, hasMrNumber: Boolean(e.target.value), mrNumber: e.target.value.toUpperCase() }))} placeholder="MR # (optional)" className="sm:col-span-6 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white font-mono uppercase" />
                  <select value={form.patientType} onChange={(e) => setForm((f) => ({ ...f, patientType: e.target.value as any }))} className="sm:col-span-6 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white">
                    {PATIENT_TYPES.map((pt) => <option key={pt.id} value={pt.id}>{pt.labelEn}</option>)}
                  </select>

                  <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="Address (optional)" className="sm:col-span-12 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white" />
                  <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Desk note (optional)" className="sm:col-span-12 px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-white" />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Issuing Token...' : 'Issue Unified Token & Receipt'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
