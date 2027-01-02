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
  User,
  Users,
  CreditCard,
  Building2,
  Check,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch } from '@/lib/api-client'
import { DigitalOpdToken, type LiveStatusTransitionPayload } from './DigitalOpdToken'
import { DoctorAvatar } from './DoctorAvatar'
import { LiveQueueTrackerTab } from './LiveQueueTrackerTab'
import { fireAcceptanceNotification, syncLocalBookingHistoryRecord } from '@/lib/appointments/acceptance-notifications'
import { DOCTORS_DATA } from '@/lib/data/doctors'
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
const INITIAL_DOCTOR_LIMIT = 8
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
  const [pinnedDoctorSlug, setPinnedDoctorSlug] = useState<string | null>(null)
  const [timetableViewMode, setTimetableViewMode] = useState<'week' | 'month'>('week')
  const [weekStartStr, setWeekStartStr] = useState<string>('')
  const [gridCols, setGridCols] = useState<1 | 2 | 4>(4)
  const inlinePanelRef = useRef<HTMLDivElement | null>(null)
  const [selectedDateTab, setSelectedDateTab] = useState<string>('')
  const [calendarMonth, setCalendarMonth] = useState<string>('') // YYYY-MM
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
  const preselectAppliedRef = useRef<boolean>(false)

  // Responsive column count so inline timetable always renders ONCE directly below the selected doctor's row
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mqLg = window.matchMedia('(min-width: 1024px)')
    const mqSm = window.matchMedia('(min-width: 640px)')
    const updateCols = () => {
      if (mqLg.matches) setGridCols(4)
      else if (mqSm.matches) setGridCols(2)
      else setGridCols(1)
    }
    updateCols()
    mqLg.addEventListener?.('change', updateCols)
    mqSm.addEventListener?.('change', updateCols)
    return () => {
      mqLg.removeEventListener?.('change', updateCols)
      mqSm.removeEventListener?.('change', updateCols)
    }
  }, [])

  // Determine ordered visible steps based on admin `hideDepartmentStep` toggle
  // Slots open inline under the selected doctor, so Doctor & Time is one unified step
  const stepSequence = useMemo<Array<'department' | 'doctor' | 'details' | 'pass'>>(() => {
    return controls.hideDepartmentStep
      ? ['doctor', 'details', 'pass']
      : ['department', 'doctor', 'details', 'pass']
  }, [controls.hideDepartmentStep])

  const stepMeta: Record<string, { en: string; ur: string }> = {
    department: { en: 'Department', ur: 'شعبہ' },
    doctor: { en: 'Doctor & Time', ur: 'معالج اور وقت' },
    details: { en: 'Patient Info', ur: 'مریض تفصیلات' },
    pass: { en: 'Status & Token', ur: 'کیفیت و ٹوکن' },
  }

  const effectiveStage = stage === 'slot' ? 'doctor' : stage
  const currentStepIndex = Math.max(0, stepSequence.indexOf(effectiveStage))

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
      const hasDoctorParam =
        typeof window !== 'undefined' &&
        Boolean(new URLSearchParams(window.location.search).get('doctor')?.trim())
      setStage((prev) => {
        if (prev === 'pass' || prev === 'details' || prev === 'slot') return prev
        if (hasDoctorParam && !preselectAppliedRef.current) return 'slot'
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

  // Pre-select doctor when arriving from a Consultant Card (/appointments?doctor=<slug>) — even if 0 slots are open
  useEffect(() => {
    if (typeof window === 'undefined' || preselectAppliedRef.current || loading) return
    const params = new URLSearchParams(window.location.search)
    const rawParam = (params.get('doctor') || params.get('doctorName') || '').trim()
    if (!rawParam) {
      preselectAppliedRef.current = true
      return
    }

    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/\b(prof|asso|assoc|asst|dr|mr|mrs|ms|pt|brig|maj|col|gen|lt)\b\.?/g, ' ')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    const targetLower = rawParam.toLowerCase()
    const targetCleanSlug = targetLower.replace(/^dr-/, '')
    const targetNorm = norm(rawParam)

    const matchedLive = doctors.find((d) => {
      const slug = String(d.slug || '').toLowerCase().trim()
      const slugClean = slug.replace(/^dr-/, '')
      const idStr = String(d.id || '')
      const nameNorm = norm(d.name || '')
      return (
        (slug && (slug === targetLower || slugClean === targetCleanSlug)) ||
        idStr === rawParam ||
        (targetNorm && nameNorm && (nameNorm === targetNorm || nameNorm.includes(targetNorm) || targetNorm.includes(nameNorm)))
      )
    })

    if (matchedLive) {
      setSelectedDoctor(matchedLive)
      setPinnedDoctorSlug(matchedLive.slug || matchedLive.name || rawParam)
      setSelectedSlot(null)
      setActiveTab('book')
      setStage('doctor')
      preselectAppliedRef.current = true
      setTimeout(() => {
        inlinePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 220)
      return
    }

    // Fallback to DOCTORS_DATA if this consultant is not yet synced into the live appointment catalog
    const matchedStatic = DOCTORS_DATA.find((d) => {
      const slug = String(d.slug || '').toLowerCase().trim()
      const slugClean = slug.replace(/^dr-/, '')
      const nameNorm = norm(d.displayName || d.name || '')
      return (
        (slug && (slug === targetLower || slugClean === targetCleanSlug)) ||
        d.id === rawParam ||
        (targetNorm && nameNorm && (nameNorm === targetNorm || nameNorm.includes(targetNorm) || targetNorm.includes(nameNorm)))
      )
    })

    if (matchedStatic) {
      setSelectedDoctor({
        id: 0,
        slug: matchedStatic.slug,
        name: matchedStatic.displayName || matchedStatic.name,
        designation: matchedStatic.designation || matchedStatic.specialty,
        image_url: matchedStatic.portraitUrl || matchedStatic.imageUrl || null,
        department_name: matchedStatic.department || matchedStatic.specialty,
        active_slots: 0,
        isActive: true,
      })
      setPinnedDoctorSlug(matchedStatic.slug || matchedStatic.displayName || rawParam)
      setSelectedSlot(null)
      setActiveTab('book')
      setStage('doctor')
      preselectAppliedRef.current = true
      setTimeout(() => {
        inlinePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 220)
      return
    }

    // Last-resort display so user still sees the requested doctor even if slug didn't match seed
    const prettyName = rawParam
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
    setSelectedDoctor({
      id: 0,
      slug: rawParam,
      name: prettyName,
      department_name: 'OPD Consultant',
      active_slots: 0,
      isActive: true,
    })
    setPinnedDoctorSlug(rawParam)
    setSelectedSlot(null)
    setActiveTab('book')
    setStage('doctor')
    preselectAppliedRef.current = true
    setTimeout(() => {
      inlinePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 220)
  }, [doctors, loading])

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
      .slice(0, 31)
  }, [doctorSlots, todayPktStr])

  const availableDateSet = useMemo(() => new Set(availableDates), [availableDates])

  useEffect(() => {
    if (availableDates.length > 0 && (!selectedDateTab || !availableDates.includes(selectedDateTab))) {
      const firstDate = availableDates[0]!
      setSelectedDateTab(firstDate)
      setCalendarMonth(firstDate.slice(0, 7))
      setWeekStartStr(firstDate)
    } else if (!calendarMonth) {
      setCalendarMonth(todayPktStr.slice(0, 7))
      if (!weekStartStr) setWeekStartStr(todayPktStr)
    }
  }, [availableDates, selectedDateTab, calendarMonth, weekStartStr, todayPktStr])

  const slotCountByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of doctorSlots) {
      if (!s.slot_date || s.slot_date < todayPktStr) continue
      const isPast = Boolean(s.is_past) || new Date(s.start_time).getTime() <= Date.now()
      const isOpen = !isPast && !s.is_booked && !s.is_held && s.available_capacity > 0
      if (isOpen) map.set(s.slot_date, (map.get(s.slot_date) || 0) + 1)
    }
    return map
  }, [doctorSlots, todayPktStr])

  const addDaysIso = useCallback((dateStr: string, days: number) => {
    const d = new Date(dateStr + 'T12:00:00Z')
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }, [])

  const weekDates = useMemo(() => {
    const anchor = weekStartStr && /^\d{4}-\d{2}-\d{2}$/.test(weekStartStr) ? weekStartStr : (availableDates[0] || todayPktStr)
    return Array.from({ length: 7 }, (_, i) => addDaysIso(anchor, i))
  }, [weekStartStr, availableDates, todayPktStr, addDaysIso])

  const shiftWeek = (deltaDays: number) => {
    const anchor = weekDates[0] || todayPktStr
    const nextStart = addDaysIso(anchor, deltaDays)
    setWeekStartStr(nextStart < todayPktStr ? todayPktStr : nextStart)
  }

  const weekRangeLabel = useMemo(() => {
    if (weekDates.length === 0) return ''
    const start = new Date(weekDates[0]! + 'T12:00:00Z')
    const end = new Date(weekDates[weekDates.length - 1]! + 'T12:00:00Z')
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', timeZone: 'UTC' }
    const loc = isUrdu ? 'ur-PK' : 'en-US'
    return `${start.toLocaleDateString(loc, opts)} – ${end.toLocaleDateString(loc, opts)}`
  }, [weekDates, isUrdu])

  const calendarCells = useMemo(() => {
    const ym = calendarMonth && /^\d{4}-\d{2}$/.test(calendarMonth) ? calendarMonth : todayPktStr.slice(0, 7)
    const [yStr, mStr] = ym.split('-')
    const year = Number(yStr) || new Date().getFullYear()
    const monthIdx = (Number(mStr) || 1) - 1
    const firstDay = new Date(Date.UTC(year, monthIdx, 1))
    const startWeekday = firstDay.getUTCDay()
    const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate()
    const cells: Array<{ dateStr: string; day: number } | null> = []
    for (let i = 0; i < startWeekday; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        day: d,
      })
    }
    const label = firstDay.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    return { ym, year, monthIdx, cells, label }
  }, [calendarMonth, todayPktStr, isUrdu])

  const shiftCalendarMonth = (delta: number) => {
    const next = new Date(Date.UTC(calendarCells.year, calendarCells.monthIdx + delta, 1))
    setCalendarMonth(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`)
  }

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

  async function handleSelectSlot(slot: Slot, advance = false) {
    setSelectedSlot(slot)
    setSubmitError(null)
    if (advance) {
      setStage('details')
    }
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

  const visibleDoctorCards = useMemo(() => {
    const sliced = filteredDoctors.slice(0, doctorLimit)
    if (pinnedDoctorSlug && selectedDoctor && selectedDept === 'ALL' && !doctorSearch.trim()) {
      const alreadyShown = sliced.some((d) =>
        selectedDoctor.id !== 0 ? d.id === selectedDoctor.id : d.slug === selectedDoctor.slug
      )
      if (!alreadyShown) {
        const matched = filteredDoctors.find((d) =>
          selectedDoctor.id !== 0 ? d.id === selectedDoctor.id : d.slug === selectedDoctor.slug
        )
        return [matched || { ...selectedDoctor, liveSlots: 0 }, ...sliced]
      }
    }
    return sliced
  }, [filteredDoctors, doctorLimit, pinnedDoctorSlug, selectedDoctor, selectedDept, doctorSearch])
  const remainingDoctors = Math.max(0, filteredDoctors.length - Math.min(filteredDoctors.length, doctorLimit))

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
              {/* Connected Circular Stepper */}
              <div className="px-5 sm:px-10 pt-6 pb-5 border-b border-neutral-100 dark:border-zinc-800/80 bg-[#F8FAFD] dark:bg-zinc-900/30">
                <div className="max-w-3xl mx-auto flex items-start justify-between gap-1 sm:gap-2">
                  {stepSequence.map((key, idx) => {
                    const isActive = idx === currentStepIndex
                    const isDone = idx < currentStepIndex
                    const StepIcon =
                      key === 'department'
                        ? Building2
                        : key === 'doctor'
                          ? Stethoscope
                          : key === 'details'
                            ? User
                            : CheckCircle2
                    const canClickBack = isDone && stage !== 'pass'
                    return (
                      <React.Fragment key={key}>
                        <button
                          type="button"
                          disabled={!canClickBack}
                          onClick={() => {
                            if (canClickBack) setStage(key)
                          }}
                          className={cn(
                            'flex flex-col items-center gap-2 min-w-0 shrink-0 group focus:outline-none',
                            canClickBack ? 'cursor-pointer' : 'cursor-default'
                          )}
                        >
                          <span
                            className={cn(
                              'w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-200 border',
                              isActive
                                ? 'bg-[#0B4F9E] border-[#0B4F9E] text-white shadow-sm ring-4 ring-[#0B4F9E]/12'
                                : isDone
                                  ? 'bg-[#0B4F9E]/10 border-[#0B4F9E]/30 text-[#0B4F9E] dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700'
                                  : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-700 text-neutral-400'
                            )}
                          >
                            {isDone ? <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" /> : <StepIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
                          </span>
                          <span
                            className={cn(
                              'text-[11px] sm:text-xs font-semibold text-center whitespace-nowrap transition-colors',
                              isActive
                                ? 'text-[#052E5C] dark:text-white'
                                : isDone
                                  ? 'text-[#0B4F9E] dark:text-sky-400'
                                  : 'text-neutral-400 dark:text-zinc-500',
                              isUrdu && 'font-urdu'
                            )}
                          >
                            {isUrdu ? stepMeta[key]!.ur : stepMeta[key]!.en}
                          </span>
                        </button>
                        {idx < stepSequence.length - 1 && (
                          <div className="flex-1 pt-5 sm:pt-[22px] px-1 min-w-[12px]">
                            <div
                              className={cn(
                                'h-[2px] w-full rounded-full transition-colors duration-300',
                                idx < currentStepIndex ? 'bg-[#0B4F9E]' : 'bg-neutral-200 dark:bg-zinc-800'
                              )}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    )
                  })}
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

                {/* ─── STEP: DOCTOR & INLINE TIME SLOTS ─── */}
                {(stage === 'doctor' || stage === 'slot') && (
                  <div className="space-y-5">
                    {/* Section Header: Our Doctors + Search Bar directly in front + View All */}
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                      <div className="min-w-0">
                        {!controls.hideDepartmentStep && (
                          <button
                            type="button"
                            onClick={() => setStage('department')}
                            className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0B4F9E] mb-1.5 cursor-pointer"
                          >
                            <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                            <span>{isUrdu ? 'شعبہ تبدیل کریں' : 'Change Department'}</span>
                          </button>
                        )}
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-[#0B4F9E]/10 text-[#0B4F9E] dark:bg-sky-950/60 dark:text-sky-300 flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4" />
                          </span>
                          <h2 className={cn('text-xl sm:text-2xl font-bold tracking-tight text-[#052E5C] dark:text-white', isUrdu && 'font-urdu')}>
                            {isUrdu ? 'ہمارے ماہر ڈاکٹرز' : 'Our Doctors'}
                          </h2>
                        </div>
                        <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                          {isUrdu
                            ? 'ڈاکٹر پر کلک کریں تو اسی کارڈ کے نیچے دستیاب اوقات کھل جائیں گے۔'
                            : 'Select a doctor to expand their available dates & time slots directly underneath.'}
                        </p>
                      </div>

                      {/* Search Bar positioned right next to Our Doctors */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto lg:min-w-[400px] xl:min-w-[460px]">
                        <div className="relative flex-1">
                          <Search className={cn('h-4 w-4 text-neutral-400 absolute top-1/2 -translate-y-1/2', isRTL ? 'right-3.5' : 'left-3.5')} />
                          <input
                            id="doctor-search-input"
                            name="doctorSearch"
                            type="text"
                            value={doctorSearch}
                            onChange={(e) => setDoctorSearch(e.target.value)}
                            placeholder={isUrdu ? 'ڈاکٹر کا نام، شعبہ یا علامت...' : 'Search doctor, specialty, or symptom...'}
                            className={cn(
                              'w-full py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25 focus:border-[#0B4F9E] transition-all shadow-2xs',
                              isRTL ? 'pr-10 pl-9' : 'pl-10 pr-9'
                            )}
                          />
                          {doctorSearch && (
                            <button
                              type="button"
                              onClick={() => setDoctorSearch('')}
                              className={cn('p-1 text-neutral-400 hover:text-neutral-700 absolute top-1/2 -translate-y-1/2 cursor-pointer', isRTL ? 'left-2.5' : 'right-2.5')}
                              aria-label="Clear search"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {filteredDoctors.length > INITIAL_DOCTOR_LIMIT && (
                          <button
                            type="button"
                            onClick={() =>
                              setDoctorLimit((prev) => (prev < filteredDoctors.length ? filteredDoctors.length : INITIAL_DOCTOR_LIMIT))
                            }
                            className="px-4 py-2.5 rounded-xl border border-[#0B4F9E]/30 bg-white dark:bg-zinc-900 text-xs font-bold text-[#0B4F9E] dark:text-sky-300 hover:bg-[#0B4F9E] hover:text-white hover:border-[#0B4F9E] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 tabular-nums"
                          >
                            <span>
                              {doctorLimit < filteredDoctors.length
                                ? isUrdu
                                  ? `تمام ${filteredDoctors.length}`
                                  : `View All`
                                : isUrdu
                                  ? 'کم دکھائیں'
                                  : 'Show Fewer'}
                            </span>
                            <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sleek Specialty Filter Chips ("All" chip removed per client request — click active chip again to clear) */}
                    {controls.hideDepartmentStep && visibleDepartments.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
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
                            {controls.antiScamBannerEnabled ? (isUrdu ? ' · آن لائن بکنگ مفت' : ' · Free to book · Pay at counter') : ''}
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

                        {/* Chunked Responsive Grid: inline timetable ALWAYS expands directly underneath the selected doctor's row */}
                        <div className="space-y-4">
                          {(() => {
                            const rows: Array<typeof visibleDoctorCards> = []
                            for (let i = 0; i < visibleDoctorCards.length; i += gridCols) {
                              rows.push(visibleDoctorCards.slice(i, i + gridCols))
                            }
                            const isDocSelected = (d: (typeof visibleDoctorCards)[number]) =>
                              Boolean(
                                selectedDoctor &&
                                (d.id !== 0 ? selectedDoctor.id === d.id : selectedDoctor.slug === d.slug)
                              )

                            const handleToggleDoctor = (doc: (typeof visibleDoctorCards)[number]) => {
                              if (isDocSelected(doc)) {
                                setSelectedDoctor(null)
                                setSelectedSlot(null)
                                return
                              }
                              setSelectedDoctor(doc)
                              setSelectedSlot(null)
                              setTimetableViewMode('week')
                              setTimeout(() => {
                                inlinePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                              }, 80)
                            }

                            return rows.map((rowCards, rowIdx) => {
                              const activeDocInRow = rowCards.find(isDocSelected) || null
                              return (
                                <div key={`doc-row-${rowIdx}`} className="space-y-4">
                                  <div
                                    className={cn(
                                      'grid gap-4 items-stretch',
                                      gridCols === 1 ? 'grid-cols-1' : gridCols === 2 ? 'grid-cols-2' : 'grid-cols-4'
                                    )}
                                  >
                                    {rowCards.map((doc) => {
                                      const isSelected = isDocSelected(doc)
                                      return (
                                        <div
                                          key={doc.id || doc.slug || doc.name}
                                          onClick={() => handleToggleDoctor(doc)}
                                          className={cn(
                                            'group h-full rounded-2xl border bg-white dark:bg-zinc-900/60 overflow-hidden flex flex-col transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5',
                                            isSelected
                                              ? 'border-[#0B4F9E] ring-2 ring-[#0B4F9E]/20 shadow-sm'
                                              : 'border-neutral-200/90 dark:border-zinc-800 hover:border-[#0B4F9E]/50'
                                          )}
                                        >
                                          <div className="relative aspect-[8/7] w-full bg-[#F5F8FC] dark:bg-zinc-900 overflow-hidden border-b border-neutral-100 dark:border-zinc-800 shrink-0">
                                            <DoctorAvatar
                                              src={doc.image_url}
                                              name={doc.name}
                                              size="card"
                                              className="transition-transform duration-300 group-hover:scale-[1.02]"
                                            />
                                          </div>
                                          <div className="p-4 flex-1 flex flex-col items-center text-center">
                                            <h3 className="font-bold text-sm text-[#052E5C] dark:text-white leading-snug line-clamp-2 min-h-[2.5rem] flex items-center justify-center group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400">
                                              {doc.name}
                                            </h3>
                                            <p className="text-xs text-neutral-500 dark:text-zinc-400 line-clamp-1 min-h-[1rem] mt-1">
                                              {doc.department_name || 'OPD Consultant'}
                                            </p>
                                            <div className="text-[11px] font-medium tabular-nums min-h-[1.25rem] mt-1 mb-3 text-neutral-500 dark:text-zinc-400 flex items-center justify-center">
                                              {doc.liveSlots > 0 ? (
                                                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                                  {isUrdu ? `${doc.liveSlots} اوقات دستیاب` : `${doc.liveSlots} slots open`}
                                                </span>
                                              ) : (
                                                <span>{isUrdu ? 'اوقات دیکھیں' : 'Check timings'}</span>
                                              )}
                                            </div>
                                            <button
                                              type="button"
                                              aria-expanded={isSelected}
                                              onClick={(e) => {
                                                e.stopPropagation()
                                                handleToggleDoctor(doc)
                                              }}
                                              className={cn(
                                                'mt-auto w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer',
                                                isSelected
                                                  ? 'bg-[#0B4F9E] border-[#0B4F9E] text-white'
                                                  : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-700 text-[#052E5C] dark:text-zinc-100 group-hover:bg-[#0B4F9E] group-hover:border-[#0B4F9E] group-hover:text-white'
                                              )}
                                            >
                                              <span>
                                                {isSelected
                                                  ? (isUrdu ? 'اوقات بند کریں' : 'Hide Timings')
                                                  : (isUrdu ? 'ڈاکٹر منتخب کریں' : 'Select Doctor')}
                                              </span>
                                              {isSelected && <X className="w-3.5 h-3.5" />}
                                            </button>
                                          </div>
                                        </div>
                                      )
                                    })}
                                  </div>

                                  {/* Inline Expandable Timetable Panel Directly Underneath Selected Doctor */}
                                  {activeDocInRow && (
                                    <div
                                      ref={inlinePanelRef}
                                      className="rounded-2xl border border-[#0B4F9E]/35 border-t-[3px] border-t-[#0B4F9E] bg-white dark:bg-[#121215] shadow-md overflow-hidden scroll-mt-24"
                                    >
                                      {/* Panel Header */}
                                      <div className="px-4 sm:px-5 py-3.5 bg-[#F4F8FD] dark:bg-zinc-900/70 border-b border-neutral-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                          <DoctorAvatar src={activeDocInRow.image_url} name={activeDocInRow.name} size="sm" />
                                          <div className="min-w-0">
                                            <div className="font-bold text-sm sm:text-base text-[#052E5C] dark:text-white truncate">
                                              {activeDocInRow.name}
                                            </div>
                                            <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-zinc-400 truncate">
                                              {activeDocInRow.department_name || 'OPD Consultant'} · {feeLabel(activeDocInRow.fee_display)}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          {availableDates.length > 0 && (
                                            <div className="inline-flex rounded-lg border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5 text-[11px] font-semibold">
                                              <button
                                                type="button"
                                                onClick={() => setTimetableViewMode('week')}
                                                className={cn(
                                                  'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                                                  timetableViewMode === 'week'
                                                    ? 'bg-[#0B4F9E] text-white'
                                                    : 'text-neutral-600 dark:text-zinc-300 hover:text-[#0B4F9E]'
                                                )}
                                              >
                                                {isUrdu ? 'ہفتہ' : 'Week'}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setTimetableViewMode('month')}
                                                className={cn(
                                                  'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                                                  timetableViewMode === 'month'
                                                    ? 'bg-[#0B4F9E] text-white'
                                                    : 'text-neutral-600 dark:text-zinc-300 hover:text-[#0B4F9E]'
                                                )}
                                              >
                                                {isUrdu ? 'مہینہ' : 'Month'}
                                              </button>
                                            </div>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedDoctor(null)
                                              setSelectedSlot(null)
                                            }}
                                            aria-label="Close timetable"
                                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                          >
                                            <X className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </div>

                                      {availableDates.length === 0 ? (
                                        <div className="py-10 px-5 text-center space-y-3">
                                          <Clock className="h-6 w-6 mx-auto text-neutral-400" />
                                          <p className="text-sm font-semibold text-neutral-800 dark:text-zinc-200">
                                            {isUrdu
                                              ? 'اس ڈاکٹر کے لیے فی الحال کوئی وقت دستیاب نہیں ہے۔'
                                              : 'No open slots right now for this doctor.'}
                                          </p>
                                          <p className="text-xs text-neutral-500">
                                            {isUrdu
                                              ? 'واک اِن اوقات یا مزید معلومات کے لیے ہسپتال استقبالیہ سے رابطہ کریں۔'
                                              : 'Please call reception for walk-in OPD timings or choose another consultant.'}
                                          </p>
                                          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                            <a
                                              href="tel:051111122333"
                                              className="px-4 py-2 rounded-xl bg-[#052E5C] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#0B4F9E]"
                                            >
                                              <Phone className="h-3.5 w-3.5" />
                                              <span dir="ltr">051-111-122-333</span>
                                            </a>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setSelectedDoctor(null)
                                                setSelectedSlot(null)
                                              }}
                                              className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-semibold text-neutral-700 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800 cursor-pointer"
                                            >
                                              {isUrdu ? 'دوسرا ڈاکٹر دیکھیں' : 'Choose Another Doctor'}
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="p-4 sm:p-5 space-y-5">
                                          {/* Weekly 7-Day Strip (Default) OR Compact Monthly Calendar */}
                                          {timetableViewMode === 'week' ? (
                                            <div className="space-y-3">
                                              <div className="flex items-center justify-between gap-2">
                                                <button
                                                  type="button"
                                                  disabled={weekDates[0]! <= todayPktStr}
                                                  onClick={() => shiftWeek(-7)}
                                                  className={cn(
                                                    'px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors',
                                                    weekDates[0]! <= todayPktStr
                                                      ? 'border-neutral-100 dark:border-zinc-800 text-neutral-300 dark:text-zinc-700 cursor-not-allowed'
                                                      : 'border-neutral-200 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 hover:border-[#0B4F9E] hover:text-[#0B4F9E] cursor-pointer'
                                                  )}
                                                >
                                                  <ChevronLeft className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
                                                  <span>{isUrdu ? 'پچھلا ہفتہ' : 'Prev Week'}</span>
                                                </button>
                                                <span className="text-xs sm:text-sm font-bold text-[#052E5C] dark:text-white tabular-nums">
                                                  {weekRangeLabel}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() => shiftWeek(7)}
                                                  className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-zinc-700 text-xs font-semibold text-neutral-700 dark:text-zinc-200 hover:border-[#0B4F9E] hover:text-[#0B4F9E] inline-flex items-center gap-1 cursor-pointer transition-colors"
                                                >
                                                  <span>{isUrdu ? 'اگلا ہفتہ' : 'Next Week'}</span>
                                                  <ChevronRight className={cn('w-3.5 h-3.5', isRTL && 'rotate-180')} />
                                                </button>
                                              </div>

                                              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                                                {weekDates.map((dStr) => {
                                                  const openCount = slotCountByDate.get(dStr) || 0
                                                  const hasAnySlot = availableDateSet.has(dStr)
                                                  const isActive = selectedDateTab === dStr
                                                  const dayNum = Number(dStr.slice(8, 10))
                                                  return (
                                                    <button
                                                      key={dStr}
                                                      type="button"
                                                      disabled={!hasAnySlot}
                                                      onClick={() => {
                                                        setSelectedDateTab(dStr)
                                                        setCalendarMonth(dStr.slice(0, 7))
                                                        setSelectedSlot(null)
                                                      }}
                                                      className={cn(
                                                        'rounded-xl border px-2 py-2.5 text-center transition-all flex flex-col items-center justify-center gap-0.5 tabular-nums',
                                                        isActive
                                                          ? 'bg-[#0B4F9E] border-[#0B4F9E] text-white shadow-xs cursor-pointer'
                                                          : hasAnySlot
                                                            ? 'bg-[#F8FAFD] dark:bg-zinc-900 border-neutral-200 dark:border-zinc-700 text-[#052E5C] dark:text-zinc-100 hover:border-[#0B4F9E] hover:bg-[#0B4F9E]/5 cursor-pointer'
                                                            : 'bg-neutral-50/70 dark:bg-zinc-900/30 border-neutral-100 dark:border-zinc-800/70 text-neutral-300 dark:text-zinc-700 cursor-not-allowed'
                                                      )}
                                                    >
                                                      <span className={cn('text-[10px] font-semibold uppercase tracking-wide', isActive ? 'text-white/85' : hasAnySlot ? 'text-neutral-500 dark:text-zinc-400' : 'text-neutral-300 dark:text-zinc-700')}>
                                                        {fmtDayLabel(dStr)}
                                                      </span>
                                                      <span className="text-base font-bold leading-tight">{dayNum}</span>
                                                      <span className={cn('text-[10px] font-medium', isActive ? 'text-white/90' : openCount > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-neutral-300 dark:text-zinc-700')}>
                                                        {openCount > 0
                                                          ? (isUrdu ? `${openCount} دستیاب` : `${openCount} open`)
                                                          : '—'}
                                                      </span>
                                                    </button>
                                                  )
                                                })}
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="max-w-sm mx-auto space-y-3 pb-2">
                                              <div className="flex items-center justify-between">
                                                <button
                                                  type="button"
                                                  onClick={() => shiftCalendarMonth(-1)}
                                                  aria-label="Previous month"
                                                  className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-zinc-800 text-neutral-600 dark:text-zinc-300 cursor-pointer"
                                                >
                                                  <ChevronLeft className={cn('w-4 h-4', isRTL && 'rotate-180')} />
                                                </button>
                                                <span className="text-sm font-bold text-[#052E5C] dark:text-white">{calendarCells.label}</span>
                                                <button
                                                  type="button"
                                                  onClick={() => shiftCalendarMonth(1)}
                                                  aria-label="Next month"
                                                  className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-zinc-800 text-neutral-600 dark:text-zinc-300 cursor-pointer"
                                                >
                                                  <ChevronRight className={cn('w-4 h-4', isRTL && 'rotate-180')} />
                                                </button>
                                              </div>

                                              <div className="grid grid-cols-7 gap-1 text-center">
                                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
                                                  <div key={wd} className="text-[11px] font-semibold text-neutral-400 pb-1">
                                                    {wd}
                                                  </div>
                                                ))}
                                                {calendarCells.cells.map((cell, idx) => {
                                                  if (!cell) return <div key={`empty-${idx}`} />
                                                  const hasSlots = availableDateSet.has(cell.dateStr)
                                                  const isActive = selectedDateTab === cell.dateStr
                                                  return (
                                                    <button
                                                      key={cell.dateStr}
                                                      type="button"
                                                      disabled={!hasSlots}
                                                      onClick={() => {
                                                        setSelectedDateTab(cell.dateStr)
                                                        setWeekStartStr(cell.dateStr)
                                                        setSelectedSlot(null)
                                                      }}
                                                      className={cn(
                                                        'relative h-9 w-9 mx-auto rounded-full text-xs font-semibold tabular-nums flex items-center justify-center transition-all',
                                                        isActive
                                                          ? 'bg-[#0B4F9E] text-white font-bold shadow-xs cursor-pointer'
                                                          : hasSlots
                                                            ? 'text-neutral-900 dark:text-zinc-100 hover:bg-[#0B4F9E]/10 cursor-pointer'
                                                            : 'text-neutral-300 dark:text-zinc-700 cursor-not-allowed'
                                                      )}
                                                    >
                                                      {cell.day}
                                                      {hasSlots && !isActive && (
                                                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#0B4F9E]" />
                                                      )}
                                                    </button>
                                                  )
                                                })}
                                              </div>
                                            </div>
                                          )}

                                          {/* Time Slots for Selected Day */}
                                          <div className="pt-4 border-t border-neutral-100 dark:border-zinc-800 space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <span className="text-xs sm:text-sm font-bold text-[#052E5C] dark:text-white inline-flex items-center gap-1.5">
                                                <Clock className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                                <span>{isUrdu ? 'دستیاب اوقات منتخب کریں' : 'Choose an Available Time'}</span>
                                              </span>
                                              {selectedDateTab && (
                                                <span className="text-xs font-medium text-neutral-500 tabular-nums">
                                                  {fmtDayLabel(selectedDateTab)}, {fmtDateShort(selectedDateTab)}
                                                </span>
                                              )}
                                            </div>

                                            {[
                                              { id: 'morning', label: isUrdu ? 'صبح کی کلینک' : 'Morning', icon: Sun, items: activeDateShifts.morning },
                                              { id: 'afternoon', label: isUrdu ? 'دوپہر کی کلینک' : 'Afternoon', icon: CloudSun, items: activeDateShifts.afternoon },
                                              { id: 'evening', label: isUrdu ? 'شام کی کلینک' : 'Evening', icon: Moon, items: activeDateShifts.evening },
                                            ]
                                              .filter((sh) => sh.items.length > 0)
                                              .map((shift) => {
                                                const ShIcon = shift.icon
                                                return (
                                                  <div key={shift.id} className="space-y-2">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                                                      <ShIcon className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                                      <span>{shift.label}</span>
                                                    </div>
                                                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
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
                                                            onClick={() => handleSelectSlot(s, false)}
                                                            className={cn(
                                                              'min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold tabular-nums transition-all cursor-pointer',
                                                              disabled
                                                                ? 'border-neutral-200 dark:border-zinc-800 bg-neutral-100 dark:bg-zinc-900 text-neutral-400 cursor-not-allowed line-through'
                                                                : chosen
                                                                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs ring-2 ring-[#0B4F9E]/20'
                                                                  : 'bg-[#F8FAFD] dark:bg-zinc-900 border-neutral-200 dark:border-zinc-700 hover:border-[#0B4F9E] hover:bg-[#0B4F9E]/5 text-[#052E5C] dark:text-zinc-100'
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

                                            {!activeDateShifts.morning.length && !activeDateShifts.afternoon.length && !activeDateShifts.evening.length && (
                                              <p className="text-xs text-neutral-500 py-3">
                                                {isUrdu ? 'اس تاریخ پر کوئی وقت دستیاب نہیں — اوپر سے دوسری تاریخ منتخب کریں۔' : 'No open slots on this date — select another highlighted day above.'}
                                              </p>
                                            )}
                                          </div>

                                          {/* Inline Footer Action */}
                                          <div className="pt-3 border-t border-neutral-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                                            <div className="text-xs text-neutral-600 dark:text-zinc-300 tabular-nums">
                                              {selectedSlot ? (
                                                <span className="font-semibold text-[#052E5C] dark:text-white">
                                                  {isUrdu ? 'منتخب وقت:' : 'Selected:'}{' '}
                                                  <span className="text-[#0B4F9E] dark:text-sky-400">
                                                    {fmtDayLabel(selectedSlot.slot_date)}, {fmtDateShort(selectedSlot.slot_date)} · {fmtTime(selectedSlot.start_time)}
                                                  </span>
                                                </span>
                                              ) : (
                                                <span>
                                                  {isUrdu ? 'آگے بڑھنے کے لیے کوئی ایک وقت منتخب کریں۔' : 'Select an available time slot above to continue.'}
                                                </span>
                                              )}
                                            </div>

                                            <button
                                              type="button"
                                              disabled={!selectedSlot}
                                              onClick={() => {
                                                if (selectedSlot) setStage('details')
                                              }}
                                              className={cn(
                                                'px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white transition-all inline-flex items-center gap-2',
                                                selectedSlot
                                                  ? 'bg-[#052E5C] hover:bg-[#0B4F9E] cursor-pointer shadow-xs'
                                                  : 'bg-neutral-300 dark:bg-zinc-800 text-neutral-500 cursor-not-allowed'
                                              )}
                                            >
                                              <span>{isUrdu ? 'مریض کی معلومات درج کریں' : 'Continue to Patient Info'}</span>
                                              <ArrowRight className={cn('h-4 w-4', isRTL && 'rotate-180')} />
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })
                          })()}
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

                {/* ─── STEP: PATIENT INFORMATION (CALM, ESSENTIAL-ONLY REFERENCE LAYOUT) ─── */}
                {stage === 'details' && selectedSlot && (
                  <form onSubmit={handleSubmit} noValidate className="max-w-2xl mx-auto space-y-6 py-2">
                    {/* Clean Header */}
                    <div className="text-center space-y-2">
                      <div className="w-14 h-14 mx-auto rounded-full bg-[#0B4F9E]/10 text-[#0B4F9E] dark:bg-sky-950/60 dark:text-sky-300 flex items-center justify-center">
                        <User className="w-6 h-6" />
                      </div>
                      <h2 className={cn('text-2xl sm:text-3xl font-extrabold tracking-tight text-[#052E5C] dark:text-white', isUrdu && 'font-urdu')}>
                        {isUrdu ? 'مریض کی معلومات' : 'Patient Information'}
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-500 dark:text-zinc-400 max-w-md mx-auto">
                        {isUrdu
                          ? 'اپنی درخواست مکمل کرنے کے لیے ضروری تفصیلات درج کریں۔'
                          : 'Please fill in the following details to submit your booking request.'}
                      </p>
                      {holdCountdown > 0 && (
                        <span className="inline-block text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-0.5 rounded-full tabular-nums">
                          Slot held · {Math.floor(holdCountdown / 60)}:{String(holdCountdown % 60).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* Selected Appointment Summary Bar */}
                    <div className="py-3 px-4 rounded-2xl bg-[#F8FAFD] dark:bg-zinc-900 border border-neutral-200/90 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DoctorAvatar src={selectedDoctor?.image_url} name={selectedSlot.doctor_name} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-[#052E5C] dark:text-white truncate">{selectedSlot.doctor_name}</div>
                          <div className="text-neutral-500 truncate">{selectedSlot.department_name}</div>
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-[#0B4F9E] dark:text-sky-400 tabular-nums text-[11px] sm:text-xs">
                        {selectedSlot.slot_date} · {fmtTime(selectedSlot.start_time)} · {feeLabel(selectedSlot.fee_display)}
                      </div>
                    </div>

                    {submitError && (
                      <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#C8102E]" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* Clean Soft Card: Your Information */}
                    <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#121215] overflow-hidden shadow-xs">
                      <div className="px-5 py-3 bg-[#0B4F9E]/[0.05] dark:bg-zinc-900 border-b border-neutral-200/80 dark:border-zinc-800 flex items-center gap-2 text-sm font-bold text-[#052E5C] dark:text-white">
                        <User className="w-4 h-4 text-[#0B4F9E]" />
                        <span>{isUrdu ? 'آپ کی معلومات' : 'Your Information'}</span>
                      </div>

                      <div className="p-5 sm:p-6 space-y-5">
                        {/* Essential 2-Column Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Full Name * (with compact Title prefix) */}
                          <div className="space-y-1.5">
                            <label htmlFor="patient-name-input" className="block text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                              {isUrdu ? 'مکمل نام *' : 'Full Name *'}
                            </label>
                            <div className={cn(
                              'flex items-center rounded-xl border bg-white dark:bg-zinc-900 overflow-hidden focus-within:ring-2 focus-within:ring-[#0B4F9E]/25 focus-within:border-[#0B4F9E]',
                              fieldError('patientName') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}>
                              <select
                                aria-label="Title"
                                value={form.title}
                                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value as any }))}
                                className="px-2.5 py-2.5 bg-neutral-50 dark:bg-zinc-800 text-xs font-semibold text-neutral-700 dark:text-zinc-200 border-e border-neutral-200 dark:border-zinc-700 focus:outline-none"
                              >
                                {PATIENT_TITLES.map((t) => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                              <User className="w-4 h-4 text-neutral-400 ms-2.5 shrink-0" />
                              <input
                                id="patient-name-input"
                                type="text"
                                value={form.patientName}
                                onBlur={() => setTouched((t) => ({ ...t, patientName: true }))}
                                onChange={(e) => setForm((f) => ({ ...f, patientName: e.target.value }))}
                                placeholder={isUrdu ? 'اپنا مکمل نام لکھیں' : 'Enter your full name'}
                                className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                              />
                            </div>
                            {fieldError('patientName') && <p className="text-[11px] text-[#C8102E]">{fieldError('patientName')}</p>}
                          </div>

                          {/* Phone Number * */}
                          <div className="space-y-1.5">
                            <label htmlFor="patient-phone-input" className="block text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                              {isUrdu ? 'موبائل نمبر *' : 'Phone Number *'}
                            </label>
                            <div className={cn(
                              'flex items-center rounded-xl border bg-white dark:bg-zinc-900 overflow-hidden focus-within:ring-2 focus-within:ring-[#0B4F9E]/25 focus-within:border-[#0B4F9E]',
                              fieldError('phone') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}>
                              <Phone className="w-4 h-4 text-neutral-400 ms-3 shrink-0" />
                              <input
                                id="patient-phone-input"
                                type="tel"
                                inputMode="tel"
                                value={form.phone}
                                onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                                onChange={(e) => setForm((f) => ({ ...f, phone: formatPakMobileInput(e.target.value) }))}
                                placeholder="03XX-XXXXXXX"
                                className="w-full px-2.5 py-2.5 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                              />
                            </div>
                            {fieldError('phone') && <p className="text-[11px] text-[#C8102E]">{fieldError('phone')}</p>}
                          </div>

                          {/* CNIC / B-Form */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label htmlFor="patient-cnic-input" className="text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                                {validation.age.valid && validation.age.isMinor
                                  ? 'B-Form / Guardian CNIC'
                                  : isUrdu ? 'شناختی کارڈ نمبر' : 'CNIC Number'}
                                {controls.sectionToggles.requireCnicForAdults ? ' *' : ''}
                              </label>
                              {validation.age.valid && validation.age.isMinor && (
                                <label className="text-[11px] text-neutral-500 inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={form.isGuardianCnic}
                                    onChange={(e) => setForm((f) => ({ ...f, isGuardianCnic: e.target.checked }))}
                                  />
                                  Guardian
                                </label>
                              )}
                            </div>
                            <div className={cn(
                              'flex items-center rounded-xl border bg-white dark:bg-zinc-900 overflow-hidden focus-within:ring-2 focus-within:ring-[#0B4F9E]/25 focus-within:border-[#0B4F9E]',
                              fieldError('cnic') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}>
                              <CreditCard className="w-4 h-4 text-neutral-400 ms-3 shrink-0" />
                              <input
                                id="patient-cnic-input"
                                type="text"
                                inputMode="numeric"
                                value={form.cnic}
                                onBlur={() => setTouched((t) => ({ ...t, cnic: true }))}
                                onChange={(e) => setForm((f) => ({ ...f, cnic: formatCnicInput(e.target.value) }))}
                                placeholder="XXXXX-XXXXXXX-X"
                                className="w-full px-2.5 py-2.5 text-sm font-mono tabular-nums bg-transparent focus:outline-none"
                              />
                            </div>
                            {fieldError('cnic') && <p className="text-[11px] text-[#C8102E]">{fieldError('cnic')}</p>}
                            {!fieldError('cnic') && fieldWarn('cnic') && (
                              <p className="text-[11px] text-amber-700 dark:text-amber-400">{fieldWarn('cnic')}</p>
                            )}
                          </div>

                          {/* Father / Guardian Name */}
                          <div className="space-y-1.5">
                            <label htmlFor="guardian-name-input" className="block text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                              {isUrdu ? 'والد / شوہر / سرپرست' : 'Father / Guardian Name'}
                              {(validation.age.valid && validation.age.isMinor) || controls.sectionToggles.requireGuardianForAdults ? ' *' : ''}
                            </label>
                            <div className={cn(
                              'flex items-center rounded-xl border bg-white dark:bg-zinc-900 overflow-hidden focus-within:ring-2 focus-within:ring-[#0B4F9E]/25 focus-within:border-[#0B4F9E]',
                              fieldError('guardianName') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                            )}>
                              <select
                                aria-label="Relation"
                                value={form.guardianRelation}
                                onChange={(e) => setForm((f) => ({ ...f, guardianRelation: e.target.value as any }))}
                                className="px-2 py-2.5 bg-neutral-50 dark:bg-zinc-800 text-xs font-semibold text-neutral-700 dark:text-zinc-200 border-e border-neutral-200 dark:border-zinc-700 focus:outline-none"
                              >
                                {GUARDIAN_RELATIONS.map((r) => (
                                  <option key={r} value={r}>{r}</option>
                                ))}
                              </select>
                              <Users className="w-4 h-4 text-neutral-400 ms-2.5 shrink-0" />
                              <input
                                id="guardian-name-input"
                                type="text"
                                value={form.guardianName}
                                onBlur={() => setTouched((t) => ({ ...t, guardianName: true }))}
                                onChange={(e) => setForm((f) => ({ ...f, guardianName: e.target.value }))}
                                placeholder={isUrdu ? 'والد یا سرپرست کا نام' : 'Father or guardian name'}
                                className="w-full px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
                              />
                            </div>
                            {fieldError('guardianName') && <p className="text-[11px] text-[#C8102E]">{fieldError('guardianName')}</p>}
                          </div>

                          {/* Age / DOB * */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label htmlFor="patient-age-input" className="text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                                {isUrdu ? 'عمر / تاریخ پیدائش *' : 'Age / Date of Birth *'}
                              </label>
                              <button
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, ageMode: f.ageMode === 'age' ? 'dob' : 'age' }))}
                                className="text-[11px] font-semibold text-[#0B4F9E] hover:underline cursor-pointer"
                              >
                                {form.ageMode === 'age' ? (isUrdu ? 'تاریخ پیدائش' : 'Use DOB') : (isUrdu ? 'عمر لکھیں' : 'Use Age')}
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
                                  'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25 focus:border-[#0B4F9E]',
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
                                  placeholder="Yrs"
                                  value={form.ageYears}
                                  onBlur={() => setTouched((t) => ({ ...t, age: true }))}
                                  onChange={(e) => setForm((f) => ({ ...f, ageYears: e.target.value }))}
                                  className={cn(
                                    'px-2.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25 focus:border-[#0B4F9E]',
                                    fieldError('age') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                                  )}
                                />
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  max={11}
                                  placeholder="Mo"
                                  value={form.ageMonths}
                                  onChange={(e) => setForm((f) => ({ ...f, ageMonths: e.target.value }))}
                                  className="px-2.5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25 focus:border-[#0B4F9E]"
                                />
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  max={31}
                                  placeholder="Day"
                                  value={form.ageDays}
                                  onChange={(e) => setForm((f) => ({ ...f, ageDays: e.target.value }))}
                                  className="px-2.5 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25 focus:border-[#0B4F9E]"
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

                          {/* Gender * */}
                          <div className="space-y-1.5">
                            <label htmlFor="patient-gender-input" className="block text-xs font-bold text-[#052E5C] dark:text-zinc-200">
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
                                    'py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer',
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

                          {/* Address — openly visible only if admin marked it required */}
                          {controls.sectionToggles.showAddressField && controls.sectionToggles.requireAddress && (
                            <div className="sm:col-span-2 space-y-1.5">
                              <label htmlFor="patient-address-input" className="block text-xs font-bold text-[#052E5C] dark:text-zinc-200">
                                {isUrdu ? 'رہائشی پتہ *' : 'Address *'}
                              </label>
                              <input
                                id="patient-address-input"
                                type="text"
                                value={form.address}
                                onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                                placeholder={isUrdu ? 'محلہ / شہر' : 'House / Street / Area, City'}
                                className={cn(
                                  'w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/25',
                                  fieldError('address') ? 'border-[#C8102E]' : 'border-neutral-300 dark:border-zinc-700'
                                )}
                              />
                              {fieldError('address') && <p className="text-[11px] text-[#C8102E]">{fieldError('address')}</p>}
                            </div>
                          )}
                        </div>

                        {/* Collapsible Optional Details (keeps main form serene & minimal) */}
                        <div className="pt-2 border-t border-neutral-100 dark:border-zinc-800">
                          <button
                            type="button"
                            onClick={() => setShowOptionalExtra((v) => !v)}
                            className="text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            {showOptionalExtra
                              ? (isUrdu ? '− اختیاری تفصیلات چھپائیں' : '− Hide optional details')
                              : (isUrdu ? '+ اختیاری تفصیلات (ایم آر نمبر، پتہ، معاونت، ای میل)' : '+ Optional details (MR #, patient type, address, assistance, email)')}
                          </button>

                          {showOptionalExtra && (
                            <div className="space-y-4 pt-4">
                              {controls.sectionToggles.showMrnLookup && (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-neutral-700 dark:text-zinc-300">
                                    {isUrdu ? 'کیا آپ کے پاس پہلے سے ایم آر نمبر ہے؟' : 'Have an existing MR #?'}
                                  </span>
                                  <div className="flex gap-1.5">
                                    {[false, true].map((val) => (
                                      <button
                                        key={String(val)}
                                        type="button"
                                        onClick={() => setForm((f) => ({ ...f, hasMrNumber: val, mrNumber: val ? f.mrNumber : '' }))}
                                        className={cn(
                                          'px-3 py-1 rounded-full font-semibold border cursor-pointer',
                                          form.hasMrNumber === val
                                            ? 'bg-[#052E5C] text-white border-[#052E5C]'
                                            : 'border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-300'
                                        )}
                                      >
                                        {val ? (isUrdu ? 'جی ہاں' : 'Yes') : (isUrdu ? 'نہیں' : 'No')}
                                      </button>
                                    ))}
                                  </div>
                                  {form.hasMrNumber && (
                                    <input
                                      id="patient-mrn-input"
                                      type="text"
                                      value={form.mrNumber}
                                      onBlur={() => setTouched((t) => ({ ...t, mrNumber: true }))}
                                      onChange={(e) => setForm((f) => ({ ...f, mrNumber: e.target.value.toUpperCase() }))}
                                      placeholder="e.g. AKRH-000000-26"
                                      className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm font-mono uppercase bg-white dark:bg-zinc-900"
                                    />
                                  )}
                                </div>
                              )}

                              {controls.sectionToggles.showPatientType && (
                                <div className="space-y-1.5">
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
                                          'px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer',
                                          form.patientType === pt.id
                                            ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                            : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300'
                                        )}
                                      >
                                        {isUrdu ? pt.labelUr : pt.labelEn}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {controls.sectionToggles.showAddressField && !controls.sectionToggles.requireAddress && (
                                <div className="space-y-1">
                                  <label htmlFor="patient-address-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                                    {isUrdu ? 'رہائشی پتہ' : 'Address'}
                                  </label>
                                  <input
                                    id="patient-address-input"
                                    type="text"
                                    value={form.address}
                                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                                    placeholder={isUrdu ? 'محلہ / شہر' : 'House / Street / Area, City'}
                                    className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900"
                                  />
                                </div>
                              )}

                              {(controls.sectionToggles.showEmailField || controls.sectionToggles.showRequestorField) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                        className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                      />
                                    </div>
                                  )}
                                  {controls.sectionToggles.showRequestorField && (
                                    <div className="space-y-1">
                                      <label htmlFor="patient-requestor-input" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300">Booked By</label>
                                      <input
                                        id="patient-requestor-input"
                                        type="text"
                                        value={form.requestorName}
                                        onChange={(e) => setForm((f) => ({ ...f, requestorName: e.target.value }))}
                                        placeholder="Attendant / relative name"
                                        className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-neutral-700 dark:text-zinc-300">
                                  {isUrdu ? 'خصوصی معاونت' : 'Special Assistance'}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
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
                                          'px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer',
                                          active
                                            ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                            : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300'
                                        )}
                                      >
                                        {isUrdu ? opt.ur : opt.en}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Our Understanding Box (matches reference layout) */}
                    <div className={cn('rounded-2xl p-4 border', fieldError('consentGiven') ? 'border-[#C8102E] bg-rose-50/40' : 'border-[#0B4F9E]/15 bg-[#0B4F9E]/[0.04] dark:bg-sky-950/25 dark:border-sky-900/50')}>
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          id="patient-consent-input"
                          type="checkbox"
                          checked={form.consentGiven}
                          onChange={(e) => {
                            setForm((f) => ({ ...f, consentGiven: e.target.checked }))
                            setTouched((t) => ({ ...t, consentGiven: true }))
                          }}
                          className="mt-1 w-4 h-4 accent-[#0B4F9E] shrink-0"
                        />
                        <div className="space-y-0.5 text-xs">
                          <div className="font-bold text-[#052E5C] dark:text-sky-300 inline-flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5 text-[#0B4F9E] dark:text-sky-400" />
                            <span>{isUrdu ? 'ہمارا عہد اور رازداری' : 'Our Understanding'}</span>
                          </div>
                          <p className={cn('text-neutral-600 dark:text-zinc-300 leading-relaxed', isUrdu && 'font-urdu')}>
                            {isUrdu
                              ? 'میں تصدیق کرتا ہوں کہ درج شدہ معلومات درست ہیں۔ یہ معلومات صرف اپوائنٹمنٹ اور طبی سہولت کے لیے استعمال ہوں گی اور منظوری کے بعد ٹوکن جاری ہوگا۔'
                              : 'By submitting this request, you confirm these details are accurate and understand your information will be used solely for appointment coordination and healthcare purposes. Reception will issue your token upon acceptance.'}
                          </p>
                        </div>
                      </label>
                      {fieldError('consentGiven') && <p className="text-[11px] text-[#C8102E] mt-1.5 ps-7">{fieldError('consentGiven')}</p>}
                    </div>

                    {/* Wide Primary Submit CTA + Quiet Back Link */}
                    <div className="space-y-3">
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
                          'w-full py-3.5 px-6 rounded-full text-sm font-bold text-white transition-all inline-flex items-center justify-center gap-2 shadow-xs',
                          validation.valid && !submitting
                            ? 'bg-[#052E5C] hover:bg-[#0B4F9E] cursor-pointer'
                            : 'bg-neutral-300 dark:bg-zinc-800 text-neutral-500 cursor-not-allowed'
                        )}
                      >
                        {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        <span>
                          {submitting
                            ? (isUrdu ? 'محفوظ ہو رہا ہے...' : 'Submitting Request...')
                            : (isUrdu ? 'اپوائنٹمنٹ درخواست جمع کروائیں' : 'Submit Booking Request')}
                        </span>
                      </button>

                      {!validation.valid && (
                        <p className="text-[11px] text-neutral-500 text-center">
                          {isUrdu ? 'آگے بڑھنے کے لیے تمام لازمی (*) خانے درست مکمل کریں۔' : 'Complete all required (*) fields to enable submission.'}
                        </p>
                      )}

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => setStage('doctor')}
                          className="text-xs font-semibold text-neutral-500 hover:text-[#0B4F9E] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronLeft className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
                          <span>{isUrdu ? 'واپس ڈاکٹر اور اوقات پر جائیں' : 'Back to Doctor & Times'}</span>
                        </button>
                      </div>
                    </div>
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
