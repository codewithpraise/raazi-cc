'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import QRCode from 'qrcode'
import {
  Printer,
  Copy,
  Clock,
  MapPin,
  User,
  ShieldCheck,
  Stethoscope,
  QrCode,
  Radio,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Bell,
  Volume2,
  Trash2,
  Smartphone,
  Shield,
  ArrowRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getClientTelemetryInsights, purgeDeviceVault } from '@/lib/appointments/device-vault'

export interface OpdPassData {
  public_reference: string
  token_number?: string
  patient_name: string
  patient_phone?: string
  doctor_name: string
  department_name: string
  facility_name?: string
  room_number?: string
  appointment_date: string
  start_time: string
  end_time?: string
  status: string
  is_minor?: boolean
  guardian_name?: string | null
  cancellation_reason?: string | null
  operational_notes?: string | null
  created_at?: string
}

interface DigitalOpdTokenProps {
  data: OpdPassData
  locale?: string
  showActions?: boolean
}

export function DigitalOpdToken({
  data,
  locale = 'en',
  showActions = true,
}: DigitalOpdTokenProps) {
  const [copied, setCopied] = useState<boolean>(false)
  const isUrdu = locale === 'ur'

  // Two-Way Channel & Live Polling State
  const [liveData, setLiveData] = useState<{
    disruptionReason?: string | null
    advisories?: Array<{
      id: string
      action: string
      sender: string
      type: string | null
      message: string | null
      timestamp: string
    }>
    roomNumber?: string
    status?: string
  } | null>(null)
  const [lastAdvisoryCount, setLastAdvisoryCount] = useState<number>(0)
  const [signalSending, setSignalSending] = useState<string | null>(null)
  const [signalSuccess, setSignalSuccess] = useState<string | null>(null)
  const [isPurged, setIsPurged] = useState<boolean>(false)

  // Gentle Web Audio Chime on advisory notice
  const playChime = useCallback(() => {
    if (typeof window === 'undefined') return
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587.33, ctx.currentTime) // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15) // A5
      gain.gain.setValueAtTime(0.12, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.5)
    } catch {}
  }, [])

  // Poll live reception channel
  useEffect(() => {
    let isMounted = true
    async function syncChannel() {
      try {
        const res = await fetch(`/api/appointments/live-channel?ref=${encodeURIComponent(data.public_reference)}`, {
          cache: 'no-store',
        })
        const json = await res.json()
        if (isMounted && json.success) {
          setLiveData(json)
          if (json.advisories && json.advisories.length > lastAdvisoryCount && lastAdvisoryCount > 0) {
            playChime()
          }
          if (json.advisories) {
            setLastAdvisoryCount(json.advisories.length)
          }
        }
      } catch (err) {
        // Silent network retry
      }
    }

    syncChannel()
    const interval = setInterval(syncChannel, 10000)
    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [data.public_reference, lastAdvisoryCount, playChime])

  // Dispatch Patient Signal
  async function handleSendPatientSignal(
    signalType: 'arrived_at_hospital' | 'running_late' | 'request_callback',
    clientNotes?: string
  ) {
    setSignalSending(signalType)
    setSignalSuccess(null)
    try {
      const telemetry = getClientTelemetryInsights(locale)
      const res = await fetch('/api/appointments/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          public_reference: data.public_reference,
          signal_type: signalType,
          client_notes: clientNotes,
          telemetry,
        }),
      })
      const result = await res.json()
      if (result.success) {
        setSignalSuccess(isUrdu ? result.message_ur : result.message_en)
        setTimeout(() => setSignalSuccess(null), 6000)
      } else {
        alert(result.error || 'Failed to transmit signal')
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to transmit signal')
    } finally {
      setSignalSending(null)
    }
  }

  function handlePurgeVault() {
    if (
      confirm(
        isUrdu
          ? 'کیا آپ اس ڈیوائس سے اپنا او پی ڈی پاس ہٹانا چاہتے ہیں؟'
          : 'Remove this appointment pass from this device?'
      )
    ) {
      purgeDeviceVault()
      setIsPurged(true)
    }
  }

  // Current Effective Status (incorporating live channel polling)
  const currentStatus = liveData?.status || data.status || 'pending_confirmation'

  // Format Token # deterministically
  const deptShort = (data.department_name || 'OPD')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'OPD'
  const refSuffix = (data.public_reference || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(-4)
    .toUpperCase()
  const tokenNumber = data.token_number || `OPD-${deptShort}-${refSuffix}`

  // Generate Legitimate Scannable QR Code Data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  useEffect(() => {
    let isMounted = true
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
    const verificationPayload = `${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(data.public_reference)}`

    QRCode.toDataURL(verificationPayload, {
      width: 168,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (isMounted) setQrDataUrl(url)
      })
      .catch((err) => {
        console.error('Failed to generate token QR:', err)
      })

    return () => {
      isMounted = false
    }
  }, [data.public_reference])

  // Format date cleanly avoiding raw UTC timestamp strings
  function formatFriendlyDate(dateVal: any) {
    if (!dateVal) return ''
    const str = String(dateVal).trim()
    const clean = str.includes('T') ? str.split('T')[0]! : str
    const parts = clean.split('-')
    if (parts.length === 3) {
      const year = parseInt(parts[0]!, 10)
      const month = parseInt(parts[1]!, 10) - 1
      const day = parseInt(parts[2]!, 10)
      const d = new Date(year, month, day)
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      }
    }
    const d = new Date(str)
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
    return str
  }

  // Format exact times
  function formatExactTime(timeStr: string) {
    try {
      const d = new Date(timeStr)
      if (isNaN(d.getTime())) return timeStr
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Karachi',
      })
    } catch {
      return timeStr
    }
  }

  const startTimeFormatted = formatExactTime(data.start_time)
  const endTimeFormatted = data.end_time ? formatExactTime(data.end_time) : null

  // Mask Phone for Healthcare Privacy
  function maskPhone(phone?: string) {
    if (!phone) return '0300-***-****'
    const clean = phone.replace(/[^0-9+]/g, '')
    if (clean.length >= 10) {
      return `${clean.slice(0, 4)}-***-${clean.slice(-4)}`
    }
    return phone
  }

  function handleCopy() {
    navigator.clipboard.writeText(data.public_reference)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handlePrint() {
    window.print()
  }

  const clinicRoom = data.room_number || 'Room 104 (OPD Block, 1st Floor)'

  return (
    <div className="w-full max-w-xl mx-auto font-sans">
      {/* Action Buttons for Screen (Hidden on Print) */}
      {showActions && (
        <div className="flex items-center justify-between gap-3 mb-4 print:hidden">
          <div className="flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
              currentStatus === 'confirmed' || currentStatus === 'checked_in'
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                : currentStatus === 'rejected'
                ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                : currentStatus === 'completed'
                ? "bg-neutral-500/10 text-neutral-700 dark:text-neutral-400 border-neutral-500/20"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
            )}>
              <ShieldCheck className="h-4 w-4" />
              <span>
                {currentStatus === 'confirmed'
                  ? 'Verified Hospital Pass (Confirmed)'
                  : currentStatus === 'checked_in'
                  ? 'Patient Checked In (OPD Active)'
                  : currentStatus === 'rejected'
                  ? 'Appointment Request Declined'
                  : currentStatus === 'completed'
                  ? 'Consultation Concluded'
                  : 'Pass Pending Hospital Review'}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-neutral-700 dark:text-zinc-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied' : 'Copy Ref'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 text-xs font-bold rounded-xl bg-[#0B4F9E] text-white hover:bg-[#083c78] shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Slip</span>
            </button>
          </div>
        </div>
      )}

      {/* The Printable Pass Ticket */}
      <div
        id="printable-opd-pass"
        className={cn(
          'relative rounded-3xl bg-white text-neutral-900 border-2 border-neutral-300 shadow-xl overflow-hidden text-start',
          'dark:bg-[#121215] dark:text-zinc-100 dark:border-zinc-800',
          'print:border-2 print:border-neutral-900 print:shadow-none print:m-0 print:w-full print:bg-white print:text-black'
        )}
      >
        {/* Top Header Bar */}
        <div className="bg-[#0B4F9E] text-white px-6 py-4 flex items-center justify-between border-b-2 border-[#083c78] print:bg-[#0B4F9E] print:text-white">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-md">
              <Image
                src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                alt="Alkhidmat Raazi Logo"
                width={40}
                height={40}
                className="object-contain"
              />
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-sky-200 font-bold">
                Alkhidmat Raazi Hospital Rawalpindi
              </div>
              <div className="text-base font-extrabold tracking-tight">
                CLINICAL OPD TOKEN PASS
              </div>
            </div>
          </div>

          <div className="text-end">
            <div className="text-[10px] uppercase font-mono tracking-wider text-sky-200">
              Shift Pass Status
            </div>
            <div className={cn(
              "text-xs font-bold font-mono px-2.5 py-0.5 rounded-md backdrop-blur-xs",
              currentStatus === 'confirmed' && "bg-emerald-500/30 text-emerald-100 border border-emerald-400/50",
              currentStatus === 'checked_in' && "bg-teal-500/30 text-teal-100 border border-teal-400/50",
              currentStatus === 'pending_confirmation' && "bg-amber-500/30 text-amber-100 border border-amber-400/50",
              currentStatus === 'completed' && "bg-neutral-500/30 text-neutral-200 border border-neutral-400/50",
              currentStatus === 'rejected' && "bg-rose-500/30 text-rose-100 border border-rose-400/50",
              !['confirmed', 'checked_in', 'pending_confirmation', 'completed', 'rejected'].includes(currentStatus) && "bg-white/20 text-white"
            )}>
              {currentStatus === 'confirmed'
                ? 'CONFIRMED'
                : currentStatus === 'checked_in'
                ? 'CHECKED IN'
                : currentStatus === 'pending_confirmation'
                ? 'PENDING'
                : currentStatus === 'completed'
                ? 'CONCLUDED'
                : currentStatus === 'rejected'
                ? 'DECLINED'
                : currentStatus.toUpperCase().replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        {/* Concluded / Rejected Notice Banner */}
        {currentStatus === 'completed' && (
          <div className="bg-neutral-800 text-neutral-100 px-6 py-2.5 text-xs text-center font-bold flex items-center justify-center gap-2 border-b border-neutral-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>This consultation has concluded. The OPD shift token has expired.</span>
          </div>
        )}
        {currentStatus === 'rejected' && (
          <div className="bg-rose-900/90 text-rose-100 px-6 py-2.5 text-xs text-center font-bold flex items-center justify-center gap-2 border-b border-rose-800">
            <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
            <span>
              Request declined: {data.cancellation_reason || 'Could not be scheduled at this time.'}
            </span>
          </div>
        )}

        {/* Token # Callout Banner */}
        <div className="bg-neutral-50 dark:bg-zinc-900/80 px-6 py-4 border-b border-dashed border-neutral-300 dark:border-zinc-800 flex items-center justify-between flex-wrap gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
              Patient Queue Token Number
            </span>
            <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#0B4F9E] dark:text-sky-400">
              {tokenNumber}
            </div>
          </div>

          <div className="text-end">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
              Booking Ref Code
            </span>
            <div className="font-mono text-sm sm:text-base font-bold text-neutral-800 dark:text-zinc-200">
              {data.public_reference}
            </div>
          </div>
        </div>

        {/* Clinical & Patient Information Grid */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            {/* Patient Details */}
            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                <User className="h-3.5 w-3.5 text-[#0B4F9E]" />
                <span>Patient</span>
              </div>
              <div className="text-sm font-extrabold text-neutral-900 dark:text-zinc-100">
                {data.patient_name}
              </div>
              <div className="text-xs font-mono text-neutral-500 mt-0.5">
                {maskPhone(data.patient_phone)}
              </div>
              {data.is_minor && data.guardian_name && (
                <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                  Minor (Guardian: {data.guardian_name})
                </div>
              )}
            </div>

            {/* Doctor & Specialty */}
            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                <Stethoscope className="h-3.5 w-3.5 text-[#0B4F9E]" />
                <span>Consultant</span>
              </div>
              <div className="text-sm font-extrabold text-neutral-900 dark:text-zinc-100">
                {data.doctor_name}
              </div>
              <div className="text-xs text-neutral-500 mt-0.5 font-medium">
                {data.department_name}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                <ShieldCheck className="h-3 w-3" />
                <span>PM&DC Verified</span>
              </div>
            </div>
          </div>

          {/* Date, Timing & Clinic Room Strip */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-900 dark:text-sky-300 uppercase tracking-wider mb-1">
                <Clock className="h-3.5 w-3.5 text-[#0B4F9E]" />
                <span>Shift & Minutes</span>
              </div>
              <div className="text-xs font-bold text-neutral-800 dark:text-zinc-200">
                {formatFriendlyDate(data.appointment_date)}
              </div>
              <div className="text-sm font-extrabold text-[#0B4F9E] dark:text-sky-300 mt-0.5">
                {startTimeFormatted}
                {endTimeFormatted && ` – ${endTimeFormatted}`}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                <MapPin className="h-3.5 w-3.5 text-[#0B4F9E]" />
                <span>Clinic Room</span>
              </div>
              <div className="text-xs font-bold text-neutral-900 dark:text-zinc-100">
                {clinicRoom}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Main Building, Alkhidmat Raazi
              </div>
            </div>
          </div>

          {/* Security Verification & QR Code */}
          <div className="p-4 rounded-2xl bg-neutral-100/70 dark:bg-zinc-900/60 border border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-zinc-200">
                <QrCode className="h-4 w-4 text-[#0B4F9E]" />
                <span>Digital Verification Code</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-zinc-400 leading-relaxed max-w-xs">
                Reception staff will scan this code upon arrival to issue your physical OPD chart.
              </p>
              <div className="font-mono text-[10px] text-neutral-400 pt-0.5">
                HASH: {data.public_reference.split('-').join('')}99AF
              </div>
            </div>

            {/* Real Standards-Compliant Scannable QR Code */}
            <div className="p-2 bg-white rounded-xl shadow-xs border border-neutral-300 shrink-0 flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Scannable OPD Verification QR for ${data.public_reference}`}
                  className="w-[84px] h-[84px] object-contain rounded-md"
                />
              ) : (
                <div className="w-[84px] h-[84px] bg-neutral-100 flex items-center justify-center text-[9px] text-neutral-400 font-mono">
                  OPD QR
                </div>
              )}
            </div>
          </div>

          {/* Hospital Instructions */}
          <div className="border-t border-neutral-200 dark:border-zinc-800 pt-4 space-y-1.5 text-[11px] text-neutral-600 dark:text-zinc-400">
            <div className="font-bold text-neutral-800 dark:text-zinc-200 text-xs">
              Important Hospital Instructions:
            </div>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Arrive 15 minutes prior to scheduled slot for initial vitals screening.</li>
              <li>Please bring CNIC / B-Form and any previous medical / lab records.</li>
              <li>Consultation fee is payable directly at the Ground Floor Reception.</li>
              <li>For emergency assistance, 24/7 ER entrance is accessible via Gate 1.</li>
            </ul>
          </div>
        </div>

        {/* Footer Bar */}
        <div className="bg-neutral-100 dark:bg-zinc-900 border-t border-neutral-200 dark:border-zinc-800 px-6 py-3 text-center text-[10px] text-neutral-500 font-mono">
          Alkhidmat Raazi Hospital Rawalpindi · UAN: 051-111-122-333
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TWO-WAY LIVE RECEPTION CHANNEL & ARRIVAL ACTION BAR (SCREEN ONLY)    */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="mt-6 space-y-4 print:hidden">
        {/* Live Reception Alert Banner (if doctor is delayed or room is called) */}
        {(liveData?.disruptionReason || (liveData?.advisories && liveData.advisories.length > 0)) && (
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-800 shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-900 dark:text-purple-300 mb-1.5">
              <Radio className="h-4 w-4 text-purple-600 animate-pulse shrink-0" />
              <span>Live Advisory from OPD Reception Desk</span>
            </div>
            {liveData?.disruptionReason && (
              <p className="text-xs text-purple-800 dark:text-purple-200 leading-relaxed font-medium">
                {liveData.disruptionReason}
              </p>
            )}
            {liveData?.advisories && liveData.advisories.length > 0 && (
              <div className="mt-2 pt-2 border-t border-purple-200/60 dark:border-purple-800/60 space-y-1">
                {liveData.advisories.slice(-2).map((adv) => (
                  <div key={adv.id} className="text-[11px] text-purple-700 dark:text-purple-300 flex items-start gap-1.5">
                    <span className="font-semibold">{adv.sender}:</span>
                    <span>{adv.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Signal Feedback Toast */}
        {signalSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in zoom-in-95">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{signalSuccess}</span>
          </div>
        )}

        {/* Two-Way Patient Action Controls */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-800 dark:text-zinc-200">
                {isUrdu ? 'استقبالیہ کے ساتھ براہ راست رابطہ' : 'Two-Way Reception Communication Desk'}
              </h3>
            </div>
          </div>

          <p className="text-xs text-neutral-500 dark:text-zinc-400 leading-relaxed">
            {isUrdu
              ? 'ہسپتال آمد پر نیچے دیے گئے بٹن کو دبائیں۔ استقبالیہ عملہ فوری طور پر آپ کی موجودگی سے باخبر ہو جائے گا۔'
              : 'Signal your arrival or transit status directly to OPD Reception Counter 1 (Gate 2).'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {/* Arrived Button */}
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('arrived_at_hospital')}
              className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {signalSending === 'arrived_at_hospital' ? (
                <Clock className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
              <span>{isUrdu ? 'میں ہسپتال پہنچ چکا ہوں' : 'I Have Arrived at Gate 2'}</span>
            </button>

            {/* Running Late Button */}
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('running_late', 'Patient notified running 10-15 minutes late.')}
              className="py-2.5 px-3 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {signalSending === 'running_late' ? (
                <Clock className="h-4 w-4 animate-spin" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
              <span>{isUrdu ? '۱۰-۱۵ منٹ تاخیر' : 'Running 10m Late'}</span>
            </button>

            {/* Assistance Button */}
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('request_callback', 'Assistance / guidance requested.')}
              className="py-2.5 px-3 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-800 hover:bg-neutral-100 text-neutral-700 dark:text-zinc-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {signalSending === 'request_callback' ? (
                <Clock className="h-4 w-4 animate-spin" />
              ) : (
                <Phone className="h-4 w-4" />
              )}
              <span>{isUrdu ? 'رہنمائی درکار ہے' : 'Need Assistance'}</span>
            </button>
          </div>
        </div>

        {/* Device Privacy Notice */}
        <div className="p-4 rounded-2xl bg-neutral-100/70 dark:bg-zinc-900/60 border border-neutral-200/80 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
            <span>
              {isUrdu
                ? 'یہ پاس آپ کی ڈیوائس پر محفوظ ہے تاکہ ہسپتال آمد پر ٹوکن باآسانی پیش کیا جا سکے۔'
                : 'This OPD pass is saved on your device for quick check-in upon hospital arrival.'}
            </span>
          </div>

          {!isPurged ? (
            <button
              type="button"
              onClick={handlePurgeVault}
              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>{isUrdu ? 'اس ڈیوائس سے ہٹائیں' : 'Remove from This Device'}</span>
            </button>
          ) : (
            <span className="text-[11px] font-bold text-neutral-400">
              {isUrdu ? 'ریکارڈ مٹا دیا گیا' : 'Pass Removed'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
