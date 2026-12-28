'use client'

import React, { useState, useEffect, useCallback } from 'react'
import QRCode from 'qrcode'
import {
  Printer,
  Copy,
  Download,
  MapPin,
  Clock,
  Phone,
  Radio,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Smartphone,
  ShieldCheck,
  CalendarPlus,
  MessageCircle,
  Navigation,
  ChevronDown,
  ChevronUp,
  Accessibility,
  ClipboardCheck,
  Star,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getClientTelemetryInsights, purgeDeviceVault } from '@/lib/appointments/device-vault'
import {
  DEFAULT_PDF_RECEIPT_CONFIG,
  exportHospitalReceiptSlipsPdf,
  type PdfReceiptConfig,
} from '@/lib/appointments/appointment-pdf'
import {
  downloadAppointmentIcs,
  buildWhatsAppShareUrl,
  getVerifiedBuildingWayfinding,
  getPreVisitChecklist,
  ACCESSIBILITY_OPTIONS,
} from '@/lib/appointments/patient-helpers'

export interface OpdPassData {
  public_reference: string
  queue_seq?: number | null
  token_number?: string
  token_code?: string
  receipt_number?: string | null
  visit_number?: string | null
  mr_number?: string | null
  patient_title?: string | null
  patient_name: string
  guardian_relation?: string | null
  guardian_name?: string | null
  age_display?: string | null
  gender?: string | null
  cnic?: string | null
  is_guardian_cnic?: boolean
  patient_phone?: string
  patient_phone_e164?: string
  patient_type?: string | null
  address?: string | null
  doctor_name: string
  department_name: string
  facility_name?: string
  building_code?: string | null
  building_name?: string | null
  room_number?: string
  fee_display?: string | null
  appointment_date: string
  start_time: string
  end_time?: string
  status: string
  booking_source?: string
  created_by_user?: string | null
  is_minor?: boolean
  accessibility_needs?: string[]
  priority_flag?: boolean
  cancellation_reason?: string | null
  operational_notes?: string | null
  created_at?: string
}

interface DigitalOpdTokenProps {
  data: OpdPassData
  locale?: string
  showActions?: boolean
  receiptConfig?: Partial<PdfReceiptConfig>
  /** Staff/print view displays full unmasked phone & CNIC; public shared views can mask slightly. */
  isStaffView?: boolean
}

