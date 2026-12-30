'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  User,
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  PlusCircle,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
  FileText,
  UserCheck,
  Building,
  PhoneCall,
  History,
  AlertOctagon,
  ChevronRight,
  ChevronLeft,
  Search,
  Filter,
  Grid,
  List,
  Printer,
  ShieldCheck,
  Lock,
  LogOut,
  Phone,
  MessageSquare,
  Eye,
  EyeOff,
  AlertCircle,
  Copy,
  Trash2,
  Plus,
  Sparkles,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Pencil,
} from 'lucide-react'
import { PageLayout } from '@/components/layout/PageLayout'
import { StudioImageEditor } from '@/components/admin/StudioImageEditor'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'

export interface ReviseShiftInstance {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
  roomNumber: string
  capacity: number
}

interface ClinicSessionItem {
  id: number
  session_code: string
  revision_number: number
  parent_session_id: number | null
  doctor_id: number | null
  doctor_name_snapshot: string
  department_id: number | null
  department_name_snapshot: string
  facility_name_snapshot: string
  room_number: string
  day_of_week: number
  start_time: string
  end_time: string
  capacity_per_slot: number
  slot_duration_minutes: number
  booking_mode: string
  status: string
  schedule_status: string
  approval_status: string
  effective_from: string
  effective_to: string | null
  change_reason: string | null
  created_by: string | null
  approved_by: string | null
  version: number
  active_exceptions?: any[]
}

interface DisruptedAppointment {
  id: string
  public_reference: string
  patient_name: string
  patient_phone_e164: string
  appointment_date: string
  start_time: string
  status: string
  disruption_reason: string | null
  followup_status: string
  followup_due_at: string | null
  doctor_name_snapshot: string
  department_name_snapshot: string
}

interface ImpactPreviewData {
  session_id: number
  session_code: string
  doctor_name: string
  effective_from: string
  effective_to?: string | null
  proposed_start_time: string
  proposed_end_time: string
  proposed_day_of_week: number
  proposed_capacity: number
  current_start_time: string
  current_end_time: string
  current_day_of_week: number
  current_capacity: number
  affected_pending_count: number
  affected_confirmed_count: number
  unaffected_count: number
  affected_appointments: Array<{
    id: string
    public_reference: string
    patient_name: string
    patient_phone_e164: string
    appointment_date: string
    start_time: string
    status: string
    reason_affected: string
  }>
  capacity_delta: number
  overlap_conflicts?: Array<{
    conflict_type: 'doctor_busy' | 'room_occupied' | 'internal_overlap'
    conflicting_session_code?: string
    conflicting_time: string
    message: string
  }>
  warnings?: string[]
}

interface StaffSession {
  id: string
  name: string
  role: string
}

