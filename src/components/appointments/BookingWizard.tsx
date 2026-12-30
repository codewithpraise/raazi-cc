'use client'

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  Search,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  Stethoscope,
  ShieldCheck,
  QrCode,
  Smartphone,
  Trash2,
  MessageCircle,
  Phone,
  Sun,
  CloudSun,
  Moon,
  PlusCircle,
  Activity,
  X,
  Info,
  Shield,
  ArrowRight,
  MapPin,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch } from '@/lib/api-client'
import { DigitalOpdToken, type LiveStatusTransitionPayload } from './DigitalOpdToken'
import { DoctorAvatar } from './DoctorAvatar'
import { LiveQueueTrackerTab } from './LiveQueueTrackerTab'
import { fireAcceptanceNotification, syncLocalBookingHistoryRecord } from '@/lib/appointments/acceptance-notifications'
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
  type AppointmentSystemControls,
} from '@/lib/appointments/controls-types'
import { ACCESSIBILITY_OPTIONS } from '@/lib/appointments/patient-helpers'
import {
  PATIENT_TITLES,
  GUARDIAN_RELATIONS,
  PATIENT_GENDERS,
  PATIENT_TYPES,
  formatCnicInput,
  formatPakMobileInput,
  formatPatientFullName,
  validatePatientIntake,
  type PatientIntakeFields,
  type PatientValidationRules,
} from '@/lib/appointments/patient-validation'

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
  room_number?: string
  fee_display?: string | null
  booking_mode: 'request_to_confirm' | 'instant_confirm'
  available_capacity: number
  is_past?: boolean
  is_booked?: boolean
  is_held?: boolean
  is_available?: boolean
  status?: 'available' | 'past' | 'booked'
}

interface CatalogDoctor {
  id: number
  slug?: string
  name: string
  designation?: string
  pmdc?: string
  image_url?: string | null
  department_id?: number
  department_slug?: string
  department_name?: string
  active_slots?: number
  fee_display?: string | null
  is_hidden_for_booking?: boolean
  is_doctor_hidden?: boolean
  is_department_hidden?: boolean
  isActive?: boolean
}

interface CatalogDepartment {
  id: number
  slug: string
  name_en?: string
  name?: string
  name_urdu?: string
  doctor_count?: number
  is_hidden_for_booking?: boolean
  fee_display?: string | null
}

const SYMPTOM_URDU_HINTS: Record<string, string[]> = {
  cardiology: ['heart', 'chest', 'bp', 'blood pressure', 'dil', 'دل', 'قلب'],
  pediatrics: ['child', 'baby', 'kid', 'infant', 'bacha', 'bachon', 'بچے', 'اطفال'],
  gynecology: ['women', 'pregnancy', 'gynae', 'maternity', 'lady', 'aurat', 'زچگی', 'نسواں'],
  orthopedics: ['bone', 'joint', 'knee', 'back', 'fracture', 'haddi', 'ہڈی', 'جوڑ'],
  ent: ['ear', 'nose', 'throat', 'sinus', 'tonsil', 'kaan', 'naak', 'gala', 'کان', 'ناک', 'گلا'],
  ophthalmology: ['eye', 'vision', 'glasses', 'cataract', 'aankh', 'آنکھ', 'چشم'],
  dentistry: ['tooth', 'teeth', 'dental', 'gum', 'daant', 'دانت'],
  dermatology: ['skin', 'rash', 'hair', 'acne', 'allergy', 'jild', 'جلد'],
  medicine: ['fever', 'sugar', 'diabetes', 'general', 'flu', 'bukhar', 'شوگر', 'میڈیسن'],
  urology: ['kidney', 'stone', 'urine', 'prostate', 'gurda', 'گردہ', 'یورالوجی'],
  nephrology: ['dialysis', 'kidney', 'renal', 'ڈائیلاسز', 'گردہ'],
  'general-surgery': ['surgery', 'operation', 'appendix', 'hernia', 'سرجری'],
}

const EMPTY_FORM: PatientIntakeFields = {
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
  consentGiven: false,
}

const DRAFT_KEY = 'raazi_appt_intake_draft_v2'
const INITIAL_DOCTOR_LIMIT = 12
const INITIAL_DEPT_LIMIT = 12
const INITIAL_CHIP_LIMIT = 8
const INITIAL_SAVED_TOKENS_LIMIT = 5