export function DigitalOpdToken({
  data,
  locale = 'en',
  showActions = true,
  receiptConfig,
  isStaffView = false,
}: DigitalOpdTokenProps) {
  const cfg: PdfReceiptConfig = { ...DEFAULT_PDF_RECEIPT_CONFIG, ...(receiptConfig || {}) }
  const [copied, setCopied] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const isUrdu = locale === 'ur'

  const [liveData, setLiveData] = useState<{
    disruptionReason?: string | null
    advisories?: Array<{ id: string; action: string; sender: string; type: string | null; message: string | null; timestamp: string }>
    roomNumber?: string
    status?: string
    tokenNumber?: string
  } | null>(null)
  const [lastAdvisoryCount, setLastAdvisoryCount] = useState(0)
  const [signalSending, setSignalSending] = useState<string | null>(null)
  const [signalSuccess, setSignalSuccess] = useState<string | null>(null)
  const [isPurged, setIsPurged] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [showChecklist, setShowChecklist] = useState(false)
  const wayfinding = getVerifiedBuildingWayfinding(data.building_code)
  const checklist = getPreVisitChecklist(isUrdu)
  const timeFormatted = (() => {
    try {
      return new Date(data.start_time).toLocaleTimeString('en-US', {
        timeZone: 'Asia/Karachi',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    } catch {
      return data.start_time || ''
    }
  })()
  const trackingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${isUrdu ? '/ur' : ''}/appointments/track?ref=${encodeURIComponent(data.public_reference)}`
      : `https://alkhidmatraazi.com/appointments/track?ref=${encodeURIComponent(data.public_reference)}`
  const waShareUrl = buildWhatsAppShareUrl({
    reference: data.public_reference,
    tokenNumber: data.token_number || data.token_code,
    doctorName: data.doctor_name,
    departmentName: data.department_name,
    appointmentDate: data.appointment_date,
    timeLabel: timeFormatted,
    buildingCode: data.building_code,
    buildingName: wayfinding?.nameEn || data.building_name,
    mapsUrl: wayfinding?.mapsUrl || null,
    trackingUrl,
    locale,
  })

  const playChime = useCallback(() => {
    if (typeof window === 'undefined') return
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587.33, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15)
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.45)
    } catch {}
  }, [])

  useEffect(() => {
    let isMounted = true
    async function syncChannel() {
      try {
        const res = await fetch(`/api/appointments/live-channel?ref=${encodeURIComponent(data.public_reference)}`, { cache: 'no-store' })
        const json = await res.json()
        if (isMounted && json.success) {
          setLiveData(json)
          if (json.advisories && json.advisories.length > lastAdvisoryCount && lastAdvisoryCount > 0) {
            playChime()
          }
          if (json.advisories) setLastAdvisoryCount(json.advisories.length)
        }
      } catch {}
    }
    syncChannel()
    const interval = setInterval(syncChannel, 12000)
    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [data.public_reference, lastAdvisoryCount, playChime])

  useEffect(() => {
    let isMounted = true
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
    const qrPayload = `${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(data.public_reference)}`
    QRCode.toDataURL(qrPayload, {
      width: 148,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => {
        if (isMounted) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [data.public_reference])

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
      }
    } catch {} finally {
      setSignalSending(null)
    }
  }

  function handlePurgeVault() {
    if (confirm(isUrdu ? 'کیا آپ اس ڈیوائس سے اپنا او پی ڈی پاس ہٹانا چاہتے ہیں؟' : 'Remove this appointment pass from this device?')) {
      purgeDeviceVault()
      setIsPurged(true)
    }
  }

  async function handleDownloadPdf() {
    setDownloadingPdf(true)
    try {
      await exportHospitalReceiptSlipsPdf(
        [
          {
            public_reference: data.public_reference,
            token_number: tokenDisplay,
            receipt_number: data.receipt_number || data.public_reference,
            visit_number: data.visit_number || data.public_reference,
            mr_number: data.mr_number || 'New Patient',
            patient_title: data.patient_title || '',
            patient_name: data.patient_name,
            guardian_relation: data.guardian_relation || 'S/O',
            guardian_name: data.guardian_name || '',
            age_display: data.age_display || '—',
            gender: data.gender || '—',
            cnic: data.cnic || '—',
            patient_phone_e164: rawPhone,
            patient_type: data.patient_type || 'General',
            address: data.address || '',
            department_name_snapshot: data.department_name,
            doctor_name_snapshot: data.doctor_name,
            room_number: clinicRoom,
            fee_display: data.fee_display || cfg.defaultFeeLabel,
            appointment_date: data.appointment_date,
            start_time: data.start_time,
            status: currentStatus,
            created_by_user: data.created_by_user || 'Online Booking Portal',
          },
        ],
        cfg,
        `raazi-receipt-${data.public_reference}.pdf`
      )
    } finally {
      setDownloadingPdf(false)
    }
  }

  const currentStatus = liveData?.status || data.status || 'pending_confirmation'
  const tokenDisplay =
    liveData?.tokenNumber ||
    data.token_number ||
    (data.queue_seq ? String(data.queue_seq).padStart(2, '0') : data.public_reference.slice(-4))
  const rawPhone = data.patient_phone_e164 || data.patient_phone || ''
  const clinicRoom = liveData?.roomNumber || data.room_number || ''
  const displayFee = data.fee_display || cfg.defaultFeeLabel

  function formatDateTime(dateStr: string, timeStr: string) {
    let dLabel = dateStr
    try {
      const clean = dateStr.includes('T') ? dateStr.split('T')[0]! : dateStr
      const [y, m, d] = clean.split('-').map(Number)
      if (y && m && d) {
        dLabel = new Date(y, m - 1, d).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      }
    } catch {}
    let tLabel = timeStr
    try {
      const dt = new Date(timeStr)
      if (!isNaN(dt.getTime())) {
        tLabel = dt.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Karachi',
        })
      }
    } catch {}
    return `${dLabel} , ${tLabel}`
  }

  const fullNameLine = [
    data.patient_title || '',
    data.patient_name,
  ]
    .filter(Boolean)
    .join(' ')
  const guardianSuffix = data.guardian_name
    ? `  ${data.guardian_relation || 'S/O'} ${data.guardian_name}`
    : ''

  const maskedPhone = isStaffView || !rawPhone
    ? rawPhone || '—'
    : rawPhone.length >= 10
      ? `${rawPhone.slice(0, 6)} ••• ${rawPhone.slice(-4)}`
      : rawPhone

  const maskedCnic = isStaffView || !data.cnic
    ? data.cnic || '—'
    : data.cnic.length >= 13
      ? `${data.cnic.slice(0, 6)}•••••••${data.cnic.slice(-2)}`
      : data.cnic

  const statusTone =
    currentStatus === 'confirmed' || currentStatus === 'checked_in'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
      : currentStatus === 'rejected'
        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
        : currentStatus === 'completed'
          ? 'bg-neutral-100 text-neutral-700 border-neutral-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
          : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'

  const statusText =
    currentStatus === 'confirmed'
      ? isUrdu ? 'تصدیق شدہ' : 'Confirmed'
      : currentStatus === 'checked_in'
        ? isUrdu ? 'حاضر' : 'Checked In'
        : currentStatus === 'rejected'
          ? isUrdu ? 'مسترد' : 'Declined'
          : currentStatus === 'completed'
            ? isUrdu ? 'مکمل' : 'Completed'
            : isUrdu ? 'زیرِ جائزہ' : 'Pending Review'

  return (
    <div className="w-full max-w-3xl mx-auto font-sans">
      {/* Compact Screen Actions Bar */}
      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border', statusTone)}>
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{statusText}</span>
            </span>
            <span className="text-xs font-mono text-neutral-500 dark:text-zinc-400">
              Ref: {data.public_reference}
            </span>
            {data.booking_source && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300 border border-neutral-200 dark:border-zinc-700">
                {data.booking_source === 'reception_walkin'
                  ? 'Walk-In'
                  : data.booking_source === 'reception_phone'
                    ? 'Phone Desk'
                    : 'Online'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadAppointmentIcs({
                  reference: data.public_reference,
                  tokenNumber: data.token_number || data.token_code,
                  doctorName: data.doctor_name,
                  departmentName: data.department_name,
                  startTimeIso: data.start_time,
                  endTimeIso: data.end_time,
                  buildingCode: data.building_code,
                  buildingName: wayfinding?.nameEn || data.building_name,
                  roomNumber: data.room_number,
                  mapsUrl: wayfinding?.mapsUrl || null,
                })
              }
              className="px-3 py-1.5 text-xs font-semibold rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Add to Phone / Google / Apple Calendar"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#0B4F9E]" />
              <span className="hidden sm:inline">{isUrdu ? 'کیلنڈر' : 'Calendar'}</span>
            </button>
            <a
              href={waShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-xs font-semibold rounded-full border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors flex items-center gap-1.5"
              title="Share token & directions on WhatsApp"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
            </a>
            {wayfinding?.mapsUrl ? (
              <a
                href={wayfinding.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-semibold rounded-full border border-sky-300 dark:border-sky-700 text-[#0B4F9E] dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors flex items-center gap-1.5"
                title={`Google Maps directions to ${wayfinding.code}`}
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{wayfinding.code} Map</span>
              </a>
            ) : data.building_code ? (
              <span className="px-2.5 py-1.5 text-[11px] font-semibold rounded-full border border-amber-300/70 text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30">
                {data.building_code} · Maps Pending
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(data.public_reference)
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied' : 'Copy Ref'}</span>
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-full border border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-500 dark:text-sky-300 hover:bg-[#0B4F9E]/5 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloadingPdf ? 'Generating...' : 'PDF Slip'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold rounded-full bg-[#121215] text-white hover:bg-[#0B4F9E] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* OFFICIAL ALKHIDMAT RAAZI HOSPITAL RECEIPT / TOKEN SLIP (HALF-A4)     */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      <div
        id="printable-opd-pass"
        dir="ltr"
        className="bg-white text-neutral-950 border border-neutral-300 shadow-sm print:border-0 print:shadow-none print:m-0 print:w-full rounded-xl overflow-hidden text-left font-serif"
      >
        {/* Top Letterhead: Red Raazi Logo | Center Address | Blue Alkhidmat Emblem */}
        <div className="px-5 sm:px-7 pt-4 pb-2 flex items-center justify-between gap-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
            {cfg.showLeftLogo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                alt="Alkhidmat Raazi Hospital"
                className="w-full h-full object-contain"
              />
            )}
          </div>

          <div className="text-center font-sans flex-1 min-w-0">
            <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-neutral-950 leading-tight">
              {cfg.hospitalName}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-800 mt-0.5">{cfg.address}</p>
            <p className="text-[11px] sm:text-xs text-neutral-700">{cfg.websiteAndSocial}</p>
            <p className="text-xs sm:text-sm font-medium text-neutral-900 tabular-nums">{cfg.uan}</p>
          </div>

          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
            {cfg.showRightLogo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/media/branding/alkhidmat-foundation-logo.png"
                alt="Alkhidmat Foundation Pakistan"
                className="w-full h-full object-contain"
              />
            )}
          </div>
        </div>

        {/* Status banner only when declined or concluded */}
        {(currentStatus === 'rejected' || currentStatus === 'completed') && (
          <div className={cn(
            'mx-5 sm:mx-7 mb-2 px-3 py-1.5 text-xs font-sans font-semibold flex items-center gap-2 rounded border',
            currentStatus === 'rejected' ? 'bg-rose-50 text-rose-800 border-rose-300' : 'bg-neutral-100 text-neutral-700 border-neutral-300'
          )}>
            {currentStatus === 'rejected' ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
            <span>
              {currentStatus === 'rejected'
                ? `Request declined: ${data.cancellation_reason || 'Please contact reception desk.'}`
                : 'Consultation concluded — token expired.'}
            </span>
          </div>
        )}

        {/* Token # / Hospital Receipt / Receipt # / Fee Strip */}
        <div className="px-5 sm:px-7 pt-2 pb-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-neutral-900 font-serif">
          <div className="text-lg sm:text-2xl font-bold tracking-tight tabular-nums">
            Token # <span className="inline-block w-3" />: <span className="font-black">{tokenDisplay}</span>
          </div>
          <div className="text-sm sm:text-base font-bold">
            Hospital Receipt{data.building_code ? ` · ${data.building_code}` : ''}
          </div>
          <div className="text-xs sm:text-sm tabular-nums">
            Receipt # : <span className="font-semibold">{data.receipt_number || data.public_reference}</span>
          </div>
          <div className="text-sm sm:text-base font-bold tabular-nums">
            Fee :{displayFee}
          </div>
        </div>

        {/* 2-Column Clinical & Patient Metadata */}
        <div className="px-5 sm:px-7 py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-x-6 gap-y-1 text-xs sm:text-[13px] leading-snug border-b-2 border-neutral-900">
          {/* Left Column */}
          <div className="sm:col-span-7 space-y-1">
            <div className="grid grid-cols-[100px_10px_1fr]">
              <span>Patient Name</span>
              <span>:</span>
              <span className="font-bold">
                {fullNameLine}
                {guardianSuffix && <span className="font-normal">{guardianSuffix}</span>}
              </span>
            </div>
            <div className="grid grid-cols-[100px_10px_1fr] tabular-nums">
              <span>Age</span>
              <span>:</span>
              <span className="flex flex-wrap gap-x-5">
                <span>{data.age_display || '—'}</span>
                <span>Gender :<span className="font-medium ml-1">{data.gender || '—'}</span></span>
              </span>
            </div>
            <div className="grid grid-cols-[100px_10px_1fr] tabular-nums">
              <span>Date time</span>
              <span>:</span>
              <span>{formatDateTime(data.appointment_date, data.start_time)}</span>
            </div>
            <div className="grid grid-cols-[100px_10px_1fr] tabular-nums">
              <span>Mobile #</span>
              <span>:</span>
              <span>{maskedPhone}</span>
            </div>
            <div className="grid grid-cols-[100px_10px_1fr]">
              <span>Patient Type</span>
              <span>:</span>
              <span>{data.patient_type || 'General'}</span>
            </div>
            <div className="grid grid-cols-[100px_10px_1fr]">
              <span>Address</span>
              <span>:</span>
              <span className="min-h-[1em]">{data.address || ''}</span>
            </div>
          </div>

          {/* Right Column */}
          <div className="sm:col-span-5 space-y-1">
            <div className="grid grid-cols-[88px_10px_1fr] tabular-nums">
              <span>MR #</span>
              <span>:</span>
              <span>{data.mr_number || 'New Patient'}</span>
            </div>
            <div className="grid grid-cols-[88px_10px_1fr] tabular-nums">
              <span>Visit #</span>
              <span>:</span>
              <span>{data.visit_number || data.public_reference}</span>
            </div>
            <div className="grid grid-cols-[88px_10px_1fr] tabular-nums">
              <span>CNIC #</span>
              <span>:</span>
              <span>
                {maskedCnic}
                {data.is_guardian_cnic && <span className="text-[10px] font-sans text-neutral-600 ml-1">(Guardian)</span>}
              </span>
            </div>
            <div className="grid grid-cols-[88px_10px_1fr]">
              <span>Department</span>
              <span>:</span>
              <span>{data.department_name}</span>
            </div>
            <div className="grid grid-cols-[88px_10px_1fr]">
              <span>Consultant</span>
              <span>:</span>
              <span className="font-bold">{data.doctor_name}</span>
            </div>
            <div className="grid grid-cols-[88px_10px_1fr]">
              <span>Room #</span>
              <span>:</span>
              <span className="min-h-[1em]">{clinicRoom}</span>
            </div>
          </div>
        </div>

        {/* Nurse Vitals & Prescription Open Body + QR Code */}
        <div className="px-5 sm:px-7 py-4 flex items-start justify-between gap-4 min-h-[168px]">
          {cfg.showVitals ? (
            <div className="space-y-3 text-xs sm:text-[13px] font-bold font-serif">
              <div className="grid grid-cols-[62px_10px_1fr] items-center">
                <span>Time</span><span>:</span><span className="h-4" />
              </div>
              <div className="grid grid-cols-[62px_10px_1fr] items-center">
                <span>VCO</span><span>:</span>
                <span className="inline-block w-4 h-4 border-2 border-neutral-900" aria-hidden="true" />
              </div>
              <div className="pt-2 space-y-2.5 tabular-nums">
                <div>Pulse &nbsp;&nbsp;&nbsp;: _______________</div>
                <div>BP &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: ______ / ______</div>
                <div>Temp &nbsp;&nbsp;&nbsp;: _______________</div>
                <div>Weight &nbsp;: _______________</div>
              </div>
            </div>
          ) : (
            <div className="text-xs font-sans text-neutral-400">Clinical Notes</div>
          )}

          <div className="text-center shrink-0">
            <div className="p-1.5 border border-neutral-300 rounded-md bg-white">
              {qrDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${data.public_reference}`}
                  className="w-20 h-20 object-contain block"
                />
              ) : (
                <div className="w-20 h-20 bg-neutral-100 flex items-center justify-center text-[10px] font-mono text-neutral-500">QR</div>
              )}
            </div>
            <div className="font-mono text-[10px] text-neutral-600 mt-1 tabular-nums">
              {data.public_reference}
            </div>
          </div>
        </div>

        {/* Receipt Footer Matching Image 2 */}
        <div className="px-5 sm:px-7 pt-2 pb-4 border-t border-neutral-200 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 min-w-0">
              {cfg.showUrduNote && (
                <p dir="rtl" className="font-urdu text-sm sm:text-base text-neutral-950 leading-loose text-right sm:text-left">
                  {cfg.urduNote}
                </p>
              )}
            </div>
            <div className="flex items-center gap-6 shrink-0 font-serif text-xs font-bold text-neutral-950">
              <div className="w-36 border-t border-dashed border-neutral-900 pt-1">Doctor&apos;s signature</div>
              <div className="w-28 border-t border-dashed border-neutral-900 pt-1">Stamp</div>
            </div>
          </div>

          <div className="text-xs font-sans font-bold text-neutral-950">
            User : <span className="font-normal">{data.created_by_user || 'Online Booking Portal'}</span>
          </div>

          {cfg.showHomeServicesFooter && (
            <div className="pt-1 pb-1 border-b-2 border-neutral-900 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] font-bold font-serif tabular-nums">
              <span>For Home Sampling: {cfg.homeSamplingHotline}</span>
              <span>For Medicine Home Delivery: {cfg.medicineDeliveryHotline}</span>
            </div>
          )}
        </div>
      </div>

      {/* Live Two-Way Reception Channel + Patient Prep Checklist (Screen Only, Zero Clutter) */}
      <div className="mt-5 space-y-3 print:hidden">
        {/* 5-Step OPD Journey Strip */}
        <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-2">
            <span>{isUrdu ? 'او پی ڈی کے مراحل' : 'Your OPD Visit Journey'}</span>
            <span className="font-mono text-[#0B4F9E] dark:text-sky-400">
              {isUrdu ? '۱۵ منٹ پہلے تشریف لائیں' : 'Arrive 15 min prior'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-semibold">
            {(isUrdu
              ? ['رجسٹریشن', 'فیس', 'وائٹلز', 'ڈاکٹر', 'فارمیسی/ٹیسٹ']
              : ['Register', 'Fee Counter', 'Vitals', 'Consultant', 'Rx / Lab']
            ).map((label, idx) => {
              const active =
                (currentStatus === 'pending_confirmation' && idx === 0) ||
                (currentStatus === 'confirmed' && idx <= 1) ||
                (currentStatus === 'checked_in' && idx <= 2) ||
                (currentStatus === 'in_consultation' && idx <= 3) ||
                currentStatus === 'completed'
              return (
                <div
                  key={label}
                  className={cn(
                    'py-1.5 px-1 rounded-lg border truncate',
                    active
                      ? 'bg-[#0B4F9E]/10 border-[#0B4F9E]/30 text-[#0B4F9E] dark:text-sky-300'
                      : 'bg-neutral-50 dark:bg-zinc-900 border-neutral-200/70 dark:border-zinc-800 text-neutral-400'
                  )}
                >
                  {idx + 1}. {label}
                </div>
              )
            })}
          </div>
        </div>

        {/* Accessibility Chips when flagged */}
        {Array.isArray(data.accessibility_needs) && data.accessibility_needs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-1 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-[#0B4F9E] dark:text-sky-400">
              <Accessibility className="w-3.5 h-3.5" /> {isUrdu ? 'معاونت:' : 'Assistance noted:'}
            </span>
            {data.accessibility_needs.map((k) => {
              const found = ACCESSIBILITY_OPTIONS.find((o) => o.key === k)
              return (
                <span key={k} className="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[#052E5C] dark:text-sky-200 font-semibold">
                  {found ? (isUrdu ? found.ur : found.en) : k}
                </span>
              )
            })}
          </div>
        )}

        {/* Collapsible What to Bring Checklist */}
        <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold text-neutral-800 dark:text-zinc-200 cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-900/60"
          >
            <span className="inline-flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              {isUrdu ? 'ہسپتال آتے وقت کیا ساتھ لائیں؟' : 'What to Bring & 7-Day Follow-Up Note'}
            </span>
            {showChecklist ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
          </button>
          {showChecklist && (
            <div className={cn('px-4 pb-4 pt-1 border-t border-neutral-100 dark:border-zinc-800 space-y-2 text-xs text-neutral-600 dark:text-zinc-300', isUrdu && 'text-right font-urdu leading-loose')}>
              {checklist.map((item) => (
                <div key={item.id} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item.text}</span>
                </div>
              ))}
              {wayfinding?.nearestGate && (
                <p className="text-[11px] text-[#0B4F9E] dark:text-sky-300 pt-1">
                  <strong>{wayfinding.code}:</strong> {wayfinding.nearestGate}
                  {wayfinding.parkingNote ? ` · ${wayfinding.parkingNote}` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Post-Visit 1-Tap Feedback Link */}
        {currentStatus === 'completed' && (
          <a
            href={isUrdu ? '/ur/feedback' : '/feedback'}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              {isUrdu ? 'اپنا تجربہ شیئر کریں تاکہ ہم مزید بہتر خدمت کر سکیں' : 'How was your visit today? Share quick feedback'}
            </span>
            <span className="font-bold underline">{isUrdu ? 'فیڈبیک →' : 'Rate Visit →'}</span>
          </a>
        )}

        {(liveData?.disruptionReason || (liveData?.advisories && liveData.advisories.length > 0)) && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-100 space-y-1">
            <div className="flex items-center gap-2 font-bold">
              <Radio className="h-3.5 w-3.5 text-amber-600 animate-pulse" />
              <span>{isUrdu ? 'او پی ڈی استقبالیہ کی تازہ اطلاع' : 'Live OPD Reception Update'}</span>
            </div>
            {liveData.disruptionReason && <p>{liveData.disruptionReason}</p>}
            {liveData.advisories?.slice(-2).map((adv) => (
              <p key={adv.id} className="text-[11px] opacity-90"><strong>{adv.sender}:</strong> {adv.message}</p>
            ))}
          </div>
        )}

        {signalSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{signalSuccess}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
            {isUrdu ? 'استقبالیہ کو مطلع کریں:' : 'Quick desk update:'}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('arrived_at_hospital')}
              className="px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'ہسپتال پہنچ گیا' : "I've Arrived"}</span>
            </button>
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('running_late', 'Running 10-15 minutes late.')}
              className="px-3.5 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{isUrdu ? '۱۵ منٹ تاخیر' : 'Running Late'}</span>
            </button>
            <button
              type="button"
              disabled={signalSending !== null}
              onClick={() => handleSendPatientSignal('request_callback', 'Patient needs assistance.')}
              className="px-3.5 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'رہنمائی' : 'Need Help'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-500 px-1">
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-[#0B4F9E]" />
            <span>{isUrdu ? 'یہ پاس اس ڈیوائس پر محفوظ ہے۔' : 'Saved on this device for easy check-in.'}</span>
          </span>
          {!isPurged ? (
            <button type="button" onClick={handlePurgeVault} className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              <Trash2 className="h-3 w-3" />
              <span>{isUrdu ? 'ہٹائیں' : 'Remove'}</span>
            </button>
          ) : (
            <span>Removed</span>
          )}
        </div>
      </div>
    </div>
  )
}
