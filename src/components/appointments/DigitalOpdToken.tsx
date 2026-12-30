'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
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
  Bell,
  BellRing,
  BellOff,
  RefreshCw,
  XCircle,
  Calendar,
  ArrowRight,
  Hourglass,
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
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'
import {
  getNotificationPermission,
  requestNotificationPermission,
  fireAcceptanceNotification,
  syncLocalBookingHistoryRecord,
  formatRelativeMinutes,
} from '@/lib/appointments/acceptance-notifications'

export interface OpdPassData {
  public_reference: string
  queue_seq?: number | null
  token_number?: string | null
  token_code?: string | null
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
  masked_phone?: string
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
  accepted_at?: string | null
  accepted_by?: string | null
  token_issued_at?: string | null
  expired_at?: string | null
  created_at?: string
}

export interface LiveStatusTransitionPayload {
  status: string
  tokenNumber?: string | null
  receiptNumber?: string | null
  visitNumber?: string | null
  buildingCode?: string | null
  buildingName?: string | null
  roomNumber?: string | null
  feeDisplay?: string | null
  acceptedAt?: string | null
  tokenIssuedAt?: string | null
  expiredAt?: string | null
  cancellationReason?: string | null
}

interface DigitalOpdTokenProps {
  data: OpdPassData
  locale?: string
  showActions?: boolean
  receiptConfig?: Partial<PdfReceiptConfig>
  controls?: Partial<AppointmentSystemControls>
  /** Staff/print view displays full unmasked phone & CNIC; public shared views can mask slightly. */
  isStaffView?: boolean
  /** Notifies parent (BookingWizard / Tracking page) the instant status or token changes live. */
  onStatusChange?: (next: LiveStatusTransitionPayload) => void
}

const UNISSUED_STATUSES = new Set([
  'pending_confirmation',
  'expired',
  'rejected',
  'cancelled_by_patient',
  'cancelled_by_staff',
  'rescheduled',
])

