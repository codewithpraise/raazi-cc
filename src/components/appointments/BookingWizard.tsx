'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  Shield,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Copy,
  ExternalLink,
  Stethoscope,
  Heart,
  Baby,
  Activity,
  Smartphone,
  Trash2,
  ShieldCheck,
  QrCode,
  Sparkles,
  Building2,
  UserCheck,
  MessageCircle,
  X,
  Info,
  Bone,
  Eye,
  PhoneCall,
  Printer,
  PlusCircle,
  Sun,
  CloudSun,
  Moon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch } from '@/lib/api-client'
import { DigitalOpdToken } from './DigitalOpdToken'
import { LiveQueueTrackerTab } from './LiveQueueTrackerTab'

interface Slot {
  slot_id: number
  session_id: number
  slot_date: string
  start_time: string
  end_time: string
  doctor_id?: number
  doctor_name: string
  department_id?: number
  department_name: string
  facility_name: string
  booking_mode: 'request_to_confirm' | 'instant_confirm'
  available_capacity: number
  is_past?: boolean
  is_booked?: boolean
  is_available?: boolean
  status?: 'available' | 'past' | 'booked'
}

interface BookingWizardProps {
  locale: string
}

export function BookingWizard({ locale }: BookingWizardProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const wizardTopRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<number>(1)
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true)
  const [slots, setSlots] = useState<Slot[]>([])
  const [dbDepartments, setDbDepartments] = useState<any[]>([])
  const [dbDoctors, setDbDoctors] = useState<any[]>([])
  const [inquiryDept, setInquiryDept] = useState<any | null>(null)
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All')
  const [selectedDoctor, setSelectedDoctor] = useState<string>('ALL')
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [selectedDateTab, setSelectedDateTab] = useState<string>('')
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({})

  // Form Fields
  const [patientName, setPatientName] = useState<string>('')
  const [patientPhone, setPatientPhone] = useState<string>('')
  const [patientEmail, setPatientEmail] = useState<string>('')
  const [isMinor, setIsMinor] = useState<boolean>(false)
  const [guardianName, setGuardianName] = useState<string>('')
  const [preferredChannel, setPreferredChannel] = useState<'sms' | 'whatsapp' | 'phone'>('sms')
  const [consentGiven, setConsentGiven] = useState<boolean>(false)
  const [idempotencyKey, setIdempotencyKey] = useState<string>('')
  const [activeTab, setActiveTab] = useState<'book' | 'live_queue' | 'my_bookings'>('book')
  const [deviceBookings, setDeviceBookings] = useState<any[]>([])

  // Submission State & Conflict Resolution Structure
  interface SubmitErrorInfo {
    message: string
    code?: string
    details?: {
      conflictType?: 'TIME_SLOT_CONFLICT' | 'DUPLICATE_DOCTOR_BOOKING' | 'DUPLICATE_DEPARTMENT_BOOKING' | 'ACTIVE_LIMIT' | 'PAST_SLOT'
      conflictingAppointment?: {
        public_reference: string
        doctor_name: string
        department_name?: string
        appointment_date: string
        start_time: string
        end_time: string
        start_iso?: string
        end_iso?: string
        patient_name: string
      }
      suggestedActionEn?: string
      suggestedActionUr?: string
      [key: string]: any
    }
  }

  const [submitting, setSubmitting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<SubmitErrorInfo | null>(null)
  const [bookingResult, setBookingResult] = useState<any | null>(null)
  const [copied, setCopied] = useState<boolean>(false)

  // On initial mount (e.g. clicking appointment button), start at the TOP of the page.
  // When advancing/submitting appointment stages, smoothly scroll to the top of the appointment stage section.
  const isInitialMount = useRef(true)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      return
    }

    if (typeof window !== 'undefined' && wizardTopRef.current) {
      const topOffset = wizardTopRef.current.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top: Math.max(0, topOffset), behavior: 'smooth' })
    }
  }, [step])

  // Initialize browser idempotency key and load device appointment history
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIdempotencyKey(`guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`)
      try {
        const raw = localStorage.getItem('raazi_appointment_history')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) setDeviceBookings(parsed)
        }
      } catch {}
    }
  }, [])

  // Live status synchronization on Step 5 (Receipt & Digital OPD Pass)
  useEffect(() => {
    if (step !== 5 || !bookingResult?.public_reference) return
    let isMounted = true

    async function pollLiveStatus() {
      try {
        const res = await fetch(
          `/api/appointments/live-channel?ref=${encodeURIComponent(bookingResult.public_reference)}`,
          { cache: 'no-store' }
        )
        const json = await res.json()
        if (isMounted && json.success) {
          if (
            json.status !== bookingResult.status ||
            json.tokenNumber !== bookingResult.token_number ||
            json.isExpired !== bookingResult.is_expired
          ) {
            setBookingResult((prev: any) => ({
              ...prev,
              status: json.status,
              token_number: json.tokenNumber || prev.token_number,
              room_number: json.roomNumber || prev.room_number,
              cancellation_reason: json.cancellationReason || prev.cancellation_reason,
              operational_notes: json.operationalNotes || prev.operational_notes,
              is_expired: json.isExpired,
            }))

            // Synchronize local storage device history
            try {
              const raw = localStorage.getItem('raazi_appointment_history')
              if (raw) {
                const history = JSON.parse(raw)
                const updated = history.map((item: any) =>
                  item.public_reference === bookingResult.public_reference
                    ? {
                        ...item,
                        status: json.status,
                        token_number: json.tokenNumber || item.token_number,
                        cancellation_reason: json.cancellationReason || item.cancellation_reason,
                        is_expired: json.isExpired,
                      }
                    : item
                )
                localStorage.setItem('raazi_appointment_history', JSON.stringify(updated))
                setDeviceBookings(updated)
              }
            } catch {}
          }
        }
      } catch {}
    }

    const interval = setInterval(pollLiveStatus, 5000)
    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [step, bookingResult?.public_reference, bookingResult?.status, bookingResult?.token_number, bookingResult?.is_expired])

  // Synchronize active device bookings with live reception channel
  useEffect(() => {
    if (deviceBookings.length === 0) return
    let isMounted = true

    async function syncActiveBookings() {
      let hasUpdates = false
      const updatedList = await Promise.all(
        deviceBookings.map(async (item) => {
          if (
            ['completed', 'rejected', 'no_show', 'cancelled_by_patient', 'cancelled_by_staff'].includes(
              item.status
            )
          ) {
            return item
          }
          try {
            const res = await fetch(
              `/api/appointments/live-channel?ref=${encodeURIComponent(item.public_reference)}`,
              { cache: 'no-store' }
            )
            const json = await res.json()
            if (
              json.success &&
              (json.status !== item.status ||
                json.tokenNumber !== item.token_number ||
                json.isExpired !== item.is_expired)
            ) {
              hasUpdates = true
              return {
                ...item,
                status: json.status,
                token_number: json.tokenNumber || item.token_number,
                cancellation_reason: json.cancellationReason || item.cancellation_reason,
                is_expired: json.isExpired,
              }
            }
          } catch {}
          return item
        })
      )

      if (isMounted && hasUpdates) {
        setDeviceBookings(updatedList)
        try {
          localStorage.setItem('raazi_appointment_history', JSON.stringify(updatedList))
        } catch {}
      }
    }

    syncActiveBookings()
    const timer = setInterval(syncActiveBookings, 12000)
    return () => {
      isMounted = false
      clearInterval(timer)
    }
  }, [activeTab, deviceBookings.length])

  function handleDeleteFromDevice(ref: string) {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('raazi_appointment_history')
        if (raw) {
          const parsed = JSON.parse(raw)
          const updated = parsed.filter((item: any) => item.public_reference !== ref)
          localStorage.setItem('raazi_appointment_history', JSON.stringify(updated))
          setDeviceBookings(updated)
        }
      } catch {}
    }
  }

  // Load available slots
  useEffect(() => {
    async function fetchAvailability() {
      setLoadingSlots(true)
      try {
        const result = await safeApiFetch('/api/appointments/availability')
        const data = result.data
        if (result.ok && data?.success && Array.isArray(data.slots)) {
          setSlots(data.slots)
        }
      } catch (err) {
        console.error('Failed to load slots:', err)
      } finally {
        setLoadingSlots(false)
      }
    }
    fetchAvailability()
  }, [])

  // Load authoritative clinical departments and consultants catalog
  useEffect(() => {
    async function fetchCatalog() {
      try {
        const result = await safeApiFetch('/api/appointments/doctors')
        const data = result.data
        if (result.ok && data?.success) {
          if (Array.isArray(data.departments)) setDbDepartments(data.departments)
          if (Array.isArray(data.doctors)) setDbDoctors(data.doctors)
        }
      } catch (err) {
        console.error('Failed to load doctors & departments catalog:', err)
      }
    }
    fetchCatalog()
  }, [])

  // Filter slots by selected department and selected doctor
  const departments = ['All', ...Array.from(new Set(slots.map((s) => s.department_name)))]
  const filteredSlots = slots.filter((s) => {
    if (selectedDepartment !== 'All' && s.department_name !== selectedDepartment) return false
    if (selectedDoctor !== 'ALL') {
      if (s.doctor_name === selectedDoctor) return true
      const cleanSlotDoc = (s.doctor_name || '').toLowerCase().replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.)\s+/i, '').trim()
      const cleanSelDoc = selectedDoctor.toLowerCase().replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.)\s+/i, '').trim()
      if (cleanSlotDoc === cleanSelDoc || cleanSlotDoc.includes(cleanSelDoc) || cleanSelDoc.includes(cleanSlotDoc)) return true
      return false
    }
    return true
  })

  // Group slots by date
  const slotsByDate: { [date: string]: Slot[] } = {}
  filteredSlots.forEach((slot) => {
    if (!slotsByDate[slot.slot_date]) slotsByDate[slot.slot_date] = []
    slotsByDate[slot.slot_date]!.push(slot)
  })

  // Current Pakistan standard date string: YYYY-MM-DD
  const todayPktStr = React.useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())
    } catch {
      return new Date().toISOString().slice(0, 10)
    }
  }, [])

  // Strictly the next 5 upcoming available calendar days from today onwards (auto-advances as days pass)
  const available5Dates = React.useMemo(() => {
    const uniqueDates = Array.from(
      new Set(
        filteredSlots
          .map((s) => s.slot_date)
          .filter((d) => Boolean(d) && d >= todayPktStr)
      )
    ).sort()
    return uniqueDates.slice(0, 5)
  }, [filteredSlots, todayPktStr])

  // Automatically select the first available date tab
  useEffect(() => {
    if (available5Dates.length > 0) {
      if (!selectedDateTab || !available5Dates.includes(selectedDateTab)) {
        setSelectedDateTab(available5Dates[0]!)
      }
    } else {
      setSelectedDateTab('')
    }
  }, [available5Dates, selectedDateTab])

  // Helper to format tab day name (e.g. "TODAY", "TOMORROW", "WED")
  function getTabDayLabel(dateStr: string) {
    if (dateStr === todayPktStr) {
      return isUrdu ? 'آج' : 'Today'
    }
    const d = new Date(dateStr + 'T12:00:00Z')
    const t = new Date(todayPktStr + 'T12:00:00Z')
    const diffDays = Math.round((d.getTime() - t.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays === 1) {
      return isUrdu ? 'کل' : 'Tomorrow'
    }
    return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
      weekday: 'short',
      timeZone: 'Asia/Karachi',
    })
  }

  // Helper to format tab date (e.g. "04 Nov")
  function getTabDateLabel(dateStr: string) {
    const d = new Date(dateStr + 'T12:00:00Z')
    return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Karachi',
    })
  }

  // Active slots for the selected date tab
  const activeDateSlots = React.useMemo(() => {
    if (!selectedDateTab) return []
    return filteredSlots.filter((s) => s.slot_date === selectedDateTab)
  }, [filteredSlots, selectedDateTab])

  // Split active date slots into 3 clear clinical shifts:
  // Morning (before 12 PM), Afternoon (12 PM - 5 PM), Evening (5 PM onwards)
  const activeDateShifts = React.useMemo(() => {
    const morning: Slot[] = []
    const afternoon: Slot[] = []
    const evening: Slot[] = []

    activeDateSlots.forEach((s) => {
      let hour = 9
      try {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Karachi',
          hour: 'numeric',
          hour12: false,
        }).format(new Date(s.start_time))
        hour = Number(parts)
      } catch {
        hour = new Date(s.start_time).getHours()
      }

      if (hour < 12) {
        morning.push(s)
      } else if (hour < 17) {
        afternoon.push(s)
      } else {
        evening.push(s)
      }
    })

    return { morning, afternoon, evening }
  }, [activeDateSlots])

  // Format date display
  function formatDateHeader(dateStr: string) {
    const d = new Date(dateStr)
    return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  }

  // Format time display
  function formatTime(isoStr: string) {
    const d = new Date(isoStr)
    return d.toLocaleTimeString(isUrdu ? 'ur-PK' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi',
    })
  }

  // Auto-expand earliest date by default
  useEffect(() => {
    const dates = Object.keys(slotsByDate)
    if (dates.length > 0) {
      setExpandedDates((prev) => {
        if (Object.keys(prev).length === 0) {
          return { [dates[0]!]: true }
        }
        return prev
      })
    }
  }, [slots.length, selectedDepartment, selectedDoctor])

  // Ensure date containing selectedSlot stays expanded
  useEffect(() => {
    if (selectedSlot?.slot_date) {
      setExpandedDates((prev) => ({
        ...prev,
        [selectedSlot.slot_date]: true,
      }))
    }
  }, [selectedSlot])

  function toggleDateAccordion(dateStr: string) {
    setExpandedDates((prev) => ({
      ...prev,
      [dateStr]: !prev[dateStr],
    }))
  }

  function handleExpandAllDates() {
    const allExp: Record<string, boolean> = {}
    Object.keys(slotsByDate).forEach((d) => {
      allExp[d] = true
    })
    setExpandedDates(allExp)
  }

  function handleCollapseAllDates() {
    setExpandedDates({})
  }

  // Handle Form Submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedSlot) return

    if (!consentGiven) {
      setSubmitError({
        message: isUrdu
          ? 'براہ کرم اپوائنٹمنٹ کے قواعد و ضوابط سے اتفاق کریں۔'
          : 'Please accept the consent terms before submitting.',
      })
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      const result = await safeApiFetch('/api/appointments/book', {
        method: 'POST',
        body: JSON.stringify({
          slot_id: selectedSlot.slot_id,
          patient_name: patientName,
          patient_phone: patientPhone,
          patient_email: patientEmail || undefined,
          is_minor: isMinor,
          guardian_name: isMinor ? guardianName : undefined,
          preferred_locale: locale === 'ur' ? 'ur' : 'en',
          preferred_channel: preferredChannel,
          booking_source: 'online_guest',
          idempotency_key: idempotencyKey,
          consent_given: true,
        }),
      })

      const data = result.data

      if (!result.ok || !data?.success) {
        setSubmitError({
          message: data?.error || result.error || 'Failed to submit booking request.',
          code: data?.code,
          details: data?.details,
        })
        return
      }

      setBookingResult(data)

      // Save to localStorage raazi_appointment_history (30-day device persistence)
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('raazi_appointment_history')
          const existing = raw ? JSON.parse(raw) : []
          const record = {
            public_reference: data.public_reference,
            patient_name: patientName,
            patient_phone: patientPhone,
            doctor_name: data.doctor_name,
            department_name: data.department_name,
            appointment_date: data.appointment_date,
            start_time: data.start_time,
            management_token: data.management_token,
            status: data.status || 'pending_confirmation',
            created_at: new Date().toISOString(),
          }
          const filtered = Array.isArray(existing)
            ? existing.filter((item: any) => item.public_reference !== data.public_reference)
            : []
          filtered.unshift(record)
          localStorage.setItem('raazi_appointment_history', JSON.stringify(filtered.slice(0, 30)))
        } catch (e) {
          console.error('Failed to save to local appointment history:', e)
        }
      }

      setStep(5) // Move to confirmation screen
    } catch (err: any) {
      setSubmitError({
        message: err.message || 'An unexpected error occurred. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  function handleCopyReference() {
    if (bookingResult?.public_reference) {
      navigator.clipboard.writeText(bookingResult.public_reference)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function handleDownloadIcs() {
    if (!bookingResult) return
    const title = `OPD Consultation: ${bookingResult.doctor_name || 'Specialist'}`
    const description = `Consultation with ${bookingResult.doctor_name} (${bookingResult.department_name}) at Alkhidmat Raazi Hospital Rawalpindi. Reference: ${bookingResult.public_reference}. Please arrive 15 minutes early at Ground Floor OPD Reception.`
    const location = `Alkhidmat Raazi Hospital, Chandni Chowk, Murree Road, Rawalpindi`

    const start = new Date(bookingResult.start_time)
    const end = new Date(bookingResult.end_time || new Date(start.getTime() + 15 * 60000))
    const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Alkhidmat Raazi Hospital//OPD Appointment System//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:raazi-${bookingResult.public_reference}@raazi.hospital`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(start)}`,
      `DTEND:${formatDate(end)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-PT60M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder: Upcoming Raazi Hospital OPD Appointment',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const link = document.createElement('a')
    link.href = window.URL.createObjectURL(blob)
    link.setAttribute('download', `raazi-appointment-${bookingResult.public_reference}.ics`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function handleShareWhatsApp() {
    if (!bookingResult) return
    const msg = encodeURIComponent(
      `Alkhidmat Raazi Hospital Rawalpindi — OPD Consultation Slip:\n\nPatient: ${patientName || 'Patient'}\nDoctor: ${bookingResult.doctor_name} (${bookingResult.department_name})\nDate: ${bookingResult.appointment_date}\nTime: ${formatTime(bookingResult.start_time)}\nRoom: ${bookingResult.room_number || 'OPD Room'}\nReference: ${bookingResult.public_reference}\nStatus: ${bookingResult.status.replace(/_/g, ' ').toUpperCase()}\n\nPlease report 15 mins prior to OPD Desk. Helpline: 051-111-122-333.`
    )
    window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank')
  }

  function resetForNewBooking() {
    setSelectedDepartment('All')
    setSelectedDoctor('ALL')
    setSelectedSlot(null)
    setPatientName('')
    setPatientPhone('')
    setPatientEmail('')
    setIsMinor(false)
    setGuardianName('')
    setConsentGiven(false)
    setBookingResult(null)
    setSubmitError(null)
    setIdempotencyKey(`guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`)
    setStep(1)
  }

  return (
    <div
      ref={wizardTopRef}
      dir={isRTL ? 'rtl' : 'ltr'}
      className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-xl overflow-hidden transition-all scroll-mt-24"
    >
      {/* Emergency Advisory Strip */}
      <div className="bg-amber-500/10 dark:bg-amber-500/15 border-b border-amber-500/20 px-6 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className={cn('leading-relaxed', isUrdu && 'font-urdu')}>
            {isUrdu
              ? 'یہ سروس صرف او پی ڈی کلینکس کے لیے ہے۔ ہنگامی حالت میں فوری ایمرجنسی گیٹ ۱ پر تشریف لائیں۔'
              : 'This portal is for routine OPD consultations only. For medical emergencies, proceed to 24/7 Emergency (Gate 1).'}
          </span>
        </div>
        <a
          href="tel:051111122333"
          className="shrink-0 font-bold underline hover:text-amber-700 dark:hover:text-amber-100 transition-colors"
        >
          051-111-122-333
        </a>
      </div>

      {/* View Switcher: Book Consultation vs. My Bookings on This Device */}
      <div className="bg-neutral-100 dark:bg-zinc-800/60 p-2 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('book')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
              activeTab === 'book'
                ? 'bg-white dark:bg-zinc-900 text-[#0B4F9E] dark:text-sky-400 shadow-xs'
                : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
            )}
          >
            <Calendar className="h-4 w-4" />
            <span>{isUrdu ? 'نئی اپوائنٹمنٹ بک کریں' : 'Schedule Consultation'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('live_queue')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer relative',
              activeTab === 'live_queue'
                ? 'bg-white dark:bg-zinc-900 text-[#0B4F9E] dark:text-sky-400 shadow-xs'
                : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
            )}
          >
            <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isUrdu ? 'لائیو کلینک شیڈول' : 'Live Clinic Schedule'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my_bookings')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer relative',
              activeTab === 'my_bookings'
                ? 'bg-white dark:bg-zinc-900 text-[#0B4F9E] dark:text-sky-400 shadow-xs'
                : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
            )}
          >
            <Smartphone className="h-4 w-4" />
            <span>{isUrdu ? 'محفوظ اپوائنٹمنٹس' : 'Saved Consultations'}</span>
            {deviceBookings.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0B4F9E] text-white">
                {deviceBookings.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 text-[11px] text-neutral-500 dark:text-zinc-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{isUrdu ? 'ریکارڈ صرف اس ڈیوائس پر محفوظ ہے' : 'Saved on this device'}</span>
        </div>
      </div>

      {activeTab === 'my_bookings' ? (
        <div className="p-6 sm:p-10 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 dark:border-zinc-800 pb-4 flex-wrap gap-2">
            <div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-[#0B4F9E]" />
                <span>{isUrdu ? 'اس ڈیوائس میں محفوظ اپوائنٹمنٹس' : 'Your Saved Consultations'}</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1">
                {isUrdu
                  ? 'آپ کی بکنگز اس ڈیوائس پر محفوظ ہیں تاکہ ہسپتال آمد پر ٹوکن اور صورتحال باآسانی دیکھی جا سکے۔'
                  : 'Your consultation passes are saved locally on this device for quick arrival check-in and token verification.'}
              </p>
            </div>
            {deviceBookings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(isUrdu ? 'کیا آپ تمام بکنگز مٹانا چاہتے ہیں؟' : 'Clear all bookings from this device?')) {
                    localStorage.removeItem('raazi_appointment_history')
                    setDeviceBookings([])
                  }
                }}
                className="text-xs text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isUrdu ? 'تمام صاف کریں' : 'Clear All'}</span>
              </button>
            )}
          </div>

          {deviceBookings.length === 0 ? (
            <div className="py-12 text-center text-neutral-400 space-y-3">
              <Smartphone className="h-10 w-10 mx-auto text-neutral-300 dark:text-zinc-700" />
              <p className="text-sm">
                {isUrdu
                  ? 'اس ڈیوائس پر ابھی کوئی اپوائنٹمنٹ محفوظ نہیں ہے۔'
                  : 'No appointments stored on this device yet.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className="px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors cursor-pointer"
              >
                {isUrdu ? 'پہلی اپوائنٹمنٹ بک کریں' : 'Book Your First Appointment'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {deviceBookings.map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 space-y-3 text-start"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-[#0B4F9E] dark:text-sky-400">
                      {item.token_number || item.public_reference}
                    </span>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border',
                        item.status === 'confirmed' &&
                          'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
                        item.status === 'checked_in' &&
                          'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/30',
                        item.status === 'pending_confirmation' &&
                          'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
                        item.status === 'rejected' &&
                          'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
                        (item.status === 'completed' || item.is_expired) &&
                          'bg-neutral-500/10 text-neutral-700 dark:text-neutral-400 border-neutral-500/30',
                        !['confirmed', 'checked_in', 'pending_confirmation', 'rejected', 'completed'].includes(
                          item.status
                        ) && 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
                      )}
                    >
                      {item.status === 'confirmed'
                        ? isUrdu
                          ? 'کنفرم شدہ'
                          : 'Confirmed'
                        : item.status === 'checked_in'
                        ? isUrdu
                          ? 'او پی ڈی حاضر'
                          : 'Checked In'
                        : item.status === 'pending_confirmation'
                        ? isUrdu
                          ? 'زیر جائزہ'
                          : 'Pending Review'
                        : item.status === 'rejected'
                        ? isUrdu
                          ? 'منسوخ / مسترد'
                          : 'Declined'
                        : item.status === 'completed' || item.is_expired
                        ? isUrdu
                          ? 'مکمل / منقضی'
                          : 'Concluded'
                        : item.status
                        ? item.status.replace(/_/g, ' ')
                        : 'Pending'}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-bold text-neutral-900 dark:text-zinc-100">
                      {item.doctor_name || 'Specialist Consultant'}
                    </div>
                    <div className="text-neutral-500 dark:text-zinc-400">
                      {item.department_name}
                    </div>
                    <div className="text-neutral-700 dark:text-zinc-300 font-medium pt-1 flex items-center gap-3">
                      <span>{item.appointment_date}</span>
                      <span>·</span>
                      <span>{item.start_time ? formatTime(item.start_time) : ''}</span>
                    </div>
                  </div>

                  {item.cancellation_reason && (
                    <div className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900 leading-relaxed">
                      <span className="font-bold">{isUrdu ? 'وجہ: ' : 'Reason: '}</span>
                      {item.cancellation_reason}
                    </div>
                  )}

                  <div className="pt-2 border-t border-neutral-200/80 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={lHref(`/appointments/track?ref=${encodeURIComponent(item.public_reference)}&phone=${encodeURIComponent(item.patient_phone || '')}`)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>{isUrdu ? 'او پی ڈی پاس دیکھیں' : 'View OPD Pass'}</span>
                      </Link>

                      {(item.status === 'completed' || item.status === 'rejected' || item.is_expired) && (
                        <button
                          type="button"
                          onClick={() => {
                            resetForNewBooking()
                            setActiveTab('book')
                          }}
                          className="px-3 py-1.5 rounded-xl border border-[#0B4F9E] text-[#0B4F9E] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {isUrdu ? 'دوبارہ بک کریں' : 'Book Again'}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteFromDevice(item.public_reference)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Remove from this device"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'live_queue' ? (
        <LiveQueueTrackerTab locale={locale} />
      ) : (
        <>
      {/* Wizard Header Progress */}
      <div className="border-b border-neutral-100 dark:border-zinc-800/80 px-6 sm:px-10 py-6 bg-neutral-50/50 dark:bg-zinc-900/40">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          {[
            { stepNum: 1, labelEn: 'Department', labelUr: 'او پی ڈی شعبہ' },
            { stepNum: 2, labelEn: 'Choose Doctor', labelUr: 'معالج کا انتخاب' },
            { stepNum: 3, labelEn: 'Select Time', labelUr: 'وقت کا انتخاب' },
            { stepNum: 4, labelEn: 'Patient Details', labelUr: 'مریض کی تفصیلات' },
            { stepNum: 5, labelEn: 'OPD Pass', labelUr: 'او پی ڈی پاس' },
          ].map((item) => (
            <div key={item.stepNum} className="flex flex-col items-center gap-1.5 text-center">
              <div
                className={cn(
                  'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all',
                  step === item.stepNum
                    ? 'bg-[#0B4F9E] text-white ring-4 ring-[#0B4F9E]/20 shadow-md'
                    : step > item.stepNum
                    ? 'bg-emerald-600 text-white'
                    : 'bg-neutral-200 dark:bg-zinc-800 text-neutral-500 dark:text-zinc-400'
                )}
              >
                {step > item.stepNum ? <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" /> : item.stepNum}
              </div>
              <span
                className={cn(
                  'text-[10px] sm:text-xs font-medium',
                  step === item.stepNum
                    ? 'text-[#0B4F9E] dark:text-sky-400 font-bold'
                    : 'text-neutral-500 dark:text-zinc-400',
                  isUrdu && 'font-urdu'
                )}
              >
                {isUrdu ? item.labelUr : item.labelEn}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-10">
        {/* STEP 1: Select Department (Pure Departments, NO Doctor Names) */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2
                className={cn(
                  'text-xl sm:text-2xl font-bold text-neutral-900 dark:text-zinc-100',
                  isUrdu && 'font-urdu'
                )}
              >
                {isUrdu ? 'او پی ڈی شعبہ منتخب کریں' : 'Select OPD Department & Clinical Service'}
              </h2>
              <p
                className={cn(
                  'text-sm text-neutral-500 dark:text-zinc-400 mt-1',
                  isUrdu && 'font-urdu'
                )}
              >
                {isUrdu
                  ? 'الخدمت راضی ہسپتال میں پی ایم ڈی سی تصدیق شدہ ماہر معالجین دستیاب ہیں۔ اگلے مرحلے میں آپ اپنی پسند کا معالج منتخب کر سکیں گے۔'
                  : 'All clinics operate under PMDC verified consultants. You can choose your preferred doctor in the next step.'}
              </p>
            </div>

            {/* Assistance Banner for Walk-in Consultation / Reception Inquiries (if requested) */}
            {inquiryDept && (
              <div className="p-5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800/70 text-start flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-200 shadow-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#0B4F9E] dark:text-sky-200 font-bold text-sm">
                    <Info className="h-4 w-4 shrink-0 text-[#0B4F9E] dark:text-sky-400" />
                    <span className={cn(isUrdu && 'font-urdu')}>
                      {isUrdu ? inquiryDept.name_urdu || inquiryDept.name_en : inquiryDept.name_en} — {isUrdu ? 'او پی ڈی و کلینک معلومات' : 'OPD & Clinical Services Guidance'}
                    </span>
                  </div>
                  <p className={cn('text-xs text-neutral-700 dark:text-zinc-300 leading-relaxed max-w-2xl', isUrdu && 'font-urdu')}>
                    {isUrdu
                      ? 'الخدمت راضی ہسپتال راولپنڈی میں ماہر معالجین روزانہ او پی ڈی میں خدمات سرانجام دے رہے ہیں۔ براہِ راست معلومات یا ٹوکن کے لیے استقبالیہ سے رابطہ کریں۔'
                      : 'Specialist consultants are on duty across daily OPD clinics at Alkhidmat Raazi Hospital. You may book online below or contact reception directly.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <a
                    href="tel:051111122333"
                    className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>051-111-122-333</span>
                  </a>
                  <a
                    href={`https://wa.me/923000544522?text=${encodeURIComponent(`As-salamu alaykum. I would like to inquire about OPD doctor clinic timings for ${inquiryDept.name_en} at Alkhidmat Raazi Hospital Rawalpindi.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setInquiryDept(null)}
                    className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-200/50 transition-colors cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {loadingSlots ? (
              <div className="py-16 text-center text-neutral-400 flex flex-col items-center gap-3">
                <RefreshCw className="h-8 w-8 animate-spin text-[#0B4F9E]" />
                <span className={isUrdu ? 'font-urdu' : ''}>
                  {isUrdu ? 'دستیاب اوقات تلاش کیے جا رہے ہیں...' : 'Checking hospital slot availability...'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(() => {
                  // Compile all departments: prioritizing departments with active slots
                  const allDepts = dbDepartments.length > 0
                    ? dbDepartments
                    : [
                        { id: 3, slug: 'orthopedics', name_en: 'Orthopaedics & Trauma Surgery', name_urdu: 'شعبہ ہڈیوں، جوڑوں اور ٹراما سرجری', doctor_count: 8 },
                        { id: 4, slug: 'gynecology', name_en: 'Obstetrics & Gynaecology (Maternity Complex)', name_urdu: 'شعبہ امراض نسواں و زچگی', doctor_count: 17 },
                        { id: 2, slug: 'pediatrics', name_en: 'Pediatrics & Neonatal Intensive Care (NICU)', name_urdu: 'شعبہ اطفال و انتہائی نگہداشت نوزائیدہ (این آئی سی یو)', doctor_count: 13 },
                        { id: 1, slug: 'medicine', name_en: 'Internal Medicine & Diabetology', name_urdu: 'شعبہ جنرل میڈیسن و شوگر', doctor_count: 8 },
                        { id: 8, slug: 'general-surgery', name_en: 'General & Laparoscopic Surgery', name_urdu: 'شعبہ جنرل و لیپروسکوپک سرجری', doctor_count: 16 },
                        { id: 7, slug: 'cardiology', name_en: 'Cardiology & Cardiac Care Unit (CCU)', name_urdu: 'شعبہ امراض قلب و سی سی یو', doctor_count: 6 },
                        { id: 9, slug: 'ophthalmology', name_en: 'Ophthalmology (Eye Care)', name_urdu: 'شعبہ امراض چشم (آنکھوں کا علاج)', doctor_count: 8 },
                        { id: 10, slug: 'dentistry', name_en: 'Dental Surgery & Oral Health', name_urdu: 'شعبہ دانت و زبانی صحت', doctor_count: 4 },
                        { id: 12, slug: 'ent', name_en: 'Ear, Nose & Throat (ENT)', name_urdu: 'شعبہ ناک، کان و گلا', doctor_count: 4 },
                        { id: 11, slug: 'dermatology', name_en: 'Dermatology & Cosmetology', name_urdu: 'شعبہ امراض جلد و کاسمیٹولوجی', doctor_count: 5 },
                        { id: 20, slug: 'urology', name_en: 'Urology & Kidney Care', name_urdu: 'شعبہ یورالوجی و گردہ مثانہ', doctor_count: 5 },
                        { id: 14, slug: 'nephrology', name_en: 'Nephrology & Dialysis Unit', name_urdu: 'شعبہ گردہ و ڈائیلاسز', doctor_count: 5 },
                      ]

                  // Sort: active slot departments first, then by doctor count
                  const sortedDepts = [...allDepts].sort((a, b) => {
                    const aSlots = slots.filter((s) => {
                      const sDept = (s.department_name || '').toLowerCase()
                      const dSlug = (a.slug || '').toLowerCase()
                      const dName = (a.name_en || '').toLowerCase()
                      if (dSlug.includes('ortho') && sDept.includes('ortho')) return true
                      if (dSlug.includes('gyn') && (sDept.includes('gyn') || sDept.includes('maternity'))) return true
                      return sDept === dName || sDept.includes(dSlug) || dName.includes(sDept)
                    })
                    const bSlots = slots.filter((s) => {
                      const sDept = (s.department_name || '').toLowerCase()
                      const dSlug = (b.slug || '').toLowerCase()
                      const dName = (b.name_en || '').toLowerCase()
                      if (dSlug.includes('ortho') && sDept.includes('ortho')) return true
                      if (dSlug.includes('gyn') && (sDept.includes('gyn') || sDept.includes('maternity'))) return true
                      return sDept === dName || sDept.includes(dSlug) || dName.includes(sDept)
                    })
                    if (aSlots.length > 0 && bSlots.length === 0) return -1
                    if (bSlots.length > 0 && aSlots.length === 0) return 1
                    return (b.doctor_count || 0) - (a.doctor_count || 0)
                  })

                  return sortedDepts.map((dept) => {
                    const deptSlots = slots.filter((s) => {
                      const sDept = (s.department_name || '').toLowerCase()
                      const dSlug = (dept.slug || '').toLowerCase()
                      const dName = (dept.name_en || '').toLowerCase()
                      if (dSlug.includes('ortho') && sDept.includes('ortho')) return true
                      if (dSlug.includes('gyn') && (sDept.includes('gyn') || sDept.includes('maternity'))) return true
                      return sDept === dName || sDept.includes(dSlug) || dName.includes(sDept)
                    })
                    const hasActiveSlots = deptSlots.length > 0
                    const activeDeptCanonicalName = hasActiveSlots ? deptSlots[0]?.department_name || dept.name_en : dept.name_en

                    // Choose icon
                    const slugLower = (dept.slug || '').toLowerCase()
                    const IconComponent = slugLower.includes('cardio')
                      ? Heart
                      : slugLower.includes('pedia')
                      ? Baby
                      : slugLower.includes('ortho')
                      ? Bone
                      : slugLower.includes('eye') || slugLower.includes('ophthal')
                      ? Eye
                      : slugLower.includes('gyn')
                      ? UserCheck
                      : slugLower.includes('surg')
                      ? Activity
                      : Stethoscope

                    return (
                      <button
                        key={dept.id || dept.slug}
                        type="button"
                        onClick={() => {
                          setSelectedDepartment(activeDeptCanonicalName)
                          setSelectedDoctor('ALL')
                          setSelectedSlot(null)
                          setInquiryDept(null)
                          setStep(2)
                        }}
                        className="p-5 text-start rounded-2xl border transition-all group relative cursor-pointer border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E] dark:hover:border-sky-500 bg-gradient-to-br from-neutral-50/50 via-white to-sky-50/20 dark:from-zinc-900 dark:to-zinc-900/60 shadow-xs hover:shadow-md"
                      >
                        <div className="mb-3">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105',
                              hasActiveSlots
                                ? 'bg-[#0B4F9E]/10 dark:bg-sky-500/10 text-[#0B4F9E] dark:text-sky-400'
                                : 'bg-neutral-200/70 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400'
                            )}
                          >
                            <IconComponent className="h-5 w-5" />
                          </div>
                        </div>

                        <h3 className="font-bold text-neutral-900 dark:text-zinc-100 text-base group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors">
                          {isUrdu ? dept.name_urdu || dept.name_en : dept.name_en}
                        </h3>

                        <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1 line-clamp-1 font-medium">
                          {hasActiveSlots
                            ? isUrdu
                              ? `${deptSlots.length} اوقات دستیاب · ماہر معالجین`
                              : `${deptSlots.length} active slots · Verified Specialists`
                            : isUrdu
                            ? `${dept.doctor_count || 'متعدد'} ماہر ڈاکٹرز دستیاب · او پی ڈی`
                            : `${dept.doctor_count || 'Multiple'} Specialists Available · OPD`}
                        </p>

                        <div className="mt-4 pt-3 border-t border-neutral-200/60 dark:border-zinc-800/80 flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#0B4F9E] dark:text-sky-400 font-bold">
                            {isUrdu ? 'معالج منتخب کریں' : 'Choose Specialist & Time'}
                          </span>
                          <ChevronRight className={cn('h-4 w-4 text-[#0B4F9E] dark:text-sky-400 transition-transform group-hover:translate-x-1', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                        </div>
                      </button>
                    )
                  })
                })()}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Choose Doctor in Department */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlot(null)
                    setStep(1)
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-[#0B4F9E] transition-colors mb-2 cursor-pointer"
                >
                  <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                  <span>{isUrdu ? 'واپس شعبہ منتخب کریں' : 'Change Department'}</span>
                </button>
                <h2 className={cn('text-xl sm:text-2xl font-bold text-neutral-900 dark:text-zinc-100', isUrdu && 'font-urdu')}>
                  {selectedDepartment} — {isUrdu ? 'ماہر معالج کا انتخاب کریں' : 'Select Specialist Doctor'}
                </h2>
                <p className={cn('text-sm text-neutral-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu')}>
                  {isUrdu
                    ? 'آپ اپنی پسند کے ڈاکٹر کا انتخاب کر سکتے ہیں یا جلد ترین وقت کے لیے "کوئی بھی دستیاب معالج" منتخب کر سکتے ہیں۔'
                    : 'Select your preferred consultant or choose "Any Available Consultant" to book the earliest OPD appointment.'}
                </p>
              </div>
            </div>

            {/* Doctor Selection Grid */}
            {(() => {
              const deptSlots = slots.filter((s) => s.department_name === selectedDepartment)

              // Helper to extract clean doctor name key
              function getDoctorCleanKey(rawName?: string): string {
                if (!rawName) return ''
                return rawName
                  .toLowerCase()
                  .replace(/^(dr\.|dr|prof\.|assoc\.|asst\.|brig\.|consultant)\s*/i, '')
                  .trim()
              }

              function isDoctorNameValid(rawName?: string): boolean {
                if (!rawName) return false
                const trimmed = rawName.trim()
                if (trimmed === '' || trimmed === 'Dr.' || trimmed === 'Dr' || trimmed === 'Doctor' || trimmed === 'Consultant') return false
                const clean = getDoctorCleanKey(trimmed)
                if (clean.length < 3) return false
                if (['dr', 'dr.', 'doctor', 'specialist', 'consultant'].includes(clean)) return false
                return true
              }

              // All consultants in this department from hospital database catalog
              const departmentConsultants = dbDoctors.filter((doc) => {
                if (!isDoctorNameValid(doc.name)) return false
                const sDept = (selectedDepartment || '').toLowerCase()
                const docDeptName = (doc.department_name || '').toLowerCase()
                const docDeptSlug = (doc.department_slug || '').toLowerCase()
                if (sDept.includes('ortho') && (docDeptSlug.includes('ortho') || docDeptName.includes('ortho'))) return true
                if (sDept.includes('gyn') && (docDeptSlug.includes('gyn') || docDeptName.includes('gyn') || docDeptName.includes('maternity'))) return true
                if (sDept.includes('pedia') && (docDeptSlug.includes('pedia') || docDeptName.includes('pedia'))) return true
                return docDeptName === sDept || docDeptSlug === sDept
              })

              // Build a unified deduplicated list of consultants
              type UnifiedDoctor = {
                id?: number
                slug?: string
                name: string
                designation?: string
                image_url?: string | null
                slotsCount: number
              }

              const doctorMap = new Map<string, UnifiedDoctor>()

              // 1. Add departmentConsultants from catalog
              departmentConsultants.forEach((doc) => {
                const cleanName = doc.name.trim()
                const cleanKey = getDoctorCleanKey(cleanName)
                if (cleanKey.length < 3) return
                const docSlots = deptSlots.filter((s) => {
                  if (doc.id && s.doctor_id === doc.id) return true
                  const sDocClean = getDoctorCleanKey(s.doctor_name)
                  if (sDocClean.length < 3) return false
                  return sDocClean === cleanKey || (cleanKey.length >= 5 && (sDocClean.includes(cleanKey) || cleanKey.includes(sDocClean)))
                })
                doctorMap.set(cleanKey, {
                  id: doc.id,
                  slug: doc.slug,
                  name: cleanName,
                  designation: doc.designation || undefined,
                  image_url: doc.image_url,
                  slotsCount: docSlots.length
                })
              })

              // 2. Add any additional doctors found directly in deptSlots (strictly validated)
              deptSlots.forEach((s) => {
                if (!isDoctorNameValid(s.doctor_name)) return
                const cleanName = s.doctor_name.trim()
                const cleanKey = getDoctorCleanKey(cleanName)
                if (cleanKey.length < 3) return
                if (!doctorMap.has(cleanKey)) {
                  const sSlots = deptSlots.filter((item) => {
                    const iDocClean = getDoctorCleanKey(item.doctor_name)
                    return iDocClean === cleanKey
                  })
                  doctorMap.set(cleanKey, {
                    name: cleanName,
                    slotsCount: sSlots.length
                  })
                }
              })

              // Sort: doctors with active slots first (descending), then alphabetically, strictly excluding any generic Dr.
              const allDoctors = Array.from(doctorMap.values())
                .filter((d) => isDoctorNameValid(d.name))
                .sort((a, b) => {
                  if (b.slotsCount !== a.slotsCount) return b.slotsCount - a.slotsCount
                  return a.name.localeCompare(b.name)
                })

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Option 1: Any Available Consultant (Fastest OPD Slot) */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDoctor('ALL')
                      setSelectedSlot(null)
                      setStep(3)
                    }}
                    className={cn(
                      'p-5 text-start rounded-2xl border-2 transition-all group relative cursor-pointer',
                      selectedDoctor === 'ALL'
                        ? 'border-[#0B4F9E] bg-[#0B4F9E]/5 dark:bg-sky-500/10 shadow-md ring-2 ring-[#0B4F9E]/20'
                        : 'border-blue-200/80 dark:border-blue-900/50 hover:border-[#0B4F9E] dark:hover:border-sky-500 bg-gradient-to-br from-blue-50/50 via-white to-sky-50/30 dark:from-zinc-900 dark:to-blue-950/20'
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0B4F9E] to-sky-500 text-white flex items-center justify-center shadow-md">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-sky-500/15 text-[#0B4F9E] dark:text-sky-300 border border-sky-500/20">
                        {isUrdu ? 'سب سے جلد وقت' : 'Fastest OPD Slot'}
                      </span>
                    </div>

                    <h3 className="font-bold text-neutral-900 dark:text-zinc-100 text-base group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors">
                      {isUrdu ? 'کوئی بھی دستیاب معالج' : 'Any Available Consultant'}
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-zinc-400 mt-1 line-clamp-2">
                      {isUrdu
                        ? 'اس شعبے کے تمام ماہر معالجین میں سے جلد ترین دستیاب وقت دیکھیں'
                        : 'Browse all upcoming slots across all verified specialists in this department'}
                    </p>

                    <div className="mt-4 pt-3 border-t border-blue-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-[#0B4F9E] dark:text-sky-400">
                      <span>{deptSlots.length} {isUrdu ? 'اوقات دستیاب' : 'total slots available'}</span>
                      <ChevronRight className={cn('h-4 w-4 transition-transform group-hover:translate-x-1', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                    </div>
                  </button>

                  {/* Individual Consultant Cards */}
                  {allDoctors.map((doc) => {
                    const isSelected = selectedDoctor === doc.name
                    const hasSlots = doc.slotsCount > 0

                    return (
                      <button
                        key={doc.id || doc.slug || doc.name}
                        type="button"
                        onClick={() => {
                          setSelectedDoctor(doc.name)
                          setSelectedSlot(null)
                          setStep(3)
                        }}
                        className={cn(
                          'p-5 text-start rounded-2xl border transition-all group relative cursor-pointer flex flex-col justify-between',
                          isSelected
                            ? 'border-[#0B4F9E] bg-[#0B4F9E]/5 dark:bg-sky-500/10 shadow-md ring-2 ring-[#0B4F9E]/20'
                            : hasSlots
                            ? 'border-emerald-200/80 dark:border-emerald-800/60 hover:border-[#0B4F9E] dark:hover:border-sky-500 hover:shadow-lg bg-emerald-50/15 dark:bg-zinc-900/40'
                            : 'border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E] dark:hover:border-sky-500 hover:shadow-lg bg-neutral-50/40 dark:bg-zinc-900/40'
                        )}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            {doc.image_url ? (
                              <img
                                src={doc.image_url}
                                alt={doc.name}
                                className="w-10 h-10 rounded-xl object-cover object-top border border-neutral-200 dark:border-zinc-700 shadow-xs"
                              />
                            ) : (
                              <div className={cn(
                                'w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform',
                                hasSlots
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-sky-500/10 text-[#0B4F9E] dark:text-sky-400'
                              )}>
                                <Stethoscope className="h-5 w-5" />
                              </div>
                            )}

                            {hasSlots ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                {doc.slotsCount} {isUrdu ? 'اوقات' : 'slots'}
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-[#0B4F9E] dark:text-sky-300 border border-sky-500/20">
                                {isUrdu ? 'ماہر معالج' : 'Verified Specialist'}
                              </span>
                            )}
                          </div>

                          <h3 className="font-bold text-neutral-900 dark:text-zinc-100 text-base group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 transition-colors line-clamp-1">
                            {doc.name.startsWith('Dr') || doc.name.startsWith('Prof') || doc.name.startsWith('Asso') || doc.name.startsWith('Ms') ? doc.name : `Dr ${doc.name}`}
                          </h3>
                          <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1 line-clamp-1">
                            {doc.designation && !doc.designation.includes('Hospital') ? doc.designation : (isUrdu ? 'کنسلٹنٹ او پی ڈی کلینک' : 'Consultant Specialist')}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-neutral-200/60 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-[#0B4F9E] dark:text-sky-400">
                          <span>{isUrdu ? 'وقت دیکھیں و منتخب کریں' : 'Select Doctor & View Slots'}</span>
                          <ChevronRight className={cn('h-4 w-4 transition-transform group-hover:translate-x-1', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                        </div>
                      </button>
                    )
                  })}
                </div>
              )
            })()}

            <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSelectedSlot(null)
                  setStep(1)
                }}
                className="px-5 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {isUrdu ? 'پیچھے (شعبہ جات)' : 'Back to Departments'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Choose Slot */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-[#0B4F9E] transition-colors mb-2 cursor-pointer"
                >
                  <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                  <span>{isUrdu ? 'واپس معالج منتخب کریں' : 'Change Doctor / Selection'}</span>
                </button>
                <h2 className={cn('text-xl sm:text-2xl font-bold text-neutral-900 dark:text-zinc-100', isUrdu && 'font-urdu')}>
                  {selectedDepartment} — {selectedDoctor === 'ALL' ? (isUrdu ? 'تمام دستیاب اوقات' : 'All Available Slots') : selectedDoctor}
                </h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0B4F9E]/10 text-[#0B4F9E] dark:text-sky-300">
                    {selectedDepartment}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-200 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300">
                    {selectedDoctor === 'ALL'
                      ? isUrdu
                        ? 'تمام ماہر ڈاکٹرز'
                        : 'Any Available Consultant'
                      : selectedDoctor}
                  </span>
                </div>
              </div>
            </div>

            {Object.keys(slotsByDate).length === 0 ? (
              <div className="py-12 px-6 rounded-2xl bg-neutral-50 dark:bg-zinc-900 text-center border border-dashed border-neutral-300 dark:border-zinc-800">
                <Clock className="h-8 w-8 text-neutral-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-neutral-700 dark:text-zinc-300">
                  {isUrdu ? 'اس انتخاب کے لیے فی الحال کوئی وقت دستیاب نہیں ہے۔' : 'No slots currently available for this selection.'}
                </p>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors cursor-pointer"
                >
                  {isUrdu ? 'دوسرا معالج منتخب کریں' : 'Choose Another Doctor or Clinic'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Calendar Horizon & Status Legend */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-neutral-100/70 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 text-xs">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-1.5 font-medium text-neutral-700 dark:text-zinc-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>{isUrdu ? 'دستیاب' : 'Available'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500 dark:text-zinc-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-neutral-400 dark:bg-zinc-600 shrink-0" />
                      <span>{isUrdu ? 'گزشتہ وقت (ناقابلِ انتخاب)' : 'Time Passed (Closed)'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium text-neutral-500 dark:text-zinc-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                      <span>{isUrdu ? 'مکمل بُک شدہ' : 'Fully Booked'}</span>
                    </div>
                  </div>

                  <div className="text-[11px] font-semibold text-[#0B4F9E] dark:text-sky-400">
                    {isUrdu
                      ? 'پیشگی بکنگ: ۵ روز تک · زیادہ سے زیادہ ۲ فعال اپوائنٹمنٹس'
                      : '5-Day Advance Horizon · Fair Usage: Max 2 Active Bookings'}
                  </div>
                </div>

                {/* Active Conflict Warning Banner if returned from Step 4 */}
                {submitError?.details?.conflictingAppointment && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-100 flex items-start justify-between gap-3 shadow-xs">
                    <div className="flex items-start gap-2.5">
                      <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">
                          {isUrdu
                            ? `نظام الاوقات کا تصادم: ${submitError.details.conflictingAppointment.doctor_name?.startsWith('ڈاکٹر') ? submitError.details.conflictingAppointment.doctor_name : `ڈاکٹر ${submitError.details.conflictingAppointment.doctor_name}`} کے ساتھ بکنگ`
                            : `Schedule Conflict Notice: Clashing Appointment with ${submitError.details.conflictingAppointment.doctor_name?.startsWith('Dr') ? submitError.details.conflictingAppointment.doctor_name : `Dr. ${submitError.details.conflictingAppointment.doctor_name}`}`}
                        </strong>
                        <p className="mt-0.5 text-neutral-700 dark:text-zinc-300 leading-relaxed">
                          {isUrdu
                            ? `آپ کی اس تاریخ (${submitError.details.conflictingAppointment.appointment_date}) کو ${submitError.details.conflictingAppointment.start_time} تا ${submitError.details.conflictingAppointment.end_time} پر پہلے سے اپوائنٹمنٹ ہے (ریفرنس: ${submitError.details.conflictingAppointment.public_reference})۔ براہِ کرم اس وقت سے متصادم نہ ہونے والا متبادل وقت منتخب کریں۔`
                            : `You have an existing booking on ${submitError.details.conflictingAppointment.appointment_date} from ${submitError.details.conflictingAppointment.start_time} to ${submitError.details.conflictingAppointment.end_time} (Ref: ${submitError.details.conflictingAppointment.public_reference}). Please pick a slot before or after this time window.`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubmitError(null)}
                      className="text-amber-700 dark:text-amber-400 hover:text-amber-900 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      {isUrdu ? 'ختم کریں' : 'Dismiss'}
                    </button>
                  </div>
                )}

                {/* 5-Day Interactive Calendar Tab Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-zinc-400 px-1">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#0B4F9E]" />
                      <span>{isUrdu ? 'تاریخ منتخب کریں (آئندہ ۵ ایام)' : 'Select Date (Next 5 Days)'}</span>
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      {isUrdu ? 'تاریخ گزرنے پر خودکار اپڈیٹ' : 'Auto-updates daily'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {available5Dates.map((dateStr) => {
                      const isSelected = selectedDateTab === dateStr
                      const dayLabel = getTabDayLabel(dateStr)
                      const dateLabel = getTabDateLabel(dateStr)
                      const dateSlots = filteredSlots.filter((s) => s.slot_date === dateStr)
                      const availableCount = dateSlots.filter(
                        (s) => !s.is_past && s.status !== 'past' && !s.is_booked && s.available_capacity > 0 && new Date(s.start_time).getTime() > Date.now()
                      ).length
                      const hasActiveChoice = selectedSlot?.slot_date === dateStr

                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => setSelectedDateTab(dateStr)}
                          className={cn(
                            'p-3.5 rounded-2xl border text-center transition-all cursor-pointer relative flex flex-col items-center justify-between min-h-[92px]',
                            isSelected
                              ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-md ring-2 ring-[#0B4F9E]/25'
                              : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 hover:border-neutral-300 dark:hover:border-zinc-700 text-neutral-800 dark:text-zinc-200'
                          )}
                        >
                          {hasActiveChoice && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900 flex items-center justify-center text-white shadow-xs">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <span
                            className={cn(
                              'text-xs font-bold uppercase tracking-wider',
                              isSelected ? 'text-sky-100' : 'text-neutral-500 dark:text-zinc-400'
                            )}
                          >
                            {dayLabel}
                          </span>
                          <span className="text-base font-extrabold my-1">
                            {dateLabel}
                          </span>
                          <span
                            className={cn(
                              'text-[10px] font-bold px-2 py-0.5 rounded-full',
                              isSelected
                                ? 'bg-white/20 text-white'
                                : availableCount > 0
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-400'
                            )}
                          >
                            {availableCount > 0
                              ? `${availableCount} ${isUrdu ? 'اوقات' : 'slots'}`
                              : (isUrdu ? 'کلینک بند' : 'Closed')}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Selected Day Clinical Shifts Container */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-neutral-900 dark:text-zinc-100">
                        {formatDateHeader(selectedDateTab)}
                      </span>
                      <span className="text-xs text-neutral-400 font-mono">
                        ({selectedDateTab})
                      </span>
                    </div>

                    {selectedSlot?.slot_date === selectedDateTab && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#0B4F9E] text-white flex items-center gap-1.5 shadow-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isUrdu ? 'منتخب وقت:' : 'Selected:'} {formatTime(selectedSlot.start_time)}</span>
                      </span>
                    )}
                  </div>

                  {/* 3 Calm Clinical Shift Cards */}
                  {activeDateSlots.length === 0 ? (
                    <div className="py-12 px-6 rounded-2xl bg-neutral-50 dark:bg-zinc-900 text-center border border-dashed border-neutral-300 dark:border-zinc-800">
                      <Clock className="h-8 w-8 text-neutral-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-neutral-700 dark:text-zinc-300">
                        {isUrdu ? 'اس تاریخ کو کوئی کلینک شیڈول نہیں ہے۔' : 'No clinic sessions scheduled on this date.'}
                      </p>
                      <p className="text-xs text-neutral-500 mt-1">
                        {isUrdu ? 'براہِ کرم اوپر دی گئی دیگر ۴ تاریخوں میں سے کسی ایک کا انتخاب کریں۔' : 'Please select one of the other upcoming dates above.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {[
                        {
                          id: 'morning',
                          titleEn: 'Morning Clinic',
                          titleUr: 'صبح کی کلینک',
                          timingEn: '08:00 AM – 12:00 PM',
                          timingUr: 'صبح ۰۸:۰۰ تا ۱۲:۰۰ دوپہر',
                          icon: Sun,
                          iconColor: 'text-amber-500',
                          slots: activeDateShifts.morning,
                        },
                        {
                          id: 'afternoon',
                          titleEn: 'Afternoon Clinic',
                          titleUr: 'دوپہر کی کلینک',
                          timingEn: '12:00 PM – 05:00 PM',
                          timingUr: 'دوپہر ۱۲:۰۰ تا ۰۵:۰۰ شام',
                          icon: CloudSun,
                          iconColor: 'text-sky-500',
                          slots: activeDateShifts.afternoon,
                        },
                        {
                          id: 'evening',
                          titleEn: 'Evening Clinic',
                          titleUr: 'شام کی کلینک',
                          timingEn: '05:00 PM – 10:00 PM',
                          timingUr: 'شام ۰۵:۰۰ تا ۱۰:۰۰ رات',
                          icon: Moon,
                          iconColor: 'text-indigo-500',
                          slots: activeDateShifts.evening,
                        },
                      ].map((shift) => {
                        const ShiftIcon = shift.icon
                        const shiftSlots = shift.slots
                        const availableShiftSlots = shiftSlots.filter(
                          (s) => !s.is_past && s.status !== 'past' && !s.is_booked && s.available_capacity > 0 && new Date(s.start_time).getTime() > Date.now()
                        )

                        return (
                          <div
                            key={shift.id}
                            className="p-4 rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 shadow-xs"
                          >
                            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-neutral-100 dark:border-zinc-800/80">
                              <div className="flex items-center gap-2.5">
                                <div className={cn('p-1.5 rounded-xl bg-neutral-100 dark:bg-zinc-800', shift.iconColor)}>
                                  <ShiftIcon className="h-4 w-4" />
                                </div>
                                <div>
                                  <h3 className="text-xs font-bold text-neutral-900 dark:text-zinc-100">
                                    {isUrdu ? shift.titleUr : shift.titleEn}
                                  </h3>
                                  <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                                    {isUrdu ? shift.timingUr : shift.timingEn}
                                  </span>
                                </div>
                              </div>

                              <span
                                className={cn(
                                  'text-[10px] font-bold px-2 py-0.5 rounded-full',
                                  availableShiftSlots.length > 0
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                    : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-400'
                                )}
                              >
                                {availableShiftSlots.length > 0
                                  ? `${availableShiftSlots.length} ${isUrdu ? 'اوقات دستیاب' : 'slots available'}`
                                  : (isUrdu ? 'اس شفٹ میں کوئی وقت نہیں' : 'No available slots')}
                              </span>
                            </div>

                            {shiftSlots.length === 0 ? (
                              <p className="text-xs text-neutral-400 py-2 italic text-center">
                                {isUrdu ? 'اس شفٹ کے لیے کوئی اوقات شیڈول نہیں ہیں۔' : 'No consultation clinic scheduled in this shift.'}
                              </p>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                                {shiftSlots.map((s) => {
                                  const isSelected = selectedSlot?.slot_id === s.slot_id
                                  const isPast = Boolean(s.is_past) || s.status === 'past' || new Date(s.start_time).getTime() <= Date.now()
                                  const isBooked = !isPast && (Boolean(s.is_booked) || s.status === 'booked' || s.available_capacity <= 0)
                                  const isConflict = Boolean(
                                    submitError?.details?.conflictingAppointment &&
                                    submitError.details.conflictingAppointment.appointment_date === s.slot_date &&
                                    submitError.details.conflictingAppointment.start_iso &&
                                    submitError.details.conflictingAppointment.end_iso &&
                                    new Date(s.start_time).getTime() < new Date(submitError.details.conflictingAppointment.end_iso).getTime() &&
                                    new Date(s.end_time).getTime() > new Date(submitError.details.conflictingAppointment.start_iso).getTime()
                                  )
                                  const isSelectable = !isPast && !isBooked && !isConflict

                                  return (
                                    <button
                                      key={s.slot_id}
                                      type="button"
                                      disabled={!isSelectable}
                                      onClick={() => {
                                        if (isSelectable) setSelectedSlot(s)
                                      }}
                                      className={cn(
                                        'p-3 rounded-xl border text-center transition-all relative flex flex-col justify-between cursor-pointer',
                                        isConflict
                                          ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 cursor-not-allowed opacity-90'
                                          : isPast
                                          ? 'bg-neutral-100/90 dark:bg-zinc-850/60 border-neutral-200 dark:border-zinc-800 text-neutral-400 dark:text-zinc-500 cursor-not-allowed opacity-75 select-none'
                                          : isBooked
                                          ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-900/50 text-neutral-400 dark:text-zinc-500 cursor-not-allowed opacity-80 select-none'
                                          : isSelected
                                          ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-md ring-2 ring-[#0B4F9E]/25'
                                          : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 text-neutral-800 dark:text-zinc-200 hover:border-[#0B4F9E] dark:hover:border-sky-500 hover:shadow-xs'
                                      )}
                                      title={
                                        isConflict
                                          ? (isUrdu ? 'آپ کی دوسری اپوائنٹمنٹ کے ساتھ وقت کا تصادم ہے' : 'Conflicts with your existing appointment')
                                          : isPast
                                          ? (isUrdu ? 'یہ وقت گزر چکا ہے' : 'This consultation time has already passed')
                                          : isBooked
                                          ? (isUrdu ? 'یہ وقت مکمل طور پر بُک ہو چکا ہے' : 'This slot is fully booked')
                                          : undefined
                                      }
                                    >
                                      <div className="text-sm font-bold flex items-center justify-center gap-1">
                                        <Clock
                                          className={cn(
                                            'h-3.5 w-3.5',
                                            isConflict
                                              ? 'text-amber-600 dark:text-amber-400'
                                              : isPast
                                              ? 'text-neutral-400 dark:text-zinc-500'
                                              : isBooked
                                              ? 'text-rose-400 dark:text-rose-500'
                                              : isSelected
                                              ? 'text-white'
                                              : 'text-[#0B4F9E]'
                                          )}
                                        />
                                        <span className={cn((isPast || isConflict) && 'line-through text-neutral-400 dark:text-zinc-500')}>
                                          {formatTime(s.start_time)}
                                        </span>
                                      </div>

                                      {selectedDoctor === 'ALL' && (
                                        <div
                                          className={cn(
                                            'text-[10px] font-medium truncate max-w-[130px] mx-auto mt-0.5',
                                            isConflict
                                              ? 'text-amber-700 dark:text-amber-300'
                                              : isPast || isBooked
                                              ? 'text-neutral-400 dark:text-zinc-500'
                                              : isSelected
                                              ? 'text-white/90'
                                              : 'text-neutral-500 dark:text-zinc-400'
                                          )}
                                        >
                                          {s.doctor_name}
                                        </div>
                                      )}

                                      <div
                                        className={cn(
                                          'text-[10px] font-semibold mt-1.5 flex items-center justify-center gap-1',
                                          isConflict
                                            ? 'text-amber-700 dark:text-amber-400'
                                            : isPast
                                            ? 'text-neutral-500 dark:text-zinc-500'
                                            : isBooked
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : isSelected
                                            ? 'text-white/90'
                                            : 'text-emerald-600 dark:text-emerald-400'
                                        )}
                                      >
                                        {isConflict ? (
                                          <>
                                            <span className="w-1.5 h-1.5 rounded-full inline-block bg-amber-500" />
                                            <span>{isUrdu ? 'تصادم' : 'Conflict'}</span>
                                          </>
                                        ) : isPast ? (
                                          <>
                                            <span className="w-1.5 h-1.5 rounded-full inline-block bg-neutral-400 dark:bg-zinc-500" />
                                            <span>{isUrdu ? 'گزشتہ' : 'Passed'}</span>
                                          </>
                                        ) : isBooked ? (
                                          <>
                                            <span className="w-1.5 h-1.5 rounded-full inline-block bg-rose-500" />
                                            <span>{isUrdu ? 'پُر ہے' : 'Booked'}</span>
                                          </>
                                        ) : (
                                          <>
                                            <span
                                              className={cn(
                                                'w-1.5 h-1.5 rounded-full inline-block',
                                                isSelected ? 'bg-white' : 'bg-emerald-500'
                                              )}
                                            />
                                            <span>
                                              {s.available_capacity > 1
                                                ? `${s.available_capacity} ${isUrdu ? 'نشستیں' : 'slots'}`
                                                : isUrdu
                                                ? 'دستیاب'
                                                : 'Available'}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </button>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {isUrdu ? 'پیچھے' : 'Back'}
              </button>
              <button
                type="button"
                disabled={!selectedSlot || Boolean(selectedSlot.is_past) || selectedSlot.status === 'past' || (new Date(selectedSlot.start_time).getTime() <= Date.now())}
                onClick={() => setStep(4)}
                className={cn(
                  'px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all shadow-md',
                  selectedSlot && !selectedSlot.is_past && selectedSlot.status !== 'past' && (new Date(selectedSlot.start_time).getTime() > Date.now())
                    ? 'bg-[#0B4F9E] hover:bg-[#083c78] cursor-pointer'
                    : 'bg-neutral-300 dark:bg-zinc-800 text-neutral-400 cursor-not-allowed'
                )}
              >
                {isUrdu ? 'مریض کی تفصیلات درج کریں' : 'Continue to Details'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Patient Information Form */}
        {step === 4 && selectedSlot && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-[#0B4F9E] transition-colors mb-2 cursor-pointer"
              >
                <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                <span>{isUrdu ? 'وقت تبدیل کریں' : 'Change Slot'}</span>
              </button>
              <h2 className={cn('text-xl sm:text-2xl font-bold text-neutral-900 dark:text-zinc-100', isUrdu && 'font-urdu')}>
                {isUrdu ? 'مریض کی معلومات' : 'Patient Information'}
              </h2>
              <p className={cn('text-sm text-neutral-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu')}>
                {isUrdu
                  ? 'برائے مہربانی درست رابطہ نمبر درج کریں تاکہ استقبالیہ آپ سے رابطہ کر سکے۔'
                  : 'Please enter accurate contact details so hospital reception can coordinate your visit.'}
              </p>
            </div>

            {/* Selected Slot Summary Box */}
            <div className="p-4 rounded-2xl bg-[#0B4F9E]/5 dark:bg-sky-500/10 border border-[#0B4F9E]/20 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                <span className="font-bold text-neutral-800 dark:text-zinc-200">{selectedSlot.doctor_name}</span>
                <span className="text-neutral-400">·</span>
                <span className="text-neutral-600 dark:text-zinc-400">{selectedSlot.department_name}</span>
                <span className="text-neutral-400">·</span>
                <span className="text-neutral-500 dark:text-zinc-400">{selectedSlot.facility_name}</span>
              </div>
              <div className="flex items-center gap-3 font-semibold text-[#0B4F9E] dark:text-sky-400">
                <span>{selectedSlot.slot_date}</span>
                <span>{formatTime(selectedSlot.start_time)}</span>
              </div>
            </div>

            {/* Fair-Usage Consultation Policy Banner */}
            <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900/50 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B4F9E] dark:text-sky-400 mt-0.5" />
              <div className="space-y-0.5">
                <strong className={cn('block font-semibold', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'ہسپتال کے منصفانہ اصول برائے اپوائنٹمنٹ' : 'Raazi Fair-Usage Consultation Policy'}
                </strong>
                <p className={cn('text-neutral-600 dark:text-zinc-300 leading-relaxed text-[11px]', isUrdu && 'font-urdu')}>
                  {isUrdu
                    ? 'تمام مریضوں کی سہولت کے لیے ایک فون نمبر پر بیک وقت زیادہ سے زیادہ ۲ پیشگی اپوائنٹمنٹس بک کی جا سکتی ہیں۔ پیشگی بکنگ ۷ روز تک کے لیے کھلی ہے۔'
                    : 'To ensure fair access for all patients and prevent calendar hoarding, each contact number may hold up to 2 active appointments within the 7-day advance booking window.'}
                </p>
              </div>
            </div>

            {submitError && (
              <div
                className={cn(
                  'p-5 rounded-2xl border transition-all text-sm',
                  submitError.details?.conflictingAppointment
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 shadow-md'
                    : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
                )}
              >
                {submitError.details?.conflictingAppointment ? (
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <h4 className={cn('text-sm font-extrabold text-amber-950 dark:text-amber-200', isUrdu && 'font-urdu')}>
                          {submitError.code === 'TIME_SLOT_CONFLICT'
                            ? (isUrdu ? 'نظام الاوقات کا تصادم (Schedule Conflict)' : 'Schedule Time Conflict Detected')
                            : (isUrdu ? 'پہلے سے طے شدہ اپوائنٹمنٹ موجود ہے' : 'Active Appointment Already Scheduled')}
                        </h4>
                        <p className={cn('text-xs text-amber-800/90 dark:text-amber-300/90 mt-1 leading-relaxed', isUrdu && 'font-urdu')}>
                          {submitError.message}
                        </p>
                      </div>
                    </div>

                    {/* Conflicting Appointment Card Details */}
                    <div className="p-3.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-amber-200/80 dark:border-amber-900/60 text-xs space-y-2.5">
                      <div className="font-bold text-neutral-800 dark:text-zinc-200 flex items-center justify-between flex-wrap gap-2">
                        <span className="flex items-center gap-1.5">
                          <Stethoscope className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                          <span>{submitError.details.conflictingAppointment.doctor_name?.startsWith('Dr') ? submitError.details.conflictingAppointment.doctor_name : `Dr. ${submitError.details.conflictingAppointment.doctor_name}`}</span>
                          {submitError.details.conflictingAppointment.department_name && (
                            <span className="text-neutral-500 dark:text-zinc-400 font-normal">
                              ({submitError.details.conflictingAppointment.department_name})
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 border border-neutral-200 dark:border-zinc-700">
                          Ref: {submitError.details.conflictingAppointment.public_reference}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-neutral-600 dark:text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-neutral-400" />
                          <span>{submitError.details.conflictingAppointment.appointment_date}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-neutral-400" />
                          <span className="font-semibold text-neutral-800 dark:text-zinc-200">
                            {submitError.details.conflictingAppointment.start_time} – {submitError.details.conflictingAppointment.end_time}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:col-span-2">
                          <User className="h-3.5 w-3.5 text-neutral-400" />
                          <span>
                            Patient: <strong className="text-neutral-900 dark:text-zinc-100">{submitError.details.conflictingAppointment.patient_name}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Guidance (What to do) */}
                    {(submitError.details.suggestedActionUr || submitError.details.suggestedActionEn) && (
                      <div className="p-3 rounded-xl bg-amber-100/70 dark:bg-amber-950/60 text-xs text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-900/40">
                        <span className="font-bold block mb-1">
                          {isUrdu ? 'آپ کو کیا کرنا چاہیے:' : 'What you should do:'}
                        </span>
                        <p className={cn('leading-relaxed', isUrdu && 'font-urdu')}>
                          {isUrdu ? submitError.details.suggestedActionUr : submitError.details.suggestedActionEn}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{isUrdu ? 'دوسرا وقت منتخب کریں (مرحلہ ۳)' : 'Choose a Different Time Slot (Step 3)'}</span>
                      </button>

                      <a
                        href={`/${locale === 'ur' ? 'ur/' : ''}appointments/manage/${submitError.details.conflictingAppointment.public_reference}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-white dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 border border-neutral-300 dark:border-zinc-700 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{isUrdu ? 'پہلی بکنگ تبدیل یا منسوخ کریں' : 'Manage Conflicting Booking'}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setActiveTab('my_bookings')}
                        className="px-3.5 py-2 rounded-xl text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        {isUrdu ? 'میری بکنگز دیکھیں' : 'View All My Bookings'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-2 flex-1">
                      <span className={cn('leading-relaxed block', isUrdu && 'font-urdu')}>{submitError.message}</span>
                      {(submitError.message.includes('limit reached') || submitError.message.includes('already have an')) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('my_bookings')}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors cursor-pointer"
                        >
                          {isUrdu ? 'محفوظ شدہ اپوائنٹمنٹس دیکھیں' : 'View Saved Bookings on this Device'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Patient Full Name */}
              <div className="space-y-1.5">
                <label htmlFor="patient-name-input" className={cn('block text-xs font-bold text-neutral-700 dark:text-zinc-300', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'مریض کا مکمل نام *' : 'Patient Full Name *'}
                </label>
                <div className="relative">
                  <User className="h-4 w-4 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    id="patient-name-input"
                    type="text"
                    required
                    aria-required="true"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder={isUrdu ? 'محمد علی' : 'e.g. Muhammad Ali'}
                    className="w-full pl-9 rtl:pl-3 pr-3 rtl:pr-9 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E]"
                  />
                </div>
              </div>

              {/* Mobile Phone */}
              <div className="space-y-1.5">
                <label htmlFor="patient-phone-input" className={cn('block text-xs font-bold text-neutral-700 dark:text-zinc-300', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'موبائل نمبر (واٹس ایپ / ایس ایم ایس) *' : 'Mobile Phone (for SMS/Call) *'}
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    id="patient-phone-input"
                    type="tel"
                    required
                    aria-required="true"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full pl-9 rtl:pl-3 pr-3 rtl:pr-9 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E]"
                  />
                </div>
              </div>

              {/* Optional Email */}
              <div className="space-y-1.5">
                <label htmlFor="patient-email-input" className={cn('block text-xs font-bold text-neutral-700 dark:text-zinc-300', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'ای میل ایڈریس (اختیاری)' : 'Email Address (Optional)'}
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    id="patient-email-input"
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="patient@example.com"
                    className="w-full pl-9 rtl:pl-3 pr-3 rtl:pr-9 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E]"
                  />
                </div>
              </div>

              {/* Notification Assurance Notice */}
              <div className="space-y-1.5 flex flex-col justify-center">
                <span className={cn('block text-xs font-bold text-neutral-700 dark:text-zinc-300', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'رابطے کی تصدیق' : 'Appointment Coordination'}
                </span>
                <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-zinc-800 text-xs text-neutral-600 dark:text-zinc-400 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    {isUrdu
                      ? 'او پی ڈی ٹوکن اور الرٹس بذریعہ ایس ایم ایس اور واٹس ایپ خودکار ارسال کیے جائیں گے۔'
                      : 'Digital token slips & live clinic alerts are sent automatically via SMS & WhatsApp.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Fee & Payment Transparency Notice (Hospital Governance) */}
            <div className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/60 dark:bg-sky-950/30 text-xs text-sky-950 dark:text-sky-200 flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
              <p className="leading-relaxed">
                {isUrdu
                  ? 'آن لائن بکنگ بالکل مفت ہے۔ کنسلٹیشن فیس ہسپتال آمد پر کاؤنٹر پر ادا کی جائے گی۔ کوئی پیشگی ادائیگی درکار نہیں ہے۔'
                  : 'Online appointment booking is 100% free. Specialist consultation fees are settled directly at the hospital Ground Floor OPD counter upon arrival.'}
              </p>
            </div>

            {/* Minor Patient Guardian Toggle */}
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-900/40 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="w-4 h-4 text-[#0B4F9E] rounded border-neutral-300 focus:ring-[#0B4F9E]"
                />
                <span className={cn('text-sm font-semibold text-neutral-800 dark:text-zinc-200', isUrdu && 'font-urdu')}>
                  {isUrdu ? 'مریض نابالغ ہے (بچہ / ۱۸ سال سے کم)' : 'Patient is a minor (under 18 years old)'}
                </span>
              </label>

              {isMinor && (
                <div className="pt-2">
                  <label htmlFor="guardian-name-input" className={cn('block text-xs font-bold text-neutral-700 dark:text-zinc-300 mb-1', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'والد / سرپرست کا نام *' : 'Parent / Guardian Full Name *'}
                  </label>
                  <input
                    id="guardian-name-input"
                    type="text"
                    required={isMinor}
                    aria-required={isMinor ? 'true' : 'false'}
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder={isUrdu ? 'سرپرست کا نام درج کریں' : 'e.g. Tariq Mehmood (Father)'}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-[#0B4F9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E]"
                  />
                </div>
              )}
            </div>

            {/* Consent Checkbox */}
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-900/40">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  aria-required="true"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="w-4 h-4 text-[#0B4F9E] rounded border-neutral-300 focus:ring-[#0B4F9E] mt-0.5 shrink-0"
                />
                <span className={cn('text-xs text-neutral-600 dark:text-zinc-400 leading-relaxed', isUrdu && 'font-urdu')}>
                  {isUrdu
                    ? 'میں تصدیق کرتا ہوں کہ درج بالا معلومات درست ہیں اور ہسپتال کے او پی ڈی پروٹوکول کے مطابق عملے کو رابطہ کرنے کی اجازت دیتا ہوں۔'
                    : 'I confirm the accuracy of this information and consent to Alkhidmat Raazi Hospital reception contacting me regarding this OPD appointment request.'}
                </span>
              </label>
            </div>

            {/* Form Actions */}
            <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {isUrdu ? 'پیچھے' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 rounded-xl text-sm font-bold text-white bg-[#0B4F9E] hover:bg-[#083c78] transition-all shadow-lg flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {submitting && <RefreshCw className="h-4 w-4 animate-spin" />}
                <span>
                  {submitting
                    ? isUrdu
                      ? 'درخواست ارسال ہو رہی ہے...'
                      : 'Submitting request...'
                    : isUrdu
                    ? 'اپوائنٹمنٹ کی درخواست جمع کروائیں'
                    : 'Submit Appointment Request'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 5: Truthful Confirmation / Receipt / Live OPD Pass */}
        {step === 5 && bookingResult && (
          <div className="space-y-6 text-center max-w-xl mx-auto py-4">
            {/* Top Status Icon & Header */}
            <div
              className={cn(
                'w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-inner',
                bookingResult.status === 'confirmed' || bookingResult.status === 'checked_in'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : bookingResult.status === 'rejected'
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : bookingResult.status === 'completed' || bookingResult.is_expired
                  ? 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              )}
            >
              {bookingResult.status === 'confirmed' || bookingResult.status === 'checked_in' ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : bookingResult.status === 'rejected' ? (
                <AlertTriangle className="h-8 w-8" />
              ) : bookingResult.status === 'completed' || bookingResult.is_expired ? (
                <Clock className="h-8 w-8" />
              ) : (
                <Clock className="h-8 w-8" />
              )}
            </div>

            <div>
              <div
                className={cn(
                  'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border mb-2',
                  bookingResult.status === 'confirmed' || bookingResult.status === 'checked_in'
                    ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
                    : bookingResult.status === 'rejected'
                    ? 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/30'
                    : bookingResult.status === 'completed' || bookingResult.is_expired
                    ? 'bg-neutral-500/10 text-neutral-800 dark:text-neutral-300 border-neutral-500/30'
                    : 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30'
                )}
              >
                {bookingResult.status === 'pending_confirmation' && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                )}
                <span>
                  {bookingResult.status === 'confirmed'
                    ? isUrdu
                      ? 'اپوائنٹمنٹ کنفرم ہو گئی — او پی ڈی ٹوکن تیار ہے'
                      : 'Appointment Confirmed — Token Active'
                    : bookingResult.status === 'checked_in'
                    ? isUrdu
                      ? 'او پی ڈی میں حاضر'
                      : 'Checked In at OPD'
                    : bookingResult.status === 'rejected'
                    ? isUrdu
                      ? 'درخواست منظور نہیں ہو سکی'
                      : 'Request Declined by Reception'
                    : bookingResult.status === 'completed' || bookingResult.is_expired
                    ? isUrdu
                      ? 'معائنہ مکمل ہو چکا ہے / ٹوکن منقضی'
                      : 'Consultation Concluded / Expired'
                    : isUrdu
                    ? 'درخواست موصول — ہسپتال عملے کے جائزے کا انتظار'
                    : 'Request Received — Live Status Tracking Active'}
                </span>
              </div>

              <h2
                className={cn(
                  'text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-zinc-100',
                  isUrdu && 'font-urdu'
                )}
              >
                {bookingResult.status === 'confirmed'
                  ? isUrdu
                    ? 'مبارک ہو! آپ کی اپوائنٹمنٹ کنفرم ہو چکی ہے'
                    : 'Appointment Officially Confirmed'
                  : bookingResult.status === 'rejected'
                  ? isUrdu
                    ? 'معذرت، درخواست پر عمل درآمد ممکن نہیں ہو سکا'
                    : 'Appointment Request Could Not Be Accommodated'
                  : bookingResult.status === 'completed' || bookingResult.is_expired
                  ? isUrdu
                    ? 'معائنہ مکمل ہو چکا ہے'
                    : 'Consultation Session Concluded'
                  : isUrdu
                  ? 'شکریہ! آپ کی درخواست موصول ہو چکی ہے'
                  : 'Appointment Request Received'}
              </h2>

              <p
                className={cn(
                  'text-sm text-neutral-500 dark:text-zinc-400 mt-2 leading-relaxed',
                  isUrdu && 'font-urdu'
                )}
              >
                {bookingResult.status === 'confirmed'
                  ? isUrdu
                    ? 'ہسپتال استقبالیہ نے آپ کی درخواست کا جائزہ لے کر کنفرم کر دیا ہے۔ آپ کا ڈیجیٹل او پی ڈی پاس نیچے حاضر ہے۔'
                    : 'Hospital reception has reviewed and approved your booking. Your verified clinical OPD pass is displayed below.'
                  : bookingResult.status === 'rejected'
                  ? isUrdu
                    ? 'براہ کرم عملے کی رہنمائی دیکھیں یا کسی اور تاریخ/وقت کا انتخاب فرمائیں۔'
                    : 'Please review the reception feedback below or choose another consultation slot.'
                  : isUrdu
                  ? bookingResult.message_ur
                  : bookingResult.message_en}
              </p>
            </div>

            {/* CONFIRMED / CHECKED IN: Render Verified Digital OPD Pass */}
            {(bookingResult.status === 'confirmed' || bookingResult.status === 'checked_in') && (
              <div className="pt-2">
                <DigitalOpdToken
                  data={{
                    public_reference: bookingResult.public_reference,
                    token_number: bookingResult.token_number,
                    patient_name: patientName || bookingResult.patient_name || 'Patient',
                    patient_phone: patientPhone || bookingResult.patient_phone,
                    doctor_name: bookingResult.doctor_name,
                    department_name: bookingResult.department_name,
                    facility_name: bookingResult.facility_name,
                    room_number: bookingResult.room_number || 'Room 101 (OPD Block A)',
                    appointment_date: bookingResult.appointment_date,
                    start_time: bookingResult.start_time,
                    end_time: bookingResult.end_time,
                    status: bookingResult.status,
                    is_minor: isMinor,
                    guardian_name: guardianName,
                  }}
                  locale={locale}
                />
              </div>
            )}

            {/* REJECTED: Show Decline Reason & Re-selection CTA */}
            {bookingResult.status === 'rejected' && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 text-start space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-200 text-sm">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>{isUrdu ? 'استقبالیہ عملے کی جانب سے وجہ:' : 'Reason from Reception Staff:'}</span>
                  </div>
                  <p className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900 text-sm font-medium text-neutral-800 dark:text-zinc-200">
                    {bookingResult.cancellation_reason ||
                      'Doctor unavailable during this scheduled time or session capacity exceeded.'}
                  </p>
                  {bookingResult.operational_notes && (
                    <div className="text-xs text-neutral-600 dark:text-zinc-400 pt-1">
                      <span className="font-bold">{isUrdu ? 'طبی رہنمائی:' : 'Staff Advice:'} </span>
                      {bookingResult.operational_notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
                  >
                    {isUrdu ? 'دوسرا ٹائم سلاٹ منتخب کریں' : 'Choose Another Slot or Doctor'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForNewBooking}
                    className="px-6 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    {isUrdu ? 'نئی اپوائنٹمنٹ شروع کریں' : 'Start Fresh Booking'}
                  </button>
                </div>
              </div>
            )}

            {/* CONCLUDED / EXPIRED: Show Completion Notice */}
            {(bookingResult.status === 'completed' || bookingResult.is_expired) && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-neutral-100 dark:bg-zinc-900 border border-neutral-300 dark:border-zinc-800 text-start space-y-2">
                  <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-zinc-200 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{isUrdu ? 'معائنہ مکمل ہو چکا ہے' : 'Consultation Session Concluded'}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-zinc-400 pl-6 leading-relaxed">
                    {isUrdu
                      ? 'یہ اپوائنٹمنٹ مکمل ہو چکی ہے اور او پی ڈی ٹوکن منقضی ہو گیا ہے۔ فالو اپ یا نئے مریض کے لیے آپ نئی اپوائنٹمنٹ بک کر سکتے ہیں۔'
                      : 'This appointment slot has passed and the OPD shift token has expired. You may now book a new appointment or schedule a follow-up consultation.'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetForNewBooking}
                    className="px-7 py-3 rounded-xl bg-[#0B4F9E] text-white text-sm font-bold hover:bg-[#083c78] shadow-lg transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>{isUrdu ? 'نئی اپوائنٹمنٹ بک کریں' : 'Book New Appointment'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* PENDING CONFIRMATION: Show Truthful Warning and Reference Card */}
            {bookingResult.status === 'pending_confirmation' && (
              <div className="space-y-6">
                {/* Live Pulse Notice */}
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs sm:text-sm text-amber-950 dark:text-amber-200 text-start space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
                    <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {isUrdu
                        ? 'اہم ہدایت: یہ درخواست ہے، کنفرم وزٹ نہیں ہے'
                        : 'Action Notice: Request Only — Not a Confirmed Visit'}
                    </span>
                  </div>
                  <p className="leading-relaxed text-neutral-700 dark:text-zinc-300 pl-6">
                    {isUrdu
                      ? 'او پی ڈی استقبالیہ عملہ ڈاکٹر کے شیڈول کی تصدیق کر کے منظوری دے گا۔ جیسے ہی عملہ کنفرم کرے گا یہ سکرین خود بخود اپڈیٹ ہو جائے گی۔ تصدیق سے قبل ہسپتال تشریف نہ لائیں۔'
                      : 'Hospital reception will review clinic availability. As soon as reception confirms, this screen updates in real-time. Please do NOT travel to the clinic until your status is updated to Confirmed.'}
                  </p>
                </div>

                {/* Offline Notification Disclosure / Reception Call Notice */}
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200 text-start flex items-start gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#0B4F9E] dark:text-sky-400 mt-0.5" />
                  <p className={cn('leading-relaxed', isUrdu && 'font-urdu')}>
                    {isUrdu
                      ? 'نوٹ: پائلٹ مرحلے کے دوران خودکار ایس ایم ایس عارضی طور پر موخر ہیں۔ براہ کرم اپنا ریفرنس نمبر محفوظ رکھیں یا رسید پرنٹ کریں۔ ضرورت پڑنے پر ہسپتال استقبالیہ آپ کو براہ راست کال کرے گا۔'
                      : 'Notice: Automated SMS notifications are currently offline in pilot mode. Please note down your Reference Code or print your confirmation slip. Raazi Hospital reception will contact you by telephone if needed.'}
                  </p>
                </div>

                {/* Public Reference Card */}
                <div className="p-6 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 text-start space-y-4">
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-zinc-800 pb-3">
                    <span className="text-xs text-neutral-500">Booking Reference</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-lg text-[#0B4F9E] dark:text-sky-400 tracking-wider">
                        {bookingResult.public_reference}
                      </span>
                      <button
                        onClick={handleCopyReference}
                        className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-zinc-800 text-neutral-500 transition-colors cursor-pointer"
                        title="Copy Reference"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      {copied && <span className="text-[10px] text-emerald-600 font-bold">Copied!</span>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Specialist Doctor</span>
                      <span className="font-bold text-neutral-800 dark:text-zinc-200">
                        {bookingResult.doctor_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Department</span>
                      <span className="font-bold text-neutral-800 dark:text-zinc-200">
                        {bookingResult.department_name}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Date</span>
                      <span className="font-semibold text-neutral-800 dark:text-zinc-200">
                        {bookingResult.appointment_date}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[11px]">Time</span>
                      <span className="font-semibold text-neutral-800 dark:text-zinc-200">
                        {formatTime(bookingResult.start_time)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Management Link Notice */}
                {bookingResult.management_token && (
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 text-start space-y-2">
                    <div className="flex items-center gap-2 font-bold">
                      <Shield className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                      <span>Self-Service Management Link</span>
                    </div>
                    <p className="leading-relaxed">
                      You can view status, reschedule, or cancel this booking anytime using your secure link:
                    </p>
                    <Link
                      href={`/${locale === 'ur' ? 'ur/' : ''}appointments/manage/${bookingResult.public_reference}?token=${bookingResult.management_token}`}
                      className="inline-flex items-center gap-1.5 font-bold text-[#0B4F9E] dark:text-sky-400 hover:underline break-all"
                    >
                      <span>Manage Appointment</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Global Action Buttons */}
            <div className="flex items-center justify-center gap-3 pt-4 flex-wrap print:hidden">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="px-5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-2 cursor-pointer"
                title="Add to Google Calendar / Outlook / Apple Calendar"
              >
                <Calendar className="h-4 w-4 text-[#0B4F9E]" />
                <span>{isUrdu ? 'کیلنڈر میں محفوظ کریں' : 'Add to Calendar'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors flex items-center gap-2 cursor-pointer"
                title="Share appointment slip on WhatsApp"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span>{isUrdu ? 'واٹس ایپ پر شیئر کریں' : 'Share on WhatsApp'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>{isUrdu ? 'رسید پرنٹ / محفوظ کریں' : 'Print / Save Slip'}</span>
              </button>

              <Link
                href={lHref(`/appointments/track?ref=${encodeURIComponent(bookingResult.public_reference)}&phone=${encodeURIComponent(patientPhone)}`)}
                className="px-5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-2"
              >
                <Shield className="h-4 w-4" />
                <span>{isUrdu ? 'سٹیٹس ٹریک کریں' : 'Track Status'}</span>
              </Link>

              <button
                type="button"
                onClick={resetForNewBooking}
                className="px-6 py-2.5 rounded-xl bg-[#0B4F9E] text-white text-sm font-bold hover:bg-[#083c78] shadow-md transition-colors flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{isUrdu ? 'ایک اور اپوائنٹمنٹ بک کریں' : 'Book Another Appointment'}</span>
              </button>

              <Link
                href={locale === 'ur' ? '/ur' : '/'}
                className="px-6 py-2.5 rounded-xl text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white text-sm font-semibold transition-colors"
              >
                {isUrdu ? 'ہوم پیج پر واپس جائیں' : 'Return to Home'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  )}
</div>
  )
}