export function BookingWizard({ locale }: { locale: string }) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const wizardTopRef = useRef<HTMLDivElement>(null)
  const [controls, setControls] = useState<AppointmentSystemControls>(DEFAULT_APPOINTMENT_CONTROLS)
  const [controlsLoaded, setControlsLoaded] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const [activeTab, setActiveTab] = useState<'book' | 'live_queue' | 'my_bookings'>('book')
  const [stage, setStage] = useState<'department' | 'doctor' | 'slot' | 'details' | 'pass'>('doctor')

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [departments, setDepartments] = useState<CatalogDepartment[]>([])
  const [doctors, setDoctors] = useState<CatalogDoctor[]>([])
  const [hiddenDeptKeys, setHiddenDeptKeys] = useState<string[]>([])

  const [selectedDept, setSelectedDept] = useState<string>('ALL')
  const [doctorSearch, setDoctorSearch] = useState<string>('')
  const [doctorLimit, setDoctorLimit] = useState<number>(INITIAL_DOCTOR_LIMIT)
  const [showAllDepts, setShowAllDepts] = useState<boolean>(false)
  const [showAllSpecialtyChips, setShowAllSpecialtyChips] = useState<boolean>(false)
  const [showAllSavedTokens, setShowAllSavedTokens] = useState<boolean>(false)
  const [selectedDoctor, setSelectedDoctor] = useState<CatalogDoctor | null>(null)
  const [selectedDateTab, setSelectedDateTab] = useState<string>('')
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null)
  const [holdCountdown, setHoldCountdown] = useState<number>(0)

  const [form, setForm] = useState<PatientIntakeFields>(EMPTY_FORM)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [showAllErrors, setShowAllErrors] = useState(false)
  const [showOptionalExtra, setShowOptionalExtra] = useState(false)
  const [accessibilityNeeds, setAccessibilityNeeds] = useState<string[]>([])

  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [holdToken, setHoldToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [bookingResult, setBookingResult] = useState<any | null>(null)
  const [deviceBookings, setDeviceBookings] = useState<any[]>([])
  const [recentAcceptanceNotice, setRecentAcceptanceNotice] = useState<string | null>(null)

  // Determine ordered visible steps based on admin `hideDepartmentStep` toggle
  const stepSequence = useMemo<Array<'department' | 'doctor' | 'slot' | 'details' | 'pass'>>(() => {
    return controls.hideDepartmentStep
      ? ['doctor', 'slot', 'details', 'pass']
      : ['department', 'doctor', 'slot', 'details', 'pass']
  }, [controls.hideDepartmentStep])

  const stepMeta: Record<string, { en: string; ur: string }> = {
    department: { en: 'Department', ur: 'شعبہ' },
    doctor: { en: 'Doctor', ur: 'معالج' },
    slot: { en: 'Time Slot', ur: 'وقت' },
    details: { en: 'Patient Info', ur: 'مریض تفصیلات' },
    pass: { en: 'Status & Token', ur: 'کیفیت و ٹوکن' },
  }

  const currentStepIndex = Math.max(0, stepSequence.indexOf(stage))

  // Load saved intake draft (excluding CNIC) & appointment history on mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    setIdempotencyKey(`guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`)
    setHoldToken(`hold_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`)
    try {
      const hist = localStorage.getItem('raazi_appointment_history')
      if (hist) {
        const parsed = JSON.parse(hist)
        if (Array.isArray(parsed)) setDeviceBookings(parsed)
      }
      const draft = sessionStorage.getItem(DRAFT_KEY)
      if (draft) {
        const d = JSON.parse(draft)
        if (d && typeof d === 'object') {
          setForm((prev) => ({ ...prev, ...d, cnic: '', consentGiven: false }))
        }
      }
    } catch {}
  }, [])

  // Automatically sync pending device bookings from server so "My Tokens" shows fresh status & issued tokens
  const refreshDeviceBookingsStatus = useCallback(async (items: any[]) => {
    const pendingItems = items.filter((it) => it && it.public_reference && it.status === 'pending_confirmation').slice(0, 6)
    if (pendingItems.length === 0) return
    let acceptedNowMsg: string | null = null
    const patches = new Map<string, any>()
    await Promise.all(
      pendingItems.map(async (it) => {
        try {
          const res = await fetch(`/api/appointments/live-channel?ref=${encodeURIComponent(it.public_reference)}`, { cache: 'no-store' })
          const json = await res.json()
          if (!json?.success) return
          const nextSt = String(json.status || it.status)
          const nextTok = typeof json.tokenNumber === 'string' && json.tokenNumber.trim() ? json.tokenNumber.trim() : null
          if (nextSt !== it.status || nextTok !== (it.token_number || null)) {
            const p = {
              status: nextSt,
              token_number: nextTok,
              receipt_number: json.receiptNumber || null,
              visit_number: json.visitNumber || null,
              building_code: json.buildingCode || it.building_code || null,
              accepted_at: json.acceptedAt || null,
            }
            patches.set(String(it.public_reference).toUpperCase(), p)
            syncLocalBookingHistoryRecord(it.public_reference, p)
            if (nextSt === 'confirmed' || nextSt === 'checked_in') {
              acceptedNowMsg = isUrdu
                ? `اپوائنٹمنٹ منظور! ${it.public_reference} کے لیے ٹوکن ${nextTok || ''} جاری ہوگیا۔`
                : `Accepted! Official Token # ${nextTok || ''} issued for ${it.public_reference}.`
              fireAcceptanceNotification({
                reference: it.public_reference,
                status: nextSt,
                tokenNumber: nextTok,
                doctorName: it.doctor_name,
                buildingCode: json.buildingCode || it.building_code,
                isUrdu,
                playSound: true,
              })
            }
          }
        } catch {}
      })
    )
    if (patches.size > 0) {
      setDeviceBookings((prev) =>
        prev.map((x) => {
          const p = patches.get(String(x.public_reference || '').toUpperCase())
          return p ? { ...x, ...p } : x
        })
      )
      if (acceptedNowMsg) setRecentAcceptanceNotice(acceptedNowMsg)
    }
  }, [isUrdu])

  useEffect(() => {
    if (activeTab === 'my_bookings' && deviceBookings.some((x) => x?.status === 'pending_confirmation')) {
      refreshDeviceBookingsStatus(deviceBookings)
    }
  }, [activeTab, refreshDeviceBookingsStatus])

  // Auto-save non-CNIC draft in sessionStorage to prevent accidental loss on refresh
  useEffect(() => {
    if (typeof window === 'undefined' || stage === 'pass') return
    try {
      const { cnic: _omitCnic, consentGiven: _omitConsent, ...safeDraft } = form
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft))
    } catch {}
  }, [form, stage])

  // Fetch controls, catalog & slots in parallel
  const loadBookingData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [ctrlRes, docRes, availRes] = await Promise.all([
        safeApiFetch('/api/appointments/controls'),
        safeApiFetch('/api/appointments/doctors'),
        safeApiFetch('/api/appointments/availability'),
      ])

      let nextControls = DEFAULT_APPOINTMENT_CONTROLS
      if (ctrlRes.ok && ctrlRes.data?.controls) {
        nextControls = normalizeAppointmentControls(ctrlRes.data.controls)
        if (Array.isArray(ctrlRes.data.hiddenDepartments)) {
          setHiddenDeptKeys(ctrlRes.data.hiddenDepartments.map(String))
        }
      } else if (availRes.ok && availRes.data?.controls) {
        nextControls = normalizeAppointmentControls(availRes.data.controls)
      } else if (availRes.ok && availRes.data?.bookingEnabled === false) {
        nextControls = normalizeAppointmentControls({
          ...DEFAULT_APPOINTMENT_CONTROLS,
          publicBookingState: 'paused',
          pauseReasonEn: availRes.data.notice || availRes.data.reason || DEFAULT_APPOINTMENT_CONTROLS.pauseReasonEn,
        })
      }

      setControls(nextControls)
      setControlsLoaded(true)
      setStage((prev) => {
        if (prev === 'pass' || prev === 'details' || prev === 'slot') return prev
        return nextControls.hideDepartmentStep ? 'doctor' : 'department'
      })

      if (docRes.ok && docRes.data?.success) {
        setDoctors(Array.isArray(docRes.data.doctors) ? docRes.data.doctors : [])
        setDepartments(Array.isArray(docRes.data.departments) ? docRes.data.departments : [])
      } else {
        setLoadError(
          isUrdu
            ? 'ڈاکٹروں کی فہرست فی الحال لوڈ نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں یا \u2066051-111-122-333\u2069 پر کال کریں۔'
            : 'Live consultant directory is temporarily unavailable. Please retry or call 051-111-122-333.'
        )
      }
      if (availRes.ok && availRes.data?.success && Array.isArray(availRes.data.slots)) {
        setSlots(availRes.data.slots)
      }
    } catch {
      setLoadError(
        isUrdu
          ? 'سرور سے رابطہ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں یا استقبالیہ \u2066051-111-122-333\u2069 پر کال کریں۔'
          : 'Unable to reach appointment service right now. Please retry or call 051-111-122-333.'
      )
      setControlsLoaded(true)
    } finally {
      setLoading(false)
    }
  }, [isUrdu])

  useEffect(() => {
    loadBookingData()
  }, [loadBookingData])

  // Smooth scroll to wizard top when stage changes
  const isInitialMount = useRef(true)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }
    if (typeof window !== 'undefined' && wizardTopRef.current) {
      const top = wizardTopRef.current.getBoundingClientRect().top + window.scrollY - 88
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    }
  }, [stage])

  // Soft hold countdown ticker
  useEffect(() => {
    if (!holdExpiresAt || stage !== 'details') {
      setHoldCountdown(0)
      return
    }
    const tick = () => {
      const rem = Math.max(0, Math.round(holdExpiresAt - Date.now() / 1000))
      setHoldCountdown(rem)
      if (rem === 0) setHoldExpiresAt(null)
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [holdExpiresAt, stage])

  // Validation rules mapped cleanly from admin controls
  const validationRules: PatientValidationRules = useMemo(
    () => ({
      requireCnicForAdults: controls.sectionToggles.requireCnicForAdults,
      requireAddress: controls.sectionToggles.requireAddress,
      requireGuardianForAdults: controls.sectionToggles.requireGuardianForAdults,
      showEmailField: controls.sectionToggles.showEmailField,
      showMrnLookup: controls.sectionToggles.showMrnLookup,
      showAddressField: controls.sectionToggles.showAddressField,
      showRequestorField: controls.sectionToggles.showRequestorField,
      showPatientType: controls.sectionToggles.showPatientType,
      requireConsent: true,
    }),
    [controls.sectionToggles]
  )

  const validation = useMemo(
    () => validatePatientIntake(form, validationRules),
    [form, validationRules]
  )

  // Visible departments (excludes hidden departments independently)
  const isDeptHidden = useCallback(
    (d: { id?: number | string; slug?: string; name_en?: string; name?: string; department_id?: number | string; department_slug?: string; department_name?: string; is_hidden_for_booking?: boolean; is_department_hidden?: boolean }) => {
      if (d.is_hidden_for_booking || d.is_department_hidden) return true
      const idStr = String(d.id ?? d.department_id ?? '').toLowerCase()
      const slugStr = String(d.slug ?? d.department_slug ?? '').toLowerCase()
      const nameStr = String(d.name_en ?? d.name ?? d.department_name ?? '').toLowerCase()
      return hiddenDeptKeys.some((raw) => {
        const k = raw.toLowerCase()
        return (idStr && k === idStr) || (slugStr && k === slugStr) || (nameStr && k === nameStr)
      })
    },
    [hiddenDeptKeys]
  )

  const visibleDepartments = useMemo(() => {
    return departments.filter((d) => !isDeptHidden(d))
  }, [departments, isDeptHidden])

  // Filter doctors for direct doctor-first search (supports name, specialty, symptom, Urdu aliases)
  const filteredDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase()
    const slotCountByDoc = new Map<number, number>()
    for (const s of slots) {
      if (s.doctor_id && !s.is_past && !s.is_booked && s.available_capacity > 0) {
        slotCountByDoc.set(s.doctor_id, (slotCountByDoc.get(s.doctor_id) || 0) + 1)
      }
    }

    return doctors
      .filter((doc) => {
        if (doc.is_hidden_for_booking || doc.is_doctor_hidden || doc.is_department_hidden) return false
        if (doc.isActive === false) return false
        if (isDeptHidden(doc)) return false
        if (selectedDept !== 'ALL') {
          const dName = (doc.department_name || '').toLowerCase()
          const dSlug = (doc.department_slug || '').toLowerCase()
          const sel = selectedDept.toLowerCase()
          if (dName !== sel && dSlug !== sel && !dName.includes(sel)) return false
        }
        if (!q) return true
        const baseHay = `${doc.name || ''} ${doc.designation || ''} ${doc.department_name || ''} ${doc.department_slug || ''}`.toLowerCase()
        if (baseHay.includes(q)) return true
        const hints = SYMPTOM_URDU_HINTS[(doc.department_slug || '').toLowerCase()] || []
        return hints.some((h) => h.includes(q) || q.includes(h))
      })
      .map((d) => ({
        ...d,
        liveSlots: slotCountByDoc.get(d.id) ?? d.active_slots ?? 0,
      }))
      .sort((a, b) => {
        if (b.liveSlots !== a.liveSlots) return b.liveSlots - a.liveSlots
        return (a.name || '').localeCompare(b.name || '')
      })
  }, [doctors, slots, selectedDept, doctorSearch, isDeptHidden])

  useEffect(() => {
    setDoctorLimit(INITIAL_DOCTOR_LIMIT)
  }, [selectedDept, doctorSearch])

  // Slots for the selected doctor (or department if any)
  const todayPktStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())
    } catch {
      return new Date().toISOString().slice(0, 10)
    }
  }, [])

  const doctorSlots = useMemo(() => {
    return slots.filter((s) => {
      if (selectedDoctor) {
        if (s.doctor_id && s.doctor_id === selectedDoctor.id) return true
        return (s.doctor_name || '').toLowerCase() === (selectedDoctor.name || '').toLowerCase()
      }
      if (selectedDept !== 'ALL') {
        return (s.department_name || '').toLowerCase() === selectedDept.toLowerCase()
      }
      return true
    })
  }, [slots, selectedDoctor, selectedDept])

  const availableDates = useMemo(() => {
    return Array.from(new Set(doctorSlots.map((s) => s.slot_date).filter((d) => d && d >= todayPktStr)))
      .sort()
      .slice(0, 5)
  }, [doctorSlots, todayPktStr])

  useEffect(() => {
    if (availableDates.length > 0 && (!selectedDateTab || !availableDates.includes(selectedDateTab))) {
      setSelectedDateTab(availableDates[0]!)
    }
  }, [availableDates, selectedDateTab])

  const activeDateShifts = useMemo(() => {
    const morning: Slot[] = []
    const afternoon: Slot[] = []
    const evening: Slot[] = []
    for (const s of doctorSlots) {
      if (s.slot_date !== selectedDateTab) continue
      let hour = 9
      try {
        hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false }).format(new Date(s.start_time)))
      } catch {}
      if (hour < 12) morning.push(s)
      else if (hour < 17) afternoon.push(s)
      else evening.push(s)
    }
    return { morning, afternoon, evening }
  }, [doctorSlots, selectedDateTab])

  function fmtTime(iso: string) {
    try {
      return new Date(iso).toLocaleTimeString(isUrdu ? 'ur-PK' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Karachi',
      })
    } catch {
      return iso
    }
  }

  function fmtDayLabel(dateStr: string) {
    if (dateStr === todayPktStr) return isUrdu ? 'آج' : 'Today'
    const d = new Date(dateStr + 'T12:00:00Z')
    const t = new Date(todayPktStr + 'T12:00:00Z')
    if (Math.round((d.getTime() - t.getTime()) / 86400000) === 1) return isUrdu ? 'کل' : 'Tomorrow'
    return d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', { weekday: 'short', timeZone: 'Asia/Karachi' })
  }

  function fmtDateShort(dateStr: string) {
    return new Date(dateStr + 'T12:00:00Z').toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Karachi',
    })
  }

  async function handleSelectSlotAndContinue(slot: Slot) {
    setSelectedSlot(slot)
    setSubmitError(null)
    setStage('details')
    // Best-effort 180s soft checkout hold (prevents simultaneous web vs reception double-booking)
    try {
      const res = await safeApiFetch('/api/appointments/hold-slot', {
        method: 'POST',
        body: JSON.stringify({ slot_id: slot.slot_id, hold_token: holdToken }),
      })
      if (res.ok && res.data?.expiresAt) {
        setHoldExpiresAt(Number(res.data.expiresAt))
      }
    } catch {}
  }

  function focusFirstInvalid() {
    if (!validation.firstErrorFieldId) return
    const el = document.getElementById(validation.firstErrorFieldId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setTimeout(() => (el as HTMLElement).focus({ preventScroll: true }), 250)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setShowAllErrors(true)
    if (!validation.valid) {
      setSubmitError(
        isUrdu
          ? 'براہ کرم سرخ نشان زدہ تمام لازمی خانے درست طریقے سے مکمل کریں۔'
          : 'Please complete all required highlighted fields accurately before submitting.'
      )
      focusFirstInvalid()
      return
    }
    if (!selectedSlot) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      const res = await safeApiFetch('/api/appointments/book', {
        method: 'POST',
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
          is_guardian_cnic: form.isGuardianCnic || validation.age.isMinor,
          mr_number: form.hasMrNumber && form.mrNumber.trim() ? form.mrNumber.trim().toUpperCase() : undefined,
          patient_type: form.patientType,
          address: form.address.trim() || undefined,
          requestor_name: form.requestorName.trim() || undefined,
          patient_phone: validation.normalizedPhone,
          patient_email: form.email.trim() || undefined,
          is_minor: validation.age.isMinor,
          accessibility_needs: accessibilityNeeds,
          preferred_locale: isUrdu ? 'ur' : 'en',
          preferred_channel: 'whatsapp',
          booking_source: 'online_guest',
          idempotency_key: idempotencyKey,
          hold_token: holdToken,
          consent_given: true,
        }),
      })
      const data = res.data
      if (!res.ok || !data?.success) {
        if (data?.code === 'PUBLIC_BOOKING_DISABLED') {
          setControls((prev) => ({ ...prev, publicBookingState: 'paused' }))
        }
        setSubmitError(data?.error || res.error || 'Could not submit appointment request. Please try again.')
        return
      }

      setBookingResult(data)
      setHoldExpiresAt(null)
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.removeItem(DRAFT_KEY)
          const raw = localStorage.getItem('raazi_appointment_history')
          const existing = raw ? JSON.parse(raw) : []
          const record = {
            public_reference: data.public_reference,
            token_number: data.token_number || null,
            receipt_number: data.receipt_number || null,
            visit_number: data.visit_number || null,
            building_code: data.building_code || null,
            patient_name: formatPatientFullName(form.title, form.patientName),
            patient_phone: validation.normalizedPhone,
            doctor_name: data.doctor_name,
            department_name: data.department_name,
            appointment_date: data.appointment_date,
            start_time: data.start_time,
            management_token: data.management_token,
            status: data.status || 'pending_confirmation',
            created_at: new Date().toISOString(),
          }
          const nextHist = [
            record,
            ...(Array.isArray(existing) ? existing.filter((x: any) => x.public_reference !== data.public_reference) : []),
          ].slice(0, 30)
          localStorage.setItem('raazi_appointment_history', JSON.stringify(nextHist))
          setDeviceBookings(nextHist)
        } catch {}
      }
      setStage('pass')
    } catch {
      setSubmitError(
        isUrdu
          ? 'نیٹ ورک خرابی کی وجہ سے درخواست محفوظ نہ ہو سکی۔ براہ کرم دوبارہ کوشش کریں یا \u2066051-111-122-333\u2069 پر کال کریں۔'
          : 'Network issue prevented saving your booking. Your details are still safe here — please retry or call 051-111-122-333.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  function resetWizard() {
    setSelectedDoctor(null)
    setSelectedSlot(null)
    setSelectedDept('ALL')
    setDoctorSearch('')
    setForm(EMPTY_FORM)
    setTouched({})
    setShowAllErrors(false)
    setBookingResult(null)
    setSubmitError(null)
    setHoldExpiresAt(null)
    setIdempotencyKey(`guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`)
    setStage(controls.hideDepartmentStep ? 'doctor' : 'department')
  }

  const fieldError = (key: string) =>
    (showAllErrors || touched[key]) && validation.errors[key]
      ? isUrdu
        ? validation.errors[key]!.ur
        : validation.errors[key]!.en
      : null

  const fieldWarn = (key: string) =>
    validation.warnings[key] ? (isUrdu ? validation.warnings[key]!.ur : validation.warnings[key]!.en) : null

  const isPaused = controls.publicBookingState === 'paused'
  const feeLabel = (fee?: string | null) => fee || controls.receiptConfig.defaultFeeLabel || 'Payable at Counter'

  const progressPct = ((currentStepIndex + 1) / stepSequence.length) * 100

  const visibleDoctorCards = useMemo(
    () => filteredDoctors.slice(0, doctorLimit),
    [filteredDoctors, doctorLimit]
  )
  const remainingDoctors = Math.max(0, filteredDoctors.length - visibleDoctorCards.length)

  const displayedDepartments = useMemo(
    () => (showAllDepts ? visibleDepartments : visibleDepartments.slice(0, INITIAL_DEPT_LIMIT)),
    [visibleDepartments, showAllDepts]
  )
  const displayedSpecialtyChips = useMemo(
    () => (showAllSpecialtyChips ? visibleDepartments : visibleDepartments.slice(0, INITIAL_CHIP_LIMIT)),
    [visibleDepartments, showAllSpecialtyChips]
  )
  const displayedSavedBookings = useMemo(
    () => (showAllSavedTokens ? deviceBookings : deviceBookings.slice(0, INITIAL_SAVED_TOKENS_LIMIT)),
    [deviceBookings, showAllSavedTokens]
  )

  return (
    <div
      ref={wizardTopRef}
      dir={isRTL ? 'rtl' : 'ltr'}
      className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs scroll-mt-24"
    >
      {/* Optional Dismissible Maintenance / Advisory Banner (Cleveland Clinic pattern) */}
      {controls.maintenanceBannerEnabled && controls.maintenanceBannerTextEn && !bannerDismissed && (
        <div className="bg-[#0B4F9E] text-white px-5 py-2.5 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span className={cn(isUrdu && 'font-urdu')}>
              {isUrdu && controls.maintenanceBannerTextUr ? controls.maintenanceBannerTextUr : controls.maintenanceBannerTextEn}
            </span>
          </div>
          <button type="button" onClick={() => setBannerDismissed(true)} className="opacity-75 hover:opacity-100 cursor-pointer" aria-label="Dismiss notice">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Compact Emergency Line (toggleable by Admin) */}
      {controls.sectionToggles.showEmergencyStrip && (
        <div className="border-b border-neutral-200/80 dark:border-zinc-800 px-5 py-2.5 bg-neutral-50/70 dark:bg-zinc-900/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-neutral-700 dark:text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-[#C8102E] shrink-0" />
            <span className={cn(isUrdu && 'font-urdu')}>
              {isUrdu
                ? 'ہنگامی حالت میں آن لائن بکنگ کی ضرورت نہیں — براہِ راست ۲۴/۷ ایمرجنسی تشریف لائیں۔'
                : 'Medical emergency? Walk straight into 24/7 Emergency — online booking is for routine OPD only.'}
            </span>
          </div>
          <a href="tel:051111122333" className="font-bold text-[#C8102E] hover:underline tabular-nums shrink-0">
            051-111-122-333
          </a>
        </div>
      )}

      {/* Minimal Editorial Tab Bar (Underline Tabs, Zero Pill Soup) */}
      <div className="border-b border-neutral-200 dark:border-zinc-800 px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab('book')}
            className={cn(
              'py-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer -mb-px',
              activeTab === 'book'
                ? 'border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-400 dark:text-sky-400'
                : 'border-transparent text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
            )}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{isUrdu ? 'نئی اپوائنٹمنٹ' : 'Book Visit'}</span>
          </button>

          {controls.sectionToggles.showLiveScheduleTab && (
            <button
              type="button"
              onClick={() => setActiveTab('live_queue')}
              className={cn(
                'py-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer -mb-px',
                activeTab === 'live_queue'
                  ? 'border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-400 dark:text-sky-400'
                  : 'border-transparent text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
              )}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'لائیو قطار' : 'Live Queue'}</span>
            </button>
          )}

          {controls.sectionToggles.showSavedConsultationsTab && (
            <button
              type="button"
              onClick={() => setActiveTab('my_bookings')}
              className={cn(
                'py-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer -mb-px',
                activeTab === 'my_bookings'
                  ? 'border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-400 dark:text-sky-400'
                  : 'border-transparent text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white'
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{isUrdu ? 'میرے ٹوکن' : 'My Tokens'}</span>
              {deviceBookings.length > 0 && (
                <span className="text-[11px] font-mono text-neutral-400 tabular-nums">({deviceBookings.length})</span>
              )}
            </button>
          )}
        </div>

        <Link
          href={lHref('/appointments/track')}
          className="text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline px-2 py-1"
        >
          {isUrdu ? 'ریفرنس سے تلاش کریں' : 'Track / Cancel by Ref →'}
        </Link>
      </div>

      {/* ─── TAB: LIVE QUEUE ─── */}
      {activeTab === 'live_queue' && <LiveQueueTrackerTab locale={locale} />}

      {/* ─── TAB: MY SAVED TOKENS ─── */}
      {activeTab === 'my_bookings' && (
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-zinc-800">
            <div>
              <h3 className={cn('text-lg font-bold', isUrdu && 'font-urdu')}>
                {isUrdu ? 'اس ڈیوائس میں محفوظ ٹوکن' : 'Saved Tokens on This Device'}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                {isUrdu ? 'ہسپتال پہنچ کر اپنا ٹوکن یا رسید فوری دکھائیں۔' : 'Access your reference codes quickly when arriving at OPD reception.'}
              </p>
            </div>
            {deviceBookings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(isUrdu ? 'تمام محفوظ ریکارڈ ہٹائیں؟' : 'Remove all saved tokens from this device?')) {
                    localStorage.removeItem('raazi_appointment_history')
                    setDeviceBookings([])
                  }
                }}
                className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          {deviceBookings.length === 0 ? (
            <div className="py-12 text-center space-y-3 text-neutral-500">
              <QrCode className="h-8 w-8 mx-auto opacity-40" />
              <p className="text-sm">{isUrdu ? 'کوئی محفوظ ٹوکن موجود نہیں۔' : 'No saved tokens yet.'}</p>
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className="px-4 py-2 rounded-full bg-[#0B4F9E] text-white text-xs font-semibold cursor-pointer"
              >
                {isUrdu ? 'اپوائنٹمنٹ بک کریں' : 'Book Appointment'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {recentAcceptanceNotice && (
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{recentAcceptanceNotice}</span>
                  </span>
                  <button type="button" onClick={() => setRecentAcceptanceNotice(null)} className="underline text-[11px] cursor-pointer">OK</button>
                </div>
              )}
              <div className="divide-y divide-neutral-200 dark:divide-zinc-800">
                {displayedSavedBookings.map((item) => {
                  const st = String(item.status || 'pending_confirmation')
                  const hasIssuedTok =
                    Boolean(item.token_number) &&
                    !['pending_confirmation', 'expired', 'rejected', 'cancelled_by_patient', 'cancelled_by_staff', 'rescheduled'].includes(st)
                  return (
                    <div key={item.public_reference} className="py-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {hasIssuedTok ? (
                            <span className="font-mono text-sm font-black text-[#0B4F9E] dark:text-sky-400 tabular-nums">
                              Token #{item.token_number}
                            </span>
                          ) : (
                            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                              Ref: {item.public_reference}
                            </span>
                          )}
                          <span className={cn(
                            'text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase',
                            st === 'confirmed' || st === 'checked_in'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : st === 'expired' || st === 'rejected'
                                ? 'bg-neutral-100 text-neutral-600 border-neutral-300 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                                : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                          )}>
                            {st === 'pending_confirmation' ? (isUrdu ? 'منظوری کا انتظار' : 'Awaiting Acceptance') : st.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="text-sm font-semibold">{item.doctor_name} <span className="text-neutral-400 font-normal">· {item.department_name}</span></div>
                        <div className="text-xs text-neutral-500 tabular-nums">
                          {item.appointment_date} · {item.start_time ? fmtTime(item.start_time) : ''}
                          {hasIssuedTok ? ` · Ref: ${item.public_reference}` : ''}
                        </div>
                      </div>
                      <Link
                        href={lHref(`/appointments/track?ref=${encodeURIComponent(item.public_reference)}&phone=${encodeURIComponent(item.patient_phone || '')}`)}
                        className={cn(
                          'px-3.5 py-2 rounded-full text-xs font-semibold transition-colors',
                          hasIssuedTok
                            ? 'bg-[#0B4F9E] text-white hover:bg-[#083c78]'
                            : 'bg-[#121215] text-white hover:bg-[#0B4F9E]'
                        )}
                      >
                        {hasIssuedTok ? (isUrdu ? 'رسید دیکھیں' : 'Open Token') : (isUrdu ? 'سٹیٹس چیک کریں' : 'Check Status')}
                      </Link>
                    </div>
                  )
                })}
              </div>
              {deviceBookings.length > INITIAL_SAVED_TOKENS_LIMIT && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllSavedTokens((v) => !v)}
                    className="px-4 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-semibold text-neutral-700 dark:text-zinc-200 hover:border-[#0B4F9E] hover:text-[#0B4F9E] transition-colors cursor-pointer"
                  >
                    {showAllSavedTokens
                      ? (isUrdu ? 'کم دکھائیں' : 'Show fewer')
                      : (isUrdu ? `تمام ${deviceBookings.length} محفوظ ٹوکن دیکھیں` : `View all ${deviceBookings.length} saved tokens`)}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB: BOOKING FLOW ─── */}
      {activeTab === 'book' && (
        <>
          {!controlsLoaded && loading ? (
            <div className="py-20 text-center space-y-3 text-neutral-500">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#0B4F9E]" />
              <p className="text-sm">{isUrdu ? 'معلومات لوڈ ہو رہی ہیں...' : 'Loading clinic availability...'}</p>
            </div>
          ) : isPaused ? (
            /* CALM UNAVAILABLE / PAUSED STATE (Neko Health aesthetic) */
            <div className="p-8 sm:p-14 text-center max-w-2xl mx-auto space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 flex items-center justify-center mx-auto text-[#0B4F9E] dark:text-sky-400">
                <Calendar className="h-6 w-6" />
              </div>

              <div className="space-y-2.5">
                <h2 className={cn('text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white', isUrdu && 'font-urdu leading-snug')}>
                  {isUrdu ? controls.pauseHeadlineUr : controls.pauseHeadlineEn}
                </h2>
                <p className={cn('text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed', isUrdu && 'font-urdu leading-loose')}>
                  {isUrdu ? controls.pauseReasonUr : controls.pauseReasonEn}
                </p>
                {controls.pauseReturnEta && (
                  <p className="text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 pt-1">
                    {isUrdu ? `متوقع بحالی: ${controls.pauseReturnEta}` : `Expected return: ${controls.pauseReturnEta}`}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-neutral-200 dark:border-zinc-800 space-y-1 text-xs text-neutral-600 dark:text-zinc-400">
                <div className="inline-flex items-center gap-1.5 font-semibold text-neutral-800 dark:text-zinc-200">
                  <MapPin className="h-3.5 w-3.5 text-[#0B4F9E]" />
                  <span>{controls.receiptConfig.address}</span>
                </div>
                <p>
                  {isUrdu
                    ? 'اگر آپ کی اپوائنٹمنٹ پہلے سے بک ہے تو آپ کا ٹوکن بدستور فعال ہے۔'
                    : 'Already booked? Your existing token remains valid — look it up below.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href="tel:051111122333"
                  className="px-5 py-2.5 rounded-full bg-[#121215] dark:bg-white text-white dark:text-[#121215] text-sm font-semibold hover:bg-[#0B4F9E] transition-colors inline-flex items-center gap-2"
                >
                  <Phone className="h-4 w-4" />
                  <span>051-111-122-333</span>
                </a>
                <a
                  href="https://wa.me/923005551943"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-sm font-semibold hover:bg-neutral-50 dark:hover:bg-zinc-800 inline-flex items-center gap-2"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>
                <Link
                  href={lHref('/appointments/track')}
                  className="px-5 py-2.5 rounded-full border border-[#0B4F9E] text-[#0B4F9E] dark:border-sky-500 dark:text-sky-300 text-sm font-semibold hover:bg-[#0B4F9E]/5 inline-flex items-center gap-2"
                >
                  <span>{isUrdu ? 'موجودہ ٹوکن دیکھیں' : 'Track Existing Token'}</span>
                  <ArrowRight className={cn('h-4 w-4', isRTL && 'rotate-180')} />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Hairline Progress Bar (HEVA Health pattern) */}
              <div className="relative h-1 w-full bg-neutral-100 dark:bg-zinc-800">
                <div
                  className="h-full bg-[#0B4F9E] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="px-6 sm:px-8 pt-4 pb-3 border-b border-neutral-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold tracking-wider uppercase text-[#0B4F9E] dark:text-sky-400 tabular-nums">
                  {isUrdu ? `مرحلہ ${currentStepIndex + 1} از ${stepSequence.length}` : `STEP ${currentStepIndex + 1} OF ${stepSequence.length}`}
                </span>
                <div className="flex items-center gap-2 sm:gap-4 text-[11px] font-medium text-neutral-400 overflow-x-auto">
                  {stepSequence.map((key, idx) => (
                    <span
                      key={key}
                      className={cn(
                        'whitespace-nowrap',
                        idx === currentStepIndex && 'text-neutral-900 dark:text-white font-bold',
                        idx < currentStepIndex && 'text-emerald-600 dark:text-emerald-400'
                      )}
                    >
                      {idx + 1}. {isUrdu ? stepMeta[key]!.ur : stepMeta[key]!.en}
                    </span>
                  ))}
                </div>
              </div>

              {loadError && (
                <div className="mx-6 mt-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
                  <span>{loadError}</span>
                  <button type="button" onClick={loadBookingData} className="font-bold underline shrink-0 cursor-pointer">
                    {isUrdu ? 'دوبارہ کوشش کریں' : 'Retry'}
                  </button>
                </div>
              )}

              <div className="p-5 sm:p-8">
                {/* ─── STEP: DEPARTMENT (Only shown when hideDepartmentStep is FALSE) ─── */}
                {stage === 'department' && (
                  <div className="space-y-5">
                    <div>
                      <h2 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isUrdu && 'font-urdu')}>
                        {isUrdu ? 'شعبہ منتخب کریں' : 'Choose Department'}
                      </h2>
                      <p className="text-sm text-neutral-500 mt-1">
                        {isUrdu ? 'اگلے مرحلے میں ماہر ڈاکٹر منتخب کریں۔' : 'Pick a department to see verified consultants and live timings.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {displayedDepartments.map((dept) => (
                        <button
                          key={dept.id || dept.slug}
                          type="button"
                          onClick={() => {
                            setSelectedDept(dept.name_en || dept.name || dept.slug)
                            setSelectedDoctor(null)
                            setStage('doctor')
                          }}
                          className="p-4 text-start rounded-2xl border border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E] transition-all flex items-center justify-between gap-3 cursor-pointer group"
                        >
                          <div className="min-w-0">
                            <div className={cn('font-bold text-sm text-neutral-900 dark:text-white group-hover:text-[#0B4F9E]', isUrdu && 'font-urdu')}>
                              {isUrdu ? dept.name_urdu || dept.name_en || dept.name : dept.name_en || dept.name}
                            </div>
                            <div className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                              {dept.doctor_count ? `${dept.doctor_count} specialists` : 'OPD Clinics'}
                              {dept.fee_display ? ` · ${dept.fee_display}` : ''}
                            </div>
                          </div>
                          <ChevronRight className={cn('h-4 w-4 text-neutral-300 group-hover:text-[#0B4F9E] shrink-0', isRTL && 'rotate-180')} />
                        </button>
                      ))}
                    </div>

                    {visibleDepartments.length > INITIAL_DEPT_LIMIT && (
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <span className="text-xs text-neutral-500 tabular-nums">
                          {isUrdu
                            ? `${visibleDepartments.length} میں سے ${displayedDepartments.length} شعبے`
                            : `Showing ${displayedDepartments.length} of ${visibleDepartments.length} departments`}
                        </span>
                        <button
                          type="button"
                          aria-expanded={showAllDepts}
                          onClick={() => setShowAllDepts((v) => !v)}
                          className="px-4 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:bg-[#0B4F9E]/5 hover:border-[#0B4F9E] transition-colors cursor-pointer"
                        >
                          {showAllDepts
                            ? (isUrdu ? 'کم شعبے دکھائیں' : 'Show fewer')
                            : (isUrdu ? `تمام ${visibleDepartments.length} شعبے دیکھیں` : `View all ${visibleDepartments.length} departments`)}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ─── STEP: DOCTOR (Step 1 when hideDepartmentStep is TRUE) ─── */}
                {stage === 'doctor' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        {!controls.hideDepartmentStep && (
                          <button
                            type="button"
                            onClick={() => setStage('department')}
                            className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0B4F9E] mb-2 cursor-pointer"
                          >
                            <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                            <span>{isUrdu ? 'شعبہ تبدیل کریں' : 'Change Department'}</span>
                          </button>
                        )}
                        <h2 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isUrdu && 'font-urdu')}>
                          {isUrdu ? 'اپنے ڈاکٹر کا انتخاب کریں' : 'Choose Your Doctor'}
                        </h2>
                        <p className="text-sm text-neutral-500 mt-1">
                          {isUrdu
                            ? 'نام، شعبہ، یا مرض کی بنیاد پر تلاش کریں۔ آن لائن اور واک اِن مریض یکساں قطار میں دیکھے جاتے ہیں۔'
                            : 'Search by doctor name, specialty, or concern. Online and walk-in tokens share one fair ordered queue.'}
                        </p>
                      </div>

                      {controls.antiScamBannerEnabled && (
                        <div className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-zinc-400">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                          <span>{isUrdu ? 'آن لائن بکنگ مفت ہے · فیس کاؤنٹر پر ادا کریں' : 'Free to book · Payable at counter'}</span>
                        </div>
                      )}
                    </div>

                    {/* Unified Direct Search Bar */}
                    <div className="relative">
                      <Search className={cn('h-4 w-4 text-neutral-400 absolute top-1/2 -translate-y-1/2', isRTL ? 'right-4' : 'left-4')} />
                      <input
                        id="doctor-search-input"
                        name="doctorSearch"
                        type="text"
                        value={doctorSearch}
                        onChange={(e) => setDoctorSearch(e.target.value)}
                        placeholder={isUrdu ? 'ڈاکٹر کا نام، شعبہ یا علامت تلاش کریں (مثلاً دل، بچے، ہڈی)...' : 'Search doctor, specialty, or symptom (e.g. heart, child, skin)...'}
                        className={cn(
                          'w-full py-3 rounded-2xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#121215] dark:focus:ring-sky-500 transition-shadow',
                          isRTL ? 'pr-11 pl-10' : 'pl-11 pr-10'
                        )}
                      />
                      {doctorSearch && (
                        <button
                          type="button"
                          onClick={() => setDoctorSearch('')}
                          className={cn('p-1 text-neutral-400 hover:text-neutral-700 absolute top-1/2 -translate-y-1/2 cursor-pointer', isRTL ? 'left-3' : 'right-3')}
                          aria-label="Clear search"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Sleek Specialty Filter Chips (wrap + expand, zero chunky browser scrollbar) */}
                    {controls.hideDepartmentStep && visibleDepartments.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDept('ALL')}
                          className={cn(
                            'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors',
                            selectedDept === 'ALL'
                              ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                              : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-300 hover:border-[#0B4F9E]/40 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                          )}
                        >
                          {isUrdu ? 'تمام ڈاکٹرز' : 'All'}
                        </button>
                        {displayedSpecialtyChips.map((d) => {
                          const key = d.name_en || d.name || d.slug
                          const active = selectedDept === key
                          return (
                            <button
                              key={d.id || d.slug}
                              type="button"
                              onClick={() => setSelectedDept(active ? 'ALL' : key)}
                              className={cn(
                                'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border cursor-pointer transition-colors',
                                active
                                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                                  : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-300 hover:border-[#0B4F9E]/40 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                              )}
                            >
                              {isUrdu ? d.name_urdu || key : key}
                            </button>
                          )
                        })}
                        {visibleDepartments.length > INITIAL_CHIP_LIMIT && (
                          <button
                            type="button"
                            aria-expanded={showAllSpecialtyChips}
                            onClick={() => setShowAllSpecialtyChips((v) => !v)}
                            className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border border-dashed border-[#0B4F9E]/40 text-[#0B4F9E] dark:text-sky-400 hover:bg-[#0B4F9E]/5 transition-colors cursor-pointer"
                          >
                            {showAllSpecialtyChips
                              ? (isUrdu ? 'کم دکھائیں −' : 'Show fewer −')
                              : (isUrdu ? `+${visibleDepartments.length - INITIAL_CHIP_LIMIT} مزید شعبے` : `+${visibleDepartments.length - INITIAL_CHIP_LIMIT} more`)}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Clean Doctor List */}
                    {loading ? (
                      <div className="py-14 text-center text-neutral-400">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#0B4F9E]" />
                        <span className="text-xs">{isUrdu ? 'ڈاکٹروں کی فہرست...' : 'Loading specialists...'}</span>
                      </div>
                    ) : filteredDoctors.length === 0 ? (
                      loadError && doctors.length === 0 ? (
                        <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-3">
                          <AlertTriangle className="h-7 w-7 mx-auto text-amber-600 dark:text-amber-400" />
                          <p className={cn('text-sm font-semibold text-neutral-800 dark:text-zinc-200 max-w-md mx-auto', isUrdu && 'font-urdu leading-loose')}>
                            {loadError}
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => loadBookingData()}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#093f7e] cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              <span>{isUrdu ? 'دوبارہ کوشش کریں' : 'Retry Loading'}</span>
                            </button>
                            <a
                              href="tel:051111122333"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-bold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              <span>051-111-122-333</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="py-12 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-zinc-800 space-y-2">
                          <Stethoscope className="h-7 w-7 mx-auto text-neutral-400" />
                          <p className="text-sm font-semibold text-neutral-700 dark:text-zinc-300">
                            {isUrdu ? 'کوئی متعلقہ ڈاکٹر نہیں ملا۔' : 'No matching doctors found.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => { setDoctorSearch(''); setSelectedDept('ALL') }}
                            className="text-xs font-bold text-[#0B4F9E] hover:underline cursor-pointer"
                          >
                            {isUrdu ? 'تلاش صاف کریں' : 'Clear search & filters'}
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-zinc-400">
                          <span className="tabular-nums">
                            {isUrdu
                              ? `${filteredDoctors.length} میں سے ${visibleDoctorCards.length} معالجین دکھائے جا رہے ہیں`
                              : `Showing ${visibleDoctorCards.length} of ${filteredDoctors.length} specialist${filteredDoctors.length === 1 ? '' : 's'}`}
                            {selectedDept !== 'ALL' ? ` · ${selectedDept}` : ''}
                          </span>
                          {(selectedDept !== 'ALL' || doctorSearch.trim()) && (
                            <button
                              type="button"
                              onClick={() => {
                                setDoctorSearch('')
                                setSelectedDept('ALL')
                              }}
                              className="text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              {isUrdu ? 'فلٹر صاف کریں' : 'Reset filters'}
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {visibleDoctorCards.map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => {
                                setSelectedDoctor(doc)
                                setSelectedSlot(null)
                                setStage('slot')
                              }}
                              className="p-4 text-start rounded-2xl border border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E] dark:hover:border-sky-500 hover:shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer group bg-white dark:bg-zinc-900/40"
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <DoctorAvatar src={doc.image_url} name={doc.name} size="md" />
                                <div className="min-w-0">
                                  <div className="font-bold text-sm text-neutral-900 dark:text-white truncate group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400">
                                    {doc.name}
                                  </div>
                                  <div className="text-xs text-neutral-500 truncate mt-0.5">
                                    {doc.department_name || 'OPD'}{doc.designation ? ` · ${doc.designation}` : ''}
                                  </div>
                                  <div className="flex items-center gap-2 mt-1 text-[11px] tabular-nums">
                                    <span className={cn('font-semibold', doc.liveSlots > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-400')}>
                                      {doc.liveSlots > 0 ? `${doc.liveSlots} slots open` : (isUrdu ? 'اوقات دیکھیں' : 'Check timings')}
                                    </span>
                                    <span className="text-neutral-300">·</span>
                                    <span className="text-neutral-600 dark:text-zinc-400">{feeLabel(doc.fee_display)}</span>
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className={cn('h-4 w-4 text-neutral-300 group-hover:text-[#0B4F9E] shrink-0 transition-transform group-hover:translate-x-0.5', isRTL && 'rotate-180')} />
                            </button>
                          ))}
                        </div>

                        {filteredDoctors.length > INITIAL_DOCTOR_LIMIT && (
                          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-neutral-100 dark:border-zinc-800/80">
                            {remainingDoctors > 0 ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setDoctorLimit((prev) => prev + INITIAL_DOCTOR_LIMIT)}
                                  className="px-4 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:border-[#0B4F9E] hover:text-[#0B4F9E] transition-colors cursor-pointer tabular-nums"
                                >
                                  {isUrdu
                                    ? `مزید ${Math.min(INITIAL_DOCTOR_LIMIT, remainingDoctors)} دکھائیں`
                                    : `Show ${Math.min(INITIAL_DOCTOR_LIMIT, remainingDoctors)} more`}
                                </button>
                              <button
                                type="button"
                                onClick={() => setDoctorLimit(filteredDoctors.length)}
                                className="px-5 py-2 rounded-lg bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 tabular-nums"
                              >
                                  <span>
                                    {isUrdu
                                      ? `تمام ${filteredDoctors.length} معالجین دیکھیں`
                                      : `View all ${filteredDoctors.length} doctors`}
                                  </span>
                                  <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDoctorLimit(INITIAL_DOCTOR_LIMIT)}
                                className="px-4 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-neutral-700 dark:text-zinc-200 hover:border-[#0B4F9E] hover:text-[#0B4F9E] transition-colors cursor-pointer"
                              >
                                {isUrdu ? 'کم ڈاکٹرز دکھائیں' : 'Show fewer doctors'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ─── STEP: DATE & TIME SLOT ─── */}
                {stage === 'slot' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => setStage('doctor')}
                          className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0B4F9E] mb-2 cursor-pointer"
                        >
                          <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                          <span>{isUrdu ? 'ڈاکٹر تبدیل کریں' : 'Change Doctor'}</span>
                        </button>
                        <div className="flex items-center gap-3">
                          {selectedDoctor && <DoctorAvatar src={selectedDoctor.image_url} name={selectedDoctor.name} size="md" />}
                          <div>
                            <h2 className="text-xl font-bold tracking-tight">{selectedDoctor?.name || 'Select Time'}</h2>
                            <p className="text-xs text-neutral-500">
                              {selectedDoctor?.department_name} · {feeLabel(selectedDoctor?.fee_display)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {availableDates.length === 0 ? (
                      <div className="py-12 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-zinc-800 space-y-3">
                        <Clock className="h-7 w-7 mx-auto text-neutral-400" />
                        <p className="text-sm font-semibold">
                          {isUrdu ? 'اس ڈاکٹر کے لیے فی الحال کوئی وقت دستیاب نہیں ہے۔' : 'No open slots right now for this doctor.'}
                        </p>
                        <div className="flex items-center justify-center gap-3">
                          <button type="button" onClick={() => setStage('doctor')} className="px-4 py-2 rounded-full bg-[#0B4F9E] text-white text-xs font-semibold cursor-pointer">
                            {isUrdu ? 'دوسرا ڈاکٹر منتخب کریں' : 'Choose Another Doctor'}
                          </button>
                          <a href="tel:051111122333" className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold">
                            051-111-122-333
                          </a>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Horizontal Snap-Scroll Date Strip */}
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
                          {availableDates.map((dStr) => {
                            const active = selectedDateTab === dStr
                            const openCount = doctorSlots.filter((s) => s.slot_date === dStr && !s.is_past && !s.is_booked && s.available_capacity > 0).length
                            return (
                              <button
                                key={dStr}
                                type="button"
                                onClick={() => setSelectedDateTab(dStr)}
                                className={cn(
                                  'snap-start min-w-[104px] px-4 py-3 rounded-2xl border text-center transition-all cursor-pointer shrink-0',
                                  active
                                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                    : 'border-neutral-200 dark:border-zinc-800 hover:border-neutral-400 text-neutral-800 dark:text-zinc-200'
                                )}
                              >
                                <div className={cn('text-[11px] font-bold uppercase', active ? 'text-sky-100' : 'text-neutral-500')}>{fmtDayLabel(dStr)}</div>
                                <div className="text-sm font-extrabold mt-0.5 tabular-nums">{fmtDateShort(dStr)}</div>
                                <div className={cn('text-[10px] mt-1 tabular-nums', active ? 'text-white/90' : 'text-emerald-600 dark:text-emerald-400 font-semibold')}>
                                  {openCount > 0 ? `${openCount} open` : 'Full'}
                                </div>
                              </button>
                            )
                          })}
                        </div>

                        {/* Grouped Shifts */}
                        <div className="space-y-4">
                          {[
                            { id: 'morning', label: isUrdu ? 'صبح کی کلینک' : 'Morning', icon: Sun, items: activeDateShifts.morning },
                            { id: 'afternoon', label: isUrdu ? 'دوپہر کی کلینک' : 'Afternoon', icon: CloudSun, items: activeDateShifts.afternoon },
                            { id: 'evening', label: isUrdu ? 'شام کی کلینک' : 'Evening', icon: Moon, items: activeDateShifts.evening },
                          ]
                            .filter((sh) => sh.items.length > 0)
                            .map((shift) => {
                              const ShIcon = shift.icon
                              return (
                                <div key={shift.id} className="space-y-2.5">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 dark:text-zinc-300">
                                    <ShIcon className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                    <span>{shift.label}</span>
                                  </div>
                                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                                    {shift.items.map((s) => {
                                      const isPast = Boolean(s.is_past) || new Date(s.start_time).getTime() <= Date.now()
                                      const isBooked = !isPast && (Boolean(s.is_booked) || s.available_capacity <= 0)
                                      const isHeld = !isPast && !isBooked && Boolean(s.is_held)
                                      const disabled = isPast || isBooked || isHeld
                                      const chosen = selectedSlot?.slot_id === s.slot_id
                                      return (
                                        <button
                                          key={s.slot_id}
                                          type="button"
                                          disabled={disabled}
                                          onClick={() => handleSelectSlotAndContinue(s)}
                                          className={cn(
                                            'min-h-[46px] px-2 py-2.5 rounded-xl border text-xs font-bold tabular-nums transition-all cursor-pointer',
                                            disabled
                                              ? 'border-neutral-200 dark:border-zinc-800 bg-neutral-100 dark:bg-zinc-900 text-neutral-400 cursor-not-allowed line-through'
                                              : chosen
                                                ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                                : 'border-neutral-200 dark:border-zinc-700 hover:border-[#0B4F9E] hover:bg-[#0B4F9E]/5 text-neutral-900 dark:text-zinc-100'
                                          )}
                                        >
                                          {fmtTime(s.start_time)}
                                          {isHeld && <span className="block text-[9px] no-underline font-normal">Held</span>}
                                          {isBooked && <span className="block text-[9px] no-underline font-normal">Booked</span>}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ─── STEP: PATIENT INFORMATION (STRICT VALIDATED HARD GATE) ─── */}
                {stage === 'details' && selectedSlot && (
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => setStage('slot')}
                          className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0B4F9E] mb-1.5 cursor-pointer"
                        >
                          <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                          <span>{isUrdu ? 'وقت تبدیل کریں' : 'Change Time'}</span>
                        </button>
                        <h2 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isUrdu && 'font-urdu')}>
                          {isUrdu ? 'مریض کی ضروری معلومات' : 'Patient Details'}
                        </h2>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {isUrdu
                            ? 'یہ معلومات منظوری کے بعد آپ کی ہسپتال رسید پر پرنٹ ہوں گی۔ * والے خانے لازمی ہیں۔'
                            : 'Used by reception to review your request and print your Hospital Receipt once accepted. Fields marked * are required.'}
                        </p>
                      </div>

                      {holdCountdown > 0 && (
                        <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full tabular-nums">
                          Slot held · {Math.floor(holdCountdown / 60)}:{String(holdCountdown % 60).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* Selected Appointment Summary Rule */}
                    <div className="py-3 px-4 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DoctorAvatar src={selectedDoctor?.image_url} name={selectedSlot.doctor_name} size="sm" />
                        <div className="min-w-0">
                          <strong className="text-neutral-900 dark:text-white">{selectedSlot.doctor_name}</strong>
                          <span className="text-neutral-500"> · {selectedSlot.department_name}</span>
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-[#0B4F9E] dark:text-sky-400 tabular-nums">
                        {selectedSlot.slot_date} · {fmtTime(selectedSlot.start_time)} · {feeLabel(selectedSlot.fee_display)}
                      </div>
                    </div>

                    {submitError && (
                      <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#C8102E]" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* Conditional Returning Patient MR# Toggle (AKUH pattern) */}
                    {controls.sectionToggles.showMrnLookup && (
                      <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-neutral-800 dark:text-zinc-200">
                          {isUrdu ? 'کیا آپ کے پاس پہلے سے ایم آر نمبر (MR #) ہے؟' : 'Have an Al-Khidmat Raazi MR #?'}
                        </span>
                        <div className="flex gap-1.5">
                          {[false, true].map((val) => (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() => {
                                setForm((f) => ({ ...f, hasMrNumber: val, mrNumber: val ? f.mrNumber : '' }))
                                setTouched((t) => ({ ...t, mrNumber: true }))
                              }}
                              className={cn(
                                'px-3.5 py-1.5 rounded-full font-semibold border cursor-pointer',
                                form.hasMrNumber === val
                                  ? 'bg-[#121215] text-white border-[#121215] dark:bg-white dark:text-[#121215]'
                                  : 'border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-300'
                              )}
                            >
                              {val ? (isUrdu ? 'جی ہاں' : 'Yes') : (isUrdu ? 'نہیں' : 'No, New Patient')}
                            </button>
                          ))}
                        </div>
                        {form.hasMrNumber && (
                          <div className="w-full pt-1">
                            <input
                              id="patient-mrn-input"
                              type="text"
                              value={form.mrNumber}
                              onBlur={() => setTouched((t) => ({ ...t, mrNumber: true }))}
                              onChange={(e) => setForm((f) => ({ ...f, mrNumber: e.target.value.toUpperCase() }))}
                              placeholder="e.g. AKRH-000000-26"
                              className={cn(
                                'w-full sm:w-72 px-3.5 py-2.5 rounded-xl border text-sm font-mono uppercase bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                                fieldError('mrNumber') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                              )}
                            />
                            {fieldError('mrNumber') && <p className="text-[11px] text-[#C8102E] mt-1">{fieldError('mrNumber')}</p>}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Core Patient Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      {/* Title + Full Name */}
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">Title *</label>
                        <select
                          value={form.title}
                          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value as any }))}
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#121215]"
                        >
                          {PATIENT_TITLES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-9 space-y-1">
                        <label htmlFor="patient-name-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                          {isUrdu ? 'مریض کا مکمل نام *' : 'Patient Full Name *'}
                        </label>
                        <input
                          id="patient-name-input"
                          type="text"
                          value={form.patientName}
                          onBlur={() => setTouched((t) => ({ ...t, patientName: true }))}
                          onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))}
                          placeholder={isUrdu ? 'شناختی کارڈ کے مطابق نام' : 'As on CNIC / B-Form'}
                          className={cn(
                            'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                            fieldError('patientName') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                          )}
                        />
                        {fieldError('patientName') && <p className="text-[11px] text-[#C8102E]">{fieldError('patientName')}</p>}
                      </div>

                      {/* Father / Husband / Guardian Name */}
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                          {isUrdu ? 'رشتہ' : 'Relation'}
                        </label>
                        <select
                          value={form.guardianRelation}
                          onChange={(e) => setForm((f) => ({ ...f, guardianRelation: e.target.value as any }))}
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#121215]"
                        >
                          {GUARDIAN_RELATIONS.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-9 space-y-1">
                        <label htmlFor="guardian-name-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                          {isUrdu ? 'والد / شوہر / سرپرست کا نام' : 'Father / Husband / Guardian Name'}
                          {(validation.age.valid && validation.age.isMinor) || controls.sectionToggles.requireGuardianForAdults ? ' *' : ''}
                        </label>
                        <input
                          id="guardian-name-input"
                          type="text"
                          value={form.guardianName}
                          onBlur={() => setTouched((t) => ({ ...t, guardianName: true }))}
                          onChange={(e) => setForm((f) => ({ ...f, guardianName: e.target.value }))}
                          placeholder={isUrdu ? 'والد یا سرپرست کا مکمل نام' : 'Required for patients under 18'}
                          className={cn(
                            'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                            fieldError('guardianName') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                          )}
                        />
                        {fieldError('guardianName') && <p className="text-[11px] text-[#C8102E]">{fieldError('guardianName')}</p>}
                      </div>

                      {/* Age (Y/M/D or DOB) */}
                      <div className="sm:col-span-7 space-y-1">
                        <div className="flex items-center justify-between">
                          <label htmlFor="patient-age-input" className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                            {isUrdu ? 'عمر (سال / ماہ / دن) *' : 'Age *'}
                          </label>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, ageMode: f.ageMode === 'age' ? 'dob' : 'age' }))}
                            className="text-[11px] font-semibold text-[#0B4F9E] hover:underline cursor-pointer"
                          >
                            {form.ageMode === 'age' ? 'Use Date of Birth' : 'Enter Age (Y / M / D)'}
                          </button>
                        </div>
                        {form.ageMode === 'dob' ? (
                          <input
                            id="patient-age-input"
                            type="date"
                            max={todayPktStr}
                            value={form.dob}
                            onBlur={() => setTouched((t) => ({ ...t, age: true }))}
                            onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))}
                            className={cn(
                              'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#121215]',
                              fieldError('age') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}
                          />
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              id="patient-age-input"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={125}
                              placeholder="Years"
                              value={form.ageYears}
                              onBlur={() => setTouched((t) => ({ ...t, age: true }))}
                              onChange={(e) => setForm((f) => ({ ...f, ageYears: e.target.value }))}
                              className={cn(
                                'px-3 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#121215]',
                                fieldError('age') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                              )}
                            />
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={11}
                              placeholder="Months"
                              value={form.ageMonths}
                              onChange={(e) => setForm((f) => ({ ...f, ageMonths: e.target.value }))}
                              className="px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#121215]"
                            />
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={31}
                              placeholder="Days"
                              value={form.ageDays}
                              onChange={(e) => setForm((f) => ({ ...f, ageDays: e.target.value }))}
                              className="px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#121215]"
                            />
                          </div>
                        )}
                        {validation.age.valid && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                            Receipt Age: <strong>{validation.age.display}</strong>{validation.age.isMinor ? ' (Minor)' : ''}
                          </p>
                        )}
                        {fieldError('age') && <p className="text-[11px] text-[#C8102E]">{fieldError('age')}</p>}
                      </div>

                      {/* Gender */}
                      <div className="sm:col-span-5 space-y-1">
                        <label htmlFor="patient-gender-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                          {isUrdu ? 'جنس *' : 'Gender *'}
                        </label>
                        <div id="patient-gender-input" tabIndex={-1} className="grid grid-cols-3 gap-1.5">
                          {PATIENT_GENDERS.map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => {
                                setForm((f) => ({ ...f, gender: g }))
                                setTouched((t) => ({ ...t, gender: true }))
                              }}
                              className={cn(
                                'py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer',
                                form.gender === g
                                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                  : fieldError('gender')
                                    ? 'border-[#C8102E] text-neutral-700 dark:text-zinc-200'
                                    : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                              )}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                        {fieldError('gender') && <p className="text-[11px] text-[#C8102E]">{fieldError('gender')}</p>}
                      </div>

                      {/* Mobile # */}
                      <div className="sm:col-span-6 space-y-1">
                        <label htmlFor="patient-phone-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                          {isUrdu ? 'موبائل نمبر *' : 'Mobile # *'}
                        </label>
                        <input
                          id="patient-phone-input"
                          type="tel"
                          inputMode="tel"
                          value={form.phone}
                          onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                          onChange={(e) => setForm((f) => ({ ...f, phone: formatPakMobileInput(e.target.value) }))}
                          placeholder="0300-1234567"
                          className={cn(
                            'w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tabular-nums bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                            fieldError('phone') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                          )}
                        />
                        {fieldError('phone') && <p className="text-[11px] text-[#C8102E]">{fieldError('phone')}</p>}
                      </div>

                      {/* CNIC / B-Form */}
                      <div className="sm:col-span-6 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="patient-cnic-input" className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                            {validation.age.valid && validation.age.isMinor
                              ? 'B-Form / Guardian CNIC'
                              : isUrdu ? 'شناختی کارڈ نمبر' : 'CNIC #'}
                            {controls.sectionToggles.requireCnicForAdults ? ' *' : ''}
                          </label>
                          {validation.age.valid && validation.age.isMinor && (
                            <label className="text-[11px] text-neutral-500 inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={form.isGuardianCnic}
                                onChange={(e) => setForm((f) => ({ ...f, isGuardianCnic: e.target.checked }))}
                              />
                              Guardian CNIC
                            </label>
                          )}
                        </div>
                        <input
                          id="patient-cnic-input"
                          type="text"
                          inputMode="numeric"
                          value={form.cnic}
                          onBlur={() => setTouched((t) => ({ ...t, cnic: true }))}
                          onChange={(e) => setForm((f) => ({ ...f, cnic: formatCnicInput(e.target.value) }))}
                          placeholder="XXXXX-XXXXXXX-X"
                          className={cn(
                            'w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tabular-nums bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                            fieldError('cnic') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                          )}
                        />
                        {fieldError('cnic') && <p className="text-[11px] text-[#C8102E]">{fieldError('cnic')}</p>}
                        {!fieldError('cnic') && fieldWarn('cnic') && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-400">{fieldWarn('cnic')}</p>
                        )}
                      </div>

                      {/* Patient Type */}
                      {controls.sectionToggles.showPatientType && (
                        <div className="sm:col-span-12 space-y-1.5">
                          <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                            {isUrdu ? 'مریض کی قسم' : 'Patient Type'}
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {PATIENT_TYPES.map((pt) => (
                              <button
                                key={pt.id}
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, patientType: pt.id }))}
                                className={cn(
                                  'px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                                  form.patientType === pt.id
                                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                    : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                                )}
                              >
                                {isUrdu ? pt.labelUr : pt.labelEn}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-neutral-500">
                            {PATIENT_TYPES.find((p) => p.id === form.patientType)?.noteEn}
                          </p>
                        </div>
                      )}

                      {/* Address */}
                      {controls.sectionToggles.showAddressField && (
                        <div className="sm:col-span-12 space-y-1">
                          <label htmlFor="patient-address-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                            {isUrdu ? 'رہائشی پتہ' : 'Address'}
                            {controls.sectionToggles.requireAddress ? ' *' : ' (Optional)'}
                          </label>
                          <input
                            id="patient-address-input"
                            type="text"
                            value={form.address}
                            onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                            placeholder={isUrdu ? 'محلہ / شہر' : 'House / Street / Area, City'}
                            className={cn(
                              'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#121215]',
                              fieldError('address') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}
                          />
                          {fieldError('address') && <p className="text-[11px] text-[#C8102E]">{fieldError('address')}</p>}
                        </div>
                      )}
                    </div>

                    {/* Collapsible Optional Fields (Email / Booked-By) — Keeps form calm & uncluttered */}
                    {(controls.sectionToggles.showEmailField || controls.sectionToggles.showRequestorField) && (
                      <div className="border-t border-neutral-100 dark:border-zinc-800 pt-3">
                        <button
                          type="button"
                          onClick={() => setShowOptionalExtra((v) => !v)}
                          className="text-xs font-semibold text-neutral-600 dark:text-zinc-400 hover:text-[#0B4F9E] cursor-pointer"
                        >
                          {showOptionalExtra ? '− Hide optional details' : '+ Add email or booked-by attendant name (optional)'}
                        </button>
                        {showOptionalExtra && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                            {controls.sectionToggles.showEmailField && (
                              <div className="space-y-1">
                                <label htmlFor="patient-email-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">Email</label>
                                <input
                                  id="patient-email-input"
                                  type="email"
                                  value={form.email}
                                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                                  placeholder="name@example.com"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                />
                                {fieldError('email') && <p className="text-[11px] text-[#C8102E]">{fieldError('email')}</p>}
                              </div>
                            )}
                            {controls.sectionToggles.showRequestorField && (
                              <div className="space-y-1">
                                <label htmlFor="patient-requestor-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">Booked By (if booking for family)</label>
                                <input
                                  id="patient-requestor-input"
                                  type="text"
                                  value={form.requestorName}
                                  onChange={(e) => setForm((f) => ({ ...f, requestorName: e.target.value }))}
                                  placeholder="Attendant / relative name"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                />
                                {fieldError('requestorName') && <p className="text-[11px] text-[#C8102E]">{fieldError('requestorName')}</p>}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Optional Assistance / Accessibility Flags */}
                    <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-900/30 p-3.5 space-y-2">
                      <div className="text-[11px] font-bold text-neutral-700 dark:text-zinc-300">
                        {isUrdu ? 'خصوصی معاونت (اختیاری)' : 'Special Assistance (Optional)'}
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                                'px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer',
                                active
                                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                  : 'bg-white dark:bg-zinc-900 border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:border-[#0B4F9E]/50'
                              )}
                            >
                              {isUrdu ? opt.ur : opt.en}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Consent & Delay Acknowledgment */}
                    <div className={cn('p-3.5 rounded-2xl border', fieldError('consentGiven') ? 'border-[#C8102E] bg-rose-50/40' : 'border-neutral-200 dark:border-zinc-800 bg-neutral-50/60 dark:bg-zinc-900/40')}>
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-700 dark:text-zinc-300">
                        <input
                          id="patient-consent-input"
                          type="checkbox"
                          checked={form.consentGiven}
                          onChange={(e) => {
                            setForm((f) => ({ ...f, consentGiven: e.target.checked }))
                            setTouched((t) => ({ ...t, consentGiven: true }))
                          }}
                          className="mt-0.5 w-4 h-4 accent-[#0B4F9E] shrink-0"
                        />
                        <span className={cn('leading-relaxed', isUrdu && 'font-urdu')}>
                          {isUrdu
                            ? 'میں تصدیق کرتا ہوں کہ درج شدہ معلومات درست ہیں۔ او پی ڈی ٹائم میں طبی ضرورت کے باعث تبدیلی ممکن ہے اور میں استقبالیہ سے رابطے کی اجازت دیتا ہوں۔'
                            : 'I confirm these details are accurate and understand clinic timings may adjust for emergencies. Al-Khidmat Raazi reception may contact me regarding this appointment.'}
                        </span>
                      </label>
                      {fieldError('consentGiven') && <p className="text-[11px] text-[#C8102E] mt-1 pl-6">{fieldError('consentGiven')}</p>}
                    </div>

                    {/* Hard-Gated Submit Bar */}
                    <div className="pt-3 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStage('slot')}
                        className="px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        {isUrdu ? 'پیچھے' : 'Back'}
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || !validation.valid}
                        onClick={() => {
                          if (!validation.valid) {
                            setShowAllErrors(true)
                            focusFirstInvalid()
                          }
                        }}
                        className={cn(
                          'px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-all inline-flex items-center gap-2',
                          validation.valid && !submitting
                            ? 'bg-[#0B4F9E] hover:bg-[#083c78] cursor-pointer'
                            : 'bg-neutral-300 dark:bg-zinc-800 text-neutral-500 cursor-not-allowed'
                        )}
                      >
                        {submitting && <RefreshCw className="h-4 w-4 animate-spin" />}
                        <span>{submitting ? (isUrdu ? 'محفوظ ہو رہا ہے...' : 'Submitting...') : (isUrdu ? 'درخواست جمع کروائیں' : 'Submit Booking Request')}</span>
                      </button>
                    </div>
                    {!validation.valid && (
                      <p className="text-[11px] text-neutral-500 text-end">
                        {isUrdu ? 'آگے بڑھنے کے لیے تمام لازمی (*) خانے درست مکمل کریں۔' : 'Complete all required (*) fields to enable submission.'}
                      </p>
                    )}
                  </form>
                )}

                {/* ─── STEP: REQUEST STATUS OR OFFICIAL CONFIRMED TOKEN SLIP ─── */}
                {stage === 'pass' && bookingResult && (() => {
                  const resStatus = String(bookingResult.status || 'pending_confirmation')
                  const isAcceptedNow = !['pending_confirmation', 'expired', 'rejected', 'cancelled_by_patient', 'cancelled_by_staff'].includes(resStatus)
                  const isPendingNow = resStatus === 'pending_confirmation'
                  const handleLiveTransition = (next: LiveStatusTransitionPayload) => {
                    setBookingResult((prev: any) =>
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
                    setDeviceBookings((prev) =>
                      prev.map((item) =>
                        item.public_reference === bookingResult.public_reference
                          ? {
                              ...item,
                              status: next.status,
                              token_number: next.tokenNumber ?? null,
                              receipt_number: next.receiptNumber ?? null,
                              visit_number: next.visitNumber ?? null,
                            }
                          : item
                      )
                    )
                  }
                  return (
                    <div className="space-y-6">
                      <div className="text-center space-y-1.5 print:hidden">
                        <div className={cn(
                          'text-[11px] font-semibold uppercase tracking-[0.09em]',
                          isAcceptedNow
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isPendingNow
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-neutral-500 dark:text-zinc-400'
                        )}>
                          {isAcceptedNow
                            ? (isUrdu ? 'منظور شدہ — باقاعدہ ٹوکن جاری ہوگیا' : 'Accepted — Official Token Issued')
                            : isPendingNow
                              ? (isUrdu ? 'درخواست موصول — منظوری کے بعد ٹوکن ملے گا' : 'Request Received — Pending Staff Acceptance')
                              : resStatus.replace(/_/g, ' ')}
                        </div>
                        <h2 className={cn('text-xl sm:text-2xl font-bold', isUrdu && 'font-urdu')}>
                          {isAcceptedNow
                            ? (isUrdu ? 'آپ کی او پی ڈی رسید اور ٹوکن تیار ہے' : 'Your OPD Receipt & Queue Token')
                            : isPendingNow
                              ? (isUrdu ? 'چند منٹ بعد منظوری چیک کریں' : 'Check Back in a Few Minutes')
                              : (isUrdu ? 'اپوائنٹمنٹ کی تازہ صورتحال' : 'Appointment Request Update')}
                        </h2>
                        <p className="text-xs text-neutral-500 max-w-xl mx-auto">
                          {isAcceptedNow
                            ? (isUrdu
                                ? 'ہسپتال پہنچ کر کاؤنٹر پر یہ رسید یا کیو آر کوڈ دکھائیں۔ منسوخی کی صورت میں پہلے مطلع کریں تاکہ کسی دوسرے مریض کو وقت مل سکے۔'
                                : 'Show this receipt or QR code at OPD reception. If plans change, cancel early so another patient can use this slot.')
                            : isPendingNow
                              ? (isUrdu
                                  ? 'اس وقت کوئی ٹوکن جاری نہیں ہوا۔ برائے مہربانی عملے کی منظوری کا انتظار کریں — آپ یہیں سے خودکار اپڈیٹ یا نوٹیفکیشن حاصل کر سکتے ہیں۔'
                                  : 'No Token # has been issued yet. Your token will appear automatically on this screen as soon as reception accepts your request.')
                              : ''}
                        </p>
                      </div>

                      <DigitalOpdToken
                        data={{
                          public_reference: bookingResult.public_reference,
                          token_number: bookingResult.token_number ?? null,
                          receipt_number: bookingResult.receipt_number ?? null,
                          visit_number: bookingResult.visit_number ?? null,
                          mr_number: form.hasMrNumber ? form.mrNumber : bookingResult.appointment?.mr_number,
                          patient_title: form.title,
                          patient_name: form.patientName || bookingResult.appointment?.patient_name || 'Patient',
                          guardian_relation: form.guardianRelation,
                          guardian_name: form.guardianName,
                          age_display: validation.age.display || bookingResult.appointment?.age_display,
                          gender: form.gender || bookingResult.appointment?.gender,
                          cnic: validation.formattedCnic || bookingResult.appointment?.cnic,
                          is_guardian_cnic: form.isGuardianCnic || validation.age.isMinor,
                          patient_phone: validation.normalizedPhone || bookingResult.appointment?.patient_phone_e164,
                          patient_type: form.patientType,
                          address: form.address,
                          department_name: bookingResult.department_name,
                          doctor_name: bookingResult.doctor_name,
                          building_code: bookingResult.building_code ?? null,
                          building_name: bookingResult.building_name ?? null,
                          room_number: bookingResult.room_number,
                          fee_display: bookingResult.fee_display,
                          appointment_date: bookingResult.appointment_date,
                          start_time: bookingResult.start_time,
                          end_time: bookingResult.end_time,
                          status: resStatus,
                          accepted_at: bookingResult.accepted_at ?? null,
                          token_issued_at: bookingResult.token_issued_at ?? null,
                          expired_at: bookingResult.expired_at ?? null,
                          cancellation_reason: bookingResult.cancellation_reason ?? null,
                          accessibility_needs: accessibilityNeeds,
                          booking_source: 'online_guest',
                          created_by_user: 'Online Booking Portal',
                        }}
                        receiptConfig={controls.receiptConfig}
                        controls={controls}
                        locale={locale}
                        onStatusChange={handleLiveTransition}
                      />

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 print:hidden">
                        {bookingResult.management_token && (
                          <Link
                            href={lHref(`/appointments/manage/${bookingResult.public_reference}?token=${bookingResult.management_token}`)}
                            className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-zinc-700 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
                          >
                            <Shield className="h-3.5 w-3.5" />
                            <span>{isUrdu ? 'تبدیل / منسوخ کریں' : 'Reschedule / Cancel'}</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={resetWizard}
                          className="px-5 py-2.5 rounded-lg bg-[#0B4F9E] text-white text-xs font-semibold hover:bg-[#083c78] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>{isUrdu ? 'ایک اور اپوائنٹمنٹ' : 'Book Another'}</span>
                        </button>
                      </div>
                    </div>
                  )
                })()}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