export function DigitalOpdToken({
  data,
  locale = 'en',
  showActions = true,
  receiptConfig,
  controls,
  isStaffView = false,
  onStatusChange,
}: DigitalOpdTokenProps) {
  const cfg: PdfReceiptConfig = { ...DEFAULT_PDF_RECEIPT_CONFIG, ...(receiptConfig || {}) }
  const mergedCtrl = {
    ...DEFAULT_APPOINTMENT_CONTROLS,
    ...(controls || {}),
    sectionToggles: {
      ...DEFAULT_APPOINTMENT_CONTROLS.sectionToggles,
      ...(controls?.sectionToggles || {}),
    },
  }
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (p: string) => (isUrdu ? `/ur${p}` : p)

  const [copied, setCopied] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [checkingNow, setCheckingNow] = useState(false)
  const [lastCheckedAt, setLastCheckedAt] = useState<string>('')
  const [justAcceptedBanner, setJustAcceptedBanner] = useState<string | null>(null)
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>('default')
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  const [liveData, setLiveData] = useState<{
    disruptionReason?: string | null
    cancellationReason?: string | null
    operationalNotes?: string | null
    advisories?: Array<{ id: string; action: string; sender: string; type: string | null; message: string | null; timestamp: string }>
    roomNumber?: string
    buildingCode?: string | null
    buildingName?: string | null
    feeDisplay?: string | null
    status?: string
    tokenNumber?: string | null
    receiptNumber?: string | null
    visitNumber?: string | null
    acceptedAt?: string | null
    acceptedBy?: string | null
    tokenIssuedAt?: string | null
    expiredAt?: string | null
  } | null>(null)
  const [lastAdvisoryCount, setLastAdvisoryCount] = useState(0)
  const [signalSending, setSignalSending] = useState<string | null>(null)
  const [signalSuccess, setSignalSuccess] = useState<string | null>(null)
  const [isPurged, setIsPurged] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [showChecklist, setShowChecklist] = useState(false)

  const prevStatusRef = useRef<string>(data.status || 'pending_confirmation')

  useEffect(() => {
    setNotifPerm(getNotificationPermission())
  }, [])

  // Keep relative countdown ticker accurate while pending
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  const currentStatus = liveData?.status || data.status || 'pending_confirmation'
  const rawTokenCandidate = liveData ? liveData.tokenNumber : data.token_number
  const isTokenIssued =
    !UNISSUED_STATUSES.has(currentStatus) &&
    typeof rawTokenCandidate === 'string' &&
    rawTokenCandidate.trim() !== ''
  const isPending = currentStatus === 'pending_confirmation'
  const isExpired = currentStatus === 'expired'
  const isDeclinedOrCancelled =
    currentStatus === 'rejected' ||
    currentStatus === 'cancelled_by_patient' ||
    currentStatus === 'cancelled_by_staff'

  const tokenDisplay = isTokenIssued ? String(rawTokenCandidate).trim() : null
  const receiptNumberDisplay = isTokenIssued
    ? (liveData?.receiptNumber || data.receipt_number || data.public_reference)
    : null
  const visitNumberDisplay = isTokenIssued
    ? (liveData?.visitNumber || data.visit_number || data.public_reference)
    : null
  const effectiveBuildingCode = liveData?.buildingCode || data.building_code
  const effectiveBuildingName = liveData?.buildingName || data.building_name
  const wayfinding = getVerifiedBuildingWayfinding(effectiveBuildingCode)
  const checklist = getPreVisitChecklist(isUrdu)
  const rawPhone = data.patient_phone_e164 || data.patient_phone || data.masked_phone || ''
  const clinicRoom = liveData?.roomNumber || data.room_number || ''
  const displayFee = liveData?.feeDisplay || data.fee_display || cfg.defaultFeeLabel
  const effectiveReason = liveData?.cancellationReason || data.cancellation_reason
  const effectiveNotes = liveData?.operationalNotes || data.operational_notes
  const acceptedAtVal = liveData?.acceptedAt || data.accepted_at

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

  const expiryRel = formatRelativeMinutes(data.end_time || data.start_time, nowMs)

  const trackingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${isUrdu ? '/ur' : ''}/appointments/track?ref=${encodeURIComponent(data.public_reference)}`
      : `https://alkhidmatraazi.com/appointments/track?ref=${encodeURIComponent(data.public_reference)}`

  const waShareUrl = buildWhatsAppShareUrl({
    reference: data.public_reference,
    tokenNumber: tokenDisplay,
    status: currentStatus,
    doctorName: data.doctor_name,
    departmentName: data.department_name,
    appointmentDate: data.appointment_date,
    timeLabel: timeFormatted,
    buildingCode: effectiveBuildingCode,
    buildingName: wayfinding?.nameEn || effectiveBuildingName,
    mapsUrl: wayfinding?.mapsUrl || null,
    trackingUrl,
    graceMinutes: mergedCtrl.arrivalGraceMinutes,
    locale,
  })

  const syncChannel = useCallback(
    async (manual = false) => {
      if (manual) setCheckingNow(true)
      try {
        const res = await fetch(
          `/api/appointments/live-channel?ref=${encodeURIComponent(data.public_reference)}`,
          { cache: 'no-store' }
        )
        const json = await res.json()
        if (json?.success) {
          const nextStatus = String(json.status || 'pending_confirmation')
          const nextToken =
            typeof json.tokenNumber === 'string' && json.tokenNumber.trim() !== ''
              ? json.tokenNumber.trim()
              : null

          setLiveData(json)
          setLastCheckedAt(
            new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              second: '2-digit',
              hour12: true,
            })
          )

          // Sync device booking history automatically
          syncLocalBookingHistoryRecord(data.public_reference, {
            status: nextStatus,
            token_number: nextToken,
            receipt_number: json.receiptNumber || null,
            visit_number: json.visitNumber || null,
            building_code: json.buildingCode || null,
            accepted_at: json.acceptedAt || null,
          })

          // Notify parent whenever status or token changes
          const prevStatus = prevStatusRef.current
          if (prevStatus !== nextStatus) {
            prevStatusRef.current = nextStatus
            if (prevStatus === 'pending_confirmation' && !UNISSUED_STATUSES.has(nextStatus)) {
              setJustAcceptedBanner(
                isUrdu
                  ? `مبارک ہو! عملے نے درخواست منظور کر لی ہے — ٹوکن نمبر ${nextToken || ''} جاری ہوگیا۔`
                  : `Booking Accepted! Your official Token # ${nextToken || ''} has been issued.`
              )
              fireAcceptanceNotification({
                reference: data.public_reference,
                status: nextStatus,
                tokenNumber: nextToken,
                doctorName: data.doctor_name,
                departmentName: data.department_name,
                buildingCode: json.buildingCode || data.building_code,
                isUrdu,
                playSound: true,
              })
            } else if (prevStatus === 'pending_confirmation' && (nextStatus === 'expired' || nextStatus === 'rejected')) {
              fireAcceptanceNotification({
                reference: data.public_reference,
                status: nextStatus,
                reason: json.cancellationReason || null,
                doctorName: data.doctor_name,
                isUrdu,
                playSound: true,
              })
            }

            onStatusChange?.({
              status: nextStatus,
              tokenNumber: nextToken,
              receiptNumber: json.receiptNumber || null,
              visitNumber: json.visitNumber || null,
              buildingCode: json.buildingCode || null,
              buildingName: json.buildingName || null,
              roomNumber: json.roomNumber || null,
              feeDisplay: json.feeDisplay || null,
              acceptedAt: json.acceptedAt || null,
              tokenIssuedAt: json.tokenIssuedAt || null,
              expiredAt: json.expiredAt || null,
              cancellationReason: json.cancellationReason || null,
            })
          }

          if (Array.isArray(json.advisories)) {
            if (json.advisories.length > lastAdvisoryCount && lastAdvisoryCount > 0) {
              fireAcceptanceNotification({
                reference: data.public_reference,
                status: nextStatus,
                tokenNumber: nextToken,
                reason: json.advisories[json.advisories.length - 1]?.message || 'Reception sent an update.',
                isUrdu,
                playSound: true,
              })
            }
            setLastAdvisoryCount(json.advisories.length)
          }
        }
      } catch {} finally {
        if (manual) setCheckingNow(false)
      }
    },
    [data.public_reference, data.doctor_name, data.department_name, data.building_code, isUrdu, lastAdvisoryCount, onStatusChange]
  )

  useEffect(() => {
    syncChannel(false)
    const pollMs = Math.max(10, Number(mergedCtrl.pendingPollSeconds || 15)) * 1000
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      if (isExpired || isDeclinedOrCancelled || currentStatus === 'completed') return
      syncChannel(false)
    }, pollMs)
    const onVis = () => {
      if (typeof document !== 'undefined' && !document.hidden && isPending) {
        syncChannel(false)
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(interval)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis)
    }
  }, [syncChannel, mergedCtrl.pendingPollSeconds, isPending, isExpired, isDeclinedOrCancelled, currentStatus])

  useEffect(() => {
    if (!isTokenIssued) {
      setQrDataUrl('')
      return
    }
    let isMounted = true
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
    const qrPayload = `${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(data.public_reference)}`
    QRCode.toDataURL(qrPayload, {
      width: 168,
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
  }, [data.public_reference, isTokenIssued])

  async function handleEnableNotifications() {
    const res = await requestNotificationPermission()
    setNotifPerm(res)
  }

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
    if (!tokenDisplay) return
    setDownloadingPdf(true)
    try {
      await exportHospitalReceiptSlipsPdf(
        [
          {
            public_reference: data.public_reference,
            token_number: tokenDisplay,
            receipt_number: receiptNumberDisplay || data.public_reference,
            visit_number: visitNumberDisplay || data.public_reference,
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
            building_code: effectiveBuildingCode,
            building_name: wayfinding?.nameEn || effectiveBuildingName,
            fee_display: displayFee,
            appointment_date: data.appointment_date,
            start_time: data.start_time,
            status: currentStatus,
            created_by_user: data.created_by_user || 'Online Booking Portal',
          },
        ],
        cfg,
        `raazi-token-${tokenDisplay.replace(/[^A-Za-z0-9-]/g, '')}-${data.public_reference}.pdf`
      )
    } finally {
      setDownloadingPdf(false)
    }
  }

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
    return `${dLabel} · ${tLabel}`
  }

  const fullNameLine = [data.patient_title || '', data.patient_name].filter(Boolean).join(' ')
  const guardianSuffix = data.guardian_name
    ? ` ${data.guardian_relation || 'S/O'} ${data.guardian_name}`
    : ''

  const maskedPhone = isStaffView || !rawPhone
    ? rawPhone || '—'
    : rawPhone.includes('•')
      ? rawPhone
      : rawPhone.length >= 10
        ? `${rawPhone.slice(0, 6)} ••• ${rawPhone.slice(-4)}`
        : rawPhone

  const maskedCnic = isStaffView || !data.cnic
    ? data.cnic || '—'
    : data.cnic.includes('•')
      ? data.cnic
      : data.cnic.length >= 13
        ? `${data.cnic.slice(0, 6)}•••••••${data.cnic.slice(-2)}`
        : data.cnic

  const copyRef = () => {
    navigator.clipboard?.writeText(data.public_reference)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  // ════════════════════════════════════════════════════════════════════
  // STATE 1: PENDING ACCEPTANCE — Editorial Paper Card (Zero AI Slop!)
  // ════════════════════════════════════════════════════════════════════
  if (isPending) {
    return (
      <div className="w-full max-w-2xl mx-auto font-sans space-y-4" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 border-l-4 border-l-amber-600 bg-white dark:bg-[#121215] overflow-hidden">
          {/* Top Status Header */}
          <div className="px-5 sm:px-7 pt-6 pb-5 border-b border-neutral-200/80 dark:border-zinc-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span className={cn('text-amber-700 dark:text-amber-400', isUrdu && 'font-urdu tracking-normal text-xs')}>
                {isUrdu ? 'منظوری کا انتظار · ٹوکن ابھی جاری نہیں ہوا' : 'Awaiting Acceptance · No Token Issued'}
              </span>
              {expiryRel.label && !expiryRel.past && (
                <span className={cn('font-mono tabular-nums normal-case tracking-normal text-xs', expiryRel.urgent ? 'text-[#C8102E]' : 'text-neutral-500 dark:text-zinc-400')}>
                  Slot {expiryRel.label.toLowerCase()}
                </span>
              )}
            </div>

            <div className="flex items-start gap-3.5">
              <Hourglass className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-1" />
              <div className="space-y-1.5 min-w-0">
                <h3 className={cn('text-lg sm:text-xl font-bold text-neutral-950 dark:text-white leading-tight', isUrdu && 'font-urdu leading-snug')}>
                  {isUrdu ? mergedCtrl.pendingHeadlineUr : mergedCtrl.pendingHeadlineEn}
                </h3>
                <p className={cn('text-xs sm:text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed', isUrdu && 'font-urdu leading-loose')}>
                  {isUrdu ? mergedCtrl.pendingMessageUr : mergedCtrl.pendingMessageEn}
                </p>
              </div>
            </div>

            {/* Quiet Horizontal Architectural 3-Step Timeline */}
            <div className="pt-2">
              <div className="relative flex items-start justify-between">
                <div className="absolute left-4 right-4 top-2.5 h-px bg-neutral-200 dark:bg-zinc-700" aria-hidden="true" />
                {[
                  { label: isUrdu ? 'درخواست موصول' : 'Request Sent', state: 'done' },
                  { label: isUrdu ? 'عملہ جائزہ' : 'Staff Reviewing', state: 'active' },
                  { label: isUrdu ? 'ٹوکن جاری' : 'Token Issued', state: 'waiting' },
                ].map((st, idx) => (
                  <div key={st.label} className="relative z-10 flex flex-col items-center gap-1.5 px-1 bg-white dark:bg-[#121215]">
                    <span
                      className={cn(
                        'w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold',
                        st.state === 'done'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : st.state === 'active'
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'bg-white dark:bg-[#121215] border-neutral-300 dark:border-zinc-600 text-neutral-400'
                      )}
                    >
                      {st.state === 'done' ? '✓' : idx + 1}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] font-medium whitespace-nowrap',
                        st.state === 'done'
                          ? 'text-neutral-900 dark:text-white'
                          : st.state === 'active'
                            ? 'text-amber-700 dark:text-amber-400 font-semibold'
                            : 'text-neutral-400 dark:text-zinc-500',
                        isUrdu && 'font-urdu'
                      )}
                    >
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Prominent Request Ref (NOT a Token!) */}
          <div className="px-5 sm:px-7 py-5 space-y-5">
            <div className="border-b border-neutral-200 dark:border-zinc-800 pb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 dark:text-zinc-400">
                  {isUrdu ? 'درخواست ریفرنس نمبر (یہ ٹوکن نہیں ہے)' : 'Request Reference — Not a Token Yet'}
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-[#052E5C] dark:text-sky-300 tabular-nums mt-1">
                  {data.public_reference}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyRef}
                  className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-neutral-800 dark:text-zinc-100 hover:border-neutral-500 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? (isUrdu ? 'کاپی ہوگیا' : 'Copied') : (isUrdu ? 'کاپی کریں' : 'Copy Ref')}</span>
                </button>
                <button
                  type="button"
                  disabled={checkingNow}
                  onClick={() => syncChannel(true)}
                  className="px-4 py-2 rounded-lg bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', checkingNow && 'animate-spin')} />
                  <span>{checkingNow ? (isUrdu ? 'چیک جاری...' : 'Checking...') : (isUrdu ? 'ابھی چیک کریں' : 'Check Status')}</span>
                </button>
              </div>
            </div>

            {/* Quiet Polling Line + SLA Target */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-zinc-400">
              <span className={cn(isUrdu && 'font-urdu')}>
                {isUrdu ? mergedCtrl.pendingSlaUr : mergedCtrl.pendingSlaEn}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {isUrdu
                  ? `خودکار اپڈیٹ (${mergedCtrl.pendingPollSeconds}s)`
                  : `Auto-checks every ${mergedCtrl.pendingPollSeconds}s`}
                {lastCheckedAt ? ` · ${lastCheckedAt}` : ''}
              </span>
            </div>

            {/* Browser Acceptance Notifications Opt-In (Flat Left-Ruled Editorial Strip) */}
            {mergedCtrl.sectionToggles.enableBrowserNotifications && (
              <div className="border-l-2 border-l-[#0B4F9E] pl-4 py-1 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {notifPerm === 'granted' ? (
                    <BellRing className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : notifPerm === 'denied' ? (
                    <BellOff className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                  ) : (
                    <Bell className="w-4 h-4 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <div className={cn('text-xs font-semibold text-neutral-900 dark:text-white', isUrdu && 'font-urdu')}>
                      {notifPerm === 'granted'
                        ? (isUrdu ? 'منظوری کا نوٹیفکیشن آن ہے' : 'Browser acceptance alerts are on')
                        : notifPerm === 'denied'
                          ? (isUrdu ? 'براؤزر نوٹیفکیشن بلاک ہیں' : 'Browser notifications are blocked')
                          : (isUrdu ? 'منظوری ہوتے ہی فوری الرٹ حاصل کریں' : 'Get alerted when staff accepts')}
                    </div>
                    <p className={cn('text-xs text-neutral-500 dark:text-zinc-400', isUrdu && 'font-urdu leading-loose')}>
                      {notifPerm === 'granted'
                        ? (isUrdu ? 'اس ٹیب کو کھلا رکھیں — ٹوکن جاری ہوتے ہی آواز اور نوٹیفکیشن مل جائے گا۔' : 'Keep this tab open to receive an alert and chime as soon as your Token # is issued.')
                        : notifPerm === 'denied'
                          ? (isUrdu ? 'چند منٹ بعد یہ صفحہ دوبارہ چیک کر لیں۔' : 'You can check back on this page or track by Reference Code anytime.')
                          : (isUrdu ? 'اس ڈیوائس پر مفت براؤزر اطلاع آن کریں تاکہ منظوری فوراً معلوم ہو جائے۔' : 'Free browser alert notifies this device the moment reception issues your Token #.')}
                    </p>
                  </div>
                </div>
                {notifPerm !== 'granted' && notifPerm !== 'denied' && notifPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="px-3.5 py-2 rounded-lg border border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-400 dark:text-sky-300 hover:bg-[#0B4F9E] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isUrdu ? 'نوٹیفکیشن آن کریں' : 'Notify Me'}
                  </button>
                )}
              </div>
            )}

            {/* Requested Visit Summary */}
            <div className="border-t border-neutral-200 dark:border-zinc-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
              <div>
                <span className="text-[11px] font-medium text-neutral-400 block">
                  {isUrdu ? 'مریض' : 'Patient'}
                </span>
                <span className="font-semibold text-neutral-900 dark:text-white mt-0.5 block">
                  {fullNameLine}{guardianSuffix}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-neutral-400 block">
                  {isUrdu ? 'معالج و شعبہ' : 'Consultant & Dept'}
                </span>
                <span className="font-semibold text-neutral-900 dark:text-white mt-0.5 block">
                  {data.doctor_name} <span className="font-normal text-neutral-500">· {data.department_name}</span>
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-neutral-400 block">
                  {isUrdu ? 'درخواست کردہ وقت' : 'Requested Date & Time'}
                </span>
                <span className="font-semibold text-neutral-900 dark:text-zinc-100 tabular-nums mt-0.5 block">
                  {formatDateTime(data.appointment_date, data.start_time)}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-neutral-400 block">
                  {isUrdu ? 'بلڈنگ / فیس' : 'Building & Fee'}
                </span>
                <span className="font-semibold text-neutral-900 dark:text-zinc-100 mt-0.5 block">
                  {effectiveBuildingCode ? `${effectiveBuildingCode} · ` : ''}{displayFee}
                </span>
              </div>
            </div>

            {/* Quiet Safety Notice */}
            <div className="border-l-2 border-l-[#C8102E] pl-4 py-1 text-xs text-neutral-700 dark:text-zinc-300">
              <span className={cn(isUrdu && 'font-urdu leading-loose')}>
                {isUrdu
                  ? 'برائے مہربانی اس وقت تک کلینک تشریف نہ لائیں جب تک منظوری نہ ہوجائے اور ٹوکن نمبر ظاہر نہ ہو۔ اگر مقررہ وقت گزر گیا تو درخواست خودکار ختم ہوجائے گی۔'
                  : 'Please do not travel to the clinic until your status changes to Accepted and a Token # appears. Unaccepted requests automatically expire once the booked slot time passes.'}
              </span>
            </div>

            {/* Subtle Footer Action Row */}
            <div className="border-t border-neutral-100 dark:border-zinc-800 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                {mergedCtrl.sectionToggles.showWhatsappShare && (
                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'واٹس ایپ لنک محفوظ کریں' : 'Save link on WhatsApp'}</span>
                  </a>
                )}
                {mergedCtrl.sectionToggles.showCalendarButton && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadAppointmentIcs({
                        reference: data.public_reference,
                        tokenNumber: null,
                        status: currentStatus,
                        doctorName: data.doctor_name,
                        departmentName: data.department_name,
                        startTimeIso: data.start_time,
                        endTimeIso: data.end_time,
                        buildingCode: effectiveBuildingCode,
                        buildingName: wayfinding?.nameEn || effectiveBuildingName,
                        roomNumber: clinicRoom,
                        mapsUrl: wayfinding?.mapsUrl || null,
                        graceMinutes: mergedCtrl.arrivalGraceMinutes,
                      })
                    }
                    className="font-semibold text-neutral-700 dark:text-zinc-300 hover:text-[#0B4F9E] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'یاد دہانی شامل کریں' : 'Tentative calendar reminder'}</span>
                  </button>
                )}
              </div>

              <a
                href="tel:051111122333"
                className="font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline inline-flex items-center gap-1.5 tabular-nums"
              >
                <Phone className="w-3.5 h-3.5" />
                <span dir="ltr">051-111-122-333</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════
  // STATE 2: EXPIRED REQUEST (Booked Slot Passed Without Acceptance)
  // ════════════════════════════════════════════════════════════════════
  if (isExpired) {
    return (
      <div className="w-full max-w-2xl mx-auto font-sans" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 border-l-4 border-l-neutral-500 bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-zinc-400">
            Request Expired · Ref {data.public_reference}
          </div>
          <h3 className={cn('text-xl font-bold text-neutral-950 dark:text-white', isUrdu && 'font-urdu')}>
            {isUrdu ? 'درخواست کی مدت ختم ہو گئی' : 'This booking request has expired'}
          </h3>
          <p className={cn('text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed', isUrdu && 'font-urdu leading-loose')}>
            {isUrdu ? mergedCtrl.expiredMessageUr : mergedCtrl.expiredMessageEn}
          </p>
          <p className="text-xs text-neutral-500 dark:text-zinc-400 border-t border-neutral-100 dark:border-zinc-800 pt-3">
            <strong className="text-neutral-800 dark:text-zinc-200">{data.doctor_name}</strong> · {data.department_name} · <span className="tabular-nums">{formatDateTime(data.appointment_date, data.start_time)}</span>
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={lHref('/appointments')}
              className="px-4 py-2.5 rounded-lg bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'نیا وقت بک کریں' : 'Book a New Time Slot'}</span>
              <ArrowRight className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
            </Link>
            <a
              href="tel:051111122333"
              className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-zinc-700 text-xs font-semibold text-neutral-700 dark:text-zinc-200 inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span dir="ltr">051-111-122-333</span>
            </a>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════
  // STATE 3: DECLINED / CANCELLED (Clear Reason & Alternate Slot CTA)
  // ════════════════════════════════════════════════════════════════════
  if (isDeclinedOrCancelled) {
    return (
      <div className="w-full max-w-2xl mx-auto font-sans" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 border-l-4 border-l-[#C8102E] bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-[#C8102E] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C8102E]">
                Ref {data.public_reference} · {currentStatus.replace(/_/g, ' ')}
              </div>
              <h3 className={cn('text-lg font-bold text-neutral-950 dark:text-white', isUrdu && 'font-urdu')}>
                {currentStatus === 'rejected'
                  ? (isUrdu ? 'درخواست مسترد کر دی گئی' : 'Appointment request declined')
                  : (isUrdu ? 'اپوائنٹمنٹ منسوخ کر دی گئی' : 'Appointment cancelled')}
              </h3>
              <p className="text-sm text-neutral-700 dark:text-zinc-300">
                {effectiveReason || (isUrdu ? 'کلینک کوٹہ یا ڈاکٹر کے شیڈول میں تبدیلی کی وجہ سے۔' : 'Clinic quota reached or consultant schedule adjusted.')}
              </p>
              {effectiveNotes && (
                <p className="text-xs text-neutral-500 dark:text-zinc-400 italic pt-1">{effectiveNotes}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={lHref('/appointments')}
              className="px-4 py-2 rounded-lg bg-[#C8102E] hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>{isUrdu ? 'دوسرا وقت منتخب کریں' : 'Request Alternate Slot'}</span>
              <ArrowRight className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
            </Link>
            <a
              href="tel:051111122333"
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span dir="ltr">051-111-122-333</span>
            </a>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════
  // STATE 4: ACCEPTED / CONFIRMED — OFFICIAL RAAZI HOSPITAL RECEIPT!
  // ════════════════════════════════════════════════════════════════════
  const statusText =
    currentStatus === 'confirmed'
      ? isUrdu ? 'منظور شدہ' : 'Accepted & Confirmed'
      : currentStatus === 'checked_in'
        ? isUrdu ? 'حاضر' : 'Checked In'
        : currentStatus === 'in_consultation'
          ? isUrdu ? 'معائنہ جاری' : 'In Consultation'
          : isUrdu ? 'مکمل' : 'Completed'

  return (
    <div className="w-full max-w-3xl mx-auto font-sans space-y-3">
      {/* Live Celebration Banner When Upgraded from Pending -> Accepted */}
      {justAcceptedBanner && (
        <div className="px-4 py-3 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className={cn(isUrdu && 'font-urdu')}>{justAcceptedBanner}</span>
          </div>
          <button type="button" onClick={() => setJustAcceptedBanner(null)} className="opacity-85 hover:opacity-100 text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Quiet Editorial Screen Actions Bar */}
      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 print:hidden">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-zinc-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              {statusText}
            </span>
            <span className="text-neutral-300 dark:text-zinc-700">·</span>
            <span className="font-mono">Ref {data.public_reference}</span>
            {data.booking_source && (
              <>
                <span className="text-neutral-300 dark:text-zinc-700">·</span>
                <span>
                  {data.booking_source === 'reception_walkin'
                    ? 'Walk-In'
                    : data.booking_source === 'reception_phone'
                      ? 'Phone Desk'
                      : 'Online'}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mergedCtrl.sectionToggles.showCalendarButton && (
              <button
                type="button"
                onClick={() =>
                  downloadAppointmentIcs({
                    reference: data.public_reference,
                    tokenNumber: tokenDisplay,
                    status: currentStatus,
                    doctorName: data.doctor_name,
                    departmentName: data.department_name,
                    startTimeIso: data.start_time,
                    endTimeIso: data.end_time,
                    buildingCode: effectiveBuildingCode,
                    buildingName: wayfinding?.nameEn || effectiveBuildingName,
                    roomNumber: clinicRoom,
                    mapsUrl: wayfinding?.mapsUrl || null,
                    graceMinutes: mergedCtrl.arrivalGraceMinutes,
                  })
                }
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Add to Phone / Google / Apple Calendar"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[#0B4F9E]" />
                <span className="hidden sm:inline">{isUrdu ? 'کیلنڈر' : 'Calendar'}</span>
              </button>
            )}
            {mergedCtrl.sectionToggles.showWhatsappShare && (
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-zinc-700 text-emerald-700 dark:text-emerald-400 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
                title="Share token & directions on WhatsApp"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
              </a>
            )}
            {wayfinding?.mapsUrl ? (
              <a
                href={wayfinding.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-zinc-700 text-[#0B4F9E] dark:text-sky-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
                title={`Google Maps directions to ${wayfinding.code}`}
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{wayfinding.code} Map</span>
              </a>
            ) : effectiveBuildingCode ? (
              <span className="px-2 py-1.5 text-[11px] font-medium text-neutral-500">
                {effectiveBuildingCode} · Maps Pending
              </span>
            ) : null}
            <button
              type="button"
              onClick={copyRef}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied' : 'Copy Ref'}</span>
            </button>
            <button
              type="button"
              disabled={downloadingPdf || !tokenDisplay}
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-500 dark:text-sky-300 hover:bg-[#0B4F9E]/5 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloadingPdf ? 'Generating...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#121215] text-white hover:bg-[#0B4F9E] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* OFFICIAL AL-KHIDMAT RAAZI HOSPITAL RECEIPT / TOKEN SLIP (HALF-A4)     */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      <div
        id="printable-opd-pass"
        dir="ltr"
        className="bg-white text-neutral-950 border border-neutral-300 shadow-sm print:border-0 print:shadow-none print:m-0 print:w-full rounded-lg overflow-hidden text-left font-serif"
      >

        {/* Top Letterhead: Red Raazi Logo | Center Address | Blue Alkhidmat Emblem */}
        <div className="px-5 sm:px-7 pt-4 pb-2 flex items-center justify-between gap-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
            {cfg.showLeftLogo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                alt="Al-Khidmat Raazi Hospital"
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

        {/* Concluded Notice */}
        {currentStatus === 'completed' && (
          <div className="mx-5 sm:mx-7 mb-2 px-3 py-1.5 text-xs font-sans font-semibold flex items-center gap-2 rounded border bg-neutral-100 text-neutral-700 border-neutral-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Consultation concluded — visit receipt retained for your records.</span>
          </div>
        )}

        {/* Prominent Token # / Hospital Receipt / Receipt # / Fee Strip */}
        <div className="mx-5 sm:mx-7 mt-2 mb-1 px-4 py-2.5 rounded-xl bg-neutral-50 border-y-2 border-neutral-900 print:mx-0 print:px-7 print:rounded-none print:bg-white flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="flex items-baseline gap-2 font-sans">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">Token #</span>
            <span className="text-2xl sm:text-3xl font-black tracking-tight text-[#052E5C] print:text-neutral-950 tabular-nums">
              {tokenDisplay || '—'}
            </span>
          </div>
          <div className="text-center font-serif">
            <div className="text-sm sm:text-base font-bold leading-tight">
              Hospital Receipt{effectiveBuildingCode ? ` · ${effectiveBuildingCode}` : ''}
            </div>
            {acceptedAtVal && (
              <div className="text-[10px] font-sans text-emerald-700 print:text-neutral-600 font-semibold">
                Accepted by Reception
              </div>
            )}
          </div>
          <div className="text-right font-sans space-y-0.5 tabular-nums">
            <div className="text-[11px] text-neutral-700">
              Receipt #: <strong className="font-mono text-neutral-950">{receiptNumberDisplay || '—'}</strong>
            </div>
            <div className="text-xs font-bold text-neutral-950">
              Fee: {displayFee}
            </div>
          </div>
        </div>

        {/* 2-Column Clinical & Patient Metadata */}
        <div className="px-5 sm:px-7 py-3 grid grid-cols-1 sm:grid-cols-12 gap-x-6 gap-y-1.5 text-xs sm:text-[13px] leading-snug border-b-2 border-neutral-900">
          {/* Left Column */}
          <div className="sm:col-span-7 space-y-1">
            <div className="grid grid-cols-[96px_10px_1fr]">
              <span className="text-neutral-700">Patient Name</span>
              <span>:</span>
              <span className="font-bold">
                {fullNameLine}
                {guardianSuffix && <span className="font-normal">{guardianSuffix}</span>}
              </span>
            </div>
            <div className="grid grid-cols-[96px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">Age</span>
              <span>:</span>
              <span className="flex flex-wrap gap-x-5">
                <span>{data.age_display || '—'}</span>
                <span>Gender: <strong className="font-semibold">{data.gender || '—'}</strong></span>
              </span>
            </div>
            <div className="grid grid-cols-[96px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">Date &amp; Time</span>
              <span>:</span>
              <span className="font-semibold">{formatDateTime(data.appointment_date, data.start_time)}</span>
            </div>
            <div className="grid grid-cols-[96px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">Mobile #</span>
              <span>:</span>
              <span>{maskedPhone}</span>
            </div>
            <div className="grid grid-cols-[96px_10px_1fr]">
              <span className="text-neutral-700">Patient Type</span>
              <span>:</span>
              <span>{data.patient_type || 'General'}</span>
            </div>
            <div className="grid grid-cols-[96px_10px_1fr]">
              <span className="text-neutral-700">Address</span>
              <span>:</span>
              <span className="min-h-[1em]">{data.address || '—'}</span>
            </div>
          </div>

          {/* Right Column */}
          <div className="sm:col-span-5 space-y-1">
            <div className="grid grid-cols-[84px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">MR #</span>
              <span>:</span>
              <span>{data.mr_number || 'New Patient'}</span>
            </div>
            <div className="grid grid-cols-[84px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">Visit #</span>
              <span>:</span>
              <span className="font-mono">{visitNumberDisplay || '—'}</span>
            </div>
            <div className="grid grid-cols-[84px_10px_1fr] tabular-nums">
              <span className="text-neutral-700">CNIC #</span>
              <span>:</span>
              <span>
                {maskedCnic}
                {data.is_guardian_cnic && <span className="text-[10px] font-sans text-neutral-600 ml-1">(Guardian)</span>}
              </span>
            </div>
            <div className="grid grid-cols-[84px_10px_1fr]">
              <span className="text-neutral-700">Department</span>
              <span>:</span>
              <span>{data.department_name}</span>
            </div>
            <div className="grid grid-cols-[84px_10px_1fr]">
              <span className="text-neutral-700">Consultant</span>
              <span>:</span>
              <span className="font-bold">{data.doctor_name}</span>
            </div>
            <div className="grid grid-cols-[84px_10px_1fr]">
              <span className="text-neutral-700">Room #</span>
              <span>:</span>
              <span className="min-h-[1em]">{clinicRoom || '—'}</span>
            </div>
          </div>
        </div>

        {/* Nurse Vitals & Prescription Open Body + QR Code */}
        <div className="px-5 sm:px-7 py-4 flex items-start justify-between gap-4 min-h-[160px]">
          {cfg.showVitals ? (
            <div className="space-y-2.5 text-xs sm:text-[13px] font-bold font-serif">
              <div className="grid grid-cols-[62px_10px_1fr] items-center">
                <span>Time</span><span>:</span><span className="h-4" />
              </div>
              <div className="grid grid-cols-[62px_10px_1fr] items-center">
                <span>VCO</span><span>:</span>
                <span className="inline-block w-4 h-4 border-2 border-neutral-900" aria-hidden="true" />
              </div>
              <div className="pt-1.5 space-y-2 tabular-nums">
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
            <div className="p-1.5 border border-neutral-300 rounded-lg bg-white shadow-2xs">
              {qrDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${data.public_reference}`}
                  className="w-24 h-24 object-contain block"
                />
              ) : (
                <div className="w-24 h-24 bg-neutral-100 flex items-center justify-center text-[10px] font-mono text-neutral-500">QR</div>
              )}
            </div>
            <div className="font-mono text-[10px] font-semibold text-neutral-700 mt-1 tabular-nums">
              {data.public_reference}
            </div>
          </div>
        </div>

        {/* Receipt Footer Matching Official Slip */}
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

      {/* Live Two-Way Reception Channel + Patient Prep Checklist (Screen Only) */}
      <div className="mt-4 space-y-3 print:hidden">
        {/* 5-Step OPD Journey Strip */}
        <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-2">
            <span>{isUrdu ? 'او پی ڈی کے مراحل' : 'Your OPD Visit Journey'}</span>
            <span className="font-mono text-[#0B4F9E] dark:text-sky-400">
              {isUrdu ? `${mergedCtrl.arrivalGraceMinutes} منٹ پہلے تشریف لائیں` : `Arrive ${mergedCtrl.arrivalGraceMinutes} min prior`}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-semibold">
            {(isUrdu
              ? ['منظوری', 'فیس', 'وائٹلز', 'ڈاکٹر', 'فارمیسی/ٹیسٹ']
              : ['Accepted', 'Fee Counter', 'Vitals', 'Consultant', 'Rx / Lab']
            ).map((label, idx) => {
              const active =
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

        {/* Accessibility Chips */}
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
        {mergedCtrl.sectionToggles.showChecklist && (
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
        )}

        {/* Post-Visit 1-Tap Feedback Link */}
        {currentStatus === 'completed' && (
          <a
            href={lHref('/feedback')}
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
