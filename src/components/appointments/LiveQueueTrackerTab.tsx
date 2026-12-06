'use client'

import React, { useState, useEffect } from 'react'
import {
  Search,
  Clock,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Stethoscope,
  Activity,
  Calendar,
  MapPin,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface LiveQueueTrackerTabProps {
  locale: string
  initialReference?: string
}

export function LiveQueueTrackerTab({ locale, initialReference }: LiveQueueTrackerTabProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const [searchRef, setSearchRef] = useState<string>(initialReference || '')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [queueData, setQueueData] = useState<any | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Auto-fetch if initialReference is passed
  useEffect(() => {
    if (initialReference) {
      handleSearch(initialReference)
    }
  }, [initialReference])

  async function handleSearch(refQuery?: string) {
    const targetRef = (refQuery || searchRef).trim().toUpperCase()
    if (!targetRef) {
      setError(isUrdu ? 'براہ کرم اپنا ریفرنس نمبر درج کریں۔' : 'Please enter your appointment reference code.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/appointments/live-queue?ref=${encodeURIComponent(targetRef)}`)
      const json = await res.json()

      if (!res.ok || !json.success) {
        throw new Error(
          json.error ||
            (isUrdu
              ? 'ریفرنس نمبر کے مطابق کوئی ریکارڈ نہیں ملا۔ براہ کرم تصدیق فرمائیں۔'
              : 'No appointment found matching this reference. Please check your token slip.')
        )
      }

      setQueueData(json.data)
      setLastUpdated(new Date())
    } catch (err: any) {
      setError(err.message)
      setQueueData(null)
    } finally {
      setLoading(false)
    }
  }

  function formatTime(isoStr: string) {
    if (!isoStr) return '--:--'
    try {
      const d = new Date(isoStr)
      return d.toLocaleTimeString(isUrdu ? 'ur-PK' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    } catch {
      return isoStr
    }
  }

  const appt = queueData?.appointment
  const session = queueData?.clinic_session
  const metrics = queueData?.queue_metrics

  return (
    <div className={cn('p-6 sm:p-10 space-y-6', isRTL && 'text-right')} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 dark:border-zinc-800 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
            <Activity className="h-6 w-6 text-[#0B4F9E] dark:text-sky-400" />
            <span>{isUrdu ? 'لائیو کلینک قطار و شیڈول کی صورتحال' : 'Live Clinic Queue & Schedule Status'}</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1 max-w-xl">
            {isUrdu
              ? 'اپنا اپوائنٹمنٹ ریفرنس درج کر کے اپنے معالج کی آمد کا وقت، کلینک کی موجودہ تاخیر، اور متوقع معائنہ وقت معلوم کریں۔'
              : 'Track doctor arrival status, real-time clinic delays, and estimated consultation times.'}
          </p>
        </div>

        {lastUpdated && (
          <button
            type="button"
            onClick={() => handleSearch()}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-50 dark:hover:bg-zinc-700 text-xs font-bold text-neutral-700 dark:text-zinc-200 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin text-[#0B4F9E]')} />
            <span>{isUrdu ? 'تازہ کریں' : 'Refresh'}</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="max-w-xl mx-auto">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSearch()
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className={cn('h-4 w-4 absolute top-1/2 -translate-y-1/2 text-neutral-400', isRTL ? 'right-3.5' : 'left-3.5')} />
            <input
              type="text"
              value={searchRef}
              onChange={(e) => setSearchRef(e.target.value.toUpperCase())}
              placeholder={isUrdu ? 'مثال: RZ-2026-ABCD' : 'Enter Reference (e.g. RZ-2026-ABCD)'}
              className={cn(
                'w-full py-3 text-xs sm:text-sm rounded-2xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]',
                isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'
              )}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !searchRef.trim()}
            className="px-6 py-3 rounded-2xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{isUrdu ? 'تلاش جاری ہے...' : 'Checking...'}</span>
              </>
            ) : (
              <>
                <Activity className="h-4 w-4" />
                <span>{isUrdu ? 'قطار معلوم کریں' : 'Track Queue'}</span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Telemetry Dashboard Result */}
      {queueData && (
        <div className="space-y-6 pt-2 animate-in fade-in duration-200">
          {/* Emergency Departure Advisory Banner */}
          {metrics?.is_emergency_leave && (
            <div className="p-5 sm:p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-500/40 text-rose-900 dark:text-rose-100 shadow-md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-rose-600 text-white">
                      {isUrdu ? 'ہنگامی اطلاع' : 'URGENT RESCHEDULE ADVISORY'}
                    </span>
                    <span className="text-xs text-rose-700 dark:text-rose-300 font-semibold">
                      {session?.doctor_name}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-lg font-extrabold text-rose-900 dark:text-white leading-snug">
                    {isUrdu
                      ? 'ڈاکٹر کو ایمرجنسی آپریشن کے لیے طلب کر لیا گیا ہے'
                      : 'Doctor Called for Urgent Emergency Medical Procedure'}
                  </h4>
                  <p className="text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
                    {metrics.emergency_advisory ||
                      (isUrdu
                        ? 'ڈاکٹر صاحب ہنگامی سرجری کے لیے او ٹی طلب کیے گئے ہیں۔ آپ کی اپوائنٹمنٹ کو ترجیحی بنیادوں پر ری شیڈول کیا جا رہا ہے۔ براہ کرم استقبالیہ پر رابطہ کریں یا واٹس ایپ کے ذریعے نیا وقت حاصل کریں۔'
                        : 'Doctor was called to an emergency surgical case in the OT. Your booking is placed on highest priority for immediate rescheduling. Please contact our reception desk below.')}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a
                      href="tel:051111122333"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors flex items-center gap-2"
                    >
                      <Phone className="h-4 w-4" />
                      <span>{isUrdu ? 'استقبالیہ کال: 051111122333' : 'Call Reception: 051-111-122-333'}</span>
                    </a>
                    <a
                      href="https://wa.me/923000000000?text=Assalam-o-Alaikum,%20my%20appointment%20was%20disrupted%20due%20to%20doctor%20emergency.%20Please%20reschedule%20me."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-2"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{isUrdu ? 'واٹس ایپ ترجیحی سپورٹ' : 'Priority WhatsApp Desk'}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Key Telemetry Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Live Doctor Status */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-sm space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                {isUrdu ? 'معالج کی دستیابی' : 'Consultant Status'}
              </span>
              <div className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-[#0B4F9E] dark:text-sky-400" />
                <span className="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-zinc-100">
                  {session?.doctor_name}
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                {metrics?.doctor_delayed ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    <span>{isUrdu ? `${metrics.delay_minutes} منٹ تاخیر` : `Delayed +${metrics.delay_minutes}m`}</span>
                  </span>
                ) : metrics?.is_emergency_leave ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                    <span>{isUrdu ? 'ہنگامی چھٹی' : 'Emergency Closed'}</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{isUrdu ? 'کلینک وقت پر فعال' : 'Running On-Time'}</span>
                  </span>
                )}
              </div>
              {session?.status_reason && (
                <p className="text-[11px] text-neutral-500 dark:text-zinc-400 italic pt-1">
                  &ldquo;{session.status_reason}&rdquo;
                </p>
              )}
            </div>

            {/* Card 2: Currently Serving Token */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-sm space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                {isUrdu ? 'اس وقت زیرِ معائنہ ٹوکن' : 'Now Serving in Room'}
              </span>
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                <span className="font-mono font-extrabold text-lg sm:text-xl text-purple-600 dark:text-purple-400">
                  {metrics?.currently_serving_token || (isUrdu ? 'کلینک تیاری میں ہے' : 'Preparing OPD')}
                </span>
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
                <span>{isUrdu ? 'کمرہ نمبر:' : 'Location:'} </span>
                <strong className="text-neutral-800 dark:text-zinc-200">{session?.room_number}</strong>
              </div>
            </div>

            {/* Card 3: Patients Ahead */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-sm space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                {isUrdu ? 'آپ سے پہلے مریض' : 'Patients Ahead in Queue'}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-zinc-100">
                  {metrics?.patients_ahead ?? 0}
                </span>
                <span className="text-xs text-neutral-500 font-semibold">
                  {isUrdu ? 'افراد قطار میں ہیں' : 'patient(s) ahead'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                {isUrdu
                  ? 'اندازاً وقت انتظار:'
                  : 'Est. remaining wait:'}{' '}
                <strong className="text-neutral-800 dark:text-zinc-200">
                  ~{metrics?.estimated_wait_minutes ?? 0} {isUrdu ? 'منٹ' : 'mins'}
                </strong>
              </p>
            </div>

            {/* Card 4: Dynamic Estimated Start Time */}
            <div className="p-5 rounded-3xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/60 shadow-sm space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400 block">
                {isUrdu ? 'متوقع معائنہ وقت (ریئل ٹائم)' : 'Estimated Consultation'}
              </span>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#0B4F9E] dark:text-sky-400" />
                <span className="font-extrabold text-xl sm:text-2xl text-[#0B4F9E] dark:text-sky-300 font-mono">
                  {appt ? formatTime(appt.estimated_start_time) : '--:--'}
                </span>
              </div>
              {appt && metrics?.doctor_delayed && (
                <div className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                  {isUrdu
                    ? `اصل وقت: ${formatTime(appt.scheduled_start_time)} (+${metrics.delay_minutes} منٹ تاخیر شامل)`
                    : `Original: ${formatTime(appt.scheduled_start_time)} (+${metrics.delay_minutes}m drift)`}
                </div>
              )}
            </div>
          </div>

          {/* Appointment Snapshot Bar */}
          {appt && (
            <div className="p-4 sm:p-5 rounded-3xl bg-neutral-100 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <span className="text-neutral-500 block font-semibold">
                  {isUrdu ? 'مریض کا نام' : 'Patient Name'}:
                </span>
                <strong className="text-neutral-900 dark:text-zinc-100 text-sm">{appt.patient_name}</strong>
              </div>

              <div>
                <span className="text-neutral-500 block font-semibold">
                  {isUrdu ? 'ریفرنس و ٹوکن کوڈ' : 'Reference & Token'}:
                </span>
                <strong className="font-mono text-[#0B4F9E] dark:text-sky-400 text-sm">
                  {appt.public_reference} · {appt.token_number}
                </strong>
              </div>

              <div>
                <span className="text-neutral-500 block font-semibold">
                  {isUrdu ? 'شعبہ' : 'Department'}:
                </span>
                <strong className="text-neutral-800 dark:text-zinc-200">{appt.department_name}</strong>
              </div>

              <div>
                <span className="text-neutral-500 block font-semibold">
                  {isUrdu ? 'کلینک کا کمرہ' : 'Consultation Room'}:
                </span>
                <strong className="text-neutral-800 dark:text-zinc-200">{appt.room_number}</strong>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
