'use client'

import React, { Suspense, useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  User,
  Phone,
  Shield,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  ChevronLeft,
  Stethoscope,
} from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { cn } from '@/lib/utils'

interface AppointmentDetail {
  id: string
  public_reference: string
  status: string
  booking_mode: string
  appointment_date: string
  start_time: string
  end_time: string
  doctor_name: string
  department_name: string
  facility_name: string
  patient_name: string
  masked_phone: string
  preferred_locale: string
  is_minor: boolean
  guardian_name: string | null
  cancellation_reason: string | null
  created_at: string
}

interface Slot {
  slot_id: number
  slot_date: string
  start_time: string
  doctor_name: string
  department_name: string
  booking_mode: string
}

function AppointmentManageContent() {
  const params = useParams()
  const searchParams = useSearchParams()

  const locale = (params?.locale as string) || 'en'
  const rawParamRef = ((params?.ref as string) || '').trim()
  const urlPathRef =
    typeof window !== 'undefined'
      ? decodeURIComponent(
          window.location.pathname.match(/\/appointments\/manage\/([^/?#]+)/i)?.[1] || ''
        )
      : ''
  const ref =
    rawParamRef && rawParamRef !== 'pass'
      ? rawParamRef
      : urlPathRef && urlPathRef !== 'pass'
      ? urlPathRef
      : ''
  const tokenParam = searchParams.get('token') || ''

  // Support token retrieval from searchParams, sessionStorage, or local appointment history fallback
  const [token, setToken] = useState<string>(() => {
    if (tokenParam) return tokenParam
    if (typeof window !== 'undefined' && ref) {
      const sTok = sessionStorage.getItem(`raazi_appt_token_${ref}`)
      if (sTok) return sTok
      try {
        const hist = JSON.parse(localStorage.getItem('raazi_appointment_history') || '[]')
        const found = Array.isArray(hist)
          ? hist.find((h: any) => String(h.public_reference || '').toUpperCase() === ref.toUpperCase())
          : null
        if (found?.management_token) return String(found.management_token)
      } catch {}
    }
    return ''
  })

  useEffect(() => {
    if (tokenParam) {
      setToken(tokenParam)
      if (typeof window !== 'undefined' && ref) {
        sessionStorage.setItem(`raazi_appt_token_${ref}`, tokenParam)
      }
    }
  }, [tokenParam, ref])

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const [loading, setLoading] = useState<boolean>(true)
  const [appointment, setAppointment] = useState<AppointmentDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Cancellation Modal State
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false)
  const [cancelPreset, setCancelPreset] = useState<string>('Schedule Conflict / Unavoidable Delay')
  const [cancelReason, setCancelReason] = useState<string>('Schedule Conflict / Unavoidable Delay')
  const [cancelling, setCancelling] = useState<boolean>(false)
  const [cancelSuccess, setCancelSuccess] = useState<boolean>(false)
  const [modalError, setModalError] = useState<string | null>(null)

  // Reschedule State
  const [showReschedule, setShowReschedule] = useState<boolean>(false)
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([])
  const [selectedNewSlot, setSelectedNewSlot] = useState<Slot | null>(null)
  const [rescheduling, setRescheduling] = useState<boolean>(false)

  // Escape key handler for modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && showCancelModal) {
        setShowCancelModal(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCancelModal])

  useEffect(() => {
    async function fetchDetails() {
      if (!ref) {
        setError(
          isUrdu
            ? 'ریفرنس کوڈ درکار ہے۔'
            : 'Appointment reference code is required.'
        )
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const url = token
          ? `/api/appointments/manage?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`
          : `/api/appointments/manage?ref=${encodeURIComponent(ref)}`

        const res = await fetch(url, {
          credentials: 'same-origin',
          cache: 'no-store',
        })
        const data = await res.json()

        if (!res.ok || !data.success) {
          throw new Error(
            data.error ||
              (isUrdu
                ? 'اپوائنٹمنٹ تک رسائی کے لیے سیکیورٹی ٹوکن یا لاگ ان درکار ہے۔'
                : 'Security authorization token required to access this appointment.')
          )
        }

        setAppointment(data.appointment)

        // Scrub long-lived management token from the visible browser URL bar and browser history
        if (typeof window !== 'undefined' && window.location.search.includes('token=')) {
          window.history.replaceState({}, document.title, window.location.pathname)
        }
      } catch (err: any) {
        setError(err.message || 'Unable to retrieve appointment record.')
      } finally {
        setLoading(false)
      }
    }

    fetchDetails()
  }, [ref, token, isUrdu])

  // Load slots when reschedule is toggled
  async function handleOpenReschedule() {
    setShowReschedule(true)
    try {
      const res = await fetch('/api/appointments/availability', { cache: 'no-store' })
      const data = await res.json()
      if (data.success && Array.isArray(data.slots)) {
        setAvailableSlots(data.slots)
      }
    } catch (err) {
      console.error(err)
    }
  }

  // Execute Cancellation
  async function handleConfirmCancel() {
    if (!appointment) return
    setCancelling(true)
    setModalError(null)
    try {
      const res = await fetch('/api/appointments/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel',
          appointment_id: appointment.id,
          ref: appointment.public_reference,
          token,
          reason: cancelReason || cancelPreset || 'Patient cancelled via self-service portal',
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to cancel appointment.')
      }

      setCancelSuccess(true)
      setAppointment((prev) => (prev ? { ...prev, status: 'cancelled_by_patient', cancellation_reason: cancelReason || cancelPreset } : null))
      setShowCancelModal(false)
      try {
        const hist = JSON.parse(localStorage.getItem('raazi_appointment_history') || '[]')
        if (Array.isArray(hist)) {
          const updated = hist.map((h: any) =>
            String(h.public_reference || '').toUpperCase() === appointment.public_reference.toUpperCase()
              ? { ...h, status: 'cancelled_by_patient', cancellation_reason: cancelReason || cancelPreset }
              : h
          )
          localStorage.setItem('raazi_appointment_history', JSON.stringify(updated))
        }
      } catch {}
    } catch (err: any) {
      setModalError(err.message || 'Failed to cancel appointment')
    } finally {
      setCancelling(false)
    }
  }

  // Execute Reschedule
  async function handleConfirmReschedule() {
    if (!appointment || !selectedNewSlot) return
    setRescheduling(true)
    setModalError(null)
    try {
      const res = await fetch('/api/appointments/manage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reschedule',
          appointment_id: appointment.id,
          ref: appointment.public_reference,
          new_slot_id: selectedNewSlot.slot_id,
          token,
          reason: 'Rescheduled by patient self-service',
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        const guidance = isUrdu ? data.details?.suggestedActionUr : data.details?.suggestedActionEn
        const fullMsg = guidance ? `${data.error} — ${guidance}` : (data.error || 'Failed to reschedule appointment.')
        throw new Error(fullMsg)
      }

      try {
        if (data.new_reference && data.new_management_token) {
          sessionStorage.setItem(`raazi_appt_token_${data.new_reference}`, data.new_management_token)
        }
        const hist = JSON.parse(localStorage.getItem('raazi_appointment_history') || '[]')
        if (Array.isArray(hist)) {
          const updated = hist.map((h: any) =>
            String(h.public_reference || '').toUpperCase() === appointment.public_reference.toUpperCase()
              ? { ...h, status: 'rescheduled', cancellation_reason: `Rescheduled to ${data.new_reference}` }
              : h
          )
          updated.unshift({
            public_reference: data.new_reference,
            patient_name: appointment.patient_name,
            doctor_name: selectedNewSlot.doctor_name,
            department_name: selectedNewSlot.department_name,
            appointment_date: data.new_date || selectedNewSlot.slot_date,
            start_time: data.new_start_time || selectedNewSlot.start_time,
            management_token: data.new_management_token,
            status: data.new_status || 'pending_confirmation',
            created_at: new Date().toISOString(),
          })
          localStorage.setItem('raazi_appointment_history', JSON.stringify(updated.slice(0, 30)))
        }
      } catch {}

      // Redirect to new management link
      window.location.href = `/${locale === 'ur' ? 'ur/' : ''}appointments/manage/${data.new_reference}?token=${data.new_management_token}`
    } catch (err: any) {
      setModalError(err.message || 'Failed to reschedule appointment')
    } finally {
      setRescheduling(false)
    }
  }

  function formatTime(isoStr: string) {
    const d = new Date(isoStr)
    return d.toLocaleTimeString(isUrdu ? 'ur-PK' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi',
    })
  }

  const isCancellable =
    appointment &&
    (appointment.status === 'pending_confirmation' ||
      appointment.status === 'confirmed' ||
      appointment.status === 'needs_rescheduling')

  return (
    <PageLayout>
      <div className="min-h-screen bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 py-10 sm:py-16">
        <div className="container-site max-w-3xl">
          {/* Back Navigation */}
          <Link
            href={locale === 'ur' ? '/ur/appointments' : '/appointments'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-[#0B4F9E] dark:hover:text-sky-400 transition-colors mb-6"
          >
            <ChevronLeft className={cn('h-4 w-4', isRTL && 'rotate-180')} />
            <span>{isUrdu ? 'واپس اپوائنٹمنٹس' : 'Back to Appointments'}</span>
          </Link>

          {loading ? (
            <div className="p-16 text-center text-neutral-400 flex flex-col items-center gap-3 bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800 shadow-lg">
              <RefreshCw className="h-8 w-8 animate-spin text-[#0B4F9E]" />
              <span className={isUrdu ? 'font-urdu' : ''}>
                {isUrdu ? 'اپوائنٹمنٹ کی تصدیق کی جا رہی ہے...' : 'Verifying appointment credentials...'}
              </span>
            </div>
          ) : error || !appointment ? (
            <div className="p-10 text-center bg-white dark:bg-[#121215] rounded-3xl border border-rose-200 dark:border-rose-900 shadow-xl space-y-4">
              <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h2 className={cn('text-xl font-bold text-neutral-900 dark:text-zinc-100', isUrdu && 'font-urdu')}>
                {isUrdu ? 'اپوائنٹمنٹ تلاش نہیں ہو سکی' : 'Unable to Access Appointment'}
              </h2>
              <p className={cn('text-sm text-neutral-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed', isUrdu && 'font-urdu')}>
                {error || 'This link may have expired or contains an incorrect management token.'}
              </p>
              <div className="pt-2">
                <Link
                  href={locale === 'ur' ? '/ur/appointments' : '/appointments'}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B4F9E] text-white font-bold text-sm hover:bg-[#083c78] transition-colors"
                >
                  <span>{isUrdu ? 'نیا اپوائنٹمنٹ بک کریں' : 'Book New Appointment'}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-xl overflow-hidden">
              {/* Header Strip */}
              <div className="bg-[#052E5C] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-white/60 text-xs block mb-1">Appointment Reference</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider">
                      {appointment.public_reference}
                    </span>
                    <span
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5',
                        appointment.status === 'confirmed'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : appointment.status === 'pending_confirmation'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : appointment.status.startsWith('cancelled')
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-white/10 text-white border border-white/20'
                      )}
                    >
                      {appointment.status === 'confirmed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : appointment.status === 'pending_confirmation' ? (
                        <Clock className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {appointment.status === 'confirmed'
                          ? isUrdu
                            ? 'کنفرم شدہ'
                            : 'Confirmed'
                          : appointment.status === 'pending_confirmation'
                          ? isUrdu
                            ? 'زیرِ جائزہ (پینڈنگ)'
                            : 'Pending Confirmation'
                          : appointment.status.startsWith('cancelled')
                          ? isUrdu
                            ? 'منسوخ شدہ'
                            : 'Cancelled'
                          : appointment.status}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="text-end text-xs text-white/70">
                  <span>Registered: {new Date(appointment.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Status Notice for Pending Confirmation (Requirement B.5 / A.5) */}
              {appointment.status === 'pending_confirmation' && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 p-4 sm:p-5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                    <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>{isUrdu ? 'اہم انتباہ: درخواست زیرِ تصدیق ہے — یہ کنفرم وزٹ نہیں ہے' : 'Important: Visit Request Under Review — Not a Confirmed Appointment'}</span>
                  </div>
                  <p className="leading-relaxed text-neutral-700 dark:text-zinc-300 pl-6">
                    {isUrdu
                      ? 'آپ کی درخواست ہمارے پاس درج ہو چکی ہے۔ ہسپتال کے او پی ڈی کاؤنٹر سے تصدیقی کال یا ایس ایم ایس موصول ہونے سے پہلے براہِ کرم ہسپتال تشریف نہ لائیں۔ عملہ جلد آپ سے رابطہ کرے گا۔'
                      : 'Your appointment request is queued for clinic schedule verification. Please do NOT travel to the hospital until our reception desk confirms your slot via SMS or phone call.'}
                  </p>
                </div>
              )}

              {/* Status Notice for Confirmed Appointment */}
              {appointment.status === 'confirmed' && (
                <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900/60 p-4 sm:p-5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{isUrdu ? 'اپوائنٹمنٹ کنفرم ہو چکی ہے' : 'Appointment Confirmed'}</span>
                  </div>
                  <p className="leading-relaxed text-neutral-700 dark:text-zinc-300 pl-6">
                    {isUrdu
                      ? 'براہِ کرم مقررہ وقت سے ۱۵ منٹ قبل گراؤنڈ فلور او پی ڈی کاؤنٹر پر تشریف لائیں اور اپنا ریفرنس کوڈ پیش کریں۔'
                      : 'Please report to the Ground Floor OPD Reception Desk 15 minutes prior to your slot time and present your booking reference code.'}
                  </p>
                </div>
              )}

              {/* Status Alert if Cancelled */}
              {appointment.status.startsWith('cancelled') && (
                <div className="bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900 p-4 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    This appointment was cancelled. Reason:{' '}
                    <strong>{appointment.cancellation_reason || 'Not specified'}</strong>
                  </span>
                </div>
              )}

              {/* Appointment Details Grid */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                  <div>
                    <span className="text-neutral-400 block text-xs">Specialist Doctor</span>
                    <span className="font-bold text-base text-neutral-900 dark:text-zinc-100 mt-0.5 block">
                      {appointment.doctor_name}
                    </span>
                  </div>

                  <div>
                    <span className="text-neutral-400 block text-xs">Clinical Department</span>
                    <span className="font-bold text-base text-neutral-900 dark:text-zinc-100 mt-0.5 block">
                      {appointment.department_name}
                    </span>
                  </div>

                  <div>
                    <span className="text-neutral-400 block text-xs">Scheduled Date</span>
                    <span className="font-semibold text-neutral-800 dark:text-zinc-200 mt-0.5 block">
                      {appointment.appointment_date}
                    </span>
                  </div>

                  <div>
                    <span className="text-neutral-400 block text-xs">Consultation Time</span>
                    <span className="font-semibold text-neutral-800 dark:text-zinc-200 mt-0.5 block">
                      {formatTime(appointment.start_time)}
                    </span>
                  </div>

                  <div>
                    <span className="text-neutral-400 block text-xs">Patient Name</span>
                    <span className="font-semibold text-neutral-800 dark:text-zinc-200 mt-0.5 block">
                      {appointment.patient_name}
                    </span>
                  </div>

                  <div>
                    <span className="text-neutral-400 block text-xs">Contact Phone (Masked)</span>
                    <span className="font-mono text-neutral-800 dark:text-zinc-200 mt-0.5 block">
                      {appointment.masked_phone}
                    </span>
                  </div>
                </div>

                {/* Reschedule Drawer/Section */}
                {showReschedule && (
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-sm text-neutral-900 dark:text-zinc-100">
                          {isUrdu ? 'متبادل وقت کا انتخاب کریں' : 'Choose a Replacement Slot'}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
                          {isUrdu
                            ? `ڈاکٹر ${appointment.doctor_name} کے ساتھ دستیاب اوقات`
                            : `Available slots for ${appointment.doctor_name} (${appointment.department_name})`}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowReschedule(false)
                          setSelectedNewSlot(null)
                          setModalError(null)
                        }}
                        className="text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-zinc-200 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      >
                        {isUrdu ? 'منسوخ کریں' : 'Cancel'}
                      </button>
                    </div>

                    {modalError && (
                      <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{modalError}</span>
                      </div>
                    )}

                    {(() => {
                      const futureSlots = availableSlots
                        .filter((s: any) => !s.is_past && s.status !== 'past' && !s.is_booked && (new Date(s.start_time).getTime() > Date.now()))
                        .sort((a, b) => {
                          const aSame = a.doctor_name === appointment.doctor_name ? -1 : 1
                          const bSame = b.doctor_name === appointment.doctor_name ? -1 : 1
                          return aSame - bSame
                        })

                      if (futureSlots.length === 0) {
                        return (
                          <div className="py-8 text-center text-xs text-neutral-500 dark:text-zinc-400">
                            {isUrdu
                              ? 'اس وقت ۷ روز کی حد میں مزید متبادل سلاٹس دستیاب نہیں ہیں۔ براہِ کرم کاؤنٹر سے رابطہ کریں۔'
                              : 'No upcoming replacement slots are currently available online within the 7-day advance booking window. Please contact the clinic desk.'}
                          </div>
                        )
                      }

                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto p-1">
                          {futureSlots.slice(0, 18).map((s) => {
                            const isSelected = selectedNewSlot?.slot_id === s.slot_id
                            const isSameDoctor = s.doctor_name === appointment.doctor_name
                            return (
                              <button
                                key={s.slot_id}
                                onClick={() => setSelectedNewSlot(s)}
                                className={cn(
                                  'p-3 rounded-xl border text-xs text-left transition-all relative flex flex-col justify-between cursor-pointer',
                                  isSelected
                                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-md ring-2 ring-[#0B4F9E]/20'
                                    : 'bg-white dark:bg-zinc-800 border-neutral-200 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:border-[#0B4F9E]'
                                )}
                              >
                                <div>
                                  <div className="font-bold">{s.slot_date}</div>
                                  <div className={cn('text-[11px] mt-0.5', isSelected ? 'text-white/80' : 'text-neutral-500 dark:text-zinc-400')}>
                                    {formatTime(s.start_time)}
                                  </div>
                                </div>
                                <div className={cn('mt-2 text-[10px] truncate font-medium', isSelected ? 'text-sky-200' : 'text-neutral-400 dark:text-zinc-400')}>
                                  {isSameDoctor ? `✓ ${s.doctor_name}` : s.doctor_name}
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )
                    })()}

                    {selectedNewSlot && (
                      <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-3 flex-wrap">
                        <div className="text-xs text-neutral-600 dark:text-zinc-300">
                          {isUrdu ? 'منتخب وقت:' : 'Selected:'} <strong className="text-neutral-900 dark:text-zinc-100">{selectedNewSlot.slot_date} ({formatTime(selectedNewSlot.start_time)})</strong>
                        </div>
                        <button
                          onClick={handleConfirmReschedule}
                          disabled={rescheduling}
                          className="px-5 py-2.5 bg-[#0B4F9E] text-white text-xs font-bold rounded-xl hover:bg-[#083c78] transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                        >
                          {rescheduling && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                          <span>{isUrdu ? 'ری شیڈول کی تصدیق کریں' : 'Confirm Reschedule'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Cancelled State Quick Rebook CTA */}
                {appointment.status.startsWith('cancelled') && (
                  <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4 flex-wrap">
                    <p className="text-xs text-neutral-500 dark:text-zinc-400">
                      {isUrdu ? 'کیا آپ نئے وقت کے لیے بکنگ کروانا چاہتے ہیں؟' : 'Need to arrange a new clinical consultation?'}
                    </p>
                    <Link
                      href={locale === 'ur' ? '/ur/appointments' : '/appointments'}
                      className="px-5 py-2.5 rounded-xl bg-[#0B4F9E] text-white hover:bg-[#083c78] text-xs font-bold transition-colors shadow-sm inline-flex items-center gap-1.5"
                    >
                      <Stethoscope className="h-3.5 w-3.5" />
                      <span>{isUrdu ? 'نیا اپوائنٹمنٹ بک کریں' : 'Book a New Appointment'}</span>
                    </Link>
                  </div>
                )}

                {/* Patient Self-Service Actions */}
                {isCancellable && !showReschedule && (
                  <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4 flex-wrap">
                    <button
                      onClick={() => {
                        setModalError(null)
                        setShowCancelModal(true)
                      }}
                      className="px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors"
                    >
                      {isUrdu ? 'اپوائنٹمنٹ منسوخ کریں' : 'Cancel Appointment'}
                    </button>

                    <button
                      onClick={handleOpenReschedule}
                      className="px-5 py-2.5 rounded-xl bg-[#0B4F9E] text-white hover:bg-[#083c78] text-xs font-bold transition-colors shadow-sm"
                    >
                      {isUrdu ? 'وقت تبدیل کریں (ری شیڈول)' : 'Reschedule Appointment'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Cancellation Confirmation Modal */}
          {showCancelModal && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-md w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="cancel-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <div className="flex items-center gap-2.5 text-rose-600">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <h3 id="cancel-modal-title" className="font-bold text-base text-neutral-900 dark:text-zinc-100">
                      {isUrdu ? 'اپوائنٹمنٹ منسوخ کریں؟' : 'Cancel Appointment?'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowCancelModal(false)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                  {modalError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed">
                    {isUrdu ? (
                      <>کیا آپ واقعی اپوائنٹمنٹ <strong>{appointment?.public_reference}</strong> منسوخ کرنا چاہتے ہیں؟ آپ کا وقت فوری طور پر ہسپتال کے شیڈول میں دوبارہ دستیاب کر دیا جائے گا۔</>
                    ) : (
                      <>Are you sure you want to cancel appointment <strong>{appointment?.public_reference}</strong>? Your slot will be immediately released back to the hospital schedule.</>
                    )}
                  </p>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                      {isUrdu ? 'منسوخی کی بنیادی وجہ:' : 'Primary cancellation reason:'}
                    </label>
                    <select
                      value={cancelPreset}
                      onChange={(e) => {
                        setCancelPreset(e.target.value)
                        setCancelReason(e.target.value)
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    >
                      <option value="Schedule Conflict / Unavoidable Delay">
                        {isUrdu ? 'مصروفیات / ناگزیر تاخیر' : 'Schedule Conflict / Unavoidable Delay'}
                      </option>
                      <option value="Symptoms Resolved / Feeling Better">
                        {isUrdu ? 'طبیعت بہتر ہو گئی / علامات ختم' : 'Symptoms Resolved / Feeling Better'}
                      </option>
                      <option value="Seeking Emergency or Alternative Care">
                        {isUrdu ? 'ایمرجنسی یا متبادل ڈاکٹر سے رجوع' : 'Seeking Emergency or Alternative Care'}
                      </option>
                      <option value="Transportation or Distance Constraint">
                        {isUrdu ? 'سواری یا فاصلے کی دقت' : 'Transportation or Distance Constraint'}
                      </option>
                      <option value="Other / Specific Reason">
                        {isUrdu ? 'دیگر وجہ (نیچے درج کریں)' : 'Other / Specific Reason'}
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                      {isUrdu ? 'تفصیل یا اضافی نوٹس (اختیاری):' : 'Additional details or notes (optional):'}
                    </label>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder={isUrdu ? 'مثلاً: سفر کی وجہ سے حاضر نہیں ہو سکتے' : 'e.g. Out of station / travel'}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                  </div>
                </div>

                {/* Pinned Footer */}
                <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                  <button
                    onClick={() => setShowCancelModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    {isUrdu ? 'اپوائنٹمنٹ برقرار رکھیں' : 'Keep Appointment'}
                  </button>
                  <button
                    onClick={handleConfirmCancel}
                    disabled={cancelling}
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
                  >
                    {cancelling && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                    <span>{isUrdu ? 'منسوخی کی تصدیق کریں' : 'Confirm Cancellation'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  )
}

export default function AppointmentManagePage() {
  return (
    <Suspense
      fallback={
        <PageLayout>
          <div className="min-h-screen flex items-center justify-center bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-500">
            <RefreshCw className="h-6 w-6 animate-spin text-[#0B4F9E]" />
          </div>
        </PageLayout>
      }
    >
      <AppointmentManageContent />
    </Suspense>
  )
}
