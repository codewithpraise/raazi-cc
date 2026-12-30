'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Phone,
  Calendar,
  User,
  ShieldCheck,
  History,
  Trash2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DigitalOpdToken, OpdPassData, type LiveStatusTransitionPayload } from './DigitalOpdToken'
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'

interface LocalHistoryItem {
  public_reference: string
  patient_name: string
  patient_phone?: string
  doctor_name: string
  department_name: string
  appointment_date: string
  start_time: string
  management_token?: string
  status?: string
  created_at: string
}

interface AppointmentTrackingClientProps {
  locale?: string
}

export function AppointmentTrackingClient({ locale = 'en' }: AppointmentTrackingClientProps) {
  const searchParams = useSearchParams()
  const initialRef = searchParams.get('ref') || ''
  const initialPhone = searchParams.get('phone') || ''

  const [refInput, setRefInput] = useState<string>(initialRef)
  const [phoneInput, setPhoneInput] = useState<string>(initialPhone)
  const [activeToken, setActiveToken] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [appointment, setAppointment] = useState<OpdPassData | null>(null)
  const [deviceHistory, setDeviceHistory] = useState<LocalHistoryItem[]>([])
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)

  useEffect(() => {
    fetch('/api/appointments/controls', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && j.controls) setControls(normalizeAppointmentControls(j.controls))
      })
      .catch(() => {})
  }, [])

  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  // Load 30-day device history from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem('raazi_appointment_history')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          // Keep records from the last 30 days
          const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
          const validRecords = parsed.filter((item: any) => {
            const t = item.created_at ? new Date(item.created_at).getTime() : Date.now()
            return t >= thirtyDaysAgo
          })
          setDeviceHistory(validRecords)
        }
      }
    } catch (e) {
      console.error('Failed to parse appointment history:', e)
    }
  }, [])

  // Auto-search if ref was passed in URL
  useEffect(() => {
    if (initialRef && initialPhone) {
      handleTrack(initialRef, initialPhone)
    }
  }, [initialRef, initialPhone])

  // Polling for live status updates if status is pending_confirmation
  useEffect(() => {
    if (!appointment || appointment.status !== 'pending_confirmation') return

    const interval = setInterval(() => {
      if (document.hidden) return
      // Background poll
      const matchedHistory = deviceHistory.find(
        (h) => h.public_reference === appointment.public_reference
      )
      const token = activeToken || matchedHistory?.management_token
      handleTrack(appointment.public_reference, phoneInput, token, true)
    }, 15000)

    return () => clearInterval(interval)
  }, [appointment, phoneInput, activeToken, deviceHistory])

  async function handleTrack(searchRef: string, searchPhone: string, token?: string, isSilentPoll = false) {
    if (!searchRef.trim()) {
      setError('Please enter your Appointment Reference Code.')
      return
    }

    if (isSilentPoll) {
      setIsRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    try {
      let url = `/api/appointments/track?ref=${encodeURIComponent(searchRef.trim())}`
      if (token) {
        url += `&token=${encodeURIComponent(token)}`
      } else if (searchPhone.trim()) {
        url += `&phone=${encodeURIComponent(searchPhone.trim())}`
      }

      const res = await fetch(url)
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'No appointment found matching the provided details.')
      }

      setAppointment(data.appointment)
      if (token) setActiveToken(token)

      // Update cached record in localStorage
      if (typeof window !== 'undefined') {
        try {
          const currentHistory = JSON.parse(localStorage.getItem('raazi_appointment_history') || '[]')
          const updated = currentHistory.map((item: any) =>
            item.public_reference === data.appointment.public_reference
              ? { ...item, status: data.appointment.status }
              : item
          )
          localStorage.setItem('raazi_appointment_history', JSON.stringify(updated))
          setDeviceHistory(updated)
        } catch {
          // Silent fallback
        }
      }
    } catch (err: any) {
      if (!isSilentPoll) {
        setError(err.message || 'Unable to fetch status. Please check your reference code and phone.')
        setAppointment(null)
      }
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    handleTrack(refInput, phoneInput)
  }

  function handleSelectFromHistory(item: LocalHistoryItem) {
    setRefInput(item.public_reference)
    if (item.patient_phone) setPhoneInput(item.patient_phone)
    handleTrack(item.public_reference, item.patient_phone || '', item.management_token)
  }

  function handleClearHistory() {
    if (confirm('Are you sure you want to clear your saved booking history from this device?')) {
      localStorage.removeItem('raazi_appointment_history')
      setDeviceHistory([])
    }
  }

  return (
    <div className="space-y-8" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Lookup Card */}
      <div className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0B4F9E] dark:text-sky-400">
            Al-Khidmat Raazi · Patient Tracking
          </span>
            <h2 className={cn('text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-zinc-100', isUrdu && 'font-urdu')}>
              {isUrdu ? 'او پی ڈی اپوائنٹمنٹ ٹریکنگ و ڈیجیٹل پاس' : 'Track Status & View Digital OPD Pass'}
            </h2>
            <p className={cn('text-xs sm:text-sm text-neutral-500 dark:text-zinc-400', isUrdu && 'font-urdu')}>
              {isUrdu
                ? 'اپنا ریفرنس کوڈ اور فون نمبر درج کر کے تصدیقی کیفیت معلوم کریں یا ڈیجیٹل او پی ڈی پاس حاصل کریں۔'
                : 'Enter your Booking Reference and contact phone number to track live status or print your clinical token pass.'}
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="track-ref-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                  Reference Code *
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    id="track-ref-input"
                    name="reference"
                    type="text"
                    required
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                    placeholder="e.g. RZ-8A2F9C"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="track-phone-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                  Patient Phone (for verification) *
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    id="track-phone-input"
                    name="phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-center pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 rounded-xl bg-[#0B4F9E] text-white font-bold text-sm hover:bg-[#083c78] shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <RefreshCw className="h-4 w-4 animate-spin" />}
                <span>Track Appointment Status</span>
              </button>
            </div>
          </form>

          {/* Device History Strip (Retains recent bookings for 30 days) */}
          {deviceHistory.length > 0 && (
            <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-zinc-300">
                  <History className="h-4 w-4 text-[#0B4F9E]" />
                  <span>Recent Bookings Saved on this Device (30-day History)</span>
                </div>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-[11px] text-neutral-400 hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
                  title="Clear saved device history"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {deviceHistory.map((item) => (
                  <button
                    key={item.public_reference}
                    type="button"
                    onClick={() => handleSelectFromHistory(item)}
                    className="p-3 rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-start transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div>
                      <div className="font-mono text-xs font-bold text-neutral-900 dark:text-zinc-100 group-hover:text-[#0B4F9E]">
                        {item.public_reference}
                      </div>
                      <div className="text-[11px] text-neutral-500 font-medium">
                        {item.patient_name} · {item.doctor_name}
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-0.5">
                        {item.appointment_date}
                      </div>
                    </div>

                    <div className="text-end">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-bold capitalize block',
                          item.status === 'confirmed'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : item.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : item.status === 'checked_in'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        )}
                      >
                        {item.status ? item.status.replace(/_/g, ' ') : 'Pending'}
                      </span>
                      <span className="text-[10px] text-[#0B4F9E] dark:text-sky-400 font-semibold mt-1 inline-flex items-center gap-0.5">
                        <span>View</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Appointment Result Details (Pending / Expired / Declined / Confirmed handled cleanly by DigitalOpdToken) */}
      {appointment && (
        <div className="space-y-4">
          <DigitalOpdToken
            data={appointment}
            controls={controls}
            receiptConfig={controls.receiptConfig}
            locale={locale}
            onStatusChange={(next: LiveStatusTransitionPayload) => {
              setAppointment((prev) =>
                prev
                  ? {
                      ...prev,
                      status: next.status,
                      token_number: next.tokenNumber ?? null,
                      receipt_number: next.receiptNumber ?? prev.receipt_number ?? null,
                      visit_number: next.visitNumber ?? prev.visit_number ?? null,
                      building_code: next.buildingCode ?? prev.building_code ?? null,
                      building_name: next.buildingName ?? prev.building_name ?? null,
                      room_number: next.roomNumber ?? prev.room_number,
                      fee_display: next.feeDisplay ?? prev.fee_display,
                      accepted_at: next.acceptedAt ?? prev.accepted_at ?? null,
                      token_issued_at: next.tokenIssuedAt ?? prev.token_issued_at ?? null,
                      expired_at: next.expiredAt ?? prev.expired_at ?? null,
                      cancellation_reason: next.cancellationReason ?? prev.cancellation_reason ?? null,
                    }
                  : prev
              )
            }}
          />

          {(appointment.status === 'confirmed' ||
            appointment.status === 'checked_in' ||
            appointment.status === 'pending_confirmation') && (
            <div className="flex items-center justify-end px-2">
              {(() => {
                const matchedHistory = deviceHistory.find(
                  (h) => h.public_reference === appointment.public_reference
                )
                const token = activeToken || matchedHistory?.management_token
                const manageUrl = `/${locale === 'ur' ? 'ur/' : ''}appointments/manage/${appointment.public_reference}${token ? `?token=${encodeURIComponent(token)}` : ''}`
                return (
                  <Link
                    href={manageUrl}
                    className="text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-zinc-850 transition-colors"
                  >
                    <span>{isUrdu ? 'اپوائنٹمنٹ تبدیل یا منسوخ کریں' : 'Need to reschedule or cancel this request?'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
