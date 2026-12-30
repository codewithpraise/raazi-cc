'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import {
  Calendar,
  CalendarDays,
  Clock,
  User,
  Phone,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Stethoscope,
  Printer,
  QrCode,
  Share2,
  Lock,
  ShieldCheck,
  Building,
  UserCheck,
  UserX,
  MessageSquare,
  LogOut,
  FileText,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Download,
  Volume2,
  Activity,
  BarChart3,
  Radio,
  Camera,
  Upload,
  Scan,
  History,
  Sparkles,
  Check,
  CheckCheck,
  BadgeCheck,
  MapPin,
  FlipHorizontal,
  RefreshCcw,
  Sliders,
  Building2,
  Tv,
  Monitor,
  ClipboardList,
  Keyboard,
  Flag,
  PauseCircle,
  PlayCircle,
  SkipForward,
  Accessibility,
  X,
} from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { AppointmentAnalyticsView } from '@/components/appointments/AppointmentAnalyticsView'
import { ConsultantBookingControls } from '@/components/appointments/ConsultantBookingControls'
import { StaffWalkInBookingClient } from '@/components/appointments/StaffWalkInBookingClient'
import { AppointmentSettingsPanel } from '@/components/admin/AppointmentSettingsPanel'
import { AppointmentBackupBar } from '@/components/admin/AppointmentBackupBar'
import { BuildingTokenSettingsPanel } from '@/components/appointments/BuildingTokenSettingsPanel'
import { ClinicDelayModal } from '@/components/appointments/ClinicDelayModal'
import { ShiftHandoverModal } from '@/components/appointments/ShiftHandoverModal'
import { DEFAULT_BUILDINGS, type BuildingTokenConfig, type ClinicDelayNotice } from '@/lib/appointments/buildings-types'
import { ACCESSIBILITY_OPTIONS, PRIORITY_REASON_OPTIONS } from '@/lib/appointments/patient-helpers'
import { formatRelativeMinutes } from '@/lib/appointments/acceptance-notifications'
import {
  exportAppointmentsManifestPdf,
  exportHospitalReceiptSlipsPdf,
  exportAppointmentsCsv,
} from '@/lib/appointments/appointment-pdf'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'

interface RosterAppointment {
  id: string
  public_reference: string
  queue_seq?: number
  receipt_number?: string | null
  mr_number?: string | null
  visit_number?: string | null
  cnic?: string | null
  patient_title?: string | null
  guardian_relation?: string | null
  age_display?: string | null
  gender?: string | null
  patient_type?: string | null
  address?: string | null
  fee_display?: string | null
  created_by_user?: string | null
  appointment_date: string
  start_time: string
  end_time: string
  booking_mode: string
  status: string
  patient_name: string
  patient_phone_e164: string
  is_minor: boolean
  accessibility_needs?: string[]
  priority_flag?: boolean
  priority_reason?: string | null
  guardian_name: string | null
  booking_source: string
  doctor_id?: number | null
  doctor_name_snapshot: string
  department_id?: number | null
  department_name_snapshot: string
  token_number?: string
  facility_name_snapshot?: string
  room_number?: string
  building_code?: string | null
  building_name?: string | null
  token_prefix?: string | null
  version?: number
  called_at?: string | null
  called_by_counter?: string | null
  session_id?: number
  delay_minutes?: number
  session_status?: string
  disruption_reason?: string | null
  operational_notes: string | null
  cancellation_reason: string | null
  created_at: string
  updated_at?: string
}

interface StaffSession {
  id: string
  name: string
  role: string
}

function StaffAppointmentsPortalContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const locale = (params?.locale as string) || 'en'
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [currentUser, setCurrentUser] = useState<StaffSession | null>(null)
  const [loginStaffId, setLoginStaffId] = useState('reception')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [loginLoading, setLoginLoading] = useState(false)

  // Operational State (Default: Daily Operational Roster for today in Pakistan Standard Time)
  const [viewMode, setViewMode] = useState<'daily_roster' | 'pending_queue' | 'walkin_desk' | 'history' | 'analytics' | 'consultant_controls' | 'building_tokens' | 'settings_safety'>('daily_roster')

  // Multi-PC Terminal Identity, Building Filter & Real-Time Delta Sync State
  const [terminalId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'pc-server'
    const existing = localStorage.getItem('raazi_desk_terminal_id')
    if (existing) return existing
    const next = `pc-${Math.random().toString(36).slice(2, 8)}`
    localStorage.setItem('raazi_desk_terminal_id', next)
    return next
  })
  const [counterLabel, setCounterLabel] = useState<string>(() => {
    if (typeof window === 'undefined') return 'Reception Desk'
    return localStorage.getItem('raazi_desk_counter_label') || 'Reception Desk 1'
  })
  const [buildingFilter, setBuildingFilter] = useState<string>(() => {
    if (typeof window === 'undefined') return 'ALL'
    return localStorage.getItem('raazi_desk_building_pin') || 'ALL'
  })
  const [storeVersion, setStoreVersion] = useState<number>(-1)
  const [terminalsOnline, setTerminalsOnline] = useState<Array<{ terminalId: string; counterLabel: string; buildingCode: string; staffName: string }>>([])
  const [buildingCounts, setBuildingCounts] = useState<Record<string, number>>({})
  const [liveBuildings, setLiveBuildings] = useState<BuildingTokenConfig[]>(DEFAULT_BUILDINGS)
  const [clinicDelays, setClinicDelays] = useState<ClinicDelayNotice[]>([])
  const [showDelayModal, setShowDelayModal] = useState(false)
  const [showHandoverModal, setShowHandoverModal] = useState(false)
  const [showShortcutsModal, setShowShortcutsModal] = useState(false)
  const [openHeaderMenu, setOpenHeaderMenu] = useState<'alerts' | 'export' | null>(null)
  const headerMenuRef = useRef<HTMLDivElement | null>(null)
  const [priorityPickerReason, setPriorityPickerReason] = useState('')
  const broadcastRef = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    if (!openHeaderMenu) return
    const onDocClick = (e: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target as Node)) {
        setOpenHeaderMenu(null)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [openHeaderMenu])

  useEffect(() => {
    safeApiFetch('/api/appointments/controls')
      .then((res) => {
        const tc = res.data?.controls?.tokenConfig
        if (tc?.buildings && Array.isArray(tc.buildings) && tc.buildings.length > 0) setLiveBuildings(tc.buildings)
        if (tc?.clinicDelays && Array.isArray(tc.clinicDelays)) setClinicDelays(tc.clinicDelays)
      })
      .catch(() => {})
  }, [])

  // High-speed keyboard shortcuts for reception desks (ignored when typing inside inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target as HTMLElement | null)?.isContentEditable
      if (e.key === 'Escape') {
        setOpenHeaderMenu(null)
        setShowDelayModal(false)
        setShowHandoverModal(false)
        setShowShortcutsModal(false)
        return
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === '?') { e.preventDefault(); setShowShortcutsModal((v) => !v) }
      else if (k === 'w') { e.preventDefault(); setViewMode('walkin_desk') }
      else if (k === 'b') { e.preventDefault(); setViewMode('building_tokens') }
      else if (k === 's') { e.preventDefault(); setShowHandoverModal(true) }
      else if (k === 'l') { e.preventDefault(); setShowDelayModal(true) }
      else if (k === 'n') {
        const nextWait = roster.find((r) => ['checked_in', 'confirmed'].includes(r.status))
        if (nextWait) { e.preventDefault(); handleCallPatient(nextWait) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    localStorage.setItem('raazi_desk_counter_label', counterLabel)
  }, [counterLabel])

  useEffect(() => {
    if (typeof window === 'undefined') return
    localStorage.setItem('raazi_desk_building_pin', buildingFilter)
  }, [buildingFilter])

  // Support deep-linking straight to ?tab=walkin / ?tab=buildings / ?tab=settings / ?tab=doctors inside the Appointment Admin Dashboard
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab === 'walkin' || tab === 'walkin_desk') setViewMode('walkin_desk')
    else if (tab === 'buildings' || tab === 'tokens' || tab === 'building_tokens') setViewMode('building_tokens')
    else if (tab === 'settings' || tab === 'settings_safety') setViewMode('settings_safety')
    else if (tab === 'doctors' || tab === 'consultant_controls') setViewMode('consultant_controls')
    else if (tab === 'pending' || tab === 'pending_queue') setViewMode('pending_queue')
    else if (tab === 'analytics') setViewMode('analytics')
  }, [searchParams])
  const [date, setDate] = useState<string>(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())
    } catch {
      return new Date().toISOString().split('T')[0]!
    }
  })
  const [dayStats, setDayStats] = useState<{
    total: number
    checkedIn: number
    confirmed: number
    pending: number
    expired?: number
    needsReschedule: number
    declined: number
    noShow: number
    completed: number
  } | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [roster, setRoster] = useState<RosterAppointment[]>([])
  const [upcomingPending, setUpcomingPending] = useState<RosterAppointment[]>([])
  const [allCatalogDoctors, setAllCatalogDoctors] = useState<{ id: number; name: string }[]>([])
  const [allCatalogDepartments, setAllCatalogDepartments] = useState<string[]>([])
  const [pendingTotal, setPendingTotal] = useState<number>(0)
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false)
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date())
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [doctorFilter, setDoctorFilter] = useState<string>('all')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [highlightedRef, setHighlightedRef] = useState<string | null>(null)
  const [confirmationToast, setConfirmationToast] = useState<{ message: string; ref: string; waUrl?: string } | null>(null)
  const [actionErrorToast, setActionErrorToast] = useState<string | null>(null)
  const [batchConfirming, setBatchConfirming] = useState<boolean>(false)

  // Digital OPD Token Slip Modal State
  const [tokenModalAppt, setTokenModalAppt] = useState<RosterAppointment | null>(null)
  const [tokenModalQrUrl, setTokenModalQrUrl] = useState<string>('')

  // 5-Stage Reception Booking Wizard State
  const [showBookModal, setShowBookModal] = useState<boolean>(false)
  const [bookStep, setBookStep] = useState<1 | 2 | 3 | 4 | 5>(1)
  const [bookSelectedDept, setBookSelectedDept] = useState<string>('')
  const [bookDeptSearch, setBookDeptSearch] = useState<string>('')
  const [bookDoctorId, setBookDoctorId] = useState<number | null>(null)
  const [bookSelectedDate, setBookSelectedDate] = useState<string>('')
  const [bookSlotId, setBookSlotId] = useState<number | null>(null)
  const [bookSource, setBookSource] = useState<'reception_phone' | 'reception_walkin'>('reception_walkin')
  const [bookName, setBookName] = useState<string>('')
  const [bookPhone, setBookPhone] = useState<string>('')
  const [bookEmail, setBookEmail] = useState<string>('')
  const [bookIsMinor, setBookIsMinor] = useState<boolean>(false)
  const [bookGuardian, setBookGuardian] = useState<string>('')
  const [bookIsUrgent, setBookIsUrgent] = useState<boolean>(false)
  const [bookNotes, setBookNotes] = useState<string>('')
  const [bookLoading, setBookLoading] = useState<boolean>(false)
  const [bookError, setBookError] = useState<string | null>(null)
  const [bookSuccessResult, setBookSuccessResult] = useState<any | null>(null)
  const [bookSuccessQrUrl, setBookSuccessQrUrl] = useState<string>('')
  const [availableSlots, setAvailableSlots] = useState<any[]>([])
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false)
  const [currentlyCallingToken, setCurrentlyCallingToken] = useState<string | null>(null)

  // QR Scanner & Patient Insights Modal State
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false)
  const [scannerTab, setScannerTab] = useState<'camera' | 'manual' | 'upload'>('manual')
  const [scannerInputRef, setScannerInputRef] = useState<string>('')
  const [scannerLoading, setScannerLoading] = useState<boolean>(false)
  const [scannerError, setScannerError] = useState<string | null>(null)
  const [cameraPermission, setCameraPermission] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle')
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment')
  const [cameraRetryKey, setCameraRetryKey] = useState<number>(0)
  const [insightsModalAppt, setInsightsModalAppt] = useState<RosterAppointment | null>(null)
  const [insightsLoading, setInsightsLoading] = useState<boolean>(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Decline Appointment Modal State
  const [declineTarget, setDeclineTarget] = useState<RosterAppointment | null>(null)
  const [declinePreset, setDeclinePreset] = useState<string>('Doctor called for emergency duty / surgery')
  const [customDeclineReason, setCustomDeclineReason] = useState<string>('')
  const [declineAdviceNote, setDeclineAdviceNote] = useState<string>('')
  const [declineSubmitting, setDeclineSubmitting] = useState<boolean>(false)

  // Cancel Appointment Modal State
  const [cancelTarget, setCancelTarget] = useState<RosterAppointment | null>(null)
  const [cancelPreset, setCancelPreset] = useState<string>('Patient requested cancellation')
  const [customCancelReason, setCustomCancelReason] = useState<string>('')
  const [cancelSubmitting, setCancelSubmitting] = useState<boolean>(false)

  // Two-Way Staff Operational Advisory Modal State
  const [advisoryTarget, setAdvisoryTarget] = useState<RosterAppointment | null>(null)
  const [advisoryType, setAdvisoryType] = useState<'doctor_delay' | 'room_call' | 'vitals_check' | 'custom'>('doctor_delay')
  const [advisoryDelayMinutes, setAdvisoryDelayMinutes] = useState<number>(15)
  const [advisoryRoomNumber, setAdvisoryRoomNumber] = useState<string>('Room 101')
  const [advisoryMessage, setAdvisoryMessage] = useState<string>('')
  const [advisorySending, setAdvisorySending] = useState<boolean>(false)
  const [advisoryToast, setAdvisoryToast] = useState<string | null>(null)

  // Clinic Schedule Drift & Doctor Emergency Departure State
  const [showDriftModal, setShowDriftModal] = useState<boolean>(false)
  const [driftSessionId, setDriftSessionId] = useState<number | null>(null)
  const [driftActionType, setDriftActionType] = useState<'delay' | 'overrun' | 'emergency_departure' | 'resume'>('delay')
  const [driftDelayMinutes, setDriftDelayMinutes] = useState<number>(15)
  const [driftDelayReason, setDriftDelayReason] = useState<string>('')
  const [driftEmergencyReason, setDriftEmergencyReason] = useState<string>('Called to Emergency OT Surgery')
  const [driftCustomEmergency, setDriftCustomEmergency] = useState<string>('')
  const [driftSubmitting, setDriftSubmitting] = useState<boolean>(false)
  const [driftSuccessMsg, setDriftSuccessMsg] = useState<string | null>(null)
  const [driftError, setDriftError] = useState<string | null>(null)

  // Global Escape key listener for all modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (tokenModalAppt) setTokenModalAppt(null)
        if (showBookModal) setShowBookModal(false)
        if (declineTarget) setDeclineTarget(null)
        if (cancelTarget) setCancelTarget(null)
        if (advisoryTarget) setAdvisoryTarget(null)
        if (showDriftModal) setShowDriftModal(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [tokenModalAppt, showBookModal, declineTarget, cancelTarget, advisoryTarget, showDriftModal])

  // Dispatch Operational Advisory to Patient Mobile Device
  async function handleSendAdvisory(e: React.FormEvent) {
    e.preventDefault()
    if (!advisoryTarget) return
    setAdvisorySending(true)
    try {
      const res = await fetch('/api/appointments/staff/advisory', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          appointment_id: advisoryTarget.id,
          advisory_type: advisoryType,
          message: advisoryMessage.trim(),
          delay_minutes: advisoryType === 'doctor_delay' ? advisoryDelayMinutes : undefined,
          room_number: advisoryType === 'room_call' ? advisoryRoomNumber : undefined,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setAdvisoryToast(`Advisory dispatched to ${advisoryTarget.patient_name}'s digital token pass.`)
        setAdvisoryTarget(null)
        fetchRoster()
        setTimeout(() => setAdvisoryToast(null), 4000)
      } else {
        setActionErrorToast(data.error || 'Failed to dispatch advisory')
      }
    } catch (err: any) {
      setActionErrorToast(err?.message || 'Failed to dispatch advisory')
    } finally {
      setAdvisorySending(false)
    }
  }

  // Verify Session on Mount
  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch('/api/appointments/staff/me', {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        })
        const data = await res.json()
        if (data.authenticated && data.staff) {
          setIsAuthenticated(true)
          setCurrentUser(data.staff)
        } else {
          setIsAuthenticated(false)
        }
      } catch {
        setIsAuthenticated(false)
      }
    }
    checkSession()
  }, [])

  // Handle Staff Inline Login
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!loginStaffId || !loginPassword) {
      setLoginError('Staff ID and Authorization Password are required.')
      return
    }

    setLoginLoading(true)
    setLoginError(null)

    try {
      const trimmedId = loginStaffId.trim()
      const normalizedEmail = trimmedId.includes('@') ? trimmedId : `${trimmedId}@alkhidmatraazi.com`
      const result = await safeApiFetch('/api/appointments/staff/login', {
        method: 'POST',
        body: JSON.stringify({
          staffId: trimmedId,
          email: normalizedEmail,
          username: trimmedId,
          password: loginPassword.trim(),
        }),
      })

      const data = result.data

      if (!result.ok || !data?.success) {
        setLoginError(data?.error || result.error || 'Invalid credentials. Access denied.')
        return
      }

      setIsAuthenticated(true)
      setCurrentUser(data.staff)
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('raazi_staff_auth_key')
        sessionStorage.setItem('raazi_staff_id', data.staff.id)
        if (data.token) {
          sessionStorage.setItem('raazi_staff_bearer', data.token)
        }
      }
      fetchRoster()
    } catch (err: any) {
      setLoginError(err?.message || 'Authentication failed. Please verify credentials.')
    } finally {
      setLoginLoading(false)
    }
  }

  // Handle Logout
  async function handleLogout() {
    try {
      await fetch('/api/appointments/staff/me', { method: 'DELETE', credentials: 'include' })
    } catch {}
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('raazi_staff_auth_key')
      sessionStorage.removeItem('raazi_staff_bearer')
      sessionStorage.removeItem('raazi_staff_id')
    }
    setIsAuthenticated(false)
    setCurrentUser(null)
    setRoster([])
  }

  // Quick Demo Staff ID Fill (without hardcoding secrets)
  function handleFillDemo() {
    setLoginStaffId('reception')
    setLoginError(null)
  }

  // Fetch Daily Roster or Pending Queue (supports lightweight delta sync via sinceVersion + building filter)
  const fetchRoster = useCallback(async (opts?: { silent?: boolean; force?: boolean }) => {
    if (!opts?.silent) setLoading(true)
    try {
      const isPending = viewMode === 'pending_queue'
      let url = isPending
        ? `/api/appointments/staff/roster?pendingOnly=true${date && date !== 'all' ? `&date=${date}` : ''}`
        : `/api/appointments/staff/roster?date=${date}`

      if (buildingFilter && buildingFilter !== 'ALL') {
        url += `&building=${encodeURIComponent(buildingFilter)}`
      }
      if (searchQuery.trim()) {
        url += `&search=${encodeURIComponent(searchQuery.trim())}`
      } else if (opts?.silent && !opts?.force && storeVersion >= 0) {
        url += `&sinceVersion=${storeVersion}`
      }

      const res = await fetch(url, {
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })

      if (res.status === 401) {
        setIsAuthenticated(false)
        setRoster([])
        return
      }

      const data = await res.json()
      if (data.success && data.unchanged) {
        if (Array.isArray(data.terminalsOnline)) setTerminalsOnline(data.terminalsOnline)
        setIsAuthenticated(true)
        return
      }
      if (data.success && Array.isArray(data.roster)) {
        setRoster(data.roster)
        if (typeof data.storeVersion === 'number') setStoreVersion(data.storeVersion)
        if (data.buildingCounts && typeof data.buildingCounts === 'object') setBuildingCounts(data.buildingCounts)
        if (Array.isArray(data.terminalsOnline)) setTerminalsOnline(data.terminalsOnline)
        if (data.dayStats) {
          setDayStats(data.dayStats)
        }
        if (Array.isArray(data.upcomingPending)) {
          setUpcomingPending(data.upcomingPending)
        }
        if (typeof data.pendingTotal === 'number') {
          setPendingTotal(data.pendingTotal)
        }
        setLastRefreshedAt(new Date())
        setIsAuthenticated(true)
      }
    } catch (err) {
      console.error('Failed to load roster:', err)
    } finally {
      if (!opts?.silent) setLoading(false)
    }
  }, [date, viewMode, searchQuery, buildingFilter, storeVersion])

  // Fetch full clinical catalog for permanent filter options
  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await fetch('/api/appointments/doctors')
        const data = await res.json()
        if (data.success) {
          if (Array.isArray(data.doctors)) {
            setAllCatalogDoctors(data.doctors.map((d: any) => ({ id: d.id, name: d.name })))
          }
          if (Array.isArray(data.departments)) {
            setAllCatalogDepartments(data.departments.map((dep: any) => dep.name_en))
          }
        }
      } catch {}
    }
    loadCatalog()
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      fetchRoster()
    }
  }, [isAuthenticated, fetchRoster])

  // Event-Driven Real-time Webhook & SSE Push Stream (Zero idle database polling cost)
  useEffect(() => {
    if (!isAuthenticated) return

    let eventSource: EventSource | null = null
    let reconnectTimeout: NodeJS.Timeout | null = null

    function connectSSE() {
      try {
        const url = `/api/appointments/events/stream`
        eventSource = new EventSource(url)

        eventSource.addEventListener('ready', () => {
          setRealtimeConnected(true)
        })

        eventSource.addEventListener('appointment', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data)
            // Immediately refresh roster on new appointment submission, status mutation, or reschedule
            fetchRoster()
            if (data.type === 'APPOINTMENT_CREATED') {
              setConfirmationToast({
                message: `New appointment received: ${data.patientName || data.publicReference || 'Online Booking'}`,
                ref: data.publicReference || '',
              })
            }
          } catch {}
        })

        eventSource.onerror = () => {
          setRealtimeConnected(false)
          eventSource?.close()
          // Reconnect with backoff
          reconnectTimeout = setTimeout(connectSSE, 5000)
        }
      } catch {
        setRealtimeConnected(false)
      }
    }

    connectSSE()

    // Multi-PC Delta Sync Polling (4s while visible) + Instant Same-PC BroadcastChannel Sync
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        broadcastRef.current = new BroadcastChannel('raazi_appt_sync_v1')
        broadcastRef.current.onmessage = () => {
          fetchRoster({ silent: true, force: true })
        }
      } catch {}
    }

    const deltaTimer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        fetchRoster({ silent: true })
      }
    }, 4500)

    const sendHeartbeat = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      fetch('/api/appointments/staff/terminal-heartbeat', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          terminalId,
          counterLabel,
          buildingCode: buildingFilter,
          activeTab: viewMode,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.success && Array.isArray(d.terminals)) setTerminalsOnline(d.terminals)
        })
        .catch(() => {})
    }
    sendHeartbeat()
    const hbTimer = setInterval(sendHeartbeat, 25000)

    // Tab Focus & Visibility Auto-Sync: Ensure state is immediately fresh when switching back to browser tab
    const handleSync = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') {
        fetchRoster({ silent: true })
        sendHeartbeat()
      }
    }
    window.addEventListener('focus', handleSync)
    document.addEventListener('visibilitychange', handleSync)

    return () => {
      clearInterval(deltaTimer)
      clearInterval(hbTimer)
      broadcastRef.current?.close()
      broadcastRef.current = null
      window.removeEventListener('focus', handleSync)
      document.removeEventListener('visibilitychange', handleSync)
      if (reconnectTimeout) clearTimeout(reconnectTimeout)
      if (eventSource) eventSource.close()
    }
  }, [isAuthenticated, fetchRoster, terminalId, counterLabel, buildingFilter, viewMode])

  // Unique doctors for filtering (merging roster, incoming queue, and catalog)
  const availableDoctors = useMemo(() => {
    const map = new Map<string, { id?: number; name: string }>()
    roster.forEach((a) => {
      if (a.doctor_name_snapshot) {
        map.set(a.doctor_name_snapshot, {
          id: a.doctor_id || undefined,
          name: a.doctor_name_snapshot,
        })
      }
    })
    upcomingPending.forEach((a) => {
      if (a.doctor_name_snapshot && !map.has(a.doctor_name_snapshot)) {
        map.set(a.doctor_name_snapshot, {
          id: a.doctor_id || undefined,
          name: a.doctor_name_snapshot,
        })
      }
    })
    allCatalogDoctors.forEach((d) => {
      if (d.name && !map.has(d.name)) {
        map.set(d.name, { id: d.id, name: d.name })
      }
    })
    return Array.from(map.values())
  }, [roster, upcomingPending, allCatalogDoctors])

  // Unique departments for filter
  const availableDepartments = useMemo(() => {
    const set = new Set<string>()
    roster.forEach((a) => {
      if (a.department_name_snapshot) set.add(a.department_name_snapshot)
    })
    upcomingPending.forEach((a) => {
      if (a.department_name_snapshot) set.add(a.department_name_snapshot)
    })
    allCatalogDepartments.forEach((dep) => {
      if (dep) set.add(dep)
    })
    return Array.from(set).sort()
  }, [roster, upcomingPending, allCatalogDepartments])

  // Unique clinic sessions running today
  const activeSessions = useMemo(() => {
    const map = new Map<number, { id: number; doctorName: string; departmentName: string; roomNumber: string; delayMinutes: number; status: string }>()
    roster.forEach((a) => {
      if (a.session_id && !map.has(a.session_id)) {
        map.set(a.session_id, {
          id: a.session_id,
          doctorName: a.doctor_name_snapshot,
          departmentName: a.department_name_snapshot,
          roomNumber: a.room_number || 'Room 101',
          delayMinutes: a.delay_minutes || 0,
          status: a.session_status || 'scheduled',
        })
      }
    })
    return Array.from(map.values())
  }, [roster])

  // Execute Schedule Delay / Overrun / Emergency Departure
  async function handleDriftSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!driftSessionId) {
      setDriftError('Please select a clinic session.')
      return
    }
    setDriftSubmitting(true)
    setDriftError(null)
    setDriftSuccessMsg(null)

    try {
      let action = 'report_doctor_delay'
      let payload: any = { session_id: driftSessionId }

      if (driftActionType === 'delay') {
        action = 'report_doctor_delay'
        payload.action = action
        payload.delay_minutes = driftDelayMinutes
        payload.reason = driftDelayReason.trim() || `Doctor running ${driftDelayMinutes} min(s) late`
      } else if (driftActionType === 'overrun') {
        action = 'record_consultation_overrun'
        payload.action = action
        payload.overrun_minutes = driftDelayMinutes
        payload.reason = driftDelayReason.trim() || `Consultation overrun (+${driftDelayMinutes}m)`
      } else if (driftActionType === 'emergency_departure') {
        action = 'doctor_emergency_departure'
        payload.action = action
        payload.reason = driftEmergencyReason === 'Other' ? driftCustomEmergency.trim() || 'Emergency departure' : driftEmergencyReason
      } else if (driftActionType === 'resume') {
        action = 'resume_normal_schedule'
        payload.action = action
      }

      const res = await fetch('/api/appointments/staff/action', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update schedule status')
      }

      setDriftSuccessMsg(data.message)
      await fetchRoster()
      setTimeout(() => {
        setDriftSuccessMsg(null)
        setShowDriftModal(false)
      }, 2000)
    } catch (err: any) {
      setDriftError(err.message)
    } finally {
      setDriftSubmitting(false)
    }
  }

  // End-of-Day Roster Reconciliation CSV Export
  function handleExportCsv() {
    if (roster.length === 0) {
      setActionErrorToast('No appointments found to export for the selected date.')
      return
    }
    const headers = [
      'Token Number',
      'Public Reference',
      'Appointment Date',
      'Start Time',
      'Patient Name',
      'Phone Number',
      'Doctor Name',
      'Department',
      'Room Number',
      'Status',
      'Booking Source',
      'Priority / Notes'
    ]
    const rows = filteredRoster.map((appt, idx) => {
      const token = getOpdTokenDisplay(appt, idx)
      return [
        `"${token}"`,
        `"${appt.public_reference}"`,
        `"${appt.appointment_date}"`,
        `"${formatTime(appt.start_time)}"`,
        `"${appt.patient_name.replace(/"/g, '""')}"`,
        `"${appt.patient_phone_e164}"`,
        `"${appt.doctor_name_snapshot.replace(/"/g, '""')}"`,
        `"${appt.department_name_snapshot.replace(/"/g, '""')}"`,
        `"${(appt.room_number || '').replace(/"/g, '""')}"`,
        `"${appt.status}"`,
        `"${appt.booking_source}"`,
        `"${(appt.operational_notes || '').replace(/"/g, '""')}"`
      ]
    })
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `raazi-opd-operational-roster-${date}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Live Timing Status Tracker
  function getLiveTimingBadge(startTimeIso: string) {
    try {
      const apptTime = new Date(startTimeIso).getTime()
      const now = Date.now()
      const diffMinutes = Math.round((apptTime - now) / 60000)
      if (diffMinutes > 60) return { label: `In ${Math.round(diffMinutes / 60)}h`, color: 'text-neutral-400' }
      if (diffMinutes > 0) return { label: `In ${diffMinutes}m`, color: 'text-sky-600 dark:text-sky-400 font-semibold' }
      if (diffMinutes >= -45) return { label: 'Active Now', color: 'text-emerald-600 dark:text-emerald-400 font-bold' }
      return { label: 'Elapsed', color: 'text-neutral-400' }
    } catch {
      return null
    }
  }

  // Open 5-Stage Reception Booking Modal
  async function handleOpenBookModal() {
    setShowBookModal(true)
    setBookStep(1)
    setBookError(null)
    setSlotsLoading(true)
    setBookSelectedDept('')
    setBookDeptSearch('')
    setBookDoctorId(null)
    setBookSelectedDate(date === 'all' || date === 'all_upcoming' ? new Date().toISOString().split('T')[0]! : date)
    setBookSlotId(null)
    setBookSuccessResult(null)

    try {
      const today = new Date().toISOString().split('T')[0]!
      const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!
      const res = await fetch(
        `/api/appointments/availability?includePending=true&fromDate=${today}&toDate=${futureDate}`,
        {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        }
      )
      const data = await res.json()
      if (data.success && Array.isArray(data.slots)) {
        setAvailableSlots(data.slots)
      }
    } catch (err) {
      console.error('Failed to load slots for reception booking:', err)
    } finally {
      setSlotsLoading(false)
    }
  }

  // Stage 1: Unique Departments with Available Slot Counts
  const wizardDepartments = useMemo(() => {
    const map = new Map<string, number>()
    availableSlots.forEach((s) => {
      const dept = s.department_name || 'General OPD'
      map.set(dept, (map.get(dept) || 0) + (s.available_capacity || 1))
    })
    return Array.from(map.entries())
      .map(([dept, count]) => ({
        name: dept,
        availableSlotsCount: count,
      }))
      .filter((d) =>
        bookDeptSearch.trim() === ''
          ? true
          : d.name.toLowerCase().includes(bookDeptSearch.trim().toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [availableSlots, bookDeptSearch])

  // Stage 2: Doctors in Selected Department
  const wizardDoctors = useMemo(() => {
    if (!bookSelectedDept) return []
    const map = new Map<
      number,
      { id: number; name: string; department: string; roomNumber: string; count: number }
    >()
    availableSlots
      .filter((s) => (s.department_name || 'General OPD') === bookSelectedDept)
      .forEach((s) => {
        const docId = s.doctor_id
        const existing = map.get(docId)
        if (existing) {
          existing.count += s.available_capacity || 1
        } else {
          map.set(docId, {
            id: docId,
            name: s.doctor_name || 'Consultant Doctor',
            department: s.department_name || bookSelectedDept,
            roomNumber: s.room_number || 'Room 101',
            count: s.available_capacity || 1,
          })
        }
      })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [availableSlots, bookSelectedDept])

  // Stage 3: Dates for Selected Doctor
  const wizardDates = useMemo(() => {
    if (!bookDoctorId) return []
    const set = new Set<string>()
    availableSlots
      .filter((s) => s.doctor_id === bookDoctorId)
      .forEach((s) => {
        if (s.slot_date) set.add(s.slot_date)
      })
    return Array.from(set).sort()
  }, [availableSlots, bookDoctorId])

  // Stage 3: Time Slots for Selected Doctor and Date
  const wizardSlots = useMemo(() => {
    if (!bookDoctorId || !bookSelectedDate) return []
    return availableSlots
      .filter((s) => s.doctor_id === bookDoctorId && s.slot_date === bookSelectedDate)
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  }, [availableSlots, bookDoctorId, bookSelectedDate])

  // Auto-generate QR code for tokenModalAppt
  useEffect(() => {
    if (tokenModalAppt?.public_reference) {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
      QRCode.toDataURL(
        `${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(tokenModalAppt.public_reference)}`,
        {
          width: 140,
          margin: 1,
          color: { dark: '#000000', light: '#FFFFFF' },
        }
      )
        .then(setTokenModalQrUrl)
        .catch(() => {})
    } else {
      setTokenModalQrUrl('')
    }
  }, [tokenModalAppt])

  // Auto-generate QR code for successful wizard booking
  useEffect(() => {
    if (bookSuccessResult?.public_reference) {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
      QRCode.toDataURL(
        `${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(bookSuccessResult.public_reference)}`,
        {
          width: 160,
          margin: 1,
          color: { dark: '#000000', light: '#FFFFFF' },
        }
      )
        .then(setBookSuccessQrUrl)
        .catch(() => {})
    } else {
      setBookSuccessQrUrl('')
    }
  }, [bookSuccessResult])

  // Instant Appointment Insights Lookup by Scanned / Typed Reference
  const handleLookupAndOpenInsights = useCallback(
    async (rawRef: string) => {
      if (!rawRef || !rawRef.trim()) return
      const cleanRef = rawRef
        .trim()
        .toUpperCase()
        .replace(/.*SCANREF=/i, '')
        .replace(/[^A-Za-z0-9-]/g, '')
      setScannerLoading(true)
      setScannerError(null)

      try {
        // 1. Look in loaded local roster or upcoming pending
        const local =
          roster.find((a) => a.public_reference === cleanRef) ||
          upcomingPending.find((a) => a.public_reference === cleanRef)
        if (local) {
          setInsightsModalAppt(local)
          setShowScannerModal(false)
          return
        }

        // 2. Fetch live data from backend
        const res = await fetch(`/api/appointments/live-channel?ref=${cleanRef}`, {
          credentials: 'include',
          headers: getStaffAuthBearerHeaders(),
        })
        const data = await res.json()
        if (data.success && data.reference) {
          setInsightsModalAppt({
            id: data.id || `lookup-${data.reference}`,
            public_reference: data.reference,
            token_number: data.tokenNumber,
            appointment_date: data.appointmentDate,
            start_time: data.startTime,
            end_time: data.endTime,
            booking_mode: 'scheduled',
            status: data.status,
            patient_name: data.patientName || 'Verified Patient',
            patient_phone_e164: data.patientPhone || '0300-***-****',
            is_minor: false,
            guardian_name: null,
            booking_source: 'online_guest',
            doctor_name_snapshot: data.doctorName,
            department_name_snapshot: data.departmentName,
            facility_name_snapshot: 'Raazi Hospital Rawalpindi',
            room_number: data.roomNumber,
            operational_notes: data.operationalNotes,
            disruption_reason: data.disruptionReason,
            cancellation_reason: data.cancellationReason,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          setShowScannerModal(false)
        } else {
          throw new Error(data.error || `No active appointment found for reference ${cleanRef}`)
        }
      } catch (err: any) {
        setScannerError(err?.message || 'Failed to locate appointment')
      } finally {
        setScannerLoading(false)
      }
    },
    [roster, upcomingPending]
  )

  // Handle URL ScanRef Auto-Lookup on Mount
  useEffect(() => {
    const scanRef = searchParams.get('scanRef')
    if (scanRef && isAuthenticated) {
      handleLookupAndOpenInsights(scanRef)
    }
  }, [searchParams, isAuthenticated, handleLookupAndOpenInsights])

  // Camera Barcode & QR Scanner Effect (Universal with jsqr and native BarcodeDetector)
  useEffect(() => {
    let stream: MediaStream | null = null
    let animationFrame: number
    let isCancelled = false

    async function startCamera() {
      if (!showScannerModal || scannerTab !== 'camera') {
        return
      }

      if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        setScannerError('Camera permissions require an HTTPS secure connection. Please access the portal via https:// or use the Code / Barcode Gun tab.')
        setCameraPermission('denied')
        return
      }

      if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setScannerError('Camera access is not supported on this browser. Please use a modern browser (Chrome, Safari, Edge) or use the Barcode Gun tab.')
        setCameraPermission('denied')
        return
      }

      setCameraPermission('requesting')
      setScannerError(null)

      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: cameraFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          })
        } catch (constraintErr) {
          // Fallback to any available video stream (e.g. laptop with single webcam)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          })
        }

        if (isCancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        setCameraPermission('granted')

        const attachStreamToVideo = () => {
          if (videoRef.current && stream) {
            const video = videoRef.current
            if (video.srcObject !== stream) {
              video.srcObject = stream
              video.muted = true
              video.setAttribute('playsinline', 'true')
              video.setAttribute('webkit-playsinline', 'true')
              video.setAttribute('autoplay', 'true')
              video.setAttribute('muted', 'true')
              video.onloadedmetadata = () => {
                video.play().catch(() => {})
              }
              video.play().catch(() => {})
            }
          }
        }

        attachStreamToVideo()

        let barcodeDetector: any = null
        if ('BarcodeDetector' in window) {
          try {
            barcodeDetector = new (window as any).BarcodeDetector({
              formats: ['qr_code'],
            })
          } catch {}
        }

        const hiddenCanvas = canvasRef.current || document.createElement('canvas')
        const ctx = hiddenCanvas.getContext('2d', { willReadFrequently: true })

        let lastScanTime = 0
        const scanLoop = async (now: number) => {
          if (isCancelled) return

          if (videoRef.current && stream && videoRef.current.srcObject !== stream) {
            attachStreamToVideo()
          }

          // Scan every ~120ms (8 frames/sec) for optimal battery and performance
          if (now - lastScanTime > 120 && videoRef.current && videoRef.current.readyState >= 2) {
            lastScanTime = now
            const video = videoRef.current

            // 1. Try native BarcodeDetector if available
            if (barcodeDetector) {
              try {
                const barcodes = await barcodeDetector.detect(video)
                if (barcodes.length > 0 && barcodes[0].rawValue) {
                  handleLookupAndOpenInsights(barcodes[0].rawValue)
                  return
                }
              } catch {}
            }

            // 2. Cross-browser canvas + jsQR (works everywhere on mobile and desktop)
            if (ctx && video.videoWidth > 0 && video.videoHeight > 0) {
              try {
                hiddenCanvas.width = video.videoWidth
                hiddenCanvas.height = video.videoHeight
                ctx.drawImage(video, 0, 0, hiddenCanvas.width, hiddenCanvas.height)
                const imageData = ctx.getImageData(0, 0, hiddenCanvas.width, hiddenCanvas.height)
                const qrResult = jsQR(imageData.data, imageData.width, imageData.height, {
                  inversionAttempts: 'attemptBoth',
                })
                if (qrResult && qrResult.data) {
                  handleLookupAndOpenInsights(qrResult.data)
                  return
                }
              } catch {}
            }
          }

          animationFrame = requestAnimationFrame(scanLoop)
        }

        animationFrame = requestAnimationFrame(scanLoop)
      } catch (err: any) {
        if (isCancelled) return
        setCameraPermission('denied')
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setScannerError('Camera permission was denied. Please allow camera permissions in your browser address bar and tap "Retry Camera".')
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setScannerError('No camera found on this device. Please connect a camera or use the USB barcode gun tab.')
        } else {
          setScannerError(err.message || 'Unable to start camera video stream.')
        }
      }
    }

    startCamera()

    return () => {
      isCancelled = true
      if (animationFrame) cancelAnimationFrame(animationFrame)
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [showScannerModal, scannerTab, cameraFacing, cameraRetryKey, handleLookupAndOpenInsights])

  // Submit 5-Stage Reception Booking
  async function handleStaffBook(e: React.FormEvent) {
    e.preventDefault()
    if (!bookSlotId || !bookName || !bookPhone) {
      setBookError('Please fill in all required fields (Slot, Patient Name, Phone Number).')
      return
    }

    setBookLoading(true)
    setBookError(null)

    try {
      const combinedNotes = [
        bookIsUrgent ? '[URGENT CLINICAL PRIORITY] Expedited emergency walk-in.' : '',
        bookNotes.trim(),
      ]
        .filter(Boolean)
        .join(' ')

      const res = await fetch('/api/appointments/staff/book', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          slot_id: bookSlotId,
          patient_name: bookName.trim(),
          patient_phone: bookPhone.trim(),
          patient_email: bookEmail.trim() || undefined,
          is_minor: bookIsMinor,
          guardian_name: bookIsMinor ? bookGuardian.trim() : undefined,
          booking_source: bookSource,
          operational_notes: combinedNotes || undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to book reception appointment')
      }

      // Advance directly to Stage 5: Token Issued & Print
      setBookSuccessResult(data.appointment)
      setBookStep(5)

      await fetchRoster()
    } catch (err: any) {
      setBookError(err.message)
    } finally {
      setBookLoading(false)
    }
  }

  // Execute Staff Action (Check-in, Confirm, Complete, Hold, Resume, Recall, Skip, Priority, Transfer, No-show, Cancel)
  async function handleStaffAction(
    appointmentId: string,
    action: string,
    targetAppt?: RosterAppointment,
    extraBody?: Record<string, any>
  ) {
    setActionLoading(`${appointmentId}:${action}`)
    try {
      const existingAp = targetAppt || upcomingPending.find((a) => a.id === appointmentId) || roster.find((a) => a.id === appointmentId)
      const res = await fetch('/api/appointments/staff/action', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action,
          appointment_id: appointmentId,
          counter_label: counterLabel,
          expected_version: existingAp?.version,
          ...(extraBody || {}),
        }),
      })

      const data = await res.json()
      if (res.status === 409 && data?.code === 'VERSION_CONFLICT') {
        await fetchRoster({ silent: false, force: true })
        throw new Error(data.error || 'Updated by another desk PC. Queue refreshed.')
      }
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Failed to perform action '${action}'`)
      }
      if (typeof data.storeVersion === 'number') setStoreVersion(data.storeVersion)
      broadcastRef.current?.postMessage({ type: 'mutation', at: Date.now() })

      const target =
        targetAppt ||
        upcomingPending.find((a) => a.id === appointmentId) ||
        roster.find((a) => a.id === appointmentId)

      const newStatus =
        action === 'confirm'
          ? 'confirmed'
          : action === 'complete'
          ? 'completed'
          : action === 'check_in' || action === 'resume'
          ? 'checked_in'
          : action === 'hold'
          ? 'on_hold'
          : action === 'no_show'
          ? 'no_show'
          : action === 'cancel'
          ? 'cancelled_by_staff'
          : (existingAp?.status || 'confirmed')

      // Optimistic state updates
      if (action === 'confirm' || action === 'complete') {
        setUpcomingPending((prev) => prev.filter((a) => a.id !== appointmentId))
        setPendingTotal((prev) => Math.max(0, prev - 1))
      }

      // Merge server-returned appointment (captures newly issued token_number / receipt_number / visit_number / accepted_at!)
      const serverAppt = data.appointment && typeof data.appointment === 'object' ? data.appointment : null
      const issuedTok: string | null =
        (typeof data.issuedTokenNumber === 'string' && data.issuedTokenNumber.trim()) ||
        (serverAppt && typeof serverAppt.token_number === 'string' && serverAppt.token_number.trim()) ||
        null

      setRoster((prev) => {
        const exists = prev.some((a) => a.id === appointmentId)
        if (exists) {
          return prev.map((a) =>
            a.id === appointmentId ? { ...a, ...(serverAppt || {}), status: newStatus } : a
          )
        }
        if (target) {
          return [{ ...target, ...(serverAppt || {}), status: newStatus }, ...prev]
        }
        return prev
      })

      // When accepting a pending request, immediately show the newly issued Token # + 1-click WhatsApp share
      if (action === 'confirm' && target) {
        if (date !== target.appointment_date && date !== 'all') {
          setDate(target.appointment_date)
        }
        if (statusFilter === 'pending_confirmation') {
          setStatusFilter('all')
        }
        if (viewMode === 'pending_queue') {
          setViewMode('daily_roster')
        }
        setHighlightedRef(target.public_reference)
        setTimeout(() => setHighlightedRef(null), 8000)

        const updatedTarget = { ...target, ...(serverAppt || {}), status: 'confirmed' }
        setConfirmationToast({
          message: issuedTok
            ? `Accepted! Token #${issuedTok} issued for ${target.patient_name} (${target.public_reference}).`
            : `Appointment ${target.public_reference} (${target.patient_name}) accepted & confirmed!`,
          ref: target.public_reference,
          waUrl: getWhatsAppUrl(updatedTarget),
        })
        setTimeout(() => setConfirmationToast(null), 10000)
      }

      await fetchRoster()

      // If action was check_in, automatically popup the Digital OPD Token
      if (action === 'check_in') {
        const checkedAppt = roster.find((a) => a.id === appointmentId) || target
        if (checkedAppt) {
          setTokenModalAppt({
            ...checkedAppt,
            status: 'checked_in',
          })
        }
      }
    } catch (err: any) {
      setActionErrorToast(err?.message || 'Action could not be completed')
    } finally {
      setActionLoading(null)
    }
  }

  // Batch Confirm All Pending Online Requests
  async function handleBatchConfirmAll() {
    if (upcomingPending.length === 0) return
    setBatchConfirming(true)
    let successCount = 0
    let failureCount = 0

    for (const appt of upcomingPending) {
      try {
        const res = await fetch('/api/appointments/staff/action', {
          method: 'POST',
          credentials: 'include',
          headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            action: 'confirm',
            appointment_id: appt.id,
          }),
        })
        const data = await res.json()
        if (res.ok && data.success) {
          successCount++
        } else {
          failureCount++
        }
      } catch {
        failureCount++
      }
    }

    setBatchConfirming(false)
    await fetchRoster()
    if (successCount > 0) {
      setConfirmationToast({
        message: `Successfully verified and confirmed ${successCount} appointment(s).${failureCount > 0 ? ` (${failureCount} failed)` : ''}`,
        ref: '',
      })
      setTimeout(() => setConfirmationToast(null), 6000)
    } else {
      setActionErrorToast('Failed to batch confirm requests.')
    }
  }

  // Submit Staff Decline with Clinical Reason & Patient Advice
  async function handleSubmitDecline(e: React.FormEvent) {
    e.preventDefault()
    if (!declineTarget) return

    const effectiveReason =
      declinePreset === 'Other / Custom reason'
        ? customDeclineReason.trim() || 'Custom clinical reason specified by staff'
        : declinePreset

    setDeclineSubmitting(true)
    try {
      const res = await fetch('/api/appointments/staff/action', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'decline',
          appointment_id: declineTarget.id,
          reason: effectiveReason,
          notes: declineAdviceNote.trim() || undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to decline appointment')
      }

      // Optimistically mark as rejected in roster
      setRoster((prev) =>
        prev.map((a) =>
          a.id === declineTarget.id
            ? { ...a, status: 'rejected', cancellation_reason: effectiveReason }
            : a
        )
      )

      setDeclineTarget(null)
      setCustomDeclineReason('')
      setDeclineAdviceNote('')
      await fetchRoster()
    } catch (err: any) {
      setActionErrorToast(err?.message || 'Failed to decline appointment')
    } finally {
      setDeclineSubmitting(false)
    }
  }

  // Submit Staff Cancellation with Reason & Release Slot Capacity
  async function handleSubmitCancel(e: React.FormEvent) {
    e.preventDefault()
    if (!cancelTarget) return

    const effectiveReason =
      cancelPreset === 'Other / Custom reason'
        ? customCancelReason.trim() || 'Cancelled by reception staff'
        : cancelPreset

    setCancelSubmitting(true)
    try {
      const res = await fetch('/api/appointments/staff/action', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'cancel',
          appointment_id: cancelTarget.id,
          reason: effectiveReason,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to cancel appointment')
      }

      setRoster((prev) =>
        prev.map((a) =>
          a.id === cancelTarget.id
            ? { ...a, status: 'cancelled_by_staff', cancellation_reason: effectiveReason }
            : a
        )
      )

      setConfirmationToast({
        message: `Appointment ${cancelTarget.public_reference} cancelled successfully. Consultation slot released back to available.`,
        ref: cancelTarget.public_reference,
      })
      setTimeout(() => setConfirmationToast(null), 6000)

      setCancelTarget(null)
      setCustomCancelReason('')
      await fetchRoster()
    } catch (err: any) {
      setActionErrorToast(err?.message || 'Failed to cancel appointment')
    } finally {
      setCancelSubmitting(false)
    }
  }

  function formatTime(isoStr: string) {
    try {
      const d = new Date(isoStr)
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Karachi',
      })
    } catch {
      return isoStr
    }
  }

  function getLocalPakistanDate(): string {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date())
    } catch {
      return new Date().toISOString().split('T')[0]!
    }
  }

  // Date Navigation Helpers (Strict YYYY-MM-DD local arithmetic without UTC shift)
  function handleDateShift(days: number) {
    const baseDate = date === 'all' || date === 'all_upcoming'
      ? getLocalPakistanDate()
      : date
    const parts = baseDate.split('-').map(Number)
    const d = new Date(parts[0] || 2026, (parts[1] || 1) - 1, (parts[2] || 1) + days)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const nextDate = `${y}-${m}-${day}`
    setDate(nextDate)
    setViewMode('daily_roster')
    setStatusFilter('all')
  }

  function handleSetToday() {
    setDate(getLocalPakistanDate())
    setViewMode('daily_roster')
    setStatusFilter('all')
  }

  // Display real server-issued Token # ONLY once accepted (never fabricate tokens for pending/expired requests)
  function getOpdTokenDisplay(appt: RosterAppointment, _index?: number) {
    if (['pending_confirmation', 'expired', 'rejected', 'cancelled_by_patient', 'cancelled_by_staff', 'rescheduled'].includes(appt.status)) {
      return appt.status === 'expired' ? 'Expired' : appt.status === 'rejected' ? 'Declined' : 'Pending'
    }
    if (appt.token_number && String(appt.token_number).trim() !== '') return String(appt.token_number).trim()
    return 'Issued'
  }

  // Format clean friendly date avoiding raw UTC strings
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

  // Filtered Roster (Clean separation: Active Roster vs Completed History)
  const filteredRoster = useMemo(() => {
    return roster.filter((appt) => {
      // In active daily roster, hide completed consultations
      if (viewMode === 'daily_roster' && appt.status === 'completed') {
        return false
      }
      // In history view mode, only show completed consultations
      if (viewMode === 'history' && appt.status !== 'completed') {
        return false
      }

      const matchesStatus = statusFilter === 'all' || appt.status === statusFilter
      const matchesDoctor = doctorFilter === 'all' || appt.doctor_name_snapshot === doctorFilter
      const matchesDept = departmentFilter === 'all' || appt.department_name_snapshot === departmentFilter
      const qLow = searchQuery.toLowerCase()
      const matchesQuery =
        searchQuery.trim() === '' ||
        appt.public_reference.toLowerCase().includes(qLow) ||
        appt.patient_name.toLowerCase().includes(qLow) ||
        appt.patient_phone_e164.includes(searchQuery) ||
        appt.doctor_name_snapshot.toLowerCase().includes(qLow) ||
        (appt.token_number && appt.token_number.toLowerCase().includes(qLow)) ||
        (appt.receipt_number && appt.receipt_number.toLowerCase().includes(qLow)) ||
        (appt.mr_number && appt.mr_number.toLowerCase().includes(qLow)) ||
        (appt.cnic && appt.cnic.toLowerCase().includes(qLow))

      return matchesStatus && matchesDoctor && matchesDept && matchesQuery
    }).sort((a, b) => {
      // Unified fair ordering: Walk-in, Phone, and Online interleaved by slot time, then registration time, then queue_seq
      const cmpTime = (a.start_time || '').localeCompare(b.start_time || '')
      if (cmpTime !== 0) return cmpTime
      const cmpCreated = (a.created_at || '').localeCompare(b.created_at || '')
      if (cmpCreated !== 0) return cmpCreated
      return (a.queue_seq || 0) - (b.queue_seq || 0)
    })
  }, [roster, viewMode, statusFilter, doctorFilter, departmentFilter, searchQuery])

  // Summary Metrics (Reflects true full day totals even when filtering pending requests)
  const totalCount = dayStats ? dayStats.total : roster.length
  const checkedInCount = dayStats ? dayStats.checkedIn : roster.filter((a) => a.status === 'checked_in').length
  const confirmedCount = dayStats ? dayStats.confirmed : roster.filter((a) => a.status === 'confirmed').length
  const completedCount = dayStats ? dayStats.completed : roster.filter((a) => a.status === 'completed').length
  const pendingCount = dayStats ? dayStats.pending : roster.filter((a) => a.status === 'pending_confirmation').length
  const reschedulingCount = dayStats ? dayStats.needsReschedule : roster.filter((a) => a.status === 'needs_rescheduling').length
  const rejectedCount = dayStats ? dayStats.declined : roster.filter((a) => a.status === 'rejected').length
  const noShowCount = dayStats ? dayStats.noShow : roster.filter((a) => a.status === 'no_show').length
  const expiredCount = dayStats && typeof dayStats.expired === 'number' ? dayStats.expired : roster.filter((a) => a.status === 'expired').length

  // Print Daily Operational Sheet
  function handlePrintRoster() {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  // Helper: WhatsApp Link Generator
  function getWhatsAppUrl(appt: RosterAppointment) {
    const cleanPhone = String(appt.patient_phone_e164 || '').replace(/[^0-9]/g, '')
    const timeFormatted = formatTime(appt.start_time)
    const hasIssuedTok = Boolean(appt.token_number) && !['pending_confirmation', 'expired', 'rejected', 'cancelled_by_patient', 'cancelled_by_staff'].includes(appt.status)
    const text = encodeURIComponent(
      `السلام علیکم / Greetings,\nAlkhidmat Raazi Hospital Rawalpindi OPD Desk:\n\nDear ${appt.patient_name}, regarding your appointment with ${appt.doctor_name_snapshot} (${appt.department_name_snapshot}) on ${appt.appointment_date} at ${timeFormatted}.\n\n${hasIssuedTok ? `Official Token #: *${appt.token_number}*\n` : 'Status: Pending Review (No token issued yet)\n'}Reference: ${appt.public_reference}\nRoom: ${appt.room_number || 'OPD Consultation Room'}\nStatus: ${appt.status.replace(/_/g, ' ').toUpperCase()}\n\n${hasIssuedTok ? 'Please report to the reception desk 15 minutes prior.' : 'Please wait for acceptance confirmation before visiting.'} Helpline: 051-111-122-333.`
    )
    return `https://wa.me/${cleanPhone}?text=${text}`
  }

  // Audio / Visual Patient Call Function (SpeechSynthesis + HUD)
  function handleCallPatient(appt: RosterAppointment) {
    setCurrentlyCallingToken(appt.public_reference)
    // Broadcast token call to waiting-room TV Queue Boards and other desk PCs (token-only privacy!)
    handleStaffAction(appt.id, 'call', appt).catch(() => {})
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
        const spokenToken = appt.token_number || appt.public_reference.replace('RZ-', '')
        const dest = appt.building_code
          ? `${appt.building_code}, ${appt.room_number || counterLabel}`
          : (appt.room_number || counterLabel)
        const text = `Attention please. Token ${spokenToken}, please proceed to ${dest}.`
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.rate = 0.92
        utterance.pitch = 1.0
        window.speechSynthesis.speak(utterance)
      } catch {}
    }
  }

  return (
    <PageLayout>
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 py-8 print:bg-white print:text-black print:p-0">
        <div className="container-site max-w-7xl mx-auto px-4 sm:px-6">

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 1. AUTHENTICATION GATEWAY CARD (Rendered when unauthenticated)      */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {isAuthenticated === false && (
            <div className="max-w-md mx-auto my-12 bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl p-8 shadow-xl">
              <div className="text-center mb-6">
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] flex items-center justify-center">
                  <ShieldCheck className="h-8 w-8" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B4F9E] mb-1">
                  Al-Khidmat Raazi Hospital Rawalpindi
                </div>
                <h2 className="text-xl font-extrabold text-neutral-900 dark:text-zinc-100">
                  OPD Clinic Reception Desk
                </h2>
                <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1">
                  Clinical reception desk & appointment coordination portal
                </p>
              </div>

              {loginError && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="reception-staff-id" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                    Staff Email or Username
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="reception-staff-id"
                      name="username"
                      autoComplete="username"
                      type="text"
                      value={loginStaffId}
                      onChange={(e) => setLoginStaffId(e.target.value)}
                      placeholder="reception or reception@alkhidmatraazi.com"
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reception-staff-password" className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                    Authorization Password / Key
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="reception-staff-password"
                      name="password"
                      autoComplete="current-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter authorized staff password"
                      required
                      className="w-full pl-9 pr-10 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-2.5 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    {loginLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Verifying Credentials...</span>
                      </>
                    ) : (
                      <>
                        <span>Log In to Reception Desk</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>


              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 2. OPERATIONAL TERMINAL (Rendered when authenticated)                */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {isAuthenticated && (
            <>
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1">
                    <span>OPD Reception Desk</span>
                    {currentUser && (
                      <>
                        <span>·</span>
                        <span className="text-neutral-700 dark:text-zinc-300 font-medium">
                          Operator: {currentUser.name} ({currentUser.role})
                        </span>
                      </>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-zinc-100 flex items-center gap-3">
                    <span>Clinical Operations & Patient Queue</span>
                  </h1>
                </div>

                <div ref={headerMenuRef} className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenHeaderMenu(null)
                      setShowScannerModal(true)
                      setScannerError(null)
                      setScannerInputRef('')
                      setScannerTab('camera')
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                    title="Scan Patient OPD QR Code"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Scan QR</span>
                  </button>

                  {/* Unified Alerts Menu (Broadcast TV/Lobby Alert + Session Delay/Emergency) */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenHeaderMenu((m) => (m === 'alerts' ? null : 'alerts'))}
                      aria-expanded={openHeaderMenu === 'alerts'}
                      className={cn(
                        'px-3 py-2 rounded-xl border text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer',
                        clinicDelays.length > 0
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                          : 'border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-700 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-700'
                      )}
                      title="Clinic delays, emergency departures, and live TV alerts"
                    >
                      <Radio className={cn('h-4 w-4', clinicDelays.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-500')} />
                      <span>Alerts{clinicDelays.length > 0 ? ` (${clinicDelays.length})` : ''}</span>
                      <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', openHeaderMenu === 'alerts' && 'rotate-180')} />
                    </button>
                    {openHeaderMenu === 'alerts' && (
                      <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xl py-1.5 z-[60]">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            setShowDelayModal(true)
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-start gap-2.5 cursor-pointer"
                        >
                          <Radio className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <div className="text-xs font-bold text-neutral-900 dark:text-zinc-100">Broadcast TV / Lobby Alert</div>
                            <div className="text-[11px] text-neutral-500 dark:text-zinc-400">Notify waiting rooms &amp; online page</div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            if (activeSessions.length > 0 && !driftSessionId) {
                              setDriftSessionId(activeSessions[0]!.id)
                            }
                            setShowDriftModal(true)
                            setDriftError(null)
                            setDriftSuccessMsg(null)
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-start gap-2.5 cursor-pointer"
                        >
                          <Clock className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="text-xs font-bold text-neutral-900 dark:text-zinc-100">Session Delay / Emergency</div>
                            <div className="text-[11px] text-neutral-500 dark:text-zinc-400">Shift slots or pause a doctor session</div>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenHeaderMenu(null)
                      setShowHandoverModal(true)
                    }}
                    className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-700 dark:text-zinc-200 text-xs font-bold hover:bg-neutral-50 dark:hover:bg-zinc-700 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                    title="End-of-Shift Handover Summary & Reconciliation"
                  >
                    <ClipboardList className="h-4 w-4 text-neutral-500" />
                    <span className="hidden sm:inline">Shift Summary</span>
                  </button>

                  {/* Unified Export & Print Menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenHeaderMenu((m) => (m === 'export' ? null : 'export'))}
                      aria-expanded={openHeaderMenu === 'export'}
                      className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-700 dark:text-zinc-200 text-xs font-bold hover:bg-neutral-50 dark:hover:bg-zinc-700 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      title="Export PDFs, CSV, or Print Roster"
                    >
                      <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Export</span>
                      <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', openHeaderMenu === 'export' && 'rotate-180')} />
                    </button>
                    {openHeaderMenu === 'export' && (
                      <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xl py-1.5 z-[60]">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            exportAppointmentsManifestPdf(
                              upcomingPending.length > 0 ? upcomingPending : roster.filter((r) => r.status === 'pending_confirmation'),
                              {
                                title: 'Pending Appointments Manifest',
                                dateLabel: date,
                                operatorName: currentUser?.name,
                                filename: `raazi-pending-appointments-${date}.pdf`,
                              }
                            )
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-center gap-2 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-amber-600" />
                          <span>Pending Requests PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            exportAppointmentsManifestPdf(
                              roster.filter((r) => r.status === 'confirmed' || r.status === 'checked_in' || r.status === 'in_consultation'),
                              {
                                title: 'Confirmed Appointments Manifest',
                                dateLabel: date,
                                operatorName: currentUser?.name,
                                filename: `raazi-confirmed-appointments-${date}.pdf`,
                                includeIndividualSlips: false,
                              }
                            )
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-center gap-2 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Confirmed Tokens PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            exportHospitalReceiptSlipsPdf(
                              roster.filter((r) => ['pending_confirmation', 'confirmed', 'checked_in'].includes(r.status)),
                              {},
                              `raazi-token-slips-${date}.pdf`
                            )
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 text-[#0B4F9E]" />
                          <span>All Token Slips PDF</span>
                        </button>
                        <div className="my-1 border-t border-neutral-100 dark:border-zinc-800" />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            exportAppointmentsCsv(roster, `raazi-appointments-${date}.csv`)
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Roster CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenHeaderMenu(null)
                            handlePrintRoster()
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 flex items-center gap-2 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5 text-neutral-600 dark:text-zinc-400" />
                          <span>Print Daily Roster</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="h-5 w-px bg-neutral-200 dark:bg-zinc-800 mx-0.5 hidden sm:block" />

                  <button
                    type="button"
                    onClick={() => setShowShortcutsModal(true)}
                    className="p-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 dark:hover:bg-zinc-700 text-neutral-600 dark:text-zinc-300 transition-colors shadow-xs cursor-pointer"
                    title="Keyboard Shortcuts (?)"
                    aria-label="Keyboard shortcuts"
                  >
                    <Keyboard className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => { void fetchRoster({ force: true }) }}
                    className="p-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 dark:hover:bg-zinc-700 text-neutral-600 dark:text-zinc-300 transition-colors shadow-xs cursor-pointer"
                    title="Refresh Roster"
                    aria-label="Refresh roster"
                  >
                    <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin text-[#0B4F9E]')} />
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-neutral-500 hover:text-rose-600 transition-colors shadow-xs cursor-pointer"
                    title="Sign Out Operator"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Primary Navigation Tabs — single clean scrollable row */}
              <div className="flex items-center justify-between gap-2 mb-4 p-1.5 bg-neutral-200/60 dark:bg-zinc-800/60 rounded-2xl print:hidden overflow-x-auto">
                <div className="flex items-center gap-1 min-w-max">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('daily_roster')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'daily_roster'
                        ? 'bg-[#0B4F9E] text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Roster</span>
                    <span className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-bold font-mono',
                      viewMode === 'daily_roster' ? 'bg-white/20 text-white' : 'bg-neutral-300/80 dark:bg-zinc-700 text-neutral-800 dark:text-zinc-200'
                    )}>
                      {date === 'all' ? 'All' : date === getLocalPakistanDate() ? 'Today' : date}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('pending_queue')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'pending_queue'
                        ? 'bg-[#0B4F9E] text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Online Requests</span>
                    {pendingTotal > 0 && (
                      <span className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-extrabold font-mono',
                        viewMode === 'pending_queue'
                          ? 'bg-amber-300 text-neutral-950'
                          : 'bg-amber-500 text-white'
                      )}>
                        {pendingTotal}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('walkin_desk')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'walkin_desk'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Walk-In Desk</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('history')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'history'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>History ({completedCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('analytics')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'analytics'
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Analytics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('consultant_controls')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'consultant_controls'
                        ? 'bg-[#0B4F9E] text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Doctors &amp; Depts</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('building_tokens')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'building_tokens'
                        ? 'bg-[#0B4F9E] text-white shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Buildings &amp; Tokens</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('settings_safety')
                      setStatusFilter('all')
                    }}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                      viewMode === 'settings_safety'
                        ? 'bg-[#121215] text-white dark:bg-white dark:text-[#121215] shadow-sm'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-white'
                    )}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Settings</span>
                  </button>
                </div>

                {/* Last Updated Timestamp */}
                <div className="hidden xl:flex items-center px-2.5 text-[11px] font-mono text-neutral-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                  {lastRefreshedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </div>
              </div>

              {/* Multi-PC Live Sync, Counter Identity & Building Filter Bar */}
              <div className="mb-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Live Sync</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[10px] font-mono tabular-nums">
                      {Math.max(1, terminalsOnline.length)} PC{Math.max(1, terminalsOnline.length) === 1 ? '' : 's'} online
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <Monitor className="h-3.5 w-3.5 text-neutral-400" />
                    <input
                      value={counterLabel}
                      onChange={(e) => setCounterLabel(e.target.value)}
                      placeholder="Counter Name"
                      title="Counter label saved on this PC (shown on calls & audit log)"
                      className="w-36 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-[11px] font-semibold text-neutral-800 dark:text-zinc-200 focus:outline-none focus:border-[#0B4F9E]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <Building2 className="h-3.5 w-3.5 text-[#0B4F9E] dark:text-sky-400" />
                    <select
                      value={buildingFilter}
                      onChange={(e) => { setBuildingFilter(e.target.value); setStoreVersion(-1) }}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-[11px] font-bold text-neutral-800 dark:text-zinc-200 focus:outline-none focus:border-[#0B4F9E]"
                      title="Pin this PC to one building (or view all)"
                    >
                      <option value="ALL">All Buildings ({Object.values(buildingCounts).reduce((a, b) => a + b, 0)})</option>
                      {DEFAULT_BUILDINGS.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.code} ({buildingCounts[b.code] || 0})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Link
                  href={`/queue-display${buildingFilter && buildingFilter !== 'ALL' ? `?building=${encodeURIComponent(buildingFilter)}` : ''}`}
                  target="_blank"
                  className="px-3 py-1.5 rounded-xl bg-[#052E5C] hover:bg-[#0B4F9E] text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                  title="Open anonymized waiting-room TV queue screen"
                >
                  <Tv className="h-3.5 w-3.5 text-emerald-300" />
                  <span>TV Queue Display</span>
                </Link>
              </div>

              {/* Compact Always-Visible Safety Health Bar */}
              <div className="mb-5 print:hidden">
                <AppointmentBackupBar onRestored={() => fetchRoster({ force: true })} />
              </div>

              {/* Conditional View: Walk-In Desk vs. Buildings & Tokens vs. Settings & Backups vs. Consultant Controls vs. Analytics vs. Daily Roster */}
              {viewMode === 'walkin_desk' ? (
                <StaffWalkInBookingClient
                  embedded
                  onBooked={() => {
                    broadcastRef.current?.postMessage({ type: 'booked', at: Date.now() })
                    fetchRoster({ force: true })
                  }}
                  onViewRoster={() => { setViewMode('daily_roster'); fetchRoster({ force: true }) }}
                />
              ) : viewMode === 'building_tokens' ? (
                <BuildingTokenSettingsPanel
                  theme="light"
                  onSaved={() => {
                    broadcastRef.current?.postMessage({ type: 'config', at: Date.now() })
                    fetchRoster({ force: true })
                  }}
                />
              ) : viewMode === 'settings_safety' ? (
                <div className="space-y-5">
                  <AppointmentSettingsPanel theme="light" />
                </div>
              ) : viewMode === 'consultant_controls' ? (
                <ConsultantBookingControls />
              ) : viewMode === 'analytics' ? (
                <AppointmentAnalyticsView isUrdu={isUrdu} />
              ) : (
                <>
                  {/* Printable Title Bar (Visible ONLY on printouts) */}
              <div className="hidden print:block mb-4 border-b-2 border-black pb-3">
                <div className="text-center">
                  <h1 className="text-xl font-bold uppercase tracking-wider">Al-Khidmat Raazi Hospital Rawalpindi</h1>
                  <h2 className="text-sm font-semibold">Outpatient Department (OPD) Daily Operational Roster</h2>
                  <p className="text-xs text-neutral-600 mt-1">Date: {date} · Generated at: {new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Karachi' })}</p>
                </div>
              </div>

              {/* Metrics Counters (Clicking filters to that status) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6 print:hidden">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'all'
                      ? 'bg-neutral-900 text-white dark:bg-zinc-100 dark:text-neutral-900 border-neutral-900 dark:border-zinc-100 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-neutral-400'
                  )}
                >
                  <span className={cn('text-xs block', statusFilter === 'all' ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-400')}>
                    Total Scheduled
                  </span>
                  <span className="text-2xl font-extrabold mt-1 block">
                    {totalCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'checked_in' ? 'all' : 'checked_in')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'checked_in'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-emerald-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'checked_in' ? 'text-emerald-100' : 'text-emerald-600 dark:text-emerald-400')}>
                    Checked In
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'checked_in' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400')}>
                    {checkedInCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'confirmed' ? 'all' : 'confirmed')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'confirmed'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-blue-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'confirmed' ? 'text-blue-100' : 'text-blue-600 dark:text-sky-400')}>
                    Confirmed
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'confirmed' ? 'text-white' : 'text-blue-600 dark:text-sky-400')}>
                    {confirmedCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'pending_confirmation' ? 'all' : 'pending_confirmation')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'pending_confirmation'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-amber-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'pending_confirmation' ? 'text-amber-100' : 'text-amber-600 dark:text-amber-400')}>
                    Pending Request
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'pending_confirmation' ? 'text-white' : 'text-amber-600 dark:text-amber-400')}>
                    {pendingCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'needs_rescheduling' ? 'all' : 'needs_rescheduling')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'needs_rescheduling'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-purple-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'needs_rescheduling' ? 'text-purple-100' : 'text-purple-600 dark:text-purple-400')}>
                    Needs Reschedule
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'needs_rescheduling' ? 'text-white' : 'text-purple-600 dark:text-purple-400')}>
                    {reschedulingCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'rejected' ? 'all' : 'rejected')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'rejected'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-rose-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'rejected' ? 'text-rose-100' : 'text-rose-600 dark:text-rose-400')}>
                    Declined
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'rejected' ? 'text-white' : 'text-rose-600 dark:text-rose-400')}>
                    {rejectedCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'no_show' ? 'all' : 'no_show')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'no_show'
                      ? 'bg-neutral-600 text-white border-neutral-600 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-neutral-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'no_show' ? 'text-neutral-200' : 'text-neutral-500 dark:text-zinc-400')}>
                    No-Show
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'no_show' ? 'text-white' : 'text-neutral-500 dark:text-zinc-400')}>
                    {noShowCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter((prev) => prev === 'expired' ? 'all' : 'expired')}
                  className={cn(
                    'p-3.5 rounded-2xl border text-start transition-all cursor-pointer',
                    statusFilter === 'expired'
                      ? 'bg-slate-700 text-white border-slate-700 shadow-md'
                      : 'bg-white dark:bg-[#121215] border-neutral-200 dark:border-zinc-800 hover:border-slate-400'
                  )}
                >
                  <span className={cn('text-xs block font-semibold', statusFilter === 'expired' ? 'text-slate-200' : 'text-slate-500 dark:text-zinc-400')}>
                    Expired
                  </span>
                  <span className={cn('text-2xl font-extrabold mt-1 block', statusFilter === 'expired' ? 'text-white' : 'text-slate-500 dark:text-zinc-400')}>
                    {expiredCount}
                  </span>
                </button>
              </div>

              {/* LIVE QUEUE CALLING & CAPACITY HUD */}
              <div className="mb-6 p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-4 print:hidden">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] flex items-center justify-center shrink-0">
                    <Volume2 className={cn('h-5 w-5', currentlyCallingToken && 'animate-pulse text-emerald-500')} />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B4F9E] block">
                      Live Queue & Calling Hub
                    </span>
                    <span className="text-sm font-extrabold text-neutral-900 dark:text-zinc-100 block">
                      {currentlyCallingToken ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Now Calling Token: {currentlyCallingToken}
                        </span>
                      ) : (
                        <span>Queue Standby · {checkedInCount} patient(s) waiting in reception lounge</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-end">
                    <span className="text-[10px] text-neutral-400 uppercase font-semibold block">Clinic Slot Saturation</span>
                    <span className="text-xs font-bold text-neutral-800 dark:text-zinc-200">
                      {checkedInCount + confirmedCount} Scheduled ({Math.round(((checkedInCount + confirmedCount) / Math.max(1, totalCount)) * 100)}%)
                    </span>
                  </div>
                  <div className="w-28 bg-neutral-100 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden border border-neutral-200 dark:border-zinc-700">
                    <div
                      className="bg-[#0B4F9E] h-full transition-all duration-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.round(((checkedInCount + confirmedCount) / Math.max(1, totalCount)) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* LIVE CONFIRMATION ALERT BANNER */}
              {confirmationToast && (
                <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300 shadow-xs print:hidden">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{confirmationToast.message}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {confirmationToast.waUrl && (
                      <a
                        href={confirmationToast.waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>Send via WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmationToast(null)}
                      className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white px-2 py-0.5 rounded-md text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* OMNIPRESENT PENDING ONLINE REQUESTS BANNER */}
              {upcomingPending.length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-300 dark:border-amber-700/80 shadow-xs print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-extrabold text-sm shadow-xs">
                        {upcomingPending.length}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                            {upcomingPending.length} New Online Booking Request{upcomingPending.length === 1 ? '' : 's'} Awaiting Reception Review
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white animate-pulse">
                            Action Required
                          </span>
                        </div>
                        <span className="text-[11px] text-amber-800 dark:text-amber-400 block mt-0.5">
                          No Token # exists until staff accepts — requests auto-expire once the booked slot time passes
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBatchConfirmAll}
                        disabled={batchConfirming}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{batchConfirming ? 'Issuing Tokens...' : `Accept All & Issue Tokens (${upcomingPending.length})`}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('pending_queue')
                          setStatusFilter('pending_confirmation')
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Open Full Queue</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {upcomingPending.slice(0, 3).map((item) => {
                      const rel = formatRelativeMinutes(item.start_time)
                      return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs"
                      >
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-bold text-neutral-900 dark:text-zinc-100 bg-neutral-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-[11px]">
                            {item.public_reference}
                          </span>
                          {rel.label && (
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums',
                              rel.urgent
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            )}>
                              {rel.label}
                            </span>
                          )}
                          <span className="font-bold text-neutral-900 dark:text-zinc-100 text-sm">
                            {item.patient_name}
                          </span>
                          <span className="text-neutral-400">·</span>
                          <span className="text-neutral-700 dark:text-zinc-300 font-medium">
                            {item.doctor_name_snapshot} ({item.department_name_snapshot})
                          </span>
                          <span className="text-neutral-400">·</span>
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/40 text-[#0B4F9E] dark:text-sky-300 font-bold">
                            Date: {item.appointment_date} at {formatTime(item.start_time)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStaffAction(item.id, 'confirm', item)}
                            disabled={actionLoading === `${item.id}:confirm`}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
                          >
                            {actionLoading === `${item.id}:confirm` ? 'Issuing Token...' : 'Accept & Issue Token'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDate(item.appointment_date)
                              setViewMode('daily_roster')
                              setStatusFilter('all')
                            }}
                            className="px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 text-[11px] font-semibold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          >
                            View on {item.appointment_date}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeclineTarget(item)
                              setDeclinePreset('Doctor called for emergency duty / surgery')
                              setCustomDeclineReason('')
                              setDeclineAdviceNote('')
                            }}
                            className="px-2 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 text-[11px] font-bold hover:bg-rose-50 cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    )
                    })}
                    {upcomingPending.length > 3 && (
                      <div className="text-center pt-1 text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                        + {upcomingPending.length - 3} more pending requests in queue
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Controls Strip: Date Picker, Doctor Filter, Search & Status Filter */}
              <div className="bg-white dark:bg-[#121215] p-4 rounded-2xl border border-neutral-200 dark:border-zinc-800 shadow-xs mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-zinc-300">
                    <Calendar className="h-4 w-4 text-[#0B4F9E]" />
                    <span>Date:</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDateShift(-1)}
                      className="p-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-neutral-600 dark:text-zinc-300"
                      title="Previous Day"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>

                    <input
                      type="date"
                      value={date === 'all' || date === 'all_upcoming' ? '' : date}
                      onChange={(e) => {
                        if (e.target.value) {
                          setDate(e.target.value)
                          setViewMode('daily_roster')
                          setStatusFilter('all')
                        }
                      }}
                      className="px-2.5 py-1 text-xs rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium cursor-pointer"
                    />

                    <button
                      type="button"
                      onClick={() => handleDateShift(1)}
                      className="p-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-neutral-600 dark:text-zinc-300"
                      title="Next Day"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleSetToday}
                      className={cn(
                        'px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer',
                        date === getLocalPakistanDate() && viewMode === 'daily_roster'
                          ? 'border-[#0B4F9E] bg-[#0B4F9E]/10 text-[#0B4F9E]'
                          : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                      )}
                    >
                      Today
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDate('all')
                        setViewMode('daily_roster')
                        setStatusFilter('all')
                      }}
                      className={cn(
                        'px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer',
                        date === 'all' && viewMode === 'daily_roster'
                          ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                          : 'border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                      )}
                    >
                      All Dates
                    </button>
                  </div>

                  {/* Doctor Filter */}
                  <div className="ml-2 flex items-center gap-1.5">
                    <span className="text-xs text-neutral-400">Doctor:</span>
                    <select
                      value={doctorFilter}
                      onChange={(e) => setDoctorFilter(e.target.value)}
                      className="px-2.5 py-1 text-xs rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 max-w-[180px] truncate"
                    >
                      <option value="all">All Doctors ({availableDoctors.length})</option>
                      {availableDoctors.map((doc) => (
                        <option key={doc.name} value={doc.name}>
                          {doc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Department Specialty Filter */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-neutral-400">Dept:</span>
                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                      className="px-2.5 py-1 text-xs rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 max-w-[180px] truncate"
                    >
                      <option value="all">All Specialties ({availableDepartments.length})</option>
                      {availableDepartments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 flex-1 max-w-md justify-end">
                  <div className="relative flex-1 min-w-[220px] flex items-center">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-neutral-400">
                      <Search className="h-3.5 w-3.5" />
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="Search patient, token, ref, phone, doctor..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{ paddingLeft: '2.5rem', paddingRight: '1rem' }}
                      className="w-full py-1.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                  </div>
                </div>
              </div>

              {/* Operational Roster Table */}
              <div className="bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800 shadow-sm overflow-hidden print:border-none print:shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs print:text-[10px]">
                    <thead className="bg-neutral-50 dark:bg-zinc-900/60 border-b border-neutral-200 dark:border-zinc-800 text-neutral-500 font-semibold uppercase tracking-wider print:bg-neutral-100 print:text-black">
                      <tr>
                        <th className="py-3 px-4 text-start">Token / Ref</th>
                        <th className="py-3 px-3 text-start">Time</th>
                        <th className="py-3 px-4 text-start">Patient Details</th>
                        <th className="py-3 px-4 text-start">Doctor & Clinic Room</th>
                        <th className="py-3 px-3 text-start">Status</th>
                        <th className="py-3 px-4 text-end print:hidden">Reception Actions</th>
                        <th className="py-3 px-4 text-center hidden print:table-cell">Doctor Notes & Vitals</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-zinc-800/60 font-medium">
                      {loading ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-neutral-400">
                            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#0B4F9E]" />
                            <span>Loading live operational roster...</span>
                          </td>
                        </tr>
                      ) : filteredRoster.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-neutral-400">
                            {viewMode === 'pending_queue' ? (
                              <div className="max-w-md mx-auto space-y-3">
                                <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                                  <CheckCheck className="h-6 w-6" />
                                </div>
                                <p className="font-semibold text-neutral-800 dark:text-zinc-200 text-sm">
                                  All Online Booking Requests Triaged & Confirmed!
                                </p>
                                <p className="text-xs text-neutral-500 dark:text-zinc-400">
                                  There are no incoming online requests awaiting staff action. All patient appointments are recorded on the operational roster.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewMode('daily_roster')
                                    setStatusFilter('all')
                                  }}
                                  className="mt-2 px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all shadow-xs inline-flex items-center gap-2 cursor-pointer"
                                >
                                  <CalendarDays className="h-4 w-4" />
                                  <span>View Daily Operational Roster ({totalCount} Scheduled)</span>
                                </button>
                              </div>
                            ) : (
                              <div className="max-w-md mx-auto space-y-2">
                                <p className="text-sm font-semibold text-neutral-700 dark:text-zinc-300">
                                  No appointments found for {date === 'all' ? 'any date' : date}.
                                </p>
                                <p className="text-xs text-neutral-400">
                                  {statusFilter !== 'all' ? `Filter is set to status "${statusFilter.replace('_', ' ')}".` : 'No patient bookings are scheduled on this date.'}
                                </p>
                                <div className="flex items-center justify-center gap-2 pt-2">
                                  {statusFilter !== 'all' && (
                                    <button
                                      type="button"
                                      onClick={() => setStatusFilter('all')}
                                      className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 text-xs font-semibold hover:bg-neutral-200 cursor-pointer"
                                    >
                                      Reset Status Filter
                                    </button>
                                  )}
                                  {date !== 'all' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDate('all')
                                        setViewMode('daily_roster')
                                        setStatusFilter('all')
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-[#0B4F9E]/10 text-[#0B4F9E] text-xs font-bold hover:bg-[#0B4F9E]/20 cursor-pointer"
                                    >
                                      View All Dates ({totalCount})
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredRoster.map((appt, idx) => {
                          const tokenBadge = getOpdTokenDisplay(appt, idx)
                          return (
                            <tr
                              key={appt.id}
                              className={cn(
                                'hover:bg-neutral-50/50 dark:hover:bg-zinc-900/40 transition-all',
                                highlightedRef === appt.public_reference && 'bg-emerald-500/15 ring-2 ring-emerald-500 ring-inset'
                              )}
                            >
                              {/* Token & Ref */}
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setTokenModalAppt(appt)}
                                    className={cn(
                                      'font-mono font-bold text-xs px-2 py-0.5 rounded-md transition-colors cursor-pointer',
                                      appt.status === 'pending_confirmation'
                                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700'
                                        : appt.status === 'expired'
                                          ? 'bg-slate-100 dark:bg-zinc-800 text-slate-500 border border-slate-300/60'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100 hover:bg-[#0B4F9E] hover:text-white'
                                    )}
                                    title={appt.status === 'pending_confirmation' ? 'No token issued yet — click to review request' : 'View Digital OPD Token'}
                                  >
                                    {tokenBadge}
                                  </button>
                                </div>
                                <span className="font-mono text-[10px] text-neutral-400 block mt-0.5">
                                  {appt.public_reference} · {appt.booking_source.replace('_', ' ')}
                                </span>
                              </td>

                              {/* Time */}
                              <td className="py-3 px-3">
                                <span className="font-bold text-neutral-800 dark:text-zinc-200 block">
                                  {formatTime(appt.start_time)}
                                </span>
                                <span className="text-[10px] text-neutral-400 block">{appt.appointment_date}</span>
                                {(() => {
                                  const badge = getLiveTimingBadge(appt.start_time)
                                  if (!badge) return null
                                  return (
                                    <span className={cn('text-[9px] uppercase tracking-wider block mt-0.5', badge.color)}>
                                      {badge.label}
                                    </span>
                                  )
                                })()}
                              </td>

                              {/* Patient Details & Quick Contacts */}
                              <td className="py-3 px-4">
                                <span className="font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-1.5 flex-wrap">
                                  <span>{appt.patient_name}</span>
                                  {appt.operational_notes?.includes('[URGENT') && (
                                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold uppercase bg-rose-500/10 text-rose-600 border border-rose-500/30">
                                      Urgent Triage
                                    </span>
                                  )}
                                  {appt.operational_notes?.includes('PATIENT ARRIVED AT GATE 2') && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1 animate-pulse">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
                                      At Reception (Gate 2)
                                    </span>
                                  )}
                                  {appt.operational_notes?.includes('RUNNING LATE') && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                      ⏳ Running 10-15m Late
                                    </span>
                                  )}
                                  {appt.operational_notes?.includes('ASSISTANCE / CALLBACK REQUESTED') && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                      📞 Assistance Requested
                                    </span>
                                  )}
                                </span>
                                <div className="flex items-center gap-2 mt-0.5 print:hidden">
                                  <a
                                    href={`tel:${appt.patient_phone_e164}`}
                                    className="font-mono text-[11px] text-neutral-500 hover:text-[#0B4F9E] flex items-center gap-1"
                                    title="Call Patient"
                                  >
                                    <Phone className="h-3 w-3" />
                                    <span>{appt.patient_phone_e164}</span>
                                  </a>

                                  <a
                                    href={getWhatsAppUrl(appt)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 font-semibold flex items-center gap-1"
                                    title="Send WhatsApp Notification"
                                  >
                                    <MessageSquare className="h-2.5 w-2.5" />
                                    <span>WhatsApp</span>
                                  </a>
                                </div>
                                <span className="hidden print:inline font-mono text-[10px] text-neutral-600">
                                  {appt.patient_phone_e164}
                                </span>
                                {appt.is_minor && appt.guardian_name && (
                                  <span className="text-[10px] text-amber-600 block mt-0.5">
                                    Minor (Guardian: {appt.guardian_name})
                                  </span>
                                )}
                              </td>

                              {/* Doctor & Room */}
                              <td className="py-3 px-4">
                                <span className="font-bold text-neutral-800 dark:text-zinc-200 block">
                                  {appt.doctor_name_snapshot}
                                </span>
                                <span className="text-[11px] text-[#0B4F9E] dark:text-sky-400 block font-semibold">
                                  {appt.room_number || 'OPD Room 101'}
                                </span>
                                <span className="text-[10px] text-neutral-400 block">
                                  {appt.department_name_snapshot}
                                </span>
                              </td>

                              {/* Status */}
                              <td className="py-3 px-3">
                                <span
                                  className={cn(
                                    'px-2.5 py-1 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1',
                                    appt.status === 'confirmed'
                                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                      : appt.status === 'checked_in'
                                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300'
                                      : appt.status === 'completed'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                                      : appt.status === 'pending_confirmation'
                                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                      : appt.status === 'needs_rescheduling'
                                      ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                                      : appt.status === 'rejected'
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                                      : appt.status === 'expired'
                                      ? 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-zinc-800 dark:text-zinc-300'
                                      : appt.status === 'no_show'
                                      ? 'bg-neutral-100 text-neutral-600 dark:bg-zinc-800 dark:text-zinc-400'
                                      : 'bg-neutral-100 text-neutral-600 dark:bg-zinc-800 dark:text-zinc-400'
                                  )}
                                >
                                  {appt.status === 'rejected' ? 'Declined' : appt.status === 'completed' ? 'Completed' : appt.status.replace(/_/g, ' ')}
                                </span>
                                {appt.disruption_reason && (
                                  <span className="text-[10px] text-purple-600 dark:text-purple-400 block mt-0.5 truncate max-w-[160px]" title={appt.disruption_reason}>
                                    Note: {appt.disruption_reason}
                                  </span>
                                )}
                              </td>

                              {/* Operational Actions */}
                              {/* Operational Actions (Clean & Status-Aware) */}
                              <td className="py-3 px-4 text-end print:hidden">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  {/* Pending Confirmation Actions */}
                                  {appt.status === 'pending_confirmation' && (
                                    <>
                                      <button
                                        onClick={() => handleStaffAction(appt.id, 'confirm', appt)}
                                        disabled={actionLoading === `${appt.id}:confirm`}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-colors shadow-2xs cursor-pointer"
                                      >
                                        {actionLoading === `${appt.id}:confirm` ? 'Issuing...' : 'Accept & Issue'}
                                      </button>
                                      <button
                                        onClick={() => {
                                          setDeclineTarget(appt)
                                          setDeclinePreset('Doctor called for emergency duty / surgery')
                                          setCustomDeclineReason('')
                                          setDeclineAdviceNote('')
                                        }}
                                        className="px-2 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                      >
                                        Decline
                                      </button>
                                    </>
                                  )}

                                  {/* Confirmed Actions */}
                                  {appt.status === 'confirmed' && (
                                    <>
                                      <button
                                        onClick={() => handleStaffAction(appt.id, 'check_in', appt)}
                                        disabled={actionLoading === `${appt.id}:check_in`}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                                      >
                                        <UserCheck className="h-3 w-3" />
                                        <span>Check In</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          setAdvisoryTarget(appt)
                                          setAdvisoryType('doctor_delay')
                                          setAdvisoryDelayMinutes(15)
                                          setAdvisoryRoomNumber(appt.room_number || 'Room 101')
                                          setAdvisoryMessage(`Doctor is attending an emergency consultation and running approx 15 mins behind schedule.`)
                                        }}
                                        className="px-2 py-1 rounded-lg border border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                        title="Send live advisory alert to patient device"
                                      >
                                        <Radio className="h-3 w-3 text-purple-600" />
                                        <span>Advisory</span>
                                      </button>
                                    </>
                                  )}

                                  {/* Checked In Actions */}
                                  {appt.status === 'checked_in' && (
                                    <>
                                      <button
                                        onClick={() => handleCallPatient(appt)}
                                        className={cn(
                                          'px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer',
                                          currentlyCallingToken === appt.public_reference
                                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm animate-pulse'
                                            : 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100'
                                        )}
                                        title="Call Patient into Consultation Room"
                                      >
                                        <Volume2 className="h-3 w-3" />
                                        <span>{currentlyCallingToken === appt.public_reference ? 'Calling' : 'Call Room'}</span>
                                      </button>
                                      <button
                                        onClick={() => handleStaffAction(appt.id, 'complete', appt)}
                                        disabled={actionLoading === `${appt.id}:complete`}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                                        title="Conclude and complete consultation"
                                      >
                                        <CheckCircle2 className="h-3 w-3" />
                                        <span>{actionLoading === `${appt.id}:complete` ? 'Done' : 'Complete'}</span>
                                      </button>
                                    </>
                                  )}

                                  {/* Completed / Concluded Status */}
                                  {appt.status === 'completed' && (
                                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/50 px-2 py-0.5 rounded-md flex items-center gap-1">
                                      <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                      <span>Concluded</span>
                                    </span>
                                  )}

                                  {/* Declined Status */}
                                  {appt.status === 'rejected' && (
                                    <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-300/50 px-2 py-0.5 rounded-md">
                                      Declined
                                    </span>
                                  )}

                                  {/* Staff Cancel Action for Active Appointments */}
                                  {['confirmed', 'checked_in', 'needs_rescheduling'].includes(appt.status) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCancelTarget(appt)
                                        setCancelPreset('Patient requested cancellation')
                                        setCustomCancelReason('')
                                      }}
                                      className="px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[11px] font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                      title="Cancel appointment and release slot back to available"
                                    >
                                      Cancel
                                    </button>
                                  )}

                                  {/* Universal OPD Token Slip Button (Clean & Compact) */}
                                  <button
                                    onClick={() => setTokenModalAppt(appt)}
                                    className="px-2 py-1 rounded-lg border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-neutral-700 dark:text-zinc-300 flex items-center gap-1 cursor-pointer"
                                    title="View or Print Digital OPD Token Slip"
                                  >
                                    <QrCode className="h-3 w-3 text-[#0B4F9E]" />
                                    <span>Slip</span>
                                  </button>
                                </div>
                              </td>

                              {/* Print Column */}
                              <td className="py-3 px-4 text-center hidden print:table-cell border-l border-neutral-300">
                                <div className="h-8 border-b border-dashed border-neutral-400" />
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
                </>
              )}
            </>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 3. DIGITAL OPD TOKEN SLIP MODAL (Viewable & Printable)              */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {tokenModalAppt && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setTokenModalAppt(null)
              }}
            >
              <div
                className="relative w-full max-w-sm sm:max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Top Bar with prominent Close (X) */}
                <div className="shrink-0 px-4 py-3 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[11px] font-bold text-neutral-800 dark:text-zinc-200 tracking-wide uppercase">
                      Digital OPD Consultation Token
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTokenModalAppt(null)}
                    className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close Token Slip"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>

                {/* Print & Scroll Container */}
                <div id="opd-token-slip" className="flex-1 overflow-y-auto p-4 sm:p-5 text-center space-y-3 custom-modal-scrollbar overscroll-contain">
                  {/* Hospital Header */}
                  <div className="border-b border-dashed border-neutral-300 dark:border-zinc-800 pb-2.5">
                    <div className="text-[10px] font-bold tracking-widest text-[#0B4F9E] dark:text-sky-400 uppercase mb-0.5">
                      Al-Khidmat Raazi Hospital Rawalpindi
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-zinc-400 font-medium">
                      Outpatient Clinic Consultation Token Slip
                    </div>
                  </div>

                  {/* Token Number Display */}
                  <div className="py-2 px-3 bg-neutral-50 dark:bg-zinc-900/80 rounded-2xl border border-neutral-200 dark:border-zinc-800">
                    <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest block">
                      TOKEN NUMBER
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-[#0B4F9E] dark:text-sky-400 tracking-wider font-mono block mt-0.5">
                      {tokenModalAppt.public_reference}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                      ● Status: {tokenModalAppt.status.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>

                  {/* Consultation Details */}
                  <div className="text-xs space-y-1.5 text-start bg-neutral-50/60 dark:bg-zinc-900/40 p-3 rounded-xl border border-neutral-200/70 dark:border-zinc-800/70">
                    <div className="flex justify-between items-center py-0.5 border-b border-neutral-100 dark:border-zinc-800/60">
                      <span className="text-neutral-500 text-[11px]">Patient:</span>
                      <span className="font-bold text-neutral-900 dark:text-zinc-100">{tokenModalAppt.patient_name}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-neutral-100 dark:border-zinc-800/60">
                      <span className="text-neutral-500 text-[11px]">Doctor:</span>
                      <span className="font-bold text-neutral-900 dark:text-zinc-100">{tokenModalAppt.doctor_name_snapshot}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-neutral-100 dark:border-zinc-800/60">
                      <span className="text-neutral-500 text-[11px]">Room / Clinic:</span>
                      <span className="font-bold text-[#0B4F9E] dark:text-sky-400">
                        {tokenModalAppt.room_number || 'Room 101 (OPD Block A)'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-neutral-100 dark:border-zinc-800/60">
                      <span className="text-neutral-500 text-[11px]">Date & Slot:</span>
                      <span className="font-mono text-[11px] text-neutral-800 dark:text-zinc-200">
                        {formatFriendlyDate(tokenModalAppt.appointment_date)} at {formatTime(tokenModalAppt.start_time)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-0.5">
                      <span className="text-neutral-500 text-[11px]">Phone:</span>
                      <span className="font-mono text-[11px] text-neutral-800 dark:text-zinc-200">{tokenModalAppt.patient_phone_e164}</span>
                    </div>
                  </div>

                  {/* Real Standards-Compliant Scannable QR Code */}
                  <div className="py-1 flex flex-col items-center justify-center">
                    <div className="w-20 h-20 p-1 bg-white rounded-xl border border-neutral-300 shadow-2xs flex items-center justify-center">
                      {tokenModalQrUrl ? (
                        <img
                          src={tokenModalQrUrl}
                          alt={`OPD QR for ${tokenModalAppt.public_reference}`}
                          className="w-full h-full object-contain rounded-md"
                        />
                      ) : (
                        <div className="text-[10px] text-neutral-400 font-mono">OPD QR</div>
                      )}
                    </div>
                    <span className="text-[9px] text-neutral-400 mt-1">Scan for queue tracker & hospital receipt</span>
                  </div>

                  <p className="text-[10px] text-neutral-400 dark:text-zinc-500 border-t border-dashed border-neutral-300 dark:border-zinc-800 pt-2 leading-tight">
                    Please retain this token slip until consultation is complete. For emergency assistance notify the reception desk immediately.
                  </p>
                </div>

                {/* Modal Action Buttons: ALWAYS PINNED AND VISIBLE */}
                <div className="shrink-0 bg-neutral-50 dark:bg-zinc-900 p-3 sm:p-3.5 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <a
                    href={getWhatsAppUrl(tokenModalAppt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined') window.print()
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Print Slip</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTokenModalAppt(null)}
                      className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors active:scale-95 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 4. 5-STAGE OPD RECEPTION BOOKING WIZARD                             */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showBookModal && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowBookModal(false)
              }}
            >
              <div
                className="relative w-full max-w-xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                {/* 5-Stage Progress Header */}
                <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-neutral-200 dark:border-zinc-800 bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] dark:text-sky-400 flex items-center justify-center font-bold text-xs">
                        {bookStep}/5
                      </div>
                      <div>
                        <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                          <span>OPD Reception Booking Wizard</span>
                          {bookStep === 5 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold flex items-center gap-1">
                              <Check className="h-3 w-3" /> Token Issued
                            </span>
                          )}
                        </h3>
                        <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                          {bookStep === 1 && 'Step 1: Select Clinical Specialty / Department'}
                          {bookStep === 2 && `Step 2: Choose Consultant Doctor (${bookSelectedDept || 'All'})`}
                          {bookStep === 3 && 'Step 3: Select Consultation Date & Time Slot'}
                          {bookStep === 4 && 'Step 4: Patient Details, Arrival Mode & Triage Priority'}
                          {bookStep === 5 && 'Step 5: Digital OPD Token Slip & Print Receipt'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBookModal(false)}
                      className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      aria-label="Close"
                    >
                      <XCircle className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Stepper Dots & Labels */}
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { step: 1, label: 'Department' },
                      { step: 2, label: 'Doctor' },
                      { step: 3, label: 'Date & Slot' },
                      { step: 4, label: 'Patient Info' },
                      { step: 5, label: 'Token Issued' },
                    ].map((item) => (
                      <div key={item.step} className="flex flex-col items-center">
                        <div
                          className={cn(
                            'h-1.5 w-full rounded-full transition-all duration-300',
                            bookStep === item.step
                              ? 'bg-[#0B4F9E] dark:bg-sky-400'
                              : bookStep > item.step
                              ? 'bg-emerald-500'
                              : 'bg-neutral-200 dark:border-zinc-800'
                          )}
                        />
                        <span
                          className={cn(
                            'text-[9px] mt-1 font-semibold truncate max-w-full hidden sm:inline-block',
                            bookStep === item.step
                              ? 'text-[#0B4F9E] dark:text-sky-400 font-bold'
                              : bookStep > item.step
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-neutral-400 dark:text-zinc-500'
                          )}
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs custom-modal-scrollbar overscroll-contain">
                  {/* STAGE 1: DEPARTMENT SELECTION */}
                  {bookStep === 1 && (
                    <div className="space-y-4">
                      <div className="relative flex items-center">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-neutral-400">
                          <Search className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          value={bookDeptSearch}
                          onChange={(e) => setBookDeptSearch(e.target.value)}
                          placeholder="Search department (e.g. Cardiology, Gynae, Eye, Pediatric)..."
                          style={{ paddingLeft: '2.5rem', paddingRight: '1rem' }}
                          className="w-full py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                          autoFocus
                        />
                      </div>

                      {slotsLoading ? (
                        <div className="py-12 text-center text-neutral-400 text-xs">
                          <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[#0B4F9E]" />
                          Loading clinical department schedules...
                        </div>
                      ) : wizardDepartments.length === 0 ? (
                        <div className="py-8 text-center text-neutral-500 text-xs">
                          No active OPD schedules found for this search.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1 custom-modal-scrollbar">
                          {wizardDepartments.map((dept) => (
                            <button
                              key={dept.name}
                              type="button"
                              onClick={() => {
                                setBookSelectedDept(dept.name)
                                setBookStep(2)
                              }}
                              className={cn(
                                'p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between group',
                                bookSelectedDept === dept.name
                                  ? 'bg-[#0B4F9E]/5 border-[#0B4F9E] text-[#0B4F9E]'
                                  : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E]/60 hover:shadow-xs'
                              )}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#0B4F9E] flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                                  <Building className="h-4 w-4" />
                                </div>
                                <div>
                                  <span className="font-bold text-xs text-neutral-900 dark:text-zinc-100 block group-hover:text-[#0B4F9E] transition-colors">
                                    {dept.name}
                                  </span>
                                  <span className="text-[10px] text-neutral-500">
                                    {dept.availableSlotsCount} open capacity
                                  </span>
                                </div>
                              </div>
                              <ArrowRight className="h-4 w-4 text-neutral-300 group-hover:text-[#0B4F9E] group-hover:translate-x-0.5 transition-all" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* STAGE 2: DOCTOR SELECTION */}
                  {bookStep === 2 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 text-xs">
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4 text-[#0B4F9E]" />
                          <span className="text-neutral-600 dark:text-zinc-300">Department:</span>
                          <strong className="text-[#0B4F9E] dark:text-sky-300">{bookSelectedDept}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookStep(1)}
                          className="text-[11px] font-bold text-[#0B4F9E] hover:underline cursor-pointer"
                        >
                          Change
                        </button>
                      </div>

                      {wizardDoctors.length === 0 ? (
                        <div className="py-8 text-center text-neutral-500 text-xs">
                          No doctors found with available OPD slots in this department.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1 custom-modal-scrollbar">
                          {wizardDoctors.map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => {
                                setBookDoctorId(doc.id)
                                const docDates = Array.from(
                                  new Set(availableSlots.filter((s) => s.doctor_id === doc.id).map((s) => s.slot_date))
                                ).sort()
                                if (docDates[0]) setBookSelectedDate(docDates[0])
                                setBookStep(3)
                              }}
                              className={cn(
                                'w-full p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between group',
                                bookDoctorId === doc.id
                                  ? 'bg-[#0B4F9E]/5 border-[#0B4F9E]'
                                  : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E]/60 hover:shadow-xs'
                              )}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                                  <Stethoscope className="h-5 w-5" />
                                </div>
                                <div>
                                  <span className="font-extrabold text-xs text-neutral-900 dark:text-zinc-100 block group-hover:text-[#0B4F9E] transition-colors">
                                    {doc.name}
                                  </span>
                                  <span className="text-[11px] text-neutral-500 flex items-center gap-1.5 mt-0.5">
                                    <MapPin className="h-3 w-3 text-[#0B4F9E]" />
                                    <span>{doc.roomNumber}</span>
                                    <span>·</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      {doc.count} slots left
                                    </span>
                                  </span>
                                </div>
                              </div>
                              <ArrowRight className="h-4 w-4 text-neutral-300 group-hover:text-[#0B4F9E] group-hover:translate-x-0.5 transition-all" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* STAGE 3: DATE & TIME SLOT SELECTION */}
                  {bookStep === 3 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 text-xs">
                        <div className="flex items-center gap-2">
                          <Stethoscope className="h-4 w-4 text-purple-600" />
                          <span className="text-neutral-600 dark:text-zinc-300">Doctor:</span>
                          <strong className="text-neutral-900 dark:text-zinc-100">
                            {wizardDoctors.find((d) => d.id === bookDoctorId)?.name || 'Consultant Doctor'}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookStep(2)}
                          className="text-[11px] font-bold text-purple-600 hover:underline cursor-pointer"
                        >
                          Change Doctor
                        </button>
                      </div>

                      {/* Date Pills */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
                          1. Select Consultation Date
                        </label>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 custom-modal-scrollbar">
                          {wizardDates.map((dStr) => {
                            const isSelected = bookSelectedDate === dStr
                            return (
                              <button
                                key={dStr}
                                type="button"
                                onClick={() => {
                                  setBookSelectedDate(dStr)
                                  setBookSlotId(null)
                                }}
                                className={cn(
                                  'px-3 py-2 rounded-xl border text-xs font-bold transition-all shrink-0 cursor-pointer',
                                  isSelected
                                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-sm'
                                    : 'bg-white dark:bg-zinc-900 border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800'
                                )}
                              >
                                {formatFriendlyDate(dStr)}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Time Slots Grid */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
                          2. Select OPD Shift Slot
                        </label>
                        {wizardSlots.length === 0 ? (
                          <div className="py-6 text-center text-neutral-500 text-xs">
                            No available slots for this selected date. Please choose another date above.
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[240px] overflow-y-auto pr-1 custom-modal-scrollbar">
                            {wizardSlots.map((s) => {
                              const isSelected = bookSlotId === s.slot_id
                              return (
                                <button
                                  key={s.slot_id}
                                  type="button"
                                  onClick={() => {
                                    setBookSlotId(s.slot_id)
                                    setBookStep(4)
                                  }}
                                  className={cn(
                                    'p-2.5 rounded-xl border text-center transition-all cursor-pointer',
                                    isSelected
                                      ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-sm'
                                      : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 hover:border-[#0B4F9E] hover:bg-sky-50/50 dark:hover:bg-zinc-800'
                                  )}
                                >
                                  <span className="font-extrabold text-xs block">
                                    {formatTime(s.start_time)}
                                  </span>
                                  <span
                                    className={cn(
                                      'text-[10px] block mt-0.5',
                                      isSelected ? 'text-sky-200' : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                    )}
                                  >
                                    {s.available_capacity || 1} capacity left
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* STAGE 4: PATIENT DETAILS & TRIAGE */}
                  {bookStep === 4 && (
                    <form onSubmit={handleStaffBook} className="space-y-4">
                      <div className="p-3 rounded-2xl bg-neutral-100 dark:bg-zinc-900/80 border border-neutral-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-neutral-900 dark:text-zinc-100">
                            {wizardDoctors.find((d) => d.id === bookDoctorId)?.name}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {bookSelectedDept} · {formatFriendlyDate(bookSelectedDate)} at {formatTime(wizardSlots.find((s) => s.slot_id === bookSlotId)?.start_time || '')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookStep(3)}
                          className="text-[11px] font-bold text-[#0B4F9E] hover:underline cursor-pointer"
                        >
                          Change Slot
                        </button>
                      </div>

                      {/* Arrival Mode */}
                      <div>
                        <label className="block text-neutral-500 text-xs font-semibold mb-1">
                          Booking Arrival Mode
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setBookSource('reception_walkin')}
                            className={cn(
                              'py-2 px-3 rounded-xl border text-center font-bold text-xs transition-all cursor-pointer',
                              bookSource === 'reception_walkin'
                                ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                                : 'border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400'
                            )}
                          >
                            🚶 Walk-in Arrival
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookSource('reception_phone')}
                            className={cn(
                              'py-2 px-3 rounded-xl border text-center font-bold text-xs transition-all cursor-pointer',
                              bookSource === 'reception_phone'
                                ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-xs'
                                : 'border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400'
                            )}
                          >
                            📞 Phone Booking
                          </button>
                        </div>
                      </div>

                      {/* Patient Full Name */}
                      <div>
                        <label className="block text-neutral-700 dark:text-zinc-300 text-xs font-semibold mb-1">
                          Patient Full Name *
                        </label>
                        <input
                          type="text"
                          value={bookName}
                          onChange={(e) => setBookName(e.target.value)}
                          placeholder="e.g. Tariq Mehmood"
                          required
                          autoFocus
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                      </div>

                      {/* Mobile Phone */}
                      <div>
                        <label className="block text-neutral-700 dark:text-zinc-300 text-xs font-semibold mb-1">
                          Mobile Phone (Pakistani E.164 / 03xx) *
                        </label>
                        <input
                          type="tel"
                          value={bookPhone}
                          onChange={(e) => setBookPhone(e.target.value)}
                          placeholder="e.g. 03001234567 or +923001234567"
                          required
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                      </div>

                      {/* Minor Toggle */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id="bookMinor"
                          checked={bookIsMinor}
                          onChange={(e) => setBookIsMinor(e.target.checked)}
                          className="rounded border-neutral-300 text-[#0B4F9E]"
                        />
                        <label htmlFor="bookMinor" className="text-neutral-700 dark:text-zinc-300 text-xs select-none cursor-pointer">
                          Patient is a Minor / Child (requires Guardian Name)
                        </label>
                      </div>

                      {bookIsMinor && (
                        <div>
                          <label className="block text-neutral-700 dark:text-zinc-300 text-xs font-semibold mb-1">
                            Guardian Full Name *
                          </label>
                          <input
                            type="text"
                            value={bookGuardian}
                            onChange={(e) => setBookGuardian(e.target.value)}
                            placeholder="e.g. Muhammad Aslam (Father)"
                            required={bookIsMinor}
                            className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                          />
                        </div>
                      )}

                      {/* Urgent Priority Checkbox */}
                      <div className="flex items-center gap-2 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/30 bg-rose-50/50 dark:bg-rose-950/20">
                        <input
                          type="checkbox"
                          id="bookUrgent"
                          checked={bookIsUrgent}
                          onChange={(e) => setBookIsUrgent(e.target.checked)}
                          className="rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                        />
                        <label htmlFor="bookUrgent" className="text-rose-700 dark:text-rose-300 text-xs font-bold select-none cursor-pointer">
                          Urgent / Emergency Walk-in (Expedited Clinical Priority)
                        </label>
                      </div>

                      {/* Optional Notes */}
                      <div>
                        <label className="block text-neutral-500 text-[11px] font-semibold mb-1">
                          Chief Complaint / Reception Notes (Optional)
                        </label>
                        <textarea
                          value={bookNotes}
                          onChange={(e) => setBookNotes(e.target.value)}
                          placeholder="e.g. Follow-up consultation, chest discomfort, wheelchair required..."
                          rows={2}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                        />
                      </div>

                      {bookError && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{bookError}</span>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end gap-2 border-t border-neutral-200 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => setBookStep(3)}
                          className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold text-xs hover:bg-neutral-100 transition-colors cursor-pointer"
                        >
                          Back to Slots
                        </button>
                        <button
                          type="submit"
                          disabled={bookLoading || !bookSlotId}
                          className="px-6 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white font-extrabold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2 shadow-sm"
                        >
                          {bookLoading ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Issuing OPD Token...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Confirm & Issue OPD Token</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* STAGE 5: TOKEN ISSUED & PRINT */}
                  {bookStep === 5 && bookSuccessResult && (
                    <div className="space-y-4 text-center py-2 animate-in zoom-in-95 duration-200">
                      <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                        <CheckCheck className="h-8 w-8" />
                      </div>

                      <div>
                        <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block mb-0.5">
                          APPOINTMENT CONFIRMED
                        </span>
                        <h4 className="text-xl font-black text-neutral-900 dark:text-zinc-100">
                          OPD Token Issued Successfully
                        </h4>
                        <p className="text-xs text-neutral-500 mt-1">
                          Token has been placed on the clinic active queue. Provide this slip to the patient.
                        </p>
                      </div>

                      {/* Token Pass Card */}
                      <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 text-start space-y-3">
                        <div className="flex items-center justify-between border-b border-sky-200 dark:border-sky-900/40 pb-2">
                          <div>
                            <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">OPD Token Number</span>
                            <span className="text-lg font-black text-[#0B4F9E] dark:text-sky-300">
                              {bookSuccessResult.token_number || getOpdTokenDisplay(bookSuccessResult)}
                            </span>
                          </div>
                          <div className="text-end">
                            <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">Public Ref</span>
                            <span className="font-mono text-xs font-bold text-neutral-700 dark:text-zinc-300">
                              {bookSuccessResult.public_reference}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Patient Name:</span>
                            <strong className="text-neutral-900 dark:text-zinc-100">{bookSuccessResult.patient_name}</strong>
                          </div>
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Attending Doctor:</span>
                            <strong className="text-neutral-900 dark:text-zinc-100">{bookSuccessResult.doctor_name_snapshot}</strong>
                          </div>
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Clinic Room:</span>
                            <strong className="text-[#0B4F9E] dark:text-sky-400">{bookSuccessResult.room_number || 'Room 101 (OPD Block A)'}</strong>
                          </div>
                          <div>
                            <span className="text-neutral-500 text-[10px] block">Date & Shift:</span>
                            <strong className="text-neutral-900 dark:text-zinc-100">
                              {formatFriendlyDate(bookSuccessResult.appointment_date)} at {formatTime(bookSuccessResult.start_time)}
                            </strong>
                          </div>
                        </div>

                        {/* Scannable QR Code */}
                        <div className="pt-2 flex items-center justify-center gap-3 border-t border-sky-200 dark:border-sky-900/40">
                          <div className="w-16 h-16 p-1 bg-white rounded-xl border border-neutral-300 shadow-2xs flex items-center justify-center">
                            {bookSuccessQrUrl ? (
                              <img src={bookSuccessQrUrl} alt="OPD QR" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-[8px] text-neutral-400">QR CODE</span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-500 text-start leading-tight">
                            <span className="font-bold text-neutral-800 dark:text-zinc-200 block">Verified Digital Token</span>
                            Scannable via smartphone camera or reception barcode gun.
                          </div>
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTokenModalAppt(bookSuccessResult)
                          }}
                          className="px-4 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Printer className="h-4 w-4" />
                          <span>Print Physical OPD Slip</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setBookStep(1)
                            setBookName('')
                            setBookPhone('')
                            setBookGuardian('')
                            setBookNotes('')
                            setBookSlotId(null)
                            setBookSuccessResult(null)
                          }}
                          className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 text-xs font-bold hover:bg-neutral-50 dark:hover:bg-zinc-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="h-4 w-4 text-[#0B4F9E]" />
                          <span>+ Book Another Patient</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowBookModal(false)}
                          className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 text-xs font-bold hover:bg-neutral-100 transition-colors cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* QR SCANNER & LOOKUP MODAL                                           */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showScannerModal && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowScannerModal(false)
              }}
            >
              <div
                className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-[#0B4F9E]" />
                    <span>Scan Patient OPD Pass</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowScannerModal(false)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-4 sm:p-6 space-y-4">
                  {/* Scanner Tabs */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 dark:bg-zinc-900 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setScannerTab('manual')}
                      className={cn(
                        'py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                        scannerTab === 'manual'
                          ? 'bg-white dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-300 shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900'
                      )}
                    >
                      <Scan className="h-3.5 w-3.5" />
                      <span>Barcode Gun / Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScannerTab('camera')}
                      className={cn(
                        'py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                        scannerTab === 'camera'
                          ? 'bg-white dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-300 shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900'
                      )}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Camera Live Scan</span>
                    </button>
                  </div>

                  {/* Tab 1: Manual / USB Gun Input */}
                  {scannerTab === 'manual' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1.5">
                          Scan with USB 2D Barcode Gun or Type Reference
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={scannerInputRef}
                            onChange={(e) => setScannerInputRef(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                handleLookupAndOpenInsights(scannerInputRef)
                              }
                            }}
                            placeholder="e.g. RZ-9842 or scan QR..."
                            autoFocus
                            className="w-full pl-3 pr-20 py-3 text-sm font-mono rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 uppercase focus:ring-2 focus:ring-[#0B4F9E]"
                          />
                          <button
                            type="button"
                            onClick={() => handleLookupAndOpenInsights(scannerInputRef)}
                            disabled={scannerLoading || !scannerInputRef.trim()}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {scannerLoading ? 'Finding...' : 'Look Up'}
                          </button>
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-1.5">
                          Hardware USB barcode guns type automatically and trigger Enter immediately.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Universal Camera Live Scanner */}
                  {scannerTab === 'camera' && (
                    <div className="space-y-3 text-center">
                      {cameraPermission === 'denied' || scannerError ? (
                        <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 space-y-3 text-center">
                          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
                            <Camera className="h-6 w-6" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="font-bold text-xs text-neutral-900 dark:text-zinc-100">
                              Camera Permission Required
                            </h4>
                            <p className="text-[11px] text-neutral-500 max-w-xs mx-auto">
                              {scannerError || 'Please allow camera access in your browser to scan patient QR code slips.'}
                            </p>
                          </div>
                          <div className="pt-2 flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setScannerError(null)
                                setCameraRetryKey((k) => k + 1)
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <RefreshCcw className="h-3.5 w-3.5" />
                              <span>Retry Camera</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setScannerTab('manual')}
                              className="px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-semibold text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                              Use Code / Gun
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative w-full h-64 bg-black rounded-2xl overflow-hidden flex items-center justify-center shadow-inner">
                          <video
                            ref={videoRef}
                            playsInline
                            autoPlay
                            muted
                            className="w-full h-full object-cover"
                          />
                          <canvas ref={canvasRef} className="hidden" />

                          {/* Interactive Reticle with Animated Scanning Bar */}
                          <div className="absolute inset-0 m-6 border-2 border-dashed border-sky-400/90 rounded-2xl pointer-events-none flex flex-col items-center justify-between p-3 overflow-hidden">
                            <div className="w-full h-0.5 bg-sky-400 shadow-[0_0_8px_#38bdf8] animate-pulse" />
                            <span className="text-[10px] bg-black/70 text-sky-200 px-2.5 py-0.5 rounded-full backdrop-blur-xs font-medium">
                              Aim camera at OPD Token QR code
                            </span>
                          </div>

                          {/* Camera Flip Button (Front / Back on Mobile) */}
                          <button
                            type="button"
                            onClick={() => setCameraFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
                            className="absolute top-2 right-2 p-2 rounded-xl bg-black/60 text-white hover:bg-black/80 backdrop-blur-xs transition-colors cursor-pointer border border-white/10"
                            title="Switch Camera (Front / Back)"
                          >
                            <FlipHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      <p className="text-[11px] text-neutral-500">
                        Works with any device camera. Once detected, the patient record opens automatically.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* STAFF PATIENT INSIGHTS MODAL                                        */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {insightsModalAppt && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setInsightsModalAppt(null)
              }}
            >
              <div
                className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] flex items-center justify-center font-bold text-xs">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                        <span>Patient Consultation Insights</span>
                      </h3>
                      <span className="font-mono text-[11px] text-neutral-500">
                        Ref: {insightsModalAppt.public_reference} · Token: {insightsModalAppt.token_number || getOpdTokenDisplay(insightsModalAppt)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInsightsModalAppt(null)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs custom-modal-scrollbar">
                  {/* Status Pill & Shift */}
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60">
                    <div>
                      <span className="text-[10px] text-neutral-500 block uppercase font-bold">Current Clinical Status</span>
                      <span className="font-extrabold text-sm text-[#0B4F9E] dark:text-sky-300 uppercase">
                        {insightsModalAppt.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="text-[10px] text-neutral-500 block uppercase font-bold">Appointment Shift</span>
                      <span className="font-bold text-xs text-neutral-800 dark:text-zinc-200">
                        {formatFriendlyDate(insightsModalAppt.appointment_date)} at {formatTime(insightsModalAppt.start_time)}
                      </span>
                    </div>
                  </div>

                  {/* Patient Profile */}
                  <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-semibold">Patient Name:</span>
                      <strong className="text-neutral-900 dark:text-zinc-100 text-sm">{insightsModalAppt.patient_name}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-semibold">Contact Phone:</span>
                      <a
                        href={`tel:${insightsModalAppt.patient_phone_e164}`}
                        className="text-[#0B4F9E] dark:text-sky-400 font-mono font-bold hover:underline"
                      >
                        {insightsModalAppt.patient_phone_e164}
                      </a>
                    </div>
                    {insightsModalAppt.is_minor && (
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500 font-semibold">Guardian:</span>
                        <strong className="text-neutral-800 dark:text-zinc-200">{insightsModalAppt.guardian_name || 'Guardian'}</strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-semibold">Doctor & Room:</span>
                      <strong className="text-neutral-900 dark:text-zinc-100">
                        {insightsModalAppt.doctor_name_snapshot} ({insightsModalAppt.room_number || 'Room 101'})
                      </strong>
                    </div>
                  </div>

                  {/* Operational Notes */}
                  {insightsModalAppt.operational_notes && (
                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider block mb-0.5">Staff Triage Notes</span>
                      <p>{insightsModalAppt.operational_notes}</p>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTokenModalAppt(insightsModalAppt)
                      setInsightsModalAppt(null)
                    }}
                    className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 text-xs font-bold hover:bg-neutral-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print Slip</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {insightsModalAppt.status !== 'checked_in' && insightsModalAppt.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await handleStaffAction(insightsModalAppt.id, 'check_in', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>Check In Patient</span>
                      </button>
                    )}

                    {insightsModalAppt.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await handleStaffAction(insightsModalAppt.id, 'complete', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Mark Complete</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setInsightsModalAppt(null)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 text-xs font-bold hover:bg-neutral-100 transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 5. DECLINE APPOINTMENT MODAL                                        */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {declineTarget && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setDeclineTarget(null)
              }}
            >
              <div
                className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span>Decline Appointment Request</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDeclineTarget(null)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmitDecline} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 text-xs custom-modal-scrollbar overscroll-contain">
                    <div className="text-xs text-neutral-600 dark:text-zinc-400 space-y-1 bg-neutral-50 dark:bg-zinc-900/60 p-3 rounded-xl border border-neutral-200 dark:border-zinc-800">
                      <p>
                        Patient: <strong className="text-neutral-900 dark:text-zinc-100">{declineTarget.patient_name}</strong>
                      </p>
                      <p>
                        Reference: <span className="font-mono text-neutral-900 dark:text-zinc-100">{declineTarget.public_reference}</span>
                      </p>
                      <p>
                        Doctor: <span className="text-neutral-900 dark:text-zinc-100">{declineTarget.doctor_name_snapshot}</span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Clinical Reason *</label>
                      <select
                        value={declinePreset}
                        onChange={(e) => setDeclinePreset(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="Doctor called for emergency duty / surgery">Doctor called for emergency duty / surgery</option>
                        <option value="Clinic capacity fully exhausted">Clinic capacity fully exhausted</option>
                        <option value="Specialty consultation requires prior diagnostic workup">Specialty consultation requires prior diagnostic workup</option>
                        <option value="Duplicate request detected">Duplicate request detected</option>
                        <option value="Other / Custom reason">Other / Custom reason</option>
                      </select>
                    </div>

                    {declinePreset === 'Other / Custom reason' && (
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Custom Reason *</label>
                        <input
                          type="text"
                          value={customDeclineReason}
                          onChange={(e) => setCustomDeclineReason(e.target.value)}
                          placeholder="Specify reason for clinical records..."
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          required
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Advice Note for Patient (Optional)</label>
                      <textarea
                        value={declineAdviceNote}
                        onChange={(e) => setDeclineAdviceNote(e.target.value)}
                        placeholder="e.g. Please visit Emergency Triage or rebook for tomorrow morning."
                        rows={2}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      />
                    </div>
                  </div>

                  <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDeclineTarget(null)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={declineSubmitting}
                      className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {declineSubmitting ? 'Declining...' : 'Confirm Decline'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 5B. STAFF CANCEL APPOINTMENT MODAL (SLOT RELEASE)                    */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {cancelTarget && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setCancelTarget(null)
              }}
            >
              <div
                className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span>Cancel Appointment & Release Slot</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCancelTarget(null)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmitCancel} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs custom-modal-scrollbar overscroll-contain">
                    <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 space-y-1">
                      <p className="font-bold flex items-center gap-1.5 text-[11px]">
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>Releasing Slot Back to Public Availability</span>
                      </p>
                      <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                        Cancelling this appointment will immediately return the consultation time slot back to available status for other patients to book online or at reception.
                      </p>
                    </div>

                    <div className="text-xs text-neutral-600 dark:text-zinc-400 space-y-1 bg-neutral-50 dark:bg-zinc-900/60 p-3.5 rounded-2xl border border-neutral-200 dark:border-zinc-800">
                      <p>
                        Patient: <strong className="text-neutral-900 dark:text-zinc-100">{cancelTarget.patient_name}</strong>
                      </p>
                      <p>
                        Reference: <span className="font-mono text-neutral-900 dark:text-zinc-100">{cancelTarget.public_reference}</span>
                      </p>
                      <p>
                        Doctor: <span className="text-neutral-900 dark:text-zinc-100">{cancelTarget.doctor_name_snapshot}</span>
                      </p>
                      <p>
                        Date & Time: <span className="text-neutral-900 dark:text-zinc-100">{cancelTarget.appointment_date} at {formatTime(cancelTarget.start_time)}</span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1.5">
                        Cancellation Reason *
                      </label>
                      <select
                        value={cancelPreset}
                        onChange={(e) => setCancelPreset(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 text-xs focus:ring-2 focus:ring-[#0B4F9E]"
                      >
                        <option value="Patient requested cancellation">Patient requested cancellation</option>
                        <option value="Doctor emergency OT / Surgery call">Doctor emergency OT / Surgery call</option>
                        <option value="Patient unreachable / did not confirm">Patient unreachable / did not confirm</option>
                        <option value="Rescheduled to alternate date/time">Rescheduled to alternate date/time</option>
                        <option value="Duplicate booking created in error">Duplicate booking created in error</option>
                        <option value="Other / Custom reason">Other / Custom reason</option>
                      </select>
                    </div>

                    {cancelPreset === 'Other / Custom reason' && (
                      <div>
                        <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1.5">
                          Specify Custom Reason *
                        </label>
                        <input
                          type="text"
                          value={customCancelReason}
                          onChange={(e) => setCustomCancelReason(e.target.value)}
                          placeholder="State reason for hospital audit records..."
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 text-xs focus:ring-2 focus:ring-[#0B4F9E]"
                          required
                        />
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCancelTarget(null)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-xs"
                    >
                      Dismiss
                    </button>
                    <button
                      type="submit"
                      disabled={cancelSubmitting}
                      className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors cursor-pointer disabled:opacity-50 text-xs flex items-center gap-1.5"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{cancelSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 6. STAFF OPERATIONAL ADVISORY MODAL (TWO-WAY CHANNEL)               */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {advisoryTarget && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setAdvisoryTarget(null)
              }}
            >
              <div
                className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <Radio className="h-5 w-5 text-purple-600" />
                    <span>Dispatch Patient Advisory</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setAdvisoryTarget(null)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleSendAdvisory} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs custom-modal-scrollbar overscroll-contain">
                    <div className="text-xs text-neutral-600 dark:text-zinc-400 space-y-1 bg-purple-500/10 dark:bg-purple-950/30 p-3 rounded-xl border border-purple-500/20">
                      <p>
                        Target Patient: <strong className="text-neutral-900 dark:text-zinc-100">{advisoryTarget.patient_name}</strong>
                      </p>
                      <p>
                        Public Reference: <span className="font-mono font-bold text-purple-700 dark:text-purple-300">{advisoryTarget.public_reference}</span>
                      </p>
                      <p>
                        Doctor: <span className="text-neutral-900 dark:text-zinc-100">{advisoryTarget.doctor_name_snapshot}</span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1">Advisory Type</label>
                      <select
                        value={advisoryType}
                        onChange={(e) => {
                          const val = e.target.value as any
                          setAdvisoryType(val)
                          if (val === 'doctor_delay') {
                            setAdvisoryMessage(`Doctor is attending an emergency consultation and running approx ${advisoryDelayMinutes} mins behind schedule.`)
                          } else if (val === 'room_call') {
                            setAdvisoryMessage(`Room ${advisoryRoomNumber || '101'} is now ready. Please proceed inside for consultation.`)
                          } else if (val === 'vitals_check') {
                            setAdvisoryMessage(`Please proceed to the OPD Vitals Desk near Gate 2 for preliminary blood pressure & weight measurement.`)
                          } else {
                            setAdvisoryMessage('')
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                      >
                        <option value="doctor_delay">Doctor Schedule Delay (Clinical Emergency)</option>
                        <option value="room_call">Direct Room Calling Notice</option>
                        <option value="vitals_check">Pre-Consultation Vitals Screening Call</option>
                        <option value="custom">General Operational Advisory / Notice</option>
                      </select>
                    </div>

                    {advisoryType === 'doctor_delay' && (
                      <div>
                        <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1">Estimated Delay Duration</label>
                        <div className="grid grid-cols-4 gap-2">
                          {[10, 15, 30, 45].map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => {
                                setAdvisoryDelayMinutes(mins)
                                setAdvisoryMessage(`Doctor is attending an emergency consultation and running approx ${mins} mins behind schedule.`)
                              }}
                              className={cn(
                                'py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer',
                                advisoryDelayMinutes === mins
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'border-neutral-200 dark:border-zinc-700 hover:bg-neutral-100 dark:hover:bg-zinc-800'
                              )}
                            >
                              +{mins}m
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {advisoryType === 'room_call' && (
                      <div>
                        <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1">Target Consultation Room</label>
                        <input
                          type="text"
                          value={advisoryRoomNumber}
                          onChange={(e) => {
                            setAdvisoryRoomNumber(e.target.value)
                            setAdvisoryMessage(`${e.target.value} is now ready. Please proceed inside for consultation.`)
                          }}
                          placeholder="e.g. Room 104 (Floor 1)"
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-neutral-600 dark:text-zinc-400 font-semibold mb-1">Message to Display on Patient Digital Token</label>
                      <textarea
                        value={advisoryMessage}
                        onChange={(e) => setAdvisoryMessage(e.target.value)}
                        rows={3}
                        required
                        placeholder="Enter instructions for patient..."
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                      />
                      <p className="text-[10px] text-neutral-400 mt-1">
                        This notice will flash on the patient&apos;s mobile digital token pass with an auditory notification chime.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAdvisoryTarget(null)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={advisorySending || !advisoryMessage.trim()}
                      className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                    >
                      {advisorySending ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Transmitting...</span>
                        </>
                      ) : (
                        <>
                          <Radio className="h-4 w-4" />
                          <span>Transmit to Patient Pass</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* CLINIC DELAYS, OVERRUNS & DOCTOR EMERGENCY DEPARTURE MODAL          */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showDriftModal && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowDriftModal(false)
              }}
            >
              <div
                className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-neutral-900 dark:text-zinc-100">
                        Clinic Delays & Doctor Emergency
                      </h3>
                      <p className="text-[11px] text-neutral-500">
                        Dynamic schedule drift management & emergency departure triage
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDriftModal(false)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleDriftSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
                  {driftSuccessMsg && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{driftSuccessMsg}</span>
                    </div>
                  )}

                  {driftError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2.5">
                      <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <span>{driftError}</span>
                    </div>
                  )}

                  {/* 1. Doctor / Clinic Session Selection */}
                  <div>
                    <label className="block text-neutral-700 dark:text-zinc-300 font-bold mb-1.5">
                      Select Doctor & Clinic Session
                    </label>
                    {activeSessions.length === 0 ? (
                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-zinc-800 text-neutral-500 text-center">
                        No active clinic appointments currently scheduled for today.
                      </div>
                    ) : (
                      <select
                        value={driftSessionId || ''}
                        onChange={(e) => setDriftSessionId(Number(e.target.value))}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-neutral-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                      >
                        {activeSessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.doctorName} ({s.departmentName}) — {s.roomNumber} {s.delayMinutes > 0 ? `[Delayed +${s.delayMinutes}m]` : s.status === 'closed' ? '[Closed]' : '[On-Time]'}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* 2. Action Type Switcher */}
                  <div>
                    <label className="block text-neutral-700 dark:text-zinc-300 font-bold mb-1.5">
                      Operational Action
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDriftActionType('delay')}
                        className={cn(
                          'p-2.5 rounded-xl border text-left font-bold transition-all flex flex-col gap-0.5',
                          driftActionType === 'delay'
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                            : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-xs">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          <span>Doctor Late Arrival</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-normal">Cascades delay to remaining slots</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDriftActionType('overrun')}
                        className={cn(
                          'p-2.5 rounded-xl border text-left font-bold transition-all flex flex-col gap-0.5',
                          driftActionType === 'overrun'
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                            : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-xs">
                          <Activity className="h-3.5 w-3.5 text-blue-600" />
                          <span>Consultation Overrun</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-normal">Patient took &gt;15 min in room</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDriftActionType('emergency_departure')}
                        className={cn(
                          'p-2.5 rounded-xl border text-left font-bold transition-all flex flex-col gap-0.5',
                          driftActionType === 'emergency_departure'
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                            : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-xs">
                          <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                          <span>Emergency Departure</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-normal">Doctor called to OT / Urgent leave</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDriftActionType('resume')}
                        className={cn(
                          'p-2.5 rounded-xl border text-left font-bold transition-all flex flex-col gap-0.5',
                          driftActionType === 'resume'
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Resume On-Time</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-normal">Reset delay to 0 mins</span>
                      </button>
                    </div>
                  </div>

                  {/* 3. Parameters for Delay / Overrun */}
                  {(driftActionType === 'delay' || driftActionType === 'overrun') && (
                    <div className="space-y-3 p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
                      <div>
                        <label className="block text-neutral-700 dark:text-zinc-300 font-bold mb-1">
                          {driftActionType === 'delay' ? 'Doctor Late Arrival Duration' : 'Additional Overrun Minutes'}
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {[10, 15, 20, 30, 45, 60].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setDriftDelayMinutes(m)}
                              className={cn(
                                'px-3 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer',
                                driftDelayMinutes === m
                                  ? 'bg-[#0B4F9E] text-white shadow-xs'
                                  : 'bg-white dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 border border-neutral-200 dark:border-zinc-700 hover:bg-neutral-100'
                              )}
                            >
                              +{m} mins
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          min="1"
                          max="240"
                          value={driftDelayMinutes}
                          onChange={(e) => setDriftDelayMinutes(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-neutral-700 dark:text-zinc-300 font-semibold mb-1">
                          Reason / Clinical Note
                        </label>
                        <input
                          type="text"
                          value={driftDelayReason}
                          onChange={(e) => setDriftDelayReason(e.target.value)}
                          placeholder="e.g. Delayed due to heavy morning traffic / previous OT case"
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {/* 4. Parameters for Doctor Emergency Departure */}
                  {driftActionType === 'emergency_departure' && (
                    <div className="space-y-3 p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60">
                      <div className="flex items-start gap-2 text-rose-800 dark:text-rose-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        <p className="text-[11px] leading-relaxed">
                          <strong>Important Safety Protocol:</strong> Marking Emergency Departure will close this clinic session. All remaining unexamined patients today will automatically transition to <strong>&apos;needs_rescheduling&apos;</strong> with high-priority standby and priority callbacks.
                        </p>
                      </div>

                      <div>
                        <label className="block text-neutral-700 dark:text-zinc-300 font-bold mb-1">
                          Reason for Urgent Departure
                        </label>
                        <select
                          value={driftEmergencyReason}
                          onChange={(e) => setDriftEmergencyReason(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-semibold"
                        >
                          <option value="Called to Emergency OT Surgery">Called to Emergency OT Surgery</option>
                          <option value="Urgent Inpatient ICU Call">Urgent Inpatient ICU Call</option>
                          <option value="Sudden Physician Medical Illness">Sudden Physician Medical Illness</option>
                          <option value="Urgent Family Emergency">Urgent Family Emergency</option>
                          <option value="Other">Other (Custom explanation)</option>
                        </select>
                      </div>

                      {driftEmergencyReason === 'Other' && (
                        <div>
                          <label className="block text-neutral-700 dark:text-zinc-300 font-semibold mb-1">
                            Custom Emergency Reason
                          </label>
                          <input
                            type="text"
                            value={driftCustomEmergency}
                            onChange={(e) => setDriftCustomEmergency(e.target.value)}
                            placeholder="Specify reason..."
                            required
                            className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* 5. Resume Normal Schedule Notice */}
                  {driftActionType === 'resume' && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      <p className="text-[11px]">
                        This will reset clinic delay to 0 minutes and restore normal scheduled queue operations for this session.
                      </p>
                    </div>
                  )}

                  <div className="shrink-0 pt-2 border-t border-neutral-200 dark:border-zinc-800 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDriftModal(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={driftSubmitting || !driftSessionId}
                      className={cn(
                        'px-5 py-2 rounded-xl text-white font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm',
                        driftActionType === 'emergency_departure'
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : driftActionType === 'resume'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-[#0B4F9E] hover:bg-[#083c78]'
                      )}
                    >
                      {driftSubmitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : driftActionType === 'emergency_departure' ? (
                        <>
                          <AlertTriangle className="h-4 w-4" />
                          <span>Confirm Emergency Departure</span>
                        </>
                      ) : driftActionType === 'resume' ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Resume On-Time Schedule</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4" />
                          <span>Apply Schedule Delay</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Advisory Dispatch Toast Notification */}
          {advisoryToast && (
            <div className="fixed top-6 right-6 z-[300] bg-purple-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>{advisoryToast}</span>
            </div>
          )}

          {/* Action Error Toast Notification */}
          {actionErrorToast && (
            <div className="fixed top-6 right-6 z-[300] bg-rose-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-white" />
              <span>{actionErrorToast}</span>
              <button
                type="button"
                onClick={() => setActionErrorToast(null)}
                className="ml-2 hover:opacity-80 cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* PATIENT INSIGHTS MODAL (Shown upon QR Scan / Reference Lookup)      */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {insightsModalAppt && (
            <div
              className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setInsightsModalAppt(null)
              }}
            >
              <div
                className="relative w-full max-w-xl max-h-[calc(100dvh-2rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="shrink-0 p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] dark:text-sky-400 flex items-center justify-center">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base text-neutral-900 dark:text-zinc-100">
                          {insightsModalAppt.patient_name}
                        </h3>
                        <span className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border',
                          insightsModalAppt.status === 'confirmed' && 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30',
                          insightsModalAppt.status === 'checked_in' && 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30',
                          insightsModalAppt.status === 'pending_confirmation' && 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
                          insightsModalAppt.status === 'completed' && 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        )}>
                          {insightsModalAppt.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 font-mono">
                        Ref: {insightsModalAppt.public_reference} {insightsModalAppt.token_number ? `· Token: ${insightsModalAppt.token_number}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInsightsModalAppt(null)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-bold block">Consultant Doctor</span>
                      <span className="text-sm font-extrabold text-neutral-900 dark:text-zinc-100 block mt-0.5">
                        {insightsModalAppt.doctor_name_snapshot}
                      </span>
                      <span className="text-xs text-[#0B4F9E] dark:text-sky-400 font-semibold block">
                        {insightsModalAppt.department_name_snapshot}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-bold block">Assigned Clinic Room</span>
                      <span className="text-sm font-extrabold text-neutral-900 dark:text-zinc-100 block mt-0.5">
                        {insightsModalAppt.room_number || 'OPD Room 101'}
                      </span>
                      <span className="text-xs text-neutral-500 block">
                        Floor 1 · Block A
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-bold block">Consultation Date</span>
                      <span className="text-xs font-bold text-neutral-800 dark:text-zinc-200 block mt-0.5">
                        {insightsModalAppt.appointment_date}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-bold block">Scheduled Slot</span>
                      <span className="text-xs font-bold text-neutral-800 dark:text-zinc-200 block mt-0.5">
                        {formatTime(insightsModalAppt.start_time)}
                      </span>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] text-neutral-400 uppercase font-bold block">Patient Phone</span>
                      <span className="text-sm font-mono font-bold text-neutral-900 dark:text-zinc-100 block mt-0.5">
                        {insightsModalAppt.patient_phone_e164}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${insightsModalAppt.patient_phone_e164}`}
                        className="px-3 py-1.5 rounded-xl bg-neutral-200 dark:bg-zinc-800 hover:bg-neutral-300 dark:hover:bg-zinc-700 text-neutral-800 dark:text-zinc-200 font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#0B4F9E]" />
                        <span>Call</span>
                      </a>
                      <a
                        href={getWhatsAppUrl(insightsModalAppt)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  {/* Notes / Special Triage & Accessibility */}
                  {Array.isArray(insightsModalAppt.accessibility_needs) && insightsModalAppt.accessibility_needs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B4F9E] dark:text-sky-400">
                        <Accessibility className="w-3.5 h-3.5" /> Assistance:
                      </span>
                      {insightsModalAppt.accessibility_needs.map((k) => (
                        <span key={k} className="px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-[#052E5C] dark:text-sky-200 text-[11px] font-semibold">
                          {ACCESSIBILITY_OPTIONS.find((o) => o.key === k)?.en || k}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="p-3 rounded-2xl bg-neutral-100/80 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1.5 text-neutral-700 dark:text-zinc-200">
                        <Flag className="w-3.5 h-3.5 text-amber-500" />
                        Priority Triage (Audited)
                      </span>
                      {insightsModalAppt.priority_flag && (
                        <button
                          type="button"
                          onClick={async () => {
                            await handleStaffAction(insightsModalAppt.id, 'priority_flag', insightsModalAppt, { priority_flag: false })
                            setInsightsModalAppt({ ...insightsModalAppt, priority_flag: false, priority_reason: null })
                          }}
                          className="text-rose-600 hover:underline cursor-pointer"
                        >
                          Clear Flag
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRIORITY_REASON_OPTIONS.map((pr) => (
                        <button
                          key={pr.key}
                          type="button"
                          onClick={async () => {
                            setPriorityPickerReason(pr.en)
                            await handleStaffAction(insightsModalAppt.id, 'priority_flag', insightsModalAppt, { priority_flag: true, priority_reason: pr.en })
                            setInsightsModalAppt({ ...insightsModalAppt, priority_flag: true, priority_reason: pr.en })
                          }}
                          className={cn(
                            'px-2.5 py-1 rounded-full border text-[10px] font-semibold cursor-pointer',
                            insightsModalAppt.priority_reason === pr.en || priorityPickerReason === pr.en
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-white dark:bg-zinc-800 border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300'
                          )}
                        >
                          {pr.en}
                        </button>
                      ))}
                    </div>
                  </div>
                  {insightsModalAppt.operational_notes && (
                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200">
                      <span className="font-bold block mb-1">Operational & Triage Notes:</span>
                      <p className="leading-relaxed">{insightsModalAppt.operational_notes}</p>
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="shrink-0 p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCallPatient(insightsModalAppt)}
                      className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 text-neutral-800 dark:text-zinc-200 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4 text-[#0B4F9E]" />
                      <span>Call</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStaffAction(insightsModalAppt.id, 'recall', insightsModalAppt)}
                      className="px-3 py-2 rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/30 text-[#0B4F9E] dark:text-sky-300 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Recall</span>
                    </button>
                    {insightsModalAppt.status === 'on_hold' ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleStaffAction(insightsModalAppt.id, 'resume', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-3 py-2 rounded-xl border border-emerald-400 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </button>
                    ) : ['confirmed', 'checked_in', 'pending_confirmation'].includes(insightsModalAppt.status) ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleStaffAction(insightsModalAppt.id, 'hold', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-3 py-2 rounded-xl border border-amber-400 text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>Hold</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        handleStaffAction(insightsModalAppt.id, 'skip_requeue', insightsModalAppt)
                        setInsightsModalAppt(null)
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Skip +15m</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTokenModalAppt(insightsModalAppt)
                        setInsightsModalAppt(null)
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 text-neutral-800 dark:text-zinc-200 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="h-4 w-4 text-neutral-600" />
                      <span>Print Slip</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {insightsModalAppt.status === 'pending_confirmation' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleStaffAction(insightsModalAppt.id, 'confirm', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-sm cursor-pointer"
                      >
                        Accept &amp; Issue Token
                      </button>
                    )}

                    {insightsModalAppt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleStaffAction(insightsModalAppt.id, 'check_in', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>Check-In Patient</span>
                      </button>
                    )}

                    {insightsModalAppt.status === 'checked_in' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleStaffAction(insightsModalAppt.id, 'complete', insightsModalAppt)
                          setInsightsModalAppt(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Mark Completed</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setInsightsModalAppt(null)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 font-bold hover:bg-neutral-100 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <ClinicDelayModal
            open={showDelayModal}
            onClose={() => setShowDelayModal(false)}
            buildings={liveBuildings}
            doctors={Array.from(new Map(roster.filter((r) => r.doctor_id).map((r) => [r.doctor_id!, { id: r.doctor_id!, name: r.doctor_name_snapshot, department_name: r.department_name_snapshot }])).values())}
            activeDelays={clinicDelays}
            waitingPhones={roster.filter((r) => ['confirmed', 'checked_in'].includes(r.status)).map((r) => ({ token: r.token_number || r.public_reference, phone: r.patient_phone_e164, doctorName: r.doctor_name_snapshot }))}
            onUpdated={(next) => setClinicDelays(next)}
          />

          <ShiftHandoverModal
            open={showHandoverModal}
            onClose={() => setShowHandoverModal(false)}
            rows={roster}
            staffName={currentUser?.name || 'Operator'}
            counterLabel={counterLabel}
            buildingFilter={buildingFilter}
          />

          {showShortcutsModal && (
            <div
              className="fixed inset-0 z-[9999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
              role="dialog"
              aria-modal="true"
              aria-label="Desk Keyboard Shortcuts"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowShortcutsModal(false)
              }}
            >
              <div
                className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 overflow-hidden text-xs shadow-2xl my-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-zinc-800 bg-neutral-50/95 dark:bg-zinc-900/95 flex items-center justify-between">
                  <span className="font-extrabold text-sm text-neutral-900 dark:text-white inline-flex items-center gap-2"><Keyboard className="w-4 h-4 text-[#0B4F9E]" /> Desk Keyboard Shortcuts</span>
                  <button type="button" onClick={() => setShowShortcutsModal(false)} aria-label="Close shortcuts" className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-zinc-800 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
                <div className="p-5 space-y-3">
                  <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
                    {[
                      ['N', 'Call next waiting token'],
                      ['W', 'Open Walk-In Desk'],
                      ['B', 'Open Buildings & Tokens'],
                      ['S', 'Open Shift Summary'],
                      ['L', 'Broadcast Delay Alert'],
                      ['?', 'Show / hide shortcuts'],
                      ['Esc', 'Close open modal'],
                    ].map(([k, desc]) => (
                      <div key={k} className="py-2 flex items-center justify-between gap-2">
                        <span className="text-neutral-600 dark:text-zinc-300">{desc}</span>
                        <kbd className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-zinc-800 border border-neutral-300 dark:border-zinc-700 font-mono font-bold text-[11px]">{k}</kbd>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-neutral-200 dark:border-zinc-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowShortcutsModal(false)}
                      className="px-4 py-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-200 font-semibold cursor-pointer hover:bg-neutral-50 dark:hover:bg-zinc-800"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </PageLayout>
  )
}

export default function StaffAppointmentsPortal() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C]" />}>
      <StaffAppointmentsPortalContent />
    </React.Suspense>
  )
}
