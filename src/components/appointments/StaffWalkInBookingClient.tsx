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
  Phone,
  Footprints,
  CalendarDays,
  ArrowRight,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import { DigitalOpdToken } from './DigitalOpdToken'
import { DoctorAvatar } from './DoctorAvatar'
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
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'
import { ACCESSIBILITY_OPTIONS } from '@/lib/appointments/patient-helpers'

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

interface StaffWalkInBookingClientProps {
  embedded?: boolean
  onBooked?: () => void
  onViewRoster?: () => void
}

export function StaffWalkInBookingClient({
  embedded = false,
  onBooked,
  onViewRoster,
}: StaffWalkInBookingClientProps) {
  const [source, setSource] = useState<'reception_walkin' | 'reception_phone'>('reception_walkin')
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupResults, setLookupResults] = useState<any[]>([])
  const [lookupBusy, setLookupBusy] = useState(false)
  const [lookupEmpty, setLookupEmpty] = useState(false)

  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)
  const [doctors, setDoctors] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [hiddenDeptKeys, setHiddenDeptKeys] = useState<string[]>([])
  const [slots, setSlots] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [docSearch, setDocSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [showAllWalkInDocs, setShowAllWalkInDocs] = useState(false)
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<any | null>(null)
  const [form, setForm] = useState<PatientIntakeFields>(INITIAL_FORM)
  const [notes, setNotes] = useState('')
  const [accessibilityNeeds, setAccessibilityNeeds] = useState<string[]>([])
  const [dupHint, setDupHint] = useState<string | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<any | null>(null)

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    try {
      const [ctrlRes, docRes, slotRes] = await Promise.all([
        safeApiFetch('/api/appointments/staff/runtime-control', {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }),
        // Strictly exclude hidden doctors and hidden departments from booking
        safeApiFetch('/api/appointments/doctors', {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }),
        safeApiFetch('/api/appointments/availability?includePending=true', {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }),
      ])
      if (ctrlRes.ok && (ctrlRes.data?.controls || ctrlRes.data?.runtime)) {
        setControls(normalizeAppointmentControls(ctrlRes.data.controls || ctrlRes.data.runtime))
      }
      if (ctrlRes.ok && Array.isArray(ctrlRes.data?.hiddenDepartments)) {
        setHiddenDeptKeys(ctrlRes.data.hiddenDepartments.map((k: any) => String(k).toLowerCase()))
      }
      if (docRes.ok && Array.isArray(docRes.data?.doctors)) {
        setDoctors(docRes.data.doctors)
      }
      if (docRes.ok && Array.isArray(docRes.data?.departments)) {
        setDepartments(docRes.data.departments)
      }
      if (slotRes.ok && Array.isArray(slotRes.data?.slots)) {
        setSlots(slotRes.data.slots)
      }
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
    setLookupEmpty(false)
    try {
      const res = await safeApiFetch(
        `/api/appointments/lookup-patient?q=${encodeURIComponent(lookupQuery.trim())}`,
        {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }
      )
      const matches = res.ok && Array.isArray(res.data?.matches) ? res.data.matches : []
      setLookupResults(matches)
      setLookupEmpty(matches.length === 0)
    } finally {
      setLookupBusy(false)
    }
  }

  // Non-blocking family/duplicate phone collision hint for reception desks
  useEffect(() => {
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setDupHint(null)
      return
    }
    let active = true
    const t = setTimeout(async () => {
      try {
        const res = await safeApiFetch(`/api/appointments/staff/roster?search=${encodeURIComponent(digits.slice(-7))}`, {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        })
        if (!active || !res.ok) return
        const hits = (res.data?.roster || []).filter((r: any) => !['cancelled_by_patient', 'cancelled_by_staff', 'rejected'].includes(r.status))
        if (hits.length > 0) {
          setDupHint(`${hits.length} active booking(s) today on this phone (e.g. Token ${hits[0].token_number || hits[0].public_reference} — ${hits[0].patient_name}). Different family member? You can still proceed.`)
        } else {
          setDupHint(null)
        }
      } catch {}
    }, 450)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [form.phone])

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
    setLookupEmpty(false)
  }

  // Strictly block hidden departments & hidden doctors from ever showing up in booking
  const isDeptHidden = useCallback(
    (d: any) => {
      if (d?.is_hidden_for_booking || d?.is_department_hidden) return true
      const idStr = String(d?.id ?? d?.department_id ?? '').toLowerCase()
      const slugStr = String(d?.slug ?? d?.department_slug ?? '').toLowerCase()
      const nameStr = String(d?.name ?? d?.name_en ?? d?.department_name ?? '').toLowerCase()
      return (
        (idStr && hiddenDeptKeys.includes(idStr)) ||
        (slugStr && hiddenDeptKeys.includes(slugStr)) ||
        (nameStr && hiddenDeptKeys.includes(nameStr))
      )
    },
    [hiddenDeptKeys]
  )

  const visibleDepartments = useMemo(
    () => departments.filter((d) => !isDeptHidden(d)),
    [departments, isDeptHidden]
  )

  const openSlotCountByDoc = useMemo(() => {
    const map = new Map<number, number>()
    for (const s of slots) {
      if (s.doctor_id && !s.is_past && !s.is_booked && s.available_capacity > 0) {
        map.set(Number(s.doctor_id), (map.get(Number(s.doctor_id)) || 0) + 1)
      }
    }
    return map
  }, [slots])

  const visibleDoctors = useMemo(() => {
    return doctors.filter((d) => {
      if (d.is_hidden_for_booking || d.is_doctor_hidden || d.is_department_hidden) return false
      if (d.isActive === false || d.is_active === false) return false
      if (isDeptHidden(d)) return false
      return true
    })
  }, [doctors, isDeptHidden])

  const filteredDoctors = useMemo(() => {
    const q = docSearch.trim().toLowerCase()
    return visibleDoctors
      .filter((d) => {
        if (deptFilter !== 'ALL') {
          const dDept = String(d.department_name || '').toLowerCase()
          const dSlug = String(d.department_slug || '').toLowerCase()
          const f = deptFilter.toLowerCase()
          if (dDept !== f && dSlug !== f && !dDept.includes(f)) return false
        }
        if (!q) return true
        return `${d.name || ''} ${d.department_name || ''} ${d.designation || ''}`.toLowerCase().includes(q)
      })
      .map((d) => ({
        ...d,
        liveOpenSlots: openSlotCountByDoc.get(Number(d.id)) ?? Number(d.active_slots || 0),
      }))
      .sort((a, b) => {
        if (b.liveOpenSlots !== a.liveOpenSlots) return b.liveOpenSlots - a.liveOpenSlots
        return String(a.name || '').localeCompare(String(b.name || ''))
      })
  }, [visibleDoctors, deptFilter, docSearch, openSlotCountByDoc])

  const selectedDoctor = useMemo(
    () => visibleDoctors.find((d) => Number(d.id) === Number(selectedDocId)) || null,
    [visibleDoctors, selectedDocId]
  )

  const docSlotsByDate = useMemo(() => {
    if (!selectedDocId) return []
    const list = slots
      .filter(
        (s) =>
          Number(s.doctor_id) === Number(selectedDocId) &&
          !s.is_past &&
          !s.is_booked &&
          s.available_capacity > 0
      )
      .slice(0, 48)
    const grouped = new Map<string, any[]>()
    for (const s of list) {
      const k = s.slot_date || 'Upcoming'
      if (!grouped.has(k)) grouped.set(k, [])
      grouped.get(k)!.push(s)
    }
    return Array.from(grouped.entries())
  }, [slots, selectedDocId])

  // Clear selection if selected doctor gets hidden
  useEffect(() => {
    if (selectedDocId && !visibleDoctors.some((d) => Number(d.id) === Number(selectedDocId))) {
      setSelectedDocId(null)
      setSelectedSlot(null)
    }
  }, [visibleDoctors, selectedDocId])

  const validation = useMemo(
    () =>
      validatePatientIntake(form, {
        requireCnicForAdults: false,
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
      setError('Select a consultant and an open queue slot first.')
      return
    }
    if (!validation.valid) {
      setError('Please complete or fix the highlighted patient fields.')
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
          mr_number:
            form.hasMrNumber && form.mrNumber.trim() ? form.mrNumber.trim().toUpperCase() : undefined,
          patient_type: form.patientType,
          address: form.address.trim() || undefined,
          patient_phone: validation.normalizedPhone,
          is_minor: validation.age.isMinor,
          accessibility_needs: accessibilityNeeds,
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
      onBooked?.()
      loadCatalog()
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls =
    'w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-neutral-300 dark:border-zinc-700 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/30 focus:border-[#0B4F9E] transition-all'
  const lblCls = 'block text-[11px] font-semibold text-neutral-600 dark:text-zinc-400 mb-1'

  const content = (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          {!embedded && (
            <Link
              href="/clinical-reception-portal"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Appointment Dashboard</span>
            </Link>
          )}
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-neutral-900 dark:text-white">
                Walk-In &amp; Phone Booking Desk
              </h2>
              <p className="text-xs text-neutral-500 dark:text-zinc-400">
                Tokens share the exact same fair, time-ordered queue with online bookings. Hidden doctors &amp; departments are excluded automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-neutral-100 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setSource('reception_walkin')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all',
                source === 'reception_walkin'
                  ? 'bg-[#0B4F9E] text-white shadow-xs'
                  : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
              )}
            >
              <Footprints className="w-3.5 h-3.5" />
              <span>Walk-In</span>
            </button>
            <button
              type="button"
              onClick={() => setSource('reception_phone')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all',
                source === 'reception_phone'
                  ? 'bg-[#0B4F9E] text-white shadow-xs'
                  : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
              )}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone</span>
            </button>
          </div>
          <button
            type="button"
            onClick={loadCatalog}
            className="p-2 rounded-xl border border-neutral-200 dark:border-zinc-800 text-neutral-500 hover:text-[#0B4F9E] hover:bg-neutral-50 dark:hover:bg-zinc-800 cursor-pointer"
            title="Refresh live consultants & slots"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {result ? (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Token #{result.token_number} issued into the unified fair queue!</span>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              {onViewRoster && (
                <button
                  type="button"
                  onClick={onViewRoster}
                  className="px-4 py-1.5 rounded-lg border border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
                >
                  View in Daily Roster
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setResult(null)
                  setForm(INITIAL_FORM)
                  setSelectedSlot(null)
                  setNotes('')
                  setShowErrors(false)
                }}
                className="px-4 py-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Next Patient</span>
              </button>
            </div>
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
              building_code: result.building_code,
              building_name: result.building_name,
              fee_display: result.fee_display,
              appointment_date: result.appointment_date,
              start_time: result.start_time,
              status: result.status,
              accessibility_needs: accessibilityNeeds,
              booking_source: source,
              created_by_user: result.appointment?.created_by_user || 'Reception Desk',
            }}
            receiptConfig={controls.receiptConfig}
            isStaffView
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Express Returning Patient Lookup */}
          <form
            onSubmit={handleReturningLookup}
            className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 to-sky-50/50 dark:from-emerald-950/20 dark:to-sky-950/20 border border-emerald-200/80 dark:border-emerald-900/60 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span className="text-xs font-bold text-neutral-900 dark:text-white">
                  Returning Patient Quick Fill
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                  (Search by MR #, CNIC, or Mobile #)
                </span>
              </div>
              {lookupQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setLookupQuery('')
                    setLookupResults([])
                    setLookupEmpty(false)
                  }}
                  className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="e.g. AKRH-000000-26, 37405-1234567-1, or 0300-1234567"
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-neutral-300 dark:border-zinc-700 text-xs text-neutral-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={lookupBusy || lookupQuery.trim().length < 4}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                {lookupBusy ? 'Finding...' : 'Find Patient'}
              </button>
            </div>
            {lookupEmpty && (
              <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                No previous record matched. Enter patient details below as a new visit.
              </p>
            )}
            {lookupResults.length > 0 && (
              <div className="divide-y divide-neutral-200 dark:divide-zinc-800 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                {lookupResults.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyReturningPatient(m)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/30 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                  >
                    <span className="truncate text-neutral-800 dark:text-zinc-200">
                      <strong>
                        {m.patient_title} {m.patient_name}
                      </strong>{' '}
                      · <span className="font-mono">{m.cnic || m.patient_phone_e164}</span> · MR:{' '}
                      <span className="font-mono">{m.mr_number || '—'}</span>
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold shrink-0 inline-flex items-center gap-1">
                      Auto-fill <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* 2-Column Booking Studio */}
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Doctor & Unified Slot Picker */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400">
                  <Stethoscope className="w-4 h-4" />
                  <span>1. Doctor &amp; Open Slot</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-zinc-800 text-[10px] font-bold text-neutral-600 dark:text-zinc-300 tabular-nums">
                  {filteredDoctors.length} active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="relative sm:col-span-7">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search doctor or specialty..."
                    className={cn(inputCls, 'pl-9')}
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className={cn(inputCls, 'sm:col-span-5')}
                  aria-label="Filter by department"
                >
                  <option value="ALL">All Departments</option>
                  {visibleDepartments.map((dep) => {
                    const label = dep.name_en || dep.name || dep.slug
                    return (
                      <option key={dep.id || dep.slug} value={label}>
                        {label}
                      </option>
                    )
                  })}
                </select>
              </div>

              {loading ? (
                <div className="py-10 text-center text-neutral-400 text-xs">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0B4F9E]" />
                  Loading available consultants...
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="py-8 text-center rounded-xl border border-dashed border-neutral-300 dark:border-zinc-700 text-xs text-neutral-500">
                  No visible consultants match your filter.
                </div>
              ) : (
                <div className="max-h-[340px] overflow-y-auto custom-modal-scrollbar space-y-1.5 pr-1">
                  {(showAllWalkInDocs || docSearch.trim() ? filteredDoctors : filteredDoctors.slice(0, 18)).map((doc) => {
                    const active = Number(selectedDocId) === Number(doc.id)
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setSelectedDocId(doc.id)
                          setSelectedSlot(null)
                        }}
                        className={cn(
                          'w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer',
                          active
                            ? 'bg-[#0B4F9E] border-[#0B4F9E] text-white shadow-sm'
                            : 'bg-neutral-50/70 dark:bg-zinc-900/70 border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E]/50 text-neutral-900 dark:text-zinc-100'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <DoctorAvatar
                            src={doc.image_url}
                            name={doc.name}
                            size="sm"
                            className={cn('h-8 w-8 rounded-lg', active && 'border-white/40')}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{doc.name}</div>
                            <div
                              className={cn(
                                'text-[10px] truncate',
                                active ? 'text-sky-100' : 'text-neutral-500 dark:text-zinc-400'
                              )}
                            >
                              {doc.department_name}
                            </div>
                          </div>
                        </div>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0',
                            active
                              ? 'bg-white/20 text-white'
                              : doc.liveOpenSlots > 0
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500'
                          )}
                        >
                          {doc.liveOpenSlots} slots
                        </span>
                      </button>
                    )
                  })}
                  {!docSearch.trim() && filteredDoctors.length > 18 && (
                    <button
                      type="button"
                      onClick={() => setShowAllWalkInDocs((v) => !v)}
                      className="w-full py-2 mt-1 rounded-xl border border-dashed border-[#0B4F9E]/40 text-[#0B4F9E] dark:text-sky-400 text-[11px] font-bold hover:bg-[#0B4F9E]/5 transition-colors cursor-pointer"
                    >
                      {showAllWalkInDocs ? 'Show top 18 doctors' : `View all ${filteredDoctors.length} doctors`}
                    </button>
                  )}
                </div>
              )}

              {/* Open Slots Grouped by Date */}
              {selectedDoctor && (
                <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-neutral-700 dark:text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      Open Queue Slots
                    </span>
                    <span className="text-[10px] text-neutral-500 font-normal">Shared with online</span>
                  </div>

                  {docSlotsByDate.length === 0 ? (
                    <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                      No open upcoming slots available for {selectedDoctor.name}.
                    </p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
                      {docSlotsByDate.map(([dKey, list]) => (
                        <div key={dKey} className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            <span>{dKey}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {list.map((s) => {
                              const picked = selectedSlot?.slot_id === s.slot_id
                              return (
                                <button
                                  key={s.slot_id}
                                  type="button"
                                  onClick={() => setSelectedSlot(s)}
                                  className={cn(
                                    'px-2 py-1.5 rounded-lg border text-[11px] font-mono tabular-nums cursor-pointer transition-all',
                                    picked
                                      ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-xs'
                                      : 'bg-neutral-50 dark:bg-zinc-900 border-neutral-200 dark:border-zinc-700 text-neutral-800 dark:text-zinc-200 hover:border-[#0B4F9E]'
                                  )}
                                >
                                  {new Date(s.start_time).toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true,
                                    timeZone: 'Asia/Karachi',
                                  })}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT: Patient Receipt Details */}
            <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  2. Patient Receipt Details
                </div>
                {selectedDoctor && selectedSlot ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    {selectedDoctor.name} · {selectedSlot.slot_date}{' '}
                    {new Date(selectedSlot.start_time).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true,
                      timeZone: 'Asia/Karachi',
                    })}
                  </span>
                ) : (
                  <span className="text-[11px] text-neutral-400">Pick a doctor &amp; slot on the left</span>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 text-xs">
                <div className="sm:col-span-3">
                  <label className={lblCls}>Title</label>
                  <select
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value as any }))}
                    className={inputCls}
                  >
                    {PATIENT_TITLES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-9">
                  <label className={lblCls}>Patient Full Name *</label>
                  <input
                    value={form.patientName}
                    onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))}
                    placeholder="Full legal name"
                    className={cn(inputCls, showErrors && validation.errors.patientName && 'border-rose-500 ring-1 ring-rose-500/30')}
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className={lblCls}>Relation</label>
                  <select
                    value={form.guardianRelation}
                    onChange={(e) => setForm((f) => ({ ...f, guardianRelation: e.target.value as any }))}
                    className={inputCls}
                  >
                    {GUARDIAN_RELATIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-9">
                  <label className={lblCls}>Father / Husband / Guardian Name</label>
                  <input
                    value={form.guardianName}
                    onChange={(e) => setForm((f) => ({ ...f, guardianName: e.target.value }))}
                    placeholder="Required for minors under 18"
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={lblCls}>Years *</label>
                  <input
                    type="number"
                    min={0}
                    max={125}
                    value={form.ageYears}
                    onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageYears: e.target.value }))}
                    placeholder="0"
                    className={cn(inputCls, 'tabular-nums')}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={lblCls}>Months</label>
                  <input
                    type="number"
                    min={0}
                    max={11}
                    value={form.ageMonths}
                    onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageMonths: e.target.value }))}
                    placeholder="0"
                    className={cn(inputCls, 'tabular-nums')}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={lblCls}>Days</label>
                  <input
                    type="number"
                    min={0}
                    max={31}
                    value={form.ageDays}
                    onChange={(e) => setForm((f) => ({ ...f, ageMode: 'age', ageDays: e.target.value }))}
                    placeholder="0"
                    className={cn(inputCls, 'tabular-nums')}
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className={lblCls}>Gender *</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as any }))}
                    className={cn(inputCls, showErrors && validation.errors.gender && 'border-rose-500 ring-1 ring-rose-500/30')}
                  >
                    <option value="">Select gender</option>
                    {PATIENT_GENDERS.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-6">
                  <label className={lblCls}>Mobile # *</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: formatPakMobileInput(e.target.value) }))}
                    placeholder="0300-1234567"
                    className={cn(inputCls, 'font-mono', showErrors && validation.errors.phone && 'border-rose-500 ring-1 ring-rose-500/30')}
                  />
                  {dupHint && (
                    <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] font-semibold text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
                      <span>{dupHint}</span>
                    </div>
                  )}
                </div>
                <div className="sm:col-span-6">
                  <label className={lblCls}>CNIC # (Optional at Desk)</label>
                  <input
                    value={form.cnic}
                    onChange={(e) => setForm((f) => ({ ...f, cnic: formatCnicInput(e.target.value) }))}
                    placeholder="XXXXX-XXXXXXX-X"
                    className={cn(inputCls, 'font-mono')}
                  />
                </div>

                <div className="sm:col-span-6">
                  <label className={lblCls}>MR # (Optional)</label>
                  <input
                    value={form.mrNumber}
                    onChange={(e) => setForm((f) => ({ ...f, hasMrNumber: Boolean(e.target.value), mrNumber: e.target.value.toUpperCase() }))}
                    placeholder="AKRH-000000-26"
                    className={cn(inputCls, 'font-mono uppercase')}
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className={lblCls}>Patient Type</label>
                  <select
                    value={form.patientType}
                    onChange={(e) => setForm((f) => ({ ...f, patientType: e.target.value as any }))}
                    className={inputCls}
                  >
                    {PATIENT_TYPES.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-12">
                  <label className={lblCls}>Address (Optional)</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="Street / Sector / City"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-12">
                  <label className={lblCls}>Desk Note (Optional)</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Priority note, referral, or counter remark..."
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-12 flex flex-wrap gap-1.5 pt-1">
                  {ACCESSIBILITY_OPTIONS.map((opt) => {
                    const active = accessibilityNeeds.includes(opt.key)
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setAccessibilityNeeds((prev) =>
                            prev.includes(opt.key) ? prev.filter((x) => x !== opt.key) : [...prev, opt.key]
                          )
                        }
                        className={cn(
                          'px-2.5 py-1 rounded-full border text-[10px] font-semibold cursor-pointer',
                          active
                            ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                            : 'border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-300'
                        )}
                      >
                        {opt.en}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                  Source: <strong className="text-neutral-800 dark:text-zinc-200">{source === 'reception_walkin' ? 'Walk-In Counter' : 'Phone Desk'}</strong>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 transition-colors"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Issuing Token...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Issue Unified Token &amp; Receipt</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )

  if (embedded) {
    return content
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">{content}</div>
    </div>
  )
}