export default function DynamicScheduleManagementPage() {
  const params = useParams()
  const router = useRouter()
  const locale = (params?.locale as string) || 'en'
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  // Operational Guard: Schedule management is centralized exclusively in CMS (/admin/schedule-manager)
  // Set to true to re-enable the schedule manager UI within the appointment portal without rebuilding.
  const PORTAL_SCHEDULE_MANAGER_ENABLED = false

  useEffect(() => {
    if (!PORTAL_SCHEDULE_MANAGER_ENABLED) {
      router.replace('/raazi-operations/schedule-manager')
    }
  }, [router, PORTAL_SCHEDULE_MANAGER_ENABLED])

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [currentUser, setCurrentUser] = useState<StaffSession | null>(null)
  const [loginStaffId, setLoginStaffId] = useState('reception-desk-1')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const [loginLoading, setLoginLoading] = useState(false)

  // Core Data State
  const [activeTab, setActiveTab] = useState<'sessions' | 'disrupted' | 'exceptions' | 'unconfigured'>('sessions')
  const [sessions, setSessions] = useState<ClinicSessionItem[]>([])
  const [disruptedAppts, setDisruptedAppts] = useState<DisruptedAppointment[]>([])
  const [exceptions, setExceptions] = useState<any[]>([])
  const [allDoctors, setAllDoctors] = useState<any[]>([])
  const [allDepartments, setAllDepartments] = useState<any[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // CMS Doctor Details Map (for status tags, photos, Urdu names, PM&DC, etc.)
  const [adminDoctors, setAdminDoctors] = useState<any[]>([])
  const [cmsDepartments, setCmsDepartments] = useState<any[]>([])
  const [cmsSpecialties, setCmsSpecialties] = useState<any[]>([])

  // Doctor Profile & Imagery Edit Modal State
  const [editDoctorModalOpen, setEditDoctorModalOpen] = useState(false)
  const [selectedDoctorForEdit, setSelectedDoctorForEdit] = useState<any | null>(null)
  const [editFormNameEn, setEditFormNameEn] = useState('')
  const [editFormNameUr, setEditFormNameUr] = useState('')
  const [editFormDesignation, setEditFormDesignation] = useState('')
  const [editFormPmdc, setEditFormPmdc] = useState('')
  const [editFormRoom, setEditFormRoom] = useState('')
  const [editFormDeptId, setEditFormDeptId] = useState<number | null>(null)
  const [editFormSpecId, setEditFormSpecId] = useState<number | null>(null)
  const [editFormAvatarUrl, setEditFormAvatarUrl] = useState('')
  const [editFormCardUrl, setEditFormCardUrl] = useState('')
  const [editFormStatusTags, setEditFormStatusTags] = useState<string[]>([])
  const [savingDoctorEdit, setSavingDoctorEdit] = useState(false)

  // Add Consultant Modal State
  const [addConsultantModalOpen, setAddConsultantModalOpen] = useState(false)
  const [newConsultantName, setNewConsultantName] = useState('')
  const [newConsultantNameUrdu, setNewConsultantNameUrdu] = useState('')
  const [newConsultantDeptId, setNewConsultantDeptId] = useState<number | null>(null)
  const [newConsultantSpecId, setNewConsultantSpecId] = useState<number | null>(null)
  const [newConsultantDesignation, setNewConsultantDesignation] = useState('Consultant')
  const [newConsultantPmdc, setNewConsultantPmdc] = useState('')
  const [newConsultantRoom, setNewConsultantRoom] = useState('')
  const [newConsultantAvatar, setNewConsultantAvatar] = useState('')
  const [addingConsultant, setAddingConsultant] = useState(false)

  // Quick Setup & Bulk Department Schedule Modal State
  const [quickSetupModalOpen, setQuickSetupModalOpen] = useState(false)
  const [quickSetupPreset, setQuickSetupPreset] = useState<'mf_morning' | 'mf_evening' | 'ss_morning' | 'dept_bulk'>('mf_morning')
  const [quickSetupTargetType, setQuickSetupTargetType] = useState<'doctor' | 'department'>('doctor')
  const [quickSetupDoctorId, setQuickSetupDoctorId] = useState<string>('')
  const [quickSetupDeptId, setQuickSetupDeptId] = useState<string>('')
  const [quickSetupDays, setQuickSetupDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [quickSetupStart, setQuickSetupStart] = useState<string>('08:00')
  const [quickSetupEnd, setQuickSetupEnd] = useState<string>('14:00')
  const [quickSetupRoom, setQuickSetupRoom] = useState<string>('Room 101')
  const [applyingQuickSetup, setApplyingQuickSetup] = useState(false)

  // View Mode: Cards vs Weekly Grid Matrix
  const [viewMode, setViewMode] = useState<'cards' | 'grid'>('cards')

  // Multi-dimensional Filters
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedDept, setSelectedDept] = useState<string>('all')
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all')

  // Create Session Modal State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false)
  const [newDoctorId, setNewDoctorId] = useState<string>('1')
  const [newDeptId, setNewDeptId] = useState<string>('1')
  const [newRoom, setNewRoom] = useState<string>('Room 101 (OPD Block A)')
  const [newDay, setNewDay] = useState<number>(1)
  const [newStartTime, setNewStartTime] = useState<string>('09:00')
  const [newEndTime, setNewEndTime] = useState<string>('13:00')
  const [newSlotDuration, setNewSlotDuration] = useState<number>(15)
  const [createSubmitting, setCreateSubmitting] = useState<boolean>(false)

  // Multi-Day & Multi-Instance Revision State
  const [showRevisionModal, setShowRevisionModal] = useState<boolean>(false)
  const [selectedSession, setSelectedSession] = useState<ClinicSessionItem | null>(null)
  const [revSelectedDays, setRevSelectedDays] = useState<number[]>([1])
  const [revShifts, setRevShifts] = useState<ReviseShiftInstance[]>([])
  const [revHorizon, setRevHorizon] = useState<'ongoing' | '1_month' | '3_months' | '6_months' | 'custom'>('ongoing')
  const [revEffectiveTo, setRevEffectiveTo] = useState<string>('')
  const [showAffectedDetails, setShowAffectedDetails] = useState<boolean>(false)
  const [revCopiedNotice, setRevCopiedNotice] = useState<string | null>(null)
  const [revStartTime, setRevStartTime] = useState<string>('09:00')
  const [revEndTime, setRevEndTime] = useState<string>('12:00')
  const [revDayOfWeek, setRevDayOfWeek] = useState<number>(1)
  const [revCapacity, setRevCapacity] = useState<number>(1)
  const [revRoom, setRevRoom] = useState<string>('')
  const [revEffectiveFrom, setRevEffectiveFrom] = useState<string>(() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toISOString().split('T')[0]!
  })
  const [revReason, setRevReason] = useState<string>('')
  const [previewLoading, setPreviewLoading] = useState<boolean>(false)
  const [previewData, setPreviewData] = useState<ImpactPreviewData | null>(null)
  const [submittingRevision, setSubmittingRevision] = useState<boolean>(false)

  // Urgent Disruption Modal State
  const [showUrgentModal, setShowUrgentModal] = useState<boolean>(false)
  const [urgentSession, setUrgentSession] = useState<ClinicSessionItem | null>(null)
  const [urgentDate, setUrgentDate] = useState<string>(() => new Date().toISOString().split('T')[0]!)
  const [urgentType, setUrgentType] = useState<'delayed' | 'doctor_absent' | 'session_cancelled' | 'room_unavailable'>('doctor_absent')
  const [urgentDelayMinutes, setUrgentDelayMinutes] = useState<number>(30)
  const [urgentExpectedStart, setUrgentExpectedStart] = useState<string>('')
  const [urgentReason, setUrgentReason] = useState<string>('')
  const [submittingUrgent, setSubmittingUrgent] = useState<boolean>(false)

  // Session Clone Modal State
  const [cloneSession, setCloneSession] = useState<ClinicSessionItem | null>(null)
  const [cloneDays, setCloneDays] = useState<number[]>([])
  const [cloning, setCloning] = useState<boolean>(false)

  // Disrupted Appointment Resolution Modal State
  const [resolveTarget, setResolveTarget] = useState<{ id: string; action: 'phone_contacted' | 'cancel'; patientName: string; ref: string } | null>(null)
  const [resolveNotes, setResolveNotes] = useState<string>('')
  const [submittingResolve, setSubmittingResolve] = useState<boolean>(false)

  // Global Escape key listener for all schedule modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (showCreateModal) setShowCreateModal(false)
        if (showRevisionModal) setShowRevisionModal(false)
        if (showUrgentModal) setShowUrgentModal(false)
        if (cloneSession) setCloneSession(null)
        if (editDoctorModalOpen) setEditDoctorModalOpen(false)
        if (addConsultantModalOpen) setAddConsultantModalOpen(false)
        if (quickSetupModalOpen) setQuickSetupModalOpen(false)
        if (resolveTarget) setResolveTarget(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCreateModal, showRevisionModal, showUrgentModal, cloneSession, editDoctorModalOpen, addConsultantModalOpen, quickSetupModalOpen, resolveTarget])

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

  // Staff Login Handler
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!loginStaffId || !loginPassword) {
      setLoginError('Staff ID and Password are required.')
      return
    }

    setLoginLoading(true)
    setLoginError(null)

    try {
      const result = await safeApiFetch('/api/appointments/staff/login', {
        method: 'POST',
        body: JSON.stringify({
          staffId: loginStaffId.trim(),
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
      fetchData()
    } catch (err: any) {
      setLoginError(err?.message || 'Authentication error')
    } finally {
      setLoginLoading(false)
    }
  }

  // Logout Handler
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
    setSessions([])
  }

  function handleFillDemo() {
    setLoginStaffId('reception-desk-1')
    setLoginError(null)
  }

  // Load schedule data
  const fetchData = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const staffHeaders = getStaffAuthBearerHeaders()
      const now = Date.now()
      const [res, docRes, adminDocRes] = await Promise.all([
        fetch(`/api/appointments/staff/schedule?t=${now}`, { credentials: 'include', headers: staffHeaders, cache: 'no-store' }),
        fetch(`/api/appointments/doctors?t=${now}`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch(`/api/admin/schedule/doctors?t=${now}`, { credentials: 'include', headers: staffHeaders, cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ])

      const data = await res.json().catch(() => null)
      if (data && data.success) {
        setSessions(data.sessions || [])
        setDisruptedAppts(data.disruptedAppointments || [])
        setExceptions(data.exceptions || [])
        setIsAuthenticated(true)
        if (data.staff) setCurrentUser(data.staff)
      } else if (res.status === 401) {
        setIsAuthenticated(false)
        setSessions([])
        return
      } else {
        throw new Error(data?.error || 'Failed to load schedule data')
      }

      if (adminDocRes && adminDocRes.doctors && adminDocRes.doctors.length > 0) {
        setAdminDoctors(adminDocRes.doctors)
        if (adminDocRes.departments) setCmsDepartments(adminDocRes.departments)
        if (adminDocRes.specialties) setCmsSpecialties(adminDocRes.specialties)
        const mapped = adminDocRes.doctors.map((d: any) => ({
          id: d.id,
          name: d.name,
          slug: d.slug,
          department_id: d.department?.id || null,
          department_name: d.department?.name || 'Consultant OPD',
          department_slug: d.department?.slug || 'consultant-opd',
          active_slots: 0,
        }))
        setAllDoctors(mapped)
        if (adminDocRes.departments) setAllDepartments(adminDocRes.departments.map((dep: any) => ({
          id: dep.id,
          slug: dep.slug,
          name_en: dep.name,
        })))
      } else if (docRes && docRes.doctors) {
        setAllDoctors(docRes.doctors)
        if (docRes.departments) setAllDepartments(docRes.departments)
      }
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Map of Doctor ID -> Full Admin Doctor Record
  const doctorDetailsMap = useMemo(() => {
    const map = new Map<number, any>()
    for (const d of adminDoctors) {
      map.set(d.id, d)
    }
    return map
  }, [adminDoctors])

  useEffect(() => {
    if (isAuthenticated) {
      fetchData()
    }
  }, [isAuthenticated, fetchData])

  // Unique departments for filter
  const uniqueDepartments = useMemo(() => {
    const set = new Set<string>()
    sessions.forEach((s) => {
      if (s.department_name_snapshot) set.add(s.department_name_snapshot)
    })
    allDoctors.forEach((d) => {
      if (d.department_name) set.add(d.department_name)
    })
    return Array.from(set).sort()
  }, [sessions, allDoctors])

  // Configured & Unconfigured Doctors Computation (String ID normalization)
  const configuredDoctorIds = useMemo(() => {
    const set = new Set<string>()
    sessions.forEach((s) => {
      if (s.doctor_id !== null && s.doctor_id !== undefined) {
        set.add(String(s.doctor_id))
      }
    })
    return set
  }, [sessions])

  const unconfiguredDoctors = useMemo(() => {
    return allDoctors.filter((d) => !configuredDoctorIds.has(String(d.id)))
  }, [allDoctors, configuredDoctorIds])

  const filteredUnconfiguredDoctors = useMemo(() => {
    return unconfiguredDoctors.filter((d) => {
      const matchesDept = selectedDept === 'all' || d.department_name === selectedDept
      const matchesSearch =
        searchQuery.trim() === '' ||
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.department_name.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesDept && matchesSearch
    })
  }, [unconfiguredDoctors, selectedDept, searchQuery])

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesDept = selectedDept === 'all' || s.department_name_snapshot === selectedDept
      const matchesDay = selectedDay === 'all' || s.day_of_week === selectedDay
      const matchesSearch =
        searchQuery.trim() === '' ||
        s.doctor_name_snapshot.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.room_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.session_code.toLowerCase().includes(searchQuery.toLowerCase())

      return matchesDept && matchesDay && matchesSearch
    })
  }, [sessions, selectedDept, selectedDay, searchQuery])

  // Weekly Grid Grouping: Day of Week (0 = Sun, 1 = Mon, ..., 6 = Sat)
  const daysOfWeek = [
    { idx: 1, name: 'Monday', short: 'Mon' },
    { idx: 2, name: 'Tuesday', short: 'Tue' },
    { idx: 3, name: 'Wednesday', short: 'Wed' },
    { idx: 4, name: 'Thursday', short: 'Thu' },
    { idx: 5, name: 'Friday', short: 'Fri' },
    { idx: 6, name: 'Saturday', short: 'Sat' },
    { idx: 0, name: 'Sunday', short: 'Sun' },
  ]

  // Room Conflict Detection Memo
  const conflictsBySessionId = useMemo(() => {
    const conflictSet = new Set<number>()
    for (let i = 0; i < sessions.length; i++) {
      for (let j = i + 1; j < sessions.length; j++) {
        const a = sessions[i]!
        const b = sessions[j]!
        if (
          a.day_of_week === b.day_of_week &&
          a.room_number &&
          b.room_number &&
          a.room_number.trim().toLowerCase() === b.room_number.trim().toLowerCase() &&
          a.id !== b.id
        ) {
          if (a.start_time < b.end_time && a.end_time > b.start_time) {
            conflictSet.add(a.id)
            conflictSet.add(b.id)
          }
        }
      }
    }
    return conflictSet
  }, [sessions])

  // Create Session Room Conflict Pre-check
  const newSessionConflict = useMemo(() => {
    if (!showCreateModal) return null
    return sessions.find((s) => {
      if (s.day_of_week !== Number(newDay)) return false
      if (!s.room_number || !newRoom) return false
      const roomMatch = s.room_number.trim().toLowerCase() === newRoom.trim().toLowerCase()
      if (!roomMatch) return false
      return s.start_time < newEndTime && s.end_time > newStartTime
    })
  }, [showCreateModal, sessions, newDay, newRoom, newStartTime, newEndTime])

  // Total Weekly Consultation Capacity Memo
  const totalWeeklyCapacity = useMemo(() => {
    return sessions.reduce((sum, s) => {
      const startParts = (s.start_time || '09:00').split(':').map(Number)
      const endParts = (s.end_time || '13:00').split(':').map(Number)
      const durMinutes = Math.max(0, ((endParts[0] ?? 0) * 60 + (endParts[1] ?? 0)) - ((startParts[0] ?? 0) * 60 + (startParts[1] ?? 0)))
      const slots = Math.max(1, Math.floor(durMinutes / (s.slot_duration_minutes || 15)))
      return sum + (slots * (s.capacity_per_slot || 1))
    }, 0)
  }, [sessions])

  // Clone Session to Other Days Handler
  async function handleCloneSession(e: React.FormEvent) {
    e.preventDefault()
    if (!cloneSession || cloneDays.length === 0) return
    setCloning(true)
    setErrorMsg(null)
    try {
      for (const day of cloneDays) {
        const res = await fetch('/api/appointments/staff/schedule/create', {
          method: 'POST',
          credentials: 'include',
          headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            doctorId: cloneSession.doctor_id,
            departmentId: cloneSession.department_id,
            roomNumber: cloneSession.room_number,
            dayOfWeek: day,
            startTime: cloneSession.start_time,
            endTime: cloneSession.end_time,
            slotDurationMinutes: cloneSession.slot_duration_minutes,
          }),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to clone session')
        }
      }
      setCloneSession(null)
      setCloneDays([])
      setSuccessMsg(`Session cloned to ${cloneDays.length} additional days successfully.`)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to clone session')
    } finally {
      setCloning(false)
    }
  }

  // Create Session Handler
  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault()
    setCreateSubmitting(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/appointments/staff/schedule/create', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          doctorId: newDoctorId,
          departmentId: newDeptId,
          roomNumber: newRoom,
          dayOfWeek: newDay,
          startTime: `${newStartTime}:00`,
          endTime: `${newEndTime}:00`,
          slotDurationMinutes: newSlotDuration,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create clinic session')
      }

      setSuccessMsg(data.message)
      setShowCreateModal(false)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setCreateSubmitting(false)
    }
  }

  // Toggle Doctor Clinical Status Tag (Intraday persistence & auto-removal next day)
  async function handleToggleStatusTag(doctorId: number | null | undefined, tagKey: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation()
    if (!doctorId) return
    const doc = adminDoctors.find((d) => d.id === doctorId)
    if (!doc) return

    const currentTags = Array.isArray(doc.statusTags) ? [...doc.statusTags] : []
    const newTags = currentTags.includes(tagKey)
      ? currentTags.filter((t) => t !== tagKey)
      : [...currentTags, tagKey]

    // Optimistic local update
    setAdminDoctors((prev) =>
      prev.map((d) => (d.id === doctorId ? { ...d, statusTags: newTags } : d))
    )

    try {
      const res = await fetch('/api/admin/schedule/batch-save', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          doctors: [
            {
              id: doctorId,
              statusTags: newTags,
              opdSchedule: doc.opdSchedule || [],
            },
          ],
        }),
      })

      const resData = await res.json()
      if (!res.ok || !resData.success) {
        // Rollback on failure
        setAdminDoctors((prev) =>
          prev.map((d) => (d.id === doctorId ? { ...d, statusTags: currentTags } : d))
        )
        setErrorMsg(resData.error || 'Failed to update status tag')
      } else {
        setSuccessMsg(`Status tag updated for ${doc.name}`)
      }
    } catch (err: any) {
      setAdminDoctors((prev) =>
        prev.map((d) => (d.id === doctorId ? { ...d, statusTags: currentTags } : d))
      )
      setErrorMsg(err.message || 'Failed to update status tag')
    }
  }

  // Open Edit Doctor Profile & Imagery Modal
  function handleOpenEditDoctor(docId: number | null | undefined) {
    if (!docId) return
    const doc = adminDoctors.find((d) => d.id === docId)
    if (!doc) return
    setSelectedDoctorForEdit(doc)
    setEditFormNameEn(doc.name || '')
    setEditFormNameUr(doc.nameUrdu || '')
    setEditFormDesignation(doc.designation || 'Consultant')
    setEditFormPmdc(doc.pmdc || '')
    setEditFormRoom(doc.appointmentNote?.replace(/^Room:\s*/i, '') || '')
    setEditFormDeptId(doc.department?.id || null)
    setEditFormSpecId(doc.specialty?.id || null)
    setEditFormAvatarUrl(doc.imageUrl || '')
    setEditFormCardUrl(doc.cardImageUrl || '')
    setEditFormStatusTags(Array.isArray(doc.statusTags) ? doc.statusTags : [])
    setEditDoctorModalOpen(true)
  }

  // Save Doctor Profile & Imagery
  async function handleSaveDoctorEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedDoctorForEdit) return
    setSavingDoctorEdit(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/admin/schedule/batch-save', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          doctors: [
            {
              id: selectedDoctorForEdit.id,
              name: editFormNameEn.trim(),
              nameUrdu: editFormNameUr.trim(),
              designation: editFormDesignation.trim() || null,
              pmdc: editFormPmdc.trim() || null,
              appointmentNote: editFormRoom.trim() ? `Room: ${editFormRoom.trim()}` : null,
              department: editFormDeptId,
              specialty: editFormSpecId,
              imageUrl: editFormAvatarUrl.trim() || null,
              cardImageUrl: editFormCardUrl.trim() || null,
              statusTags: editFormStatusTags,
              opdSchedule: selectedDoctorForEdit.opdSchedule || [],
            },
          ],
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save doctor profile')
      }

      setSuccessMsg(`Doctor profile saved for ${editFormNameEn}`)
      setEditDoctorModalOpen(false)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving doctor profile')
    } finally {
      setSavingDoctorEdit(false)
    }
  }

  // Add Consultant to Database
  async function handleAddConsultant(e: React.FormEvent) {
    e.preventDefault()
    if (!newConsultantName.trim()) return
    setAddingConsultant(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/admin/schedule/create-doctor', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: newConsultantName.trim(),
          nameUrdu: newConsultantNameUrdu.trim() || null,
          department: newConsultantDeptId,
          specialty: newConsultantSpecId,
          designation: newConsultantDesignation.trim() || 'Consultant',
          pmdc: newConsultantPmdc.trim() || null,
          room: newConsultantRoom.trim() || null,
          imageUrl: newConsultantAvatar.trim() || null,
          isActive: true,
          opdSchedule: [],
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create consultant')
      }

      setSuccessMsg(`Consultant "${newConsultantName}" added to hospital roster!`)
      setAddConsultantModalOpen(false)
      setNewConsultantName('')
      setNewConsultantNameUrdu('')
      setNewConsultantPmdc('')
      setNewConsultantRoom('')
      setNewConsultantAvatar('')
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating consultant')
    } finally {
      setAddingConsultant(false)
    }
  }

  // Open Quick Preset
  function handleOpenQuickPreset(preset: 'mf_morning' | 'mf_evening' | 'ss_morning' | 'dept_bulk') {
    setQuickSetupPreset(preset)
    if (preset === 'mf_morning') {
      setQuickSetupDays([1, 2, 3, 4, 5])
      setQuickSetupStart('08:00')
      setQuickSetupEnd('14:00')
      setQuickSetupTargetType('doctor')
    } else if (preset === 'mf_evening') {
      setQuickSetupDays([1, 2, 3, 4, 5])
      setQuickSetupStart('14:00')
      setQuickSetupEnd('22:00')
      setQuickSetupTargetType('doctor')
    } else if (preset === 'ss_morning') {
      setQuickSetupDays([6, 0])
      setQuickSetupStart('09:00')
      setQuickSetupEnd('13:00')
      setQuickSetupTargetType('doctor')
    } else if (preset === 'dept_bulk') {
      setQuickSetupDays([1, 2, 3, 4, 5])
      setQuickSetupStart('08:00')
      setQuickSetupEnd('14:00')
      setQuickSetupTargetType('department')
    }
    setQuickSetupModalOpen(true)
  }

  // Apply Quick Setup / Bulk Department Schedule
  async function handleApplyQuickSetup(e: React.FormEvent) {
    e.preventDefault()
    setApplyingQuickSetup(true)
    setErrorMsg(null)

    try {
      const targetDoctorIds: number[] = []

      if (quickSetupTargetType === 'department') {
        const deptIdNum = Number(quickSetupDeptId)
        const docsInDept = allDoctors.filter((d) => d.department_id === deptIdNum)
        if (docsInDept.length === 0) {
          throw new Error('No doctors found in the selected department')
        }
        targetDoctorIds.push(...docsInDept.map((d) => Number(d.id)))
      } else {
        if (!quickSetupDoctorId) {
          throw new Error('Please select a doctor')
        }
        targetDoctorIds.push(Number(quickSetupDoctorId))
      }

      for (const docId of targetDoctorIds) {
        const docObj = allDoctors.find((d) => Number(d.id) === docId)
        for (const day of quickSetupDays) {
          await fetch('/api/appointments/staff/schedule/create', {
            method: 'POST',
            credentials: 'include',
            headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              doctorId: docId,
              departmentId: docObj?.department_id || 1,
              roomNumber: quickSetupRoom || 'Room 101',
              dayOfWeek: day,
              startTime: `${quickSetupStart}:00`,
              endTime: `${quickSetupEnd}:00`,
              slotDurationMinutes: 15,
            }),
          })
        }
      }

      setSuccessMsg(`Schedule applied for ${targetDoctorIds.length} doctor(s) across ${quickSetupDays.length} day(s).`)
      setQuickSetupModalOpen(false)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message || 'Error applying quick setup')
    } finally {
      setApplyingQuickSetup(false)
    }
  }

  // Open Revision Modal (Multi-Day & Multi-Instance)
  function handleOpenRevision(s: ClinicSessionItem) {
    setSelectedSession(s)
    
    // Check if consultant has existing approved sessions across the week to preload full schedule
    const docSessions = sessions.filter(
      (other) => other.doctor_id === s.doctor_id && other.schedule_status === 'approved' && other.status === 'active'
    )

    let initialShifts: ReviseShiftInstance[] = []
    let initialDays: number[] = []

    if (docSessions.length > 0) {
      initialShifts = docSessions.map((other, idx) => ({
        id: `shift_${other.id}_${idx}_${Date.now()}`,
        dayOfWeek: other.day_of_week,
        startTime: other.start_time.slice(0, 5),
        endTime: other.end_time.slice(0, 5),
        roomNumber: other.room_number || s.room_number || 'Room 101',
        capacity: other.capacity_per_slot || 1,
      }))
      initialDays = Array.from(new Set(docSessions.map((d) => d.day_of_week))).sort((a, b) => a - b)
    } else {
      initialShifts = [
        {
          id: `shift_initial_${Date.now()}`,
          dayOfWeek: s.day_of_week,
          startTime: s.start_time.slice(0, 5),
          endTime: s.end_time.slice(0, 5),
          roomNumber: s.room_number || 'Room 101',
          capacity: s.capacity_per_slot || 1,
        },
      ]
      initialDays = [s.day_of_week]
    }

    setRevShifts(initialShifts)
    setRevSelectedDays(initialDays)
    setRevStartTime(s.start_time.slice(0, 5))
    setRevEndTime(s.end_time.slice(0, 5))
    setRevDayOfWeek(s.day_of_week)
    setRevCapacity(s.capacity_per_slot || 1)
    setRevRoom(s.room_number || 'Room 101')
    setRevHorizon('ongoing')
    setRevEffectiveTo('')
    setRevReason('')
    setPreviewData(null)
    setShowAffectedDetails(false)
    setRevCopiedNotice(null)
    setShowRevisionModal(true)
  }

  function toggleRevDay(dayIdx: number) {
    if (revSelectedDays.includes(dayIdx)) {
      if (revSelectedDays.length === 1) return // Keep at least one active day
      setRevSelectedDays((prev) => prev.filter((d) => d !== dayIdx))
      setRevShifts((prev) => prev.filter((s) => s.dayOfWeek !== dayIdx))
    } else {
      setRevSelectedDays((prev) => [...prev, dayIdx].sort((a, b) => a - b))
      const template = revShifts[0] || {
        startTime: '09:00',
        endTime: '13:00',
        roomNumber: 'Room 101',
        capacity: 1,
      }
      setRevShifts((prev) => [
        ...prev,
        {
          id: `shift_${dayIdx}_${Date.now()}`,
          dayOfWeek: dayIdx,
          startTime: template.startTime,
          endTime: template.endTime,
          roomNumber: template.roomNumber,
          capacity: template.capacity,
        },
      ])
    }
    setPreviewData(null)
  }

  function addShiftToDay(dayIdx: number) {
    const existing = revShifts.filter((s) => s.dayOfWeek === dayIdx)
    const isEvening = existing.length > 0
    setRevShifts((prev) => [
      ...prev,
      {
        id: `shift_${dayIdx}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        dayOfWeek: dayIdx,
        startTime: isEvening ? '17:00' : '09:00',
        endTime: isEvening ? '20:00' : '13:00',
        roomNumber: existing[0]?.roomNumber || revShifts[0]?.roomNumber || 'Room 101',
        capacity: 1,
      },
    ])
    setPreviewData(null)
  }

  function removeShift(shiftId: string, dayIdx: number) {
    const forDay = revShifts.filter((s) => s.dayOfWeek === dayIdx)
    if (forDay.length <= 1) {
      toggleRevDay(dayIdx)
      return
    }
    setRevShifts((prev) => prev.filter((s) => s.id !== shiftId))
    setPreviewData(null)
  }

  function updateShift(shiftId: string, updates: Partial<ReviseShiftInstance>) {
    setRevShifts((prev) => prev.map((s) => (s.id === shiftId ? { ...s, ...updates } : s)))
    setPreviewData(null)
  }

  function copyShiftToAllDays(sourceShift: ReviseShiftInstance) {
    setRevShifts((prev) =>
      prev.map((s) => ({
        ...s,
        startTime: sourceShift.startTime,
        endTime: sourceShift.endTime,
        roomNumber: sourceShift.roomNumber,
      }))
    )
    setRevCopiedNotice(`Copied ${sourceShift.startTime}–${sourceShift.endTime} & ${sourceShift.roomNumber} to all active days!`)
    setTimeout(() => setRevCopiedNotice(null), 3500)
    setPreviewData(null)
  }

  // Compute Live Business Logic Conflict & Patient Impact Preview
  async function handleComputePreview() {
    if (!selectedSession || revShifts.length === 0) return
    setPreviewLoading(true)
    setErrorMsg(null)
    try {
      let effTo: string | null = null
      if (revHorizon === '1_month') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 1)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === '3_months') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 3)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === '6_months') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 6)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === 'custom' && revEffectiveTo) {
        effTo = revEffectiveTo
      }

      const res = await fetch('/api/appointments/staff/schedule/preview', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          sessionId: selectedSession.id,
          instances: revShifts.map((s) => ({
            dayOfWeek: s.dayOfWeek,
            startTime: `${s.startTime.slice(0, 5)}:00`,
            endTime: `${s.endTime.slice(0, 5)}:00`,
            roomNumber: s.roomNumber,
            capacity: s.capacity,
          })),
          effectiveFrom: revEffectiveFrom,
          effectiveTo: effTo,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to compute preview')
      }
      setPreviewData(data.preview)
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setPreviewLoading(false)
    }
  }

  // Submit Revision
  async function handleSubmitRevision(submitForApproval: boolean) {
    if (!selectedSession || !revReason || revShifts.length === 0) return
    setSubmittingRevision(true)
    setErrorMsg(null)
    try {
      let effTo: string | null = null
      if (revHorizon === '1_month') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 1)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === '3_months') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 3)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === '6_months') {
        const d = new Date(revEffectiveFrom)
        d.setMonth(d.getMonth() + 6)
        effTo = d.toISOString().split('T')[0]!
      } else if (revHorizon === 'custom' && revEffectiveTo) {
        effTo = revEffectiveTo
      }

      const res = await fetch('/api/appointments/staff/schedule/recurring', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          sessionId: selectedSession.id,
          instances: revShifts.map((s) => ({
            dayOfWeek: s.dayOfWeek,
            startTime: `${s.startTime.slice(0, 5)}:00`,
            endTime: `${s.endTime.slice(0, 5)}:00`,
            roomNumber: s.roomNumber,
            capacity: s.capacity,
          })),
          effectiveFrom: revEffectiveFrom,
          effectiveTo: effTo,
          changeReason: revReason,
          expectedVersion: selectedSession.version,
          submitForApproval,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create revision')
      }

      setSuccessMsg(`✅ Schedule revision submitted successfully across ${revShifts.length} session instance(s).`)
      setShowRevisionModal(false)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setSubmittingRevision(false)
    }
  }

  // Open Urgent Disruption Modal
  function handleOpenUrgent(s: ClinicSessionItem) {
    setUrgentSession(s)
    setUrgentReason('')
    setUrgentDate(new Date().toISOString().split('T')[0]!)
    setShowUrgentModal(true)
  }

  // Submit Urgent Disruption
  async function handleSubmitUrgent() {
    if (!urgentSession || !urgentReason) return
    setSubmittingUrgent(true)
    setErrorMsg(null)
    try {
      const authKey = typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_auth_key') : ''
      const res = await fetch('/api/appointments/staff/schedule/urgent-closure', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          sessionId: urgentSession.id,
          date: urgentDate,
          disruptionType: urgentType,
          delayMinutes: urgentType === 'delayed' ? urgentDelayMinutes : undefined,
          expectedStartTime: urgentType === 'delayed' && urgentExpectedStart ? `${urgentExpectedStart}:00` : undefined,
          reason: urgentReason,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to declare urgent disruption')
      }
      setSuccessMsg(data.message)
      setShowUrgentModal(false)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setSubmittingUrgent(false)
    }
  }

  // Administrative Approval of Schedule Session
  async function handleApproveSession(revisionId: number) {
    setLoading(true)
    setErrorMsg(null)
    try {
      const authKey = typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_auth_key') : ''
      const res = await fetch('/api/appointments/staff/schedule/approve', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ revisionId }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to approve session')
      }
      setSuccessMsg(data.message)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message)
      setLoading(false)
    }
  }

  // Front-Desk Resolve Disrupted Appointment Dialog Opener
  function handleOpenResolveModal(appointmentId: string, action: 'phone_contacted' | 'cancel', patientName: string, ref: string) {
    setResolveTarget({ id: appointmentId, action, patientName, ref })
    setResolveNotes(
      action === 'phone_contacted'
        ? 'Contacted patient via telephone. Confirmed rescheduled slot arrangement.'
        : 'Patient requested cancellation due to scheduling conflict.'
    )
  }

  // Submit Disruption Resolution via Modal
  async function handleConfirmResolve() {
    if (!resolveTarget) return
    setSubmittingResolve(true)
    setErrorMsg(null)
    try {
      const authKey = typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_auth_key') : ''
      const res = await fetch('/api/appointments/staff/schedule/resolve-disruption', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          appointmentId: resolveTarget.id,
          resolutionAction: resolveTarget.action,
          notes: resolveNotes.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to resolve appointment')
      }
      setSuccessMsg(data.message)
      setResolveTarget(null)
      fetchData()
    } catch (err: any) {
      setErrorMsg(err.message)
    } finally {
      setSubmittingResolve(false)
    }
  }

  function formatTimeShort(t: string) {
    if (!t) return ''
    const [h, m] = t.split(':')
    const hr = parseInt(h || '0', 10)
    const ampm = hr >= 12 ? 'PM' : 'AM'
    const hr12 = hr % 12 || 12
    return `${hr12}:${m} ${ampm}`
  }

  function getDayName(day: number): string {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return names[day] || `Day ${day}`
  }

  if (!PORTAL_SCHEDULE_MANAGER_ENABLED) {
    return (
      <PageLayout>
        <div className="min-h-[70vh] flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xl space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-neutral-900 dark:text-zinc-100">
              Schedule Manager Centralized in CMS
            </h2>
            <p className="text-xs text-neutral-600 dark:text-zinc-400 leading-relaxed">
              Doctor schedules and OPD rosters are centralized and managed exclusively in the CMS Schedule Manager.
            </p>
            <div className="pt-2">
              <Link
                href="/raazi-operations/schedule-manager"
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <span>Go to CMS Schedule Manager</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 py-8 print:bg-white print:text-black print:p-0">
        <div className="container-site max-w-7xl mx-auto px-4 sm:px-6">

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 1. AUTHENTICATION GATEWAY CARD (When unauthorized)                  */}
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
                  Doctor Roster & Schedule Desk
                </h2>
                <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1">
                  Doctor schedule revisions, leave declarations, and clinic coordination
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
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                    Staff / Operator ID
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={loginStaffId}
                      onChange={(e) => setLoginStaffId(e.target.value)}
                      placeholder="e.g. reception-desk-1"
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1">
                    Authorization Password / Key
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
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
                        <span>Log In to Schedule Desk</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>


              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 2. OPERATIONAL SCHEDULE DASHBOARD                                   */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {isAuthenticated && (
            <>
              {/* Breadcrumb & Navigation */}
              <div className="flex items-center justify-between mb-4 print:hidden">
                <Link
                  href={locale === 'ur' ? '/ur/clinical-reception-portal' : '/clinical-reception-portal'}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4F9E] hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>OPD Roster Desk</span>
                </Link>

                {currentUser && (
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>Operator: <strong>{currentUser.name}</strong></span>
                    <button
                      onClick={handleLogout}
                      className="text-neutral-400 hover:text-rose-600 ml-2"
                      title="Sign Out"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Main Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1">
                    <span>Clinical Administration</span>
                    <span>·</span>
                    <span className="font-semibold text-[#0B4F9E]">Dynamic Schedule Management</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-zinc-100">
                    Doctor Roster & Dynamic Schedule Management
                  </h1>
                  <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1 max-w-2xl">
                    Manage recurring clinic schedules, leave exceptions, urgent doctor absences, and affected patient callbacks without code changes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => setAddConsultantModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-800 dark:text-zinc-200 text-xs font-bold hover:bg-neutral-50 dark:hover:bg-zinc-700 transition-colors shadow-xs flex items-center gap-1.5"
                  >
                    <UserPlus className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                    <span>Add Consultant</span>
                  </button>

                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors shadow-xs flex items-center gap-2"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Create Clinic Session</span>
                  </button>

                  {/* Toggle Cards vs Weekly Grid */}
                  {activeTab === 'sessions' && (
                    <div className="flex items-center rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-0.5">
                      <button
                        onClick={() => setViewMode('cards')}
                        className={cn(
                          'p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all',
                          viewMode === 'cards'
                            ? 'bg-[#0B4F9E] text-white'
                            : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900'
                        )}
                        title="Card List View"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setViewMode('grid')}
                        className={cn(
                          'p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all',
                          viewMode === 'grid'
                            ? 'bg-[#0B4F9E] text-white'
                            : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-900'
                        )}
                        title="Weekly Matrix Grid"
                      >
                        <Grid className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined') window.print()
                    }}
                    className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 text-xs font-bold hover:bg-neutral-50 shadow-xs flex items-center gap-1.5"
                    title="Print Roster Timetable"
                  >
                    <Printer className="h-4 w-4" />
                    <span className="hidden sm:inline">Print</span>
                  </button>

                  <button
                    onClick={fetchData}
                    className="p-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 text-neutral-600 dark:text-zinc-300 transition-colors shadow-xs"
                    title="Refresh Data"
                  >
                    <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin text-[#0B4F9E]')} />
                  </button>
                </div>
              </div>

              {/* Success / Error Banners */}
              {successMsg && (
                <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                  <button onClick={() => setSuccessMsg(null)} className="text-xs font-bold underline">
                    Dismiss
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                  <button onClick={() => setErrorMsg(null)} className="text-xs font-bold underline">
                    Dismiss
                  </button>
                </div>
              )}

              {/* Metric Counters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 print:hidden">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs text-neutral-400 block">Total Active Sessions</span>
                    <span className="text-2xl font-extrabold text-neutral-900 dark:text-zinc-100 mt-1 block">
                      {sessions.length}
                    </span>
                  </div>
                  <Building className="h-8 w-8 text-[#0B4F9E]/30" />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs text-purple-600 dark:text-purple-400 font-semibold block">Affected Patients Queue</span>
                    <span className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1 block">
                      {disruptedAppts.length}
                    </span>
                  </div>
                  <PhoneCall className="h-8 w-8 text-purple-500/30" />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold block">Active Date Exceptions</span>
                    <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 block">
                      {exceptions.length}
                    </span>
                  </div>
                  <History className="h-8 w-8 text-amber-500/30" />
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold block">Weekly Patient Capacity</span>
                    <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1 block">
                      {totalWeeklyCapacity} Slots
                    </span>
                  </div>
                  <Users className="h-8 w-8 text-emerald-500/30" />
                </div>
              </div>

              {/* Tabs Navigation */}
              <div className="flex border-b border-neutral-200 dark:border-zinc-800 mb-6 print:hidden">
                <button
                  onClick={() => setActiveTab('sessions')}
                  className={cn(
                    'py-3 px-5 text-xs font-bold border-b-2 -mb-px transition-colors flex items-center gap-2',
                    activeTab === 'sessions'
                      ? 'border-[#0B4F9E] text-[#0B4F9E] dark:text-sky-400'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                  )}
                >
                  <Building className="h-4 w-4" />
                  <span>Clinic Schedules & Revisions ({sessions.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('disrupted')}
                  className={cn(
                    'py-3 px-5 text-xs font-bold border-b-2 -mb-px transition-colors flex items-center gap-2',
                    activeTab === 'disrupted'
                      ? 'border-[#0B4F9E] text-[#0B4F9E] dark:text-sky-400'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                  )}
                >
                  <AlertOctagon className="h-4 w-4" />
                  <span>Affected Patients Queue ({disruptedAppts.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('exceptions')}
                  className={cn(
                    'py-3 px-5 text-xs font-bold border-b-2 -mb-px transition-colors flex items-center gap-2',
                    activeTab === 'exceptions'
                      ? 'border-[#0B4F9E] text-[#0B4F9E] dark:text-sky-400'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                  )}
                >
                  <Calendar className="h-4 w-4" />
                  <span>Date Exceptions & Leaves ({exceptions.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('unconfigured')}
                  className={cn(
                    'py-3 px-5 text-xs font-bold border-b-2 -mb-px transition-colors flex items-center gap-2',
                    activeTab === 'unconfigured'
                      ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                  )}
                >
                  <Users className="h-4 w-4" />
                  <span>Unconfigured Doctors ({unconfiguredDoctors.length})</span>
                </button>
              </div>

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 1: CLINIC SESSIONS                                         */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'sessions' && (
                <div className="space-y-6">
                  {/* Quick Setup Templates Toolbar */}
                  <div className="bg-white dark:bg-[#121215] p-3.5 rounded-2xl border border-neutral-200 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-neutral-600 dark:text-zinc-400">Quick Shift Presets:</span>
                      <button
                        type="button"
                        onClick={() => handleOpenQuickPreset('mf_morning')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0B4F9E]/10 text-[#0B4F9E] dark:bg-sky-950/40 dark:text-sky-300 hover:bg-[#0B4F9E]/20 transition-all cursor-pointer"
                        title="Configure Mon–Fri 08:00 AM – 02:00 PM"
                      >
                        [M-F Morning]
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenQuickPreset('mf_evening')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0B4F9E]/10 text-[#0B4F9E] dark:bg-sky-950/40 dark:text-sky-300 hover:bg-[#0B4F9E]/20 transition-all cursor-pointer"
                        title="Configure Mon–Fri 02:00 PM – 08:00 PM"
                      >
                        [M-F Evening]
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenQuickPreset('ss_morning')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0B4F9E]/10 text-[#0B4F9E] dark:bg-sky-950/40 dark:text-sky-300 hover:bg-[#0B4F9E]/20 transition-all cursor-pointer"
                        title="Configure Sat–Sun 09:00 AM – 02:00 PM"
                      >
                        [Sat-Sun Morning]
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenQuickPreset('dept_bulk')}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#0B4F9E] text-white hover:bg-[#0B4F9E]/90 transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Building className="w-3.5 h-3.5" />
                      <span>Set Department Schedule...</span>
                    </button>
                  </div>

                  {/* Filters Bar */}
                  <div className="bg-white dark:bg-[#121215] p-4 rounded-2xl border border-neutral-200 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Department Filter */}
                      <select
                        value={selectedDept}
                        onChange={(e) => setSelectedDept(e.target.value)}
                        className="px-3 py-1.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                      >
                        <option value="all">All Departments ({uniqueDepartments.length})</option>
                        {uniqueDepartments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>

                      {/* Day of Week Filter */}
                      <select
                        value={selectedDay}
                        onChange={(e) => setSelectedDay(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                        className="px-3 py-1.5 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                      >
                        <option value="all">All Days of Week</option>
                        {daysOfWeek.map((d) => (
                          <option key={d.idx} value={d.idx}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative min-w-[260px] flex items-center">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-neutral-400">
                        <Search className="h-4 w-4" />
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="Search doctor, room, or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ paddingLeft: '2.5rem', paddingRight: '2rem' }}
                        className="w-full py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2.5 inset-y-0 my-auto h-5 w-5 flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                          aria-label="Clear search"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* VIEW 1: WEEKLY GRID VIEW */}
                  {viewMode === 'grid' && (
                    <div className="bg-white dark:bg-[#121215] p-5 rounded-3xl border border-neutral-200 dark:border-zinc-800 shadow-sm overflow-x-auto">
                      <div className="min-w-[900px] grid grid-cols-7 gap-3">
                        {daysOfWeek.map((day) => {
                          const daySessions = filteredSessions.filter((s) => s.day_of_week === day.idx)
                          return (
                            <div key={day.idx} className="bg-neutral-50 dark:bg-zinc-900/50 rounded-2xl p-3 border border-neutral-200/80 dark:border-zinc-800/80 flex flex-col">
                              <div className="font-bold text-xs text-neutral-900 dark:text-zinc-100 border-b border-neutral-200 dark:border-zinc-800 pb-2 mb-2 flex items-center justify-between">
                                <span>{day.name}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-200 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400">
                                  {daySessions.length}
                                </span>
                              </div>

                              <div className="space-y-2 flex-1">
                                {daySessions.length === 0 ? (
                                  <div className="text-[11px] text-neutral-400 text-center py-6">No sessions</div>
                                ) : (
                                  daySessions.map((s) => (
                                    <div
                                      key={s.id}
                                      className="p-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 shadow-xs hover:border-[#0B4F9E] transition-all space-y-1"
                                    >
                                      <span className="font-bold text-xs text-neutral-900 dark:text-zinc-100 block leading-tight">
                                        {s.doctor_name_snapshot}
                                      </span>
                                      <span className="text-[10px] text-[#0B4F9E] dark:text-sky-400 font-semibold block">
                                        {formatTimeShort(s.start_time)} – {formatTimeShort(s.end_time)}
                                      </span>
                                      <span className="text-[10px] text-neutral-500 block truncate" title={s.room_number}>
                                        {s.room_number || 'Room 101'}
                                      </span>
                                      <div className="pt-1 flex items-center gap-1">
                                        {s.schedule_status === 'pending_approval' && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => handleApproveSession(s.id)}
                                              className="text-[10px] font-bold text-emerald-600 hover:underline cursor-pointer"
                                            >
                                              Approve
                                            </button>
                                            <span className="text-neutral-300">·</span>
                                          </>
                                        )}
                                        <button
                                          onClick={() => handleOpenRevision(s)}
                                          className="text-[10px] font-bold text-[#0B4F9E] hover:underline"
                                        >
                                          Revise
                                        </button>
                                        <span className="text-neutral-300">·</span>
                                        <button
                                          onClick={() => handleOpenUrgent(s)}
                                          className="text-[10px] font-bold text-rose-600 hover:underline"
                                        >
                                          Absence
                                        </button>
                                        <span className="text-neutral-300">·</span>
                                        <button
                                          onClick={() => handleOpenEditDoctor(s.doctor_id)}
                                          className="text-[10px] font-bold text-neutral-500 hover:text-[#0B4F9E] flex items-center gap-0.5"
                                          title="Edit Doctor Profile & Imagery"
                                        >
                                          <Pencil className="w-2.5 h-2.5" />
                                          <span>Edit</span>
                                        </button>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* VIEW 2: CARDS LIST VIEW */}
                  {viewMode === 'cards' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredSessions.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-neutral-400 bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800">
                          <Building className="h-8 w-8 mx-auto mb-2 text-neutral-300" />
                          <p>No clinic sessions match the current filter criteria.</p>
                        </div>
                      ) : (
                        filteredSessions.map((s) => (
                          <div
                            key={s.id}
                            className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
                                    {s.session_code} · Rev #{s.revision_number}
                                  </span>
                                  <h3 className="font-bold text-sm text-neutral-900 dark:text-zinc-100 mt-0.5">
                                    {s.doctor_name_snapshot}
                                  </h3>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditDoctor(s.doctor_id)}
                                  className="p-1.5 rounded-lg border border-neutral-200 dark:border-zinc-700 hover:border-[#0B4F9E] hover:text-[#0B4F9E] text-neutral-500 transition-colors cursor-pointer"
                                  title="Edit Doctor Profile, Room, Imagery & Status Tags"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Clinical Status Indicators (1-Click Daily Toggle) */}
                              {Boolean(s.doctor_id) && (() => {
                                const doc = s.doctor_id ? doctorDetailsMap.get(s.doctor_id) : undefined
                                const activeTags = doc?.statusTags || []
                                return (
                                  <div className="flex flex-wrap items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleStatusTag(s.doctor_id!, 'on_leave', e)}
                                      className={cn(
                                        'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                        activeTags.includes('on_leave')
                                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-amber-400'
                                      )}
                                      title="Toggle On Leave tag"
                                    >
                                      On Leave
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleStatusTag(s.doctor_id!, 'ot_day', e)}
                                      className={cn(
                                        'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                        activeTags.includes('ot_day')
                                          ? 'bg-[#C8102E] text-white border-red-700 shadow-xs'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-red-400'
                                      )}
                                      title="Toggle OT Day tag"
                                    >
                                      OT Day
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleStatusTag(s.doctor_id!, 'call_before_visit', e)}
                                      className={cn(
                                        'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                        activeTags.includes('call_before_visit')
                                          ? 'bg-[#0B4F9E] text-white border-blue-700 shadow-xs'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-blue-400'
                                      )}
                                      title="Toggle Call Before Visit tag"
                                    >
                                      Call Before Visit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleStatusTag(s.doctor_id!, 'by_appointment', e)}
                                      className={cn(
                                        'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                        activeTags.includes('by_appointment')
                                          ? 'bg-purple-700 text-white border-purple-800 shadow-xs'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-purple-400'
                                      )}
                                      title="Toggle By Appointment tag"
                                    >
                                      By Appt
                                    </button>
                                  </div>
                                )
                              })()}

                              <div className="space-y-1.5 text-xs text-neutral-600 dark:text-zinc-400 bg-neutral-50 dark:bg-zinc-900/40 p-3 rounded-2xl">
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                  <span className="font-semibold text-neutral-800 dark:text-zinc-200">
                                    Every {getDayName(s.day_of_week)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Clock className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                  <span>
                                    {formatTimeShort(s.start_time)} – {formatTimeShort(s.end_time)} ({s.slot_duration_minutes}m slots)
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Building className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                  <span className="font-medium text-neutral-800 dark:text-zinc-200">
                                    {s.room_number || 'Room 101 (OPD Block)'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-neutral-400 truncate">
                                  {s.department_name_snapshot}
                                </div>
                              </div>
                            </div>

                              {conflictsBySessionId.has(s.id) && (
                                <div className="mt-2 p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-semibold flex items-center gap-1.5">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                  <span>Room Overlap Warning</span>
                                </div>
                              )}

                            <div className="pt-4 border-t border-neutral-100 dark:border-zinc-800/80 mt-4 flex items-center justify-between gap-1.5 flex-wrap">
                              {s.schedule_status === 'pending_approval' && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveSession(s.id)}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1 shadow-xs cursor-pointer"
                                  title="Approve this session"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setCloneSession(s)
                                  setCloneDays([])
                                }}
                                className="px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-bold hover:bg-neutral-50 dark:hover:bg-zinc-800 text-neutral-700 dark:text-zinc-300 flex items-center gap-1 cursor-pointer"
                                title="Duplicate session to other days"
                              >
                                <Copy className="h-3.5 w-3.5 text-[#0B4F9E]" />
                                <span>Clone</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenRevision(s)}
                                className="px-2.5 py-1.5 rounded-xl border border-neutral-300 dark:border-zinc-700 text-xs font-bold hover:bg-neutral-50 text-neutral-700 dark:text-zinc-300 cursor-pointer"
                              >
                                Revise
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenUrgent(s)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                              >
                                Absence
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 2: AFFECTED PATIENTS QUEUE                                 */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'disrupted' && (
                <div className="space-y-4">
                  {disruptedAppts.length === 0 ? (
                    <div className="py-16 text-center text-neutral-400 bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800">
                      <CheckCircle2 className="h-10 w-10 mx-auto mb-2 text-emerald-500" />
                      <h4 className="font-bold text-neutral-800 dark:text-zinc-200">Zero Disrupted Appointments</h4>
                      <p className="text-xs mt-1">All patient appointments are active without any scheduling conflicts.</p>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800 shadow-sm overflow-hidden">
                      <table className="w-full text-start text-xs">
                        <thead className="bg-neutral-50 dark:bg-zinc-900/60 border-b border-neutral-200 dark:border-zinc-800 text-neutral-500 font-semibold uppercase">
                          <tr>
                            <th className="py-3.5 px-4 text-start">Ref / Patient</th>
                            <th className="py-3.5 px-4 text-start">Disrupted Slot</th>
                            <th className="py-3.5 px-4 text-start">Doctor</th>
                            <th className="py-3.5 px-4 text-start">Reason / Impact</th>
                            <th className="py-3.5 px-4 text-end">Patient Contact & Resolution</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-zinc-800/60 font-medium">
                          {disruptedAppts.map((a) => {
                            const cleanPhone = a.patient_phone_e164.replace(/[^0-9]/g, '')
                            const whatsAppText = encodeURIComponent(
                              `السلام علیکم / Greetings,\nAlkhidmat Raazi Hospital Rawalpindi Scheduling Office:\n\nDear ${a.patient_name}, regarding your appointment (Ref: ${a.public_reference}) with ${a.doctor_name_snapshot} on ${a.appointment_date}.\nDue to an urgent clinical delay/absence (${a.disruption_reason || 'Doctor emergency duty'}), we need to reschedule your consultation.\nPlease reply to this message or call our reception desk at 051-111-122-333 to choose a convenient time.`
                            )
                            return (
                              <tr key={a.id} className="hover:bg-neutral-50/50 dark:hover:bg-zinc-900/40">
                                <td className="py-3.5 px-4">
                                  <span className="font-bold text-neutral-900 dark:text-zinc-100 block">
                                    {a.patient_name}
                                  </span>
                                  <span className="font-mono text-[11px] text-neutral-500 block">
                                    {a.public_reference}
                                  </span>
                                </td>

                                <td className="py-3.5 px-4">
                                  <span className="font-semibold text-neutral-800 dark:text-zinc-200 block">
                                    {a.appointment_date}
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    {formatTimeShort(a.start_time)}
                                  </span>
                                </td>

                                <td className="py-3.5 px-4">
                                  <span className="font-bold text-neutral-800 dark:text-zinc-200 block">
                                    {a.doctor_name_snapshot}
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    {a.department_name_snapshot}
                                  </span>
                                </td>

                                <td className="py-3.5 px-4 max-w-xs">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 inline-block mb-1">
                                    Needs Reschedule
                                  </span>
                                  <span className="text-[11px] text-neutral-600 dark:text-zinc-400 block">
                                    {a.disruption_reason || 'Doctor schedule revision conflict'}
                                  </span>
                                </td>

                                <td className="py-3.5 px-4 text-end">
                                  <div className="flex items-center justify-end gap-2 flex-wrap">
                                    <a
                                      href={`tel:${a.patient_phone_e164}`}
                                      className="px-2.5 py-1 rounded-lg border border-neutral-300 text-neutral-700 dark:text-zinc-300 font-bold hover:bg-neutral-50 flex items-center gap-1"
                                      title="Call Patient"
                                    >
                                      <Phone className="h-3 w-3 text-[#0B4F9E]" />
                                      <span>Call</span>
                                    </a>

                                    <a
                                      href={`https://wa.me/${cleanPhone}?text=${whatsAppText}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 flex items-center gap-1"
                                      title="Send WhatsApp Reschedule Notification"
                                    >
                                      <MessageSquare className="h-3 w-3" />
                                      <span>WhatsApp</span>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={() => handleOpenResolveModal(a.id, 'phone_contacted', a.patient_name, a.public_reference)}
                                      className="px-2.5 py-1 rounded-lg bg-[#0B4F9E] text-white font-bold hover:bg-[#083c78] cursor-pointer"
                                    >
                                      Log Callback
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenResolveModal(a.id, 'cancel', a.patient_name, a.public_reference)}
                                      className="px-2 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 3: DATE EXCEPTIONS & LEAVES                                 */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'exceptions' && (
                <div className="space-y-4">
                  {exceptions.length === 0 ? (
                    <div className="py-16 text-center text-neutral-400 bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800">
                      <Calendar className="h-10 w-10 mx-auto mb-2 text-neutral-300" />
                      <h4 className="font-bold text-neutral-800 dark:text-zinc-200">No Active Date Exceptions</h4>
                      <p className="text-xs mt-1">All scheduled clinic sessions are operating at standard hours.</p>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800 shadow-sm overflow-hidden">
                      <table className="w-full text-start text-xs">
                        <thead className="bg-neutral-50 dark:bg-zinc-900/60 border-b border-neutral-200 dark:border-zinc-800 text-neutral-500 font-semibold uppercase">
                          <tr>
                            <th className="py-3.5 px-4 text-start">Doctor / Department</th>
                            <th className="py-3.5 px-4 text-start">Date</th>
                            <th className="py-3.5 px-4 text-start">Exception Type</th>
                            <th className="py-3.5 px-4 text-start">Clinical Reason</th>
                            <th className="py-3.5 px-4 text-start">Created By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-zinc-800/60 font-medium">
                          {exceptions.map((ex) => (
                            <tr key={ex.id}>
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-neutral-900 dark:text-zinc-100 block">
                                  {ex.doctor_name_snapshot}
                                </span>
                                <span className="text-[10px] text-neutral-400">
                                  {ex.department_name_snapshot}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold">
                                {ex.exception_date}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                  {ex.exception_type.replace(/_/g, ' ')}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-neutral-600 dark:text-zinc-400">
                                {ex.reason}
                              </td>
                              <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                                {ex.created_by || 'Hospital Medical Admin'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 4: UNCONFIGURED DOCTORS (PENDING CLIENT SETUP)           */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'unconfigured' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <AlertOctagon className="h-5 w-5 shrink-0 text-amber-600" />
                      <span>
                        <strong>{unconfiguredDoctors.length} Hospital Doctors</strong> currently have no active clinic schedules configured. The client can configure each doctor below.
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-neutral-500 dark:text-zinc-400">
                      Configuring a doctor will immediately update their schedule across the public website and patient booking engine.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredUnconfiguredDoctors.length === 0 ? (
                      <div className="col-span-full py-12 text-center text-neutral-400 bg-white dark:bg-[#121215] rounded-3xl border border-neutral-200 dark:border-zinc-800">
                        <Users className="h-8 w-8 mx-auto mb-2 text-neutral-300" />
                        <p>No unconfigured doctors match your search or department filter.</p>
                      </div>
                    ) : (
                      filteredUnconfiguredDoctors.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between hover:border-[#0B4F9E]/50 transition-all space-y-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                {doc.imageUrl ? (
                                  <img
                                    src={doc.imageUrl}
                                    alt={doc.name}
                                    className="w-9 h-9 rounded-full object-cover border border-neutral-200 dark:border-zinc-700 shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-sky-950/40 text-[#0B4F9E] dark:text-sky-400 flex items-center justify-center font-bold text-xs shrink-0">
                                    {doc.name.charAt(0)}
                                  </div>
                                )}
                                <div>
                                  <h4 className="font-bold text-xs text-neutral-900 dark:text-zinc-100 leading-tight">
                                    {doc.name}
                                  </h4>
                                  <span className="text-[10px] text-neutral-500 block">
                                    {doc.department_name || 'Hospital Consultant'}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenEditDoctor(doc.id)}
                                className="p-1.5 rounded-lg border border-neutral-200 dark:border-zinc-700 hover:border-[#0B4F9E] hover:text-[#0B4F9E] text-neutral-500 transition-colors cursor-pointer"
                                title="Edit Doctor Profile, Room, Imagery & Status Tags"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Clinical Status Indicators (1-Click Daily Toggle) */}
                            {(() => {
                              const activeTags = doc.statusTags || []
                              return (
                                <div className="flex flex-wrap items-center gap-1 mt-2.5">
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleStatusTag(doc.id, 'on_leave', e)}
                                    className={cn(
                                      'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                      activeTags.includes('on_leave')
                                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                                        : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-amber-400'
                                    )}
                                    title="Toggle On Leave tag"
                                  >
                                    On Leave
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleStatusTag(doc.id, 'ot_day', e)}
                                    className={cn(
                                      'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                      activeTags.includes('ot_day')
                                        ? 'bg-[#C8102E] text-white border-red-700 shadow-xs'
                                        : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-red-400'
                                    )}
                                    title="Toggle OT Day tag"
                                  >
                                    OT Day
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleStatusTag(doc.id, 'call_before_visit', e)}
                                    className={cn(
                                      'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                      activeTags.includes('call_before_visit')
                                        ? 'bg-[#0B4F9E] text-white border-blue-700 shadow-xs'
                                        : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-blue-400'
                                    )}
                                    title="Toggle Call Before Visit tag"
                                  >
                                    Call Before Visit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleStatusTag(doc.id, 'by_appointment', e)}
                                    className={cn(
                                      'px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border cursor-pointer',
                                      activeTags.includes('by_appointment')
                                        ? 'bg-purple-700 text-white border-purple-800 shadow-xs'
                                        : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 border-neutral-200 dark:border-zinc-700 hover:border-purple-400'
                                    )}
                                    title="Toggle By Appointment tag"
                                  >
                                    By Appt
                                  </button>
                                </div>
                              )
                            })()}
                          </div>

                          <div className="pt-2 border-t border-neutral-100 dark:border-zinc-800 flex items-center justify-between">
                            <span className="text-[10px] text-neutral-400 font-mono">ID: #{doc.id}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setNewDoctorId(String(doc.id))
                                if (doc.department_id) setNewDeptId(String(doc.department_id))
                                setShowCreateModal(true)
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span>Configure Schedule</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* MODAL 1: CREATE NEW CLINIC SESSION                                  */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showCreateModal && (
            <div
              className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowCreateModal(false)
              }}
            >
              <div
                className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <PlusCircle className="h-5 w-5 text-[#0B4F9E]" />
                    <span>Create Recurring Clinic Session</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateSession} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 text-xs custom-modal-scrollbar overscroll-contain">
                    {/* Select Doctor */}
                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Doctor *</label>
                      <select
                        value={newDoctorId}
                        onChange={(e) => {
                          const docId = e.target.value
                          setNewDoctorId(docId)
                          const docObj = allDoctors.find((d) => String(d.id) === docId)
                          if (docObj && docObj.department_id) {
                            setNewDeptId(String(docObj.department_id))
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                        required
                      >
                        {allDoctors.length === 0 ? (
                          <>
                            <option value="1">Dr Haroon Rashid (Orthopaedics)</option>
                            <option value="2">Dr Raffia Shahid (Gynecology)</option>
                          </>
                        ) : (
                          allDoctors.map((doc) => (
                            <option key={doc.id} value={String(doc.id)}>
                              {doc.name} ({doc.department_name})
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Consultation Room */}
                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Consultation Room *</label>
                      <select
                        value={newRoom}
                        onChange={(e) => setNewRoom(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value="Room 101 (OPD Block A)">Room 101 (OPD Block A)</option>
                        <option value="Room 102 (OPD Block A)">Room 102 (OPD Block A)</option>
                        <option value="Room 104 (Executive Clinic)">Room 104 (Executive Clinic)</option>
                        <option value="Room 105 (Cardiology Suite)">Room 105 (Cardiology Suite)</option>
                        <option value="Room 106 (Pediatrics Wing)">Room 106 (Pediatrics Wing)</option>
                        <option value="Room 201 (Mother & Child Block)">Room 201 (Mother & Child Block)</option>
                        <option value="Room 203 (Orthopedics & Trauma)">Room 203 (Orthopedics & Trauma)</option>
                        <option value="Room 204 (General Surgery OPD)">Room 204 (General Surgery OPD)</option>
                        <option value="Room 301 (Dental Suite)">Room 301 (Dental Suite)</option>
                        <option value="Room 303 (Internal Medicine OPD)">Room 303 (Internal Medicine OPD)</option>
                      </select>
                      {newSessionConflict && (
                        <div className="mt-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                          <span>
                            <strong>Room Overlap:</strong> {newSessionConflict.doctor_name_snapshot} is scheduled in {newRoom} ({formatTimeShort(newSessionConflict.start_time)} – {formatTimeShort(newSessionConflict.end_time)}).
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Day of Week */}
                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Day of Week *</label>
                      <select
                        value={newDay}
                        onChange={(e) => setNewDay(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        {daysOfWeek.map((d) => (
                          <option key={d.idx} value={d.idx}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Timings */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Start Time *</label>
                        <input
                          type="time"
                          value={newStartTime}
                          onChange={(e) => setNewStartTime(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">End Time *</label>
                        <input
                          type="time"
                          value={newEndTime}
                          onChange={(e) => setNewEndTime(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          required
                        />
                      </div>
                    </div>

                    {/* Slot Duration */}
                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Slot Duration (Minutes)</label>
                      <select
                        value={newSlotDuration}
                        onChange={(e) => setNewSlotDuration(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      >
                        <option value={15}>15 Minutes (Standard OPD)</option>
                        <option value={20}>20 Minutes (Detailed Consultation)</option>
                        <option value={30}>30 Minutes (Specialized / Dental / Surgical)</option>
                      </select>
                    </div>
                  </div>

                  <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createSubmitting}
                      className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white font-bold hover:bg-[#083c78] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {createSubmitting ? 'Creating & Generating Slots...' : 'Create & Materialize Slots'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* MODAL 2: REVISION IMPACT PREVIEW & SUBMISSION (MULTI-DAY & SHIFTS) */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showRevisionModal && selectedSession && (
            <div
              className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto overscroll-contain animate-in fade-in duration-150"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowRevisionModal(false)
              }}
            >
              <div
                className="relative w-full max-w-3xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="shrink-0 p-4 sm:p-5 border-b border-neutral-200 dark:border-zinc-800 flex items-center justify-between bg-neutral-50/90 dark:bg-zinc-900/90 backdrop-blur-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#0B4F9E]/10 dark:bg-[#0B4F9E]/20 text-[#0B4F9E] flex items-center justify-center font-bold">
                      <Building className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                        <span>Revise Recurring Clinic Schedule</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0B4F9E]/15 text-[#0B4F9E] dark:text-sky-400">
                          Multi-Day & Shift Engine
                        </span>
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-zinc-400">
                        Configure clinic days, multiple daily shift instances, and independent room allocations.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRevisionModal(false)}
                    className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Modal Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs custom-modal-scrollbar overscroll-contain">
                  {/* Doctor Info Card */}
                  <div className="bg-neutral-50 dark:bg-zinc-900/40 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <div className="font-bold text-sm text-neutral-900 dark:text-zinc-100">{selectedSession.doctor_name_snapshot}</div>
                      <div className="text-neutral-500 font-medium">{selectedSession.department_name_snapshot}</div>
                      <div className="text-neutral-400 text-[11px] mt-0.5">
                        Base Session Code: <code className="font-mono text-[#0B4F9E] dark:text-sky-400 font-bold">{selectedSession.session_code}</code> · Current Room: {selectedSession.room_number}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="px-2.5 py-1 rounded-xl bg-neutral-200/60 dark:bg-zinc-800 font-medium text-[11px] text-neutral-700 dark:text-zinc-300">
                        {revShifts.length} shift instance{revShifts.length === 1 ? '' : 's'} across {revSelectedDays.length} day{revSelectedDays.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* STEP 1: Multi-Day Selector */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-neutral-700 dark:text-zinc-300 font-bold text-xs uppercase tracking-wider">
                        1. Select Active Clinic Days
                      </label>
                      <span className="text-[11px] text-neutral-500">Toggle days on/off to include in weekly schedule</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                      {daysOfWeek.map((d) => {
                        const isSelected = revSelectedDays.includes(d.idx)
                        const shiftsCount = revShifts.filter((s) => s.dayOfWeek === d.idx).length
                        return (
                          <button
                            key={d.idx}
                            type="button"
                            onClick={() => toggleRevDay(d.idx)}
                            className={cn(
                              'py-2 px-1 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition-all cursor-pointer border',
                              isSelected
                                ? 'bg-[#0B4F9E] text-white border-[#0B4F9E] shadow-sm shadow-[#0B4F9E]/30 scale-[1.02]'
                                : 'bg-neutral-100 dark:bg-zinc-800/80 text-neutral-600 dark:text-zinc-400 border-neutral-200 dark:border-zinc-700 hover:bg-neutral-200 dark:hover:bg-zinc-700'
                            )}
                          >
                            <span className="text-xs sm:text-sm">{d.short}</span>
                            <span className={cn('text-[9px] mt-0.5 font-normal', isSelected ? 'text-sky-200' : 'text-neutral-400')}>
                              {isSelected ? `${shiftsCount} shift${shiftsCount === 1 ? '' : 's'}` : 'Off'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Copy Notice Banner */}
                  {revCopiedNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{revCopiedNotice}</span>
                    </div>
                  )}

                  {/* STEP 2: Shift Instances per Day */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-neutral-700 dark:text-zinc-300 font-bold text-xs uppercase tracking-wider">
                        2. Daily Shifts & Room Assignments
                      </label>
                      <span className="text-[11px] text-neutral-500">Each day and shift instance has independent timings & room</span>
                    </div>

                    <div className="space-y-3">
                      {daysOfWeek
                        .filter((d) => revSelectedDays.includes(d.idx))
                        .map((d) => {
                          const dayShifts = revShifts.filter((s) => s.dayOfWeek === d.idx)
                          return (
                            <div
                              key={d.idx}
                              className="p-3.5 sm:p-4 rounded-2xl bg-neutral-50/80 dark:bg-zinc-900/60 border border-neutral-200 dark:border-zinc-800 space-y-3"
                            >
                              <div className="flex items-center justify-between border-b border-neutral-200/60 dark:border-zinc-800/80 pb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-[#0B4F9E] dark:text-sky-400">{d.name}</span>
                                  <span className="text-[11px] text-neutral-400 font-medium">
                                    ({dayShifts.length} session{dayShifts.length === 1 ? '' : 's'})
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => addShiftToDay(d.idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-[#0B4F9E] dark:text-sky-300 border border-sky-200 dark:border-sky-800/80 text-[11px] font-bold hover:brightness-105 transition-all cursor-pointer"
                                  title="Add another shift instance on this day (e.g. morning + evening split)"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>+ Add Shift Instance</span>
                                </button>
                              </div>

                              {/* Shift Rows for this Day */}
                              <div className="space-y-3">
                                {dayShifts.map((shift, sIdx) => (
                                  <div
                                    key={shift.id}
                                    className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-neutral-200/80 dark:border-zinc-800 space-y-2.5 shadow-xs"
                                  >
                                    <div className="flex items-center justify-between text-[11px] text-neutral-500 font-semibold">
                                      <span className="flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-[#0B4F9E]" />
                                        <span>Shift #{sIdx + 1}</span>
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => copyShiftToAllDays(shift)}
                                          className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                                          title="Copy this timing and room to all active days"
                                        >
                                          <Copy className="w-2.5 h-2.5" />
                                          <span>Copy to all days</span>
                                        </button>
                                        {dayShifts.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() => removeShift(shift.id, d.idx)}
                                            className="text-neutral-400 hover:text-rose-500 p-0.5 cursor-pointer"
                                            title="Delete this shift"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                      <div>
                                        <label className="block text-neutral-500 dark:text-zinc-400 font-semibold text-[10px] mb-1">
                                          Start Time *
                                        </label>
                                        <input
                                          type="time"
                                          value={shift.startTime}
                                          onChange={(e) => updateShift(shift.id, { startTime: e.target.value })}
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-xs font-mono"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-neutral-500 dark:text-zinc-400 font-semibold text-[10px] mb-1">
                                          End Time *
                                        </label>
                                        <input
                                          type="time"
                                          value={shift.endTime}
                                          onChange={(e) => updateShift(shift.id, { endTime: e.target.value })}
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-xs font-mono"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-neutral-500 dark:text-zinc-400 font-semibold text-[10px] mb-1">
                                          Consultation Room *
                                        </label>
                                        <input
                                          type="text"
                                          value={shift.roomNumber}
                                          onChange={(e) => updateShift(shift.id, { roomNumber: e.target.value })}
                                          placeholder="e.g. Room 203"
                                          className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-xs font-medium"
                                        />
                                      </div>
                                    </div>

                                    {/* Quick Shift Presets */}
                                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-[10px]">
                                      <span className="text-neutral-400 font-medium">Quick Presets:</span>
                                      <button
                                        type="button"
                                        onClick={() => updateShift(shift.id, { startTime: '09:00', endTime: '13:00' })}
                                        className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-700 transition-colors"
                                      >
                                        Morning (09:00–13:00)
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => updateShift(shift.id, { startTime: '17:00', endTime: '20:00' })}
                                        className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-700 transition-colors"
                                      >
                                        Evening (17:00–20:00)
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => updateShift(shift.id, { startTime: '10:00', endTime: '15:00' })}
                                        className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-700 transition-colors"
                                      >
                                        Midday (10:00–15:00)
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  </div>

                  {/* STEP 3: Effective Date Horizon & Justification */}
                  <div className="space-y-3 pt-1">
                    <label className="block text-neutral-700 dark:text-zinc-300 font-bold text-xs uppercase tracking-wider">
                      3. Effective Date Horizon & Clinical Justification
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Effective From Date *</label>
                        <input
                          type="date"
                          value={revEffectiveFrom}
                          onChange={(e) => {
                            setRevEffectiveFrom(e.target.value)
                            setPreviewData(null)
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Schedule Horizon / Duration</label>
                        <select
                          value={revHorizon}
                          onChange={(e: any) => {
                            setRevHorizon(e.target.value)
                            setPreviewData(null)
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="ongoing">Ongoing (Indefinite Recurring Schedule)</option>
                          <option value="1_month">1 Month Window</option>
                          <option value="3_months">3 Months Quarter</option>
                          <option value="6_months">6 Months Season</option>
                          <option value="custom">Custom End Date...</option>
                        </select>
                      </div>
                    </div>

                    {revHorizon === 'custom' && (
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Effective Until Date *</label>
                        <input
                          type="date"
                          value={revEffectiveTo}
                          onChange={(e) => {
                            setRevEffectiveTo(e.target.value)
                            setPreviewData(null)
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Clinical Reason for Revision *</label>
                      <input
                        type="text"
                        value={revReason}
                        onChange={(e) => setRevReason(e.target.value)}
                        placeholder="e.g. Doctor theatre timings adjusted for emergency surgeries or evening shift addition"
                        required
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                      />
                    </div>
                  </div>

                  {/* STEP 4: Conflict & Patient Impact Preview Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleComputePreview}
                      disabled={previewLoading || revShifts.length === 0}
                      className="w-full py-2.5 rounded-xl border border-[#0B4F9E]/40 bg-gradient-to-r from-[#0B4F9E]/10 to-sky-500/10 hover:from-[#0B4F9E]/20 hover:to-sky-500/20 text-[#0B4F9E] dark:text-sky-300 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {previewLoading ? (
                        <RefreshCw className="h-4 w-4 animate-spin text-[#0B4F9E]" />
                      ) : (
                        <Eye className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
                      )}
                      <span>Compute Conflict & Patient Impact Preview</span>
                    </button>
                  </div>

                  {/* STEP 5: Authoritative Business Logic Conflict & Impact Report */}
                  {previewData && (
                    <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-zinc-900/80 border border-neutral-200 dark:border-zinc-800 text-xs space-y-3 animate-in fade-in">
                      {/* Conflict Diagnostics */}
                      <div>
                        <div className="font-bold text-neutral-900 dark:text-zinc-100 flex items-center justify-between mb-1.5">
                          <span className="flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 text-[#0B4F9E]" />
                            <span>Clinical Conflict & Collision Diagnostics:</span>
                          </span>
                          {(!previewData.overlap_conflicts || previewData.overlap_conflicts.length === 0) ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>0 Collisions</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 flex items-center gap-1">
                              <AlertOctagon className="w-3 h-3 text-rose-600" />
                              <span>{previewData.overlap_conflicts.length} Collision(s) Detected</span>
                            </span>
                          )}
                        </div>

                        {previewData.overlap_conflicts && previewData.overlap_conflicts.length > 0 ? (
                          <div className="space-y-1.5 mt-2">
                            {previewData.overlap_conflicts.map((conf, cIdx) => (
                              <div
                                key={cIdx}
                                className={cn(
                                  'p-2.5 rounded-xl text-[11px] font-medium border flex items-start gap-2',
                                  conf.conflict_type === 'room_occupied'
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-200'
                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-200'
                                )}
                              >
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                                <div>
                                  <div className="font-bold">
                                    {conf.conflict_type === 'room_occupied'
                                      ? 'Room Collision'
                                      : conf.conflict_type === 'internal_overlap'
                                      ? 'Internal Shift Overlap'
                                      : 'Doctor Busy Overlap'}
                                  </div>
                                  <div>{conf.message}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                            <span>Safe Schedule Clearance: No room collisions or consultant overlap detected across any day.</span>
                          </div>
                        )}
                      </div>

                      {/* Patient Impact Analysis */}
                      <div className="border-t border-neutral-200/60 dark:border-zinc-800 pt-3">
                        <div className="font-bold text-neutral-900 dark:text-zinc-100 flex items-center justify-between">
                          <span>Patient Appointments Impact Analysis:</span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-bold',
                                previewData.affected_confirmed_count > 0
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              )}
                            >
                              {previewData.affected_confirmed_count} Confirmed Disrupted
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                              {previewData.affected_pending_count} Pending Disrupted
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-200/60 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300">
                              {previewData.unaffected_count} Safe
                            </span>
                          </div>
                        </div>

                        {previewData.affected_appointments && previewData.affected_appointments.length > 0 && (
                          <div className="mt-2.5">
                            <button
                              type="button"
                              onClick={() => setShowAffectedDetails(!showAffectedDetails)}
                              className="text-xs text-sky-600 dark:text-sky-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>
                                {showAffectedDetails
                                  ? 'Hide Affected Patients List'
                                  : `View Details of all ${previewData.affected_appointments.length} Disrupted Appointments (${previewData.affected_confirmed_count} confirmed)`}
                              </span>
                              {showAffectedDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>

                            {showAffectedDetails && (
                              <div className="mt-2 border border-neutral-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                                <table className="w-full text-left text-[11px]">
                                  <thead className="bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300 font-bold">
                                    <tr>
                                      <th className="p-2">Patient</th>
                                      <th className="p-2">Reference</th>
                                      <th className="p-2">Date & Time</th>
                                      <th className="p-2">Phone</th>
                                      <th className="p-2">Disruption Reason</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-neutral-200 dark:divide-zinc-800">
                                    {previewData.affected_appointments.map((appt: any) => (
                                      <tr key={appt.id} className="hover:bg-neutral-100/50 dark:hover:bg-zinc-800/50">
                                        <td className="p-2 font-bold text-neutral-900 dark:text-zinc-100">{appt.patient_name}</td>
                                        <td className="p-2 font-mono text-[10px] text-[#0B4F9E]">{appt.public_reference}</td>
                                        <td className="p-2 text-neutral-600 dark:text-zinc-400">{appt.appointment_date} · {appt.start_time.slice(0, 5)}</td>
                                        <td className="p-2 text-neutral-500 font-mono text-[10px]">{appt.patient_phone_e164}</td>
                                        <td className="p-2 text-rose-600 dark:text-rose-400 font-medium">{appt.reason_affected}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="shrink-0 p-3.5 sm:p-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-zinc-900 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-neutral-500 hidden sm:block">
                    {revShifts.length} shift instance(s) configured
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRevisionModal(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-600 dark:text-zinc-400 font-bold text-xs hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submittingRevision || !revReason || revShifts.length === 0}
                      onClick={() => handleSubmitRevision(true)}
                      className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white font-bold text-xs hover:bg-[#083c78] transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2 shadow-sm"
                    >
                      {submittingRevision ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                          <span>Submitting Revisions...</span>
                        </>
                      ) : (
                        <span>Submit Revision ({revShifts.length} Shift{revShifts.length === 1 ? '' : 's'}) for Approval</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* MODAL 3: URGENT ABSENCE / EMERGENCY CLOSURE                        */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {showUrgentModal && urgentSession && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-md w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="urgent-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 id="urgent-modal-title" className="font-bold text-base text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                    <span>Declare Doctor Absence / Delay</span>
                  </h3>
                  <button 
                    onClick={() => setShowUrgentModal(false)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                  <div className="bg-neutral-50 dark:bg-zinc-900/60 p-3 rounded-2xl border border-neutral-200/60 dark:border-zinc-800 space-y-0.5">
                    <div className="font-bold text-neutral-900 dark:text-zinc-100">{urgentSession.doctor_name_snapshot}</div>
                    <div className="text-neutral-500">{urgentSession.department_name_snapshot}</div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Disruption Date *</label>
                      <input
                        type="date"
                        value={urgentDate}
                        onChange={(e) => setUrgentDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Disruption Type *</label>
                      <select
                        value={urgentType}
                        onChange={(e) => setUrgentType(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100"
                      >
                        <option value="doctor_absent">Doctor Absent (Full Clinic Cancelled)</option>
                        <option value="delayed">Doctor Delayed (Delayed Start)</option>
                        <option value="room_unavailable">Consultation Room Unavailable</option>
                        <option value="session_cancelled">Session Cancelled by Administration</option>
                      </select>
                    </div>

                    {urgentType === 'delayed' && (
                      <div>
                        <label className="block text-neutral-500 font-semibold mb-1">Estimated Delay (Minutes)</label>
                        <input
                          type="number"
                          value={urgentDelayMinutes}
                          onChange={(e) => setUrgentDelayMinutes(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-neutral-500 font-semibold mb-1">Clinical Reason *</label>
                      <textarea
                        value={urgentReason}
                        onChange={(e) => setUrgentReason(e.target.value)}
                        placeholder="e.g. Doctor called for emergency surgery in OT 2"
                        rows={3}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Pinned Footer */}
                <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowUrgentModal(false)}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 font-bold text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submittingUrgent || !urgentReason}
                    onClick={handleSubmitUrgent}
                    className="px-5 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors disabled:opacity-50"
                  >
                    {submittingUrgent ? 'Declaring...' : 'Declare Disruption & Queue Callbacks'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 7. MODAL: EDIT DOCTOR PROFILE & IMAGERY                             */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {editDoctorModalOpen && selectedDoctorForEdit && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-doctor-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 id="edit-doctor-modal-title" className="text-base font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <Pencil className="h-4 w-4 text-[#0B4F9E] shrink-0" />
                    <span>Direct Profile Editor: {selectedDoctorForEdit.name}</span>
                  </h3>
                  <button 
                    onClick={() => setEditDoctorModalOpen(false)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSaveDoctorEdit} className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Doctor Full Name (English) *
                        </label>
                        <input
                          type="text"
                          required
                          value={editFormNameEn}
                          onChange={(e) => setEditFormNameEn(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Doctor Full Name (Urdu)
                        </label>
                        <input
                          type="text"
                          value={editFormNameUr}
                          onChange={(e) => setEditFormNameUr(e.target.value)}
                          placeholder="مثال: جناب آصف رشید رانا"
                          dir="rtl"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-urdu"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Clinical Department
                        </label>
                        <select
                          value={editFormDeptId || ''}
                          onChange={(e) => setEditFormDeptId(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="">Select Department...</option>
                          {cmsDepartments.map((d: any) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Primary Clinical Specialty
                        </label>
                        <select
                          value={editFormSpecId || ''}
                          onChange={(e) => setEditFormSpecId(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="">Select Specialty...</option>
                          {cmsSpecialties.map((s: any) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Designation / Title
                        </label>
                        <input
                          type="text"
                          value={editFormDesignation}
                          onChange={(e) => setEditFormDesignation(e.target.value)}
                          placeholder="e.g. Consultant"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          PM&DC Number
                        </label>
                        <input
                          type="text"
                          value={editFormPmdc}
                          onChange={(e) => setEditFormPmdc(e.target.value)}
                          placeholder="e.g. 12345-P"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Room / Location Note
                        </label>
                        <input
                          type="text"
                          value={editFormRoom}
                          onChange={(e) => setEditFormRoom(e.target.value)}
                          placeholder="e.g. Room 203, 2nd Floor"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    </div>

                    {/* Clinical Status Indicators */}
                    <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-zinc-900/60 border border-neutral-200/80 dark:border-zinc-800 space-y-2">
                      <span className="text-xs font-bold text-neutral-800 dark:text-zinc-200 block">
                        Clinical Status Indicators (Visible to Patients on Public Card):
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { key: 'on_leave', label: 'On Leave (چھٹی پر)', activeColor: 'bg-amber-500 text-white border-amber-600' },
                          { key: 'ot_day', label: 'OT Day (آپریشن تھیٹر ڈے)', activeColor: 'bg-[#C8102E] text-white border-red-700' },
                          { key: 'call_before_visit', label: 'Call Before Visit (پہلے رابطہ کریں)', activeColor: 'bg-[#0B4F9E] text-white border-blue-700' },
                          { key: 'by_appointment', label: 'By Appointment (صرف پیشگی وقت)', activeColor: 'bg-purple-700 text-white border-purple-800' },
                        ].map((tag) => {
                          const isActive = editFormStatusTags.includes(tag.key)
                          return (
                            <button
                              key={tag.key}
                              type="button"
                              onClick={() => {
                                setEditFormStatusTags(prev =>
                                  prev.includes(tag.key)
                                    ? prev.filter(t => t !== tag.key)
                                    : [...prev, tag.key]
                                )
                              }}
                              className={cn(
                                'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer',
                                isActive
                                  ? tag.activeColor
                                  : 'bg-white dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400 border-neutral-300 dark:border-zinc-700 hover:border-neutral-400'
                              )}
                            >
                              <span>{tag.label}</span>
                              {isActive && <span className="ml-1.5">✓</span>}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Imagery */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Portrait Photo (Avatar)
                        </label>
                        <StudioImageEditor
                          label="Doctor Portrait Photo"
                          aspect="avatar"
                          compact={false}
                          value={editFormAvatarUrl || null}
                          onChange={(url) => setEditFormAvatarUrl(url || '')}
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Profile Card Graphic
                        </label>
                        <StudioImageEditor
                          label="Official Profile Card"
                          aspect="video"
                          compact={false}
                          value={editFormCardUrl || null}
                          onChange={(url) => setEditFormCardUrl(url || '')}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pinned Footer */}
                  <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditDoctorModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingDoctorEdit}
                      className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] disabled:opacity-50 transition-colors shadow-sm"
                    >
                      {savingDoctorEdit ? 'Saving Profile...' : 'Save Doctor Profile'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 8. MODAL: ADD CONSULTANT TO HOSPITAL ROSTER                         */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {addConsultantModalOpen && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-consultant-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 id="add-consultant-modal-title" className="text-base font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Add Consultant to Hospital Roster</span>
                  </h3>
                  <button 
                    onClick={() => setAddConsultantModalOpen(false)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleAddConsultant} className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                        Doctor Full Name (English) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newConsultantName}
                        onChange={(e) => setNewConsultantName(e.target.value)}
                        placeholder="e.g. Dr. Muhammad Ahmed"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                        Doctor Full Name (Urdu)
                      </label>
                      <input
                        type="text"
                        value={newConsultantNameUrdu}
                        onChange={(e) => setNewConsultantNameUrdu(e.target.value)}
                        placeholder="مثال: ڈاکٹر محمد احمد"
                        dir="rtl"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-urdu"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Clinical Department
                        </label>
                        <select
                          value={newConsultantDeptId || ''}
                          onChange={(e) => setNewConsultantDeptId(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="">Select Department...</option>
                          {cmsDepartments.map((d: any) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Clinical Specialty
                        </label>
                        <select
                          value={newConsultantSpecId || ''}
                          onChange={(e) => setNewConsultantSpecId(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        >
                          <option value="">Select Specialty...</option>
                          {cmsSpecialties.map((s: any) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Designation
                        </label>
                        <input
                          type="text"
                          value={newConsultantDesignation}
                          onChange={(e) => setNewConsultantDesignation(e.target.value)}
                          placeholder="e.g. Consultant"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          PM&DC Number
                        </label>
                        <input
                          type="text"
                          value={newConsultantPmdc}
                          onChange={(e) => setNewConsultantPmdc(e.target.value)}
                          placeholder="e.g. 12345-P"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Consultation Room
                        </label>
                        <input
                          type="text"
                          value={newConsultantRoom}
                          onChange={(e) => setNewConsultantRoom(e.target.value)}
                          placeholder="e.g. Room 102"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Portrait Photo (Avatar)
                        </label>
                        <StudioImageEditor
                          label="Consultant Portrait"
                          aspect="avatar"
                          compact={false}
                          value={newConsultantAvatar || null}
                          onChange={(url) => setNewConsultantAvatar(url || '')}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pinned Footer */}
                  <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddConsultantModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addingConsultant}
                      className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm"
                    >
                      {addingConsultant ? 'Adding to Roster...' : 'Add to Roster'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 9. MODAL: QUICK CLINIC SCHEDULE SETUP                               */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {quickSetupModalOpen && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-setup-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 id="quick-setup-modal-title" className="text-base font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#0B4F9E] shrink-0" />
                    <span>Quick Clinic Schedule Setup</span>
                  </h3>
                  <button 
                    onClick={() => setQuickSetupModalOpen(false)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleApplyQuickSetup} className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {/* Target Scope */}
                    <div>
                      <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                        Apply Schedule To:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setQuickSetupTargetType('doctor')}
                          className={cn(
                            'py-2 px-3 rounded-xl border text-xs font-bold transition-all',
                            quickSetupTargetType === 'doctor'
                              ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                              : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                          )}
                        >
                          Single Consultant
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickSetupTargetType('department')}
                          className={cn(
                            'py-2 px-3 rounded-xl border text-xs font-bold transition-all',
                            quickSetupTargetType === 'department'
                              ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                              : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                          )}
                        >
                          Entire Department
                        </button>
                      </div>
                    </div>

                    {/* Target Selector */}
                    {quickSetupTargetType === 'doctor' ? (
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Select Consultant *
                        </label>
                        <select
                          required
                          value={quickSetupDoctorId}
                          onChange={(e) => setQuickSetupDoctorId(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold"
                        >
                          <option value="">Choose a doctor ({adminDoctors.length} available)...</option>
                          {adminDoctors.map((doc: any) => (
                            <option key={doc.id} value={doc.id}>
                              {doc.name} — {doc.department?.name || 'Department'}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Select Department *
                        </label>
                        <select
                          required
                          value={quickSetupDeptId}
                          onChange={(e) => setQuickSetupDeptId(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold"
                        >
                          <option value="">Choose a department...</option>
                          {cmsDepartments.map((dept: any) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Days Selection */}
                    <div>
                      <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1.5">
                        Clinic Days:
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: 1, label: 'Mon' },
                          { id: 2, label: 'Tue' },
                          { id: 3, label: 'Wed' },
                          { id: 4, label: 'Thu' },
                          { id: 5, label: 'Fri' },
                          { id: 6, label: 'Sat' },
                          { id: 0, label: 'Sun' },
                        ].map((d) => {
                          const isSelected = quickSetupDays.includes(d.id)
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                setQuickSetupDays(prev =>
                                  prev.includes(d.id) ? prev.filter(x => x !== d.id) : [...prev, d.id]
                                )
                              }}
                              className={cn(
                                'py-1.5 rounded-xl border text-xs font-bold transition-all',
                                isSelected
                                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                                  : 'border-neutral-200 dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 hover:bg-neutral-50 dark:hover:bg-zinc-800'
                              )}
                            >
                              {d.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Timings & Room */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Start Time
                        </label>
                        <input
                          type="time"
                          value={quickSetupStart}
                          onChange={(e) => setQuickSetupStart(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          End Time
                        </label>
                        <input
                          type="time"
                          value={quickSetupEnd}
                          onChange={(e) => setQuickSetupEnd(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-neutral-700 dark:text-zinc-300 block mb-1">
                          Room
                        </label>
                        <input
                          type="text"
                          value={quickSetupRoom}
                          onChange={(e) => setQuickSetupRoom(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pinned Footer */}
                  <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuickSetupModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={applyingQuickSetup || quickSetupDays.length === 0}
                      className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] disabled:opacity-50 transition-colors shadow-sm"
                    >
                      {applyingQuickSetup ? 'Applying Schedule...' : 'Apply Clinic Schedule'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 6. MODAL: 1-CLICK SESSION CLONER TO OTHER DAYS                     */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {cloneSession && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-md w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
                aria-labelledby="clone-modal-title"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 id="clone-modal-title" className="text-base font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <Copy className="h-4 w-4 text-[#0B4F9E] shrink-0" />
                    <span>Clone Session to Other Days</span>
                  </h3>
                  <button 
                    onClick={() => setCloneSession(null)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  <div className="text-xs text-neutral-600 dark:text-zinc-400 bg-neutral-50 dark:bg-zinc-900/50 p-3 rounded-2xl border border-neutral-200/60 dark:border-zinc-800 space-y-1">
                    <div><strong>Doctor:</strong> {cloneSession.doctor_name_snapshot}</div>
                    <div><strong>Hours:</strong> {formatTimeShort(cloneSession.start_time)} – {formatTimeShort(cloneSession.end_time)}</div>
                    <div><strong>Room:</strong> {cloneSession.room_number || 'Room 101'}</div>
                    <div><strong>Current Day:</strong> {getDayName(cloneSession.day_of_week)}</div>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500 mb-2 font-semibold">Select Target Days to Replicate:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { day: 1, label: 'Monday' },
                        { day: 2, label: 'Tuesday' },
                        { day: 3, label: 'Wednesday' },
                        { day: 4, label: 'Thursday' },
                        { day: 5, label: 'Friday' },
                        { day: 6, label: 'Saturday' },
                        { day: 0, label: 'Sunday' },
                      ].filter((d) => d.day !== cloneSession.day_of_week).map((d) => (
                        <label
                          key={d.day}
                          className={cn(
                            'flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors select-none',
                            cloneDays.includes(d.day)
                              ? 'bg-[#0B4F9E]/10 border-[#0B4F9E] text-[#0B4F9E] font-bold'
                              : 'border-neutral-200 dark:border-zinc-800 hover:bg-neutral-50 dark:hover:bg-zinc-900 text-neutral-700 dark:text-zinc-300'
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={cloneDays.includes(d.day)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setCloneDays([...cloneDays, d.day])
                              } else {
                                setCloneDays(cloneDays.filter((x) => x !== d.day))
                              }
                            }}
                            className="rounded border-neutral-300 text-[#0B4F9E] focus:ring-[#0B4F9E]"
                          />
                          <span>{d.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pinned Footer */}
                <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCloneSession(null)}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={cloning || cloneDays.length === 0}
                    onClick={handleCloneSession}
                    className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] disabled:opacity-50 transition-colors shadow-sm"
                  >
                    {cloning ? 'Cloning Sessions...' : `Create ${cloneDays.length} Duplicate Sessions`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════════ */}
          {/* 7. MODAL: RESOLVE DISRUPTED APPOINTMENT DIALOG                      */}
          {/* ═══════════════════════════════════════════════════════════════════ */}
          {resolveTarget && (
            <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div 
                className="bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 rounded-3xl max-w-md w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                role="dialog"
                aria-modal="true"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                  <h3 className="text-base font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-[#0B4F9E] shrink-0" />
                    <span>{resolveTarget.action === 'phone_contacted' ? 'Log Callback & Resolution' : 'Cancel Disrupted Appointment'}</span>
                  </h3>
                  <button 
                    onClick={() => setResolveTarget(null)} 
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                  <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-zinc-900/50 border border-neutral-200/60 dark:border-zinc-800 space-y-1">
                    <div><strong>Patient:</strong> {resolveTarget.patientName}</div>
                    <div><strong>Reference:</strong> <span className="font-mono font-bold text-[#0B4F9E]">{resolveTarget.ref}</span></div>
                    <div><strong>Resolution Action:</strong> {resolveTarget.action === 'phone_contacted' ? 'Telephone Callback Logged' : 'Direct Cancellation'}</div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-zinc-300 mb-1.5">
                      Clinical Operational Notes:
                    </label>
                    <textarea
                      rows={3}
                      value={resolveNotes}
                      onChange={(e) => setResolveNotes(e.target.value)}
                      placeholder="Enter callback notes, standby confirmation, or cancellation rationale..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-neutral-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 px-6 py-4 border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 shrink-0">
                  <button
                    type="button"
                    onClick={() => setResolveTarget(null)}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submittingResolve}
                    onClick={handleConfirmResolve}
                    className="px-5 py-2 rounded-xl bg-[#0B4F9E] text-white text-xs font-bold hover:bg-[#083c78] disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                  >
                    {submittingResolve ? 'Saving Resolution...' : 'Save Resolution'}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </PageLayout>
  )
}
