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
import { DigitalOpdToken, OpdPassData } from './DigitalOpdToken'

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
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400 font-mono">
              Raazi Patient Self-Service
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
                <label className="block text-xs font-bold text-neutral-700 dark:text-zinc-300 mb-1">
                  Reference Code *
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                    placeholder="e.g. RZ-8A2F9C"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-mono font-bold focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-zinc-300 mb-1">
                  Patient Phone (for security verification) *
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none"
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

      {/* Appointment Result Details */}
      {appointment && (
        <div className="space-y-6">
          {/* Status Indicator Banner */}
          {appointment.status === 'pending_confirmation' && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs sm:text-sm space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-bold flex items-center gap-2 text-amber-800 dark:text-amber-300">
                  <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>Request Under Review by Hospital Reception</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const matchedHistory = deviceHistory.find(
                      (h) => h.public_reference === appointment.public_reference
                    )
                    const token = activeToken || matchedHistory?.management_token
                    handleTrack(appointment.public_reference, phoneInput, token)
                  }}
                  disabled={loading || isRefreshing}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-100 font-semibold text-xs hover:bg-amber-500/30 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", (loading || isRefreshing) && "animate-spin")} />
                  <span>{isRefreshing ? 'Checking...' : 'Refresh Status'}</span>
                </button>
              </div>
              <p className="leading-relaxed pl-6">
                Your appointment request is currently in queue. Raazi OPD reception is reviewing consultant availability and will send a confirmation SMS. Please do NOT travel to the clinic until your status shows Confirmed.
              </p>
            </div>
          )}

          {appointment.status === 'rejected' && (
            <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-950 dark:text-rose-200 text-xs sm:text-sm space-y-3">
              <div className="font-bold flex items-center gap-2 text-rose-800 dark:text-rose-300 text-base">
                <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                <span>Appointment Request Declined by Hospital</span>
              </div>
              
              <div className="bg-white/80 dark:bg-zinc-900/80 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 space-y-1.5">
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
                  Official Reason
                </span>
                <p className="font-semibold text-neutral-900 dark:text-zinc-100">
                  {appointment.cancellation_reason || 'OPD Clinic quota reached or consultant schedule adjusted.'}
                </p>

                {appointment.operational_notes && (
                  <div className="pt-2 border-t border-neutral-100 dark:border-zinc-800">
                    <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
                      Patient Guidance Note
                    </span>
                    <p className="text-neutral-700 dark:text-zinc-300 italic">
                      {appointment.operational_notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pt-1 flex-wrap">
                <Link
                  href={lHref('/appointments')}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <span>Request Alternate Clinic Slot</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href="tel:051111122333"
                  className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-1.5"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Call Reception (051-111-122-333)</span>
                </a>
              </div>
            </div>
          )}

          {/* Render Digital OPD Token Pass if Confirmed or Checked In */}
          {(appointment.status === 'confirmed' ||
            appointment.status === 'checked_in' ||
            appointment.status === 'pending_confirmation') && (
            <div className="pt-2 space-y-4">
              <DigitalOpdToken data={appointment} locale={locale} />
              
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
                      <span>{isUrdu ? 'اپوائنٹمنٹ تبدیل یا منسوخ کریں' : 'Need to reschedule or cancel this consultation?'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )
                })()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
