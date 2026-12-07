'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  Search,
  Filter,
  CheckSquare,
  Square,
  Clock,
  Calendar,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Copy,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Layers,
  ArrowUpDown,
  X,
  RefreshCw,
  Building2,
  Stethoscope,
  Info,
  Users,
  Edit,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Sparkles,
  UserPlus,
  Pencil,
  Camera,
  Activity,
  LogOut,
  LayoutTemplate,
  Download,
  History,
  Upload,
  MapPin,
  FileJson,
} from 'lucide-react'
import { AdminDashboardTabs } from '@/payload/components/AdminDashboardTabs'
import { StudioImageEditor } from '@/components/admin/StudioImageEditor'
import { DailyRosterPdfModal } from '@/components/admin/DailyRosterPdfModal'
import rosterTemplateData from './dailyRosterTemplate.json'
import { tokenizeDoctorSearchQuery, normalizePakistaniNamePhonetics } from '@/lib/data/doctor-card-map'
import { safeApiFetch } from '@/lib/api-client'
import { getCategoryDefaultAvatar } from '@/lib/cms/avatars'
import { cn } from '@/lib/utils'
import {
  normalizeClinicalStatus,
  getCanonicalStatusRowValues,
  normalizeLocationCode,
  extractLocationFromScheduleNote,
  abbreviateClinicalLabel,
  HOSPITAL_ROOM_LOCATIONS,
  COMMON_SLOT_PURPOSE_PRESETS,
  CLINICAL_TIME_OPTIONS,
  CLINICAL_TIME_PRESETS,
  parseAndMergeLlmOrBackupJson,
  type ScopedJsonMergeResult,
} from '@/lib/business-logic/schedule-status-and-labels'

export type DayCode = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface OpdRow {
  id?: string | null
  days: DayCode[]
  startTime: string
  endTime: string
  scheduleNote: string
  scheduleVerified: boolean
  location?: string
  department?: string
}

export interface AdminDoctor {
  id: number
  name: string
  nameUrdu: string
  title: string
  slug: string
  gender?: 'male' | 'female'
  imageUrl?: string | null
  cardImageUrl?: string | null
  statusTags: string[]
  designation: string
  qualifications?: string
  bioEn?: string
  pmdc: string
  isActive: boolean
  department: { id: number; name: string; slug: string; nameUrdu?: string; rosterBlock?: number } | null
  specialty: { id: number; name: string; slug: string; nameUrdu?: string } | null
  opdSchedule: OpdRow[]
  appointmentNote: string
  verificationMetadata: {
    verificationStatus: string
    verifiedBy: string | null
    lastVerifiedAt: string | null
  }
  updatedAt: string
}

const ALL_DAYS: Array<{ key: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'; label: string; short: string }> = [
  { key: 'mon', label: 'Monday', short: 'M' },
  { key: 'tue', label: 'Tuesday', short: 'T' },
  { key: 'wed', label: 'Wednesday', short: 'W' },
  { key: 'thu', label: 'Thursday', short: 'T' },
  { key: 'fri', label: 'Friday', short: 'F' },
  { key: 'sat', label: 'Saturday', short: 'S' },
  { key: 'sun', label: 'Sunday', short: 'S' },
]

export const CLINICAL_STATUS_OPTIONS = [
  { value: 'on_leave', labelEn: 'Off Today', labelUr: 'چھٹی پر', activeClass: 'bg-amber-950 text-amber-300 border-amber-600 ring-1 ring-amber-500/50' },
  { value: 'ot_day', labelEn: 'OT Day', labelUr: 'آپریشن تھیٹر ڈے', activeClass: 'bg-rose-950 text-rose-300 border-rose-600 ring-1 ring-rose-500/50' },
  { value: 'revised_of', labelEn: 'Revised Off', labelUr: 'ریوائزڈ آف', activeClass: 'bg-teal-950 text-teal-300 border-teal-600 ring-1 ring-teal-500/50' },
  { value: 'not_confirmed', labelEn: 'Not Confirmed Yet', labelUr: 'زیرِ تصدیق', activeClass: 'bg-orange-950 text-orange-300 border-orange-600 ring-1 ring-orange-500/50' },
  { value: 'call_before_visit', labelEn: 'Call Before Visit', labelUr: 'پہلے رابطہ کریں', activeClass: 'bg-sky-950 text-sky-300 border-sky-600 ring-1 ring-sky-500/50' },
  { value: 'by_appointment', labelEn: 'By Appointment Only', labelUr: 'صرف پیشگی وقت', activeClass: 'bg-purple-950 text-purple-300 border-purple-600 ring-1 ring-purple-500/50' },
]

export function normalizeTimingWithMinutes(str: string | null | undefined): string {
  if (!str) return ''
  const trimmed = str.trim()
  if (!trimmed) return ''

  // Already standard: e.g. "04:00 PM" or "4:00 PM"
  const standardMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (standardMatch && standardMatch[1] && standardMatch[2] && standardMatch[3]) {
    const h = parseInt(standardMatch[1], 10)
    const m = standardMatch[2]
    const period = standardMatch[3].toUpperCase()
    return `${h.toString().padStart(2, '0')}:${m} ${period}`
  }

  // Matches e.g. "6PM", "6 PM", "11AM"
  const hourPeriodMatch = trimmed.match(/^(\d{1,2})\s*(AM|PM)$/i)
  if (hourPeriodMatch && hourPeriodMatch[1] && hourPeriodMatch[2]) {
    const h = parseInt(hourPeriodMatch[1], 10)
    const period = hourPeriodMatch[2].toUpperCase()
    return `${h.toString().padStart(2, '0')}:00 ${period}`
  }

  // Matches e.g. "1:30PM", "10:30AM", "2.30PM"
  const colonPeriodMatch = trimmed.match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/i)
  if (colonPeriodMatch && colonPeriodMatch[1] && colonPeriodMatch[2]) {
    const h = parseInt(colonPeriodMatch[1], 10)
    const m = colonPeriodMatch[2]
    let period = (colonPeriodMatch[3] || '').toUpperCase()
    if (!period) period = (h >= 7 && h <= 11) ? 'AM' : 'PM'
    return `${h.toString().padStart(2, '0')}:${m} ${period}`
  }

  // Naked integer e.g. "4", "7", "2", "8"
  const nakedNumMatch = trimmed.match(/^(\d{1,2})$/)
  if (nakedNumMatch && nakedNumMatch[1]) {
    const h = parseInt(nakedNumMatch[1], 10)
    const period = (h >= 7 && h <= 11) ? 'AM' : 'PM'
    return `${h.toString().padStart(2, '0')}:00 ${period}`
  }

  if (/^30\s*AM$/i.test(trimmed)) return '10:30 AM'
  if (/^30\s*PM$/i.test(trimmed)) return '01:30 PM'

  return trimmed
}

const ROSTER_BASELINE_NAME_BY_KEY = new Map<string, string>()

const ROSTER_ORDER_INDEX: Map<string, number> = (() => {
  const map = new Map<string, number>()
  let idx = 0
  for (const block of rosterTemplateData as any[]) {
    for (const dept of block.departments || []) {
      for (const doc of dept.doctors || []) {
        if (doc.id && doc.name) {
          ROSTER_BASELINE_NAME_BY_KEY.set(`id:${doc.id}`, String(doc.name))
        }
        if (doc.slug && doc.name) {
          ROSTER_BASELINE_NAME_BY_KEY.set(`slug:${String(doc.slug).toLowerCase().trim()}`, String(doc.name))
        }
        if (doc.id && !map.has(`id:${doc.id}`)) {
          map.set(`id:${doc.id}`, idx)
        }
        if (doc.slug && !map.has(`slug:${String(doc.slug).toLowerCase().trim()}`)) {
          map.set(`slug:${String(doc.slug).toLowerCase().trim()}`, idx)
        }
        const clean = String(doc.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
        if (clean && !map.has(`name:${clean}`)) {
          map.set(`name:${clean}`, idx)
        }
        const fuzzy = String(doc.name || '')
          .toLowerCase()
          .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
          .replace(/\bm\b\.?/gi, 'muhammad')
          .replace(/ud[\s\-_]*din/g, 'uddin')
          .replace(/u[\s\-_]*din/g, 'uddin')
          .replace(/[^a-z0-9]/g, '')
        if (fuzzy && !map.has(`fuzzy:${fuzzy}`)) {
          map.set(`fuzzy:${fuzzy}`, idx)
        }
        idx++
      }
    }
  }
  return map
})()

export function getRosterOrder(doc: { id?: string | number; slug?: string; name?: string }): number {
  if (doc.id && ROSTER_ORDER_INDEX.has(`id:${doc.id}`)) {
    return ROSTER_ORDER_INDEX.get(`id:${doc.id}`)!
  }
  if (doc.slug && ROSTER_ORDER_INDEX.has(`slug:${String(doc.slug).toLowerCase().trim()}`)) {
    return ROSTER_ORDER_INDEX.get(`slug:${String(doc.slug).toLowerCase().trim()}`)!
  }
  const clean = String(doc.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  if (clean && ROSTER_ORDER_INDEX.has(`name:${clean}`)) {
    return ROSTER_ORDER_INDEX.get(`name:${clean}`)!
  }
  const fuzzy = String(doc.name || '')
    .toLowerCase()
    .replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '')
    .replace(/\bm\b\.?/gi, 'muhammad')
    .replace(/ud[\s\-_]*din/g, 'uddin')
    .replace(/u[\s\-_]*din/g, 'uddin')
    .replace(/[^a-z0-9]/g, '')
  if (fuzzy && ROSTER_ORDER_INDEX.has(`fuzzy:${fuzzy}`)) {
    return ROSTER_ORDER_INDEX.get(`fuzzy:${fuzzy}`)!
  }
  return 9999
}

// Cryptographically signed staff authentication headers (HttpOnly cookie + Bearer token)
export function getStaffAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {}
  if (typeof window !== 'undefined') {
    const bearer = sessionStorage.getItem('raazi_staff_bearer')
    if (bearer) {
      headers['Authorization'] = `Bearer ${bearer}`
      headers['x-staff-token'] = bearer
    } else {
      const tokenMatch = document.cookie.match(/raazi-staff-token=([^;]+)/)
      if (tokenMatch && tokenMatch[1]) {
        headers['Authorization'] = `Bearer ${decodeURIComponent(tokenMatch[1])}`
        headers['x-staff-token'] = decodeURIComponent(tokenMatch[1])
      }
    }
  }
  return headers
}

// ── CLIENT-SIDE PERSISTENT SAFETY VAULT ──
// Prevents any doctor timings, visibility, or deletions from ever reverting if code or files are updated
const VAULT_STORAGE_KEY = 'raazi_schedule_manager_vault_v1'

interface ScheduleVaultData {
  overrides: Record<number, {
    opdSchedule?: OpdRow[]
    statusTags?: string[]
    isActive?: boolean
    name?: string
    nameUrdu?: string
    imageUrl?: string | null
    cardImageUrl?: string | null
    appointmentNote?: string | null
    designation?: string | null
    qualifications?: string | null
    bioEn?: string | null
    pmdc?: string | null
    department?: { id: number; name: string; slug: string } | null
    specialty?: { id: number; name: string; slug: string } | null
    updatedAt: string
  }>
  deletedIds: number[]
  lastSavedAt: string
}

function loadScheduleVault(): ScheduleVaultData {
  if (typeof window === 'undefined') return { overrides: {}, deletedIds: [], lastSavedAt: '' }
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        overrides: parsed.overrides || {},
        deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
        lastSavedAt: parsed.lastSavedAt || '',
      }
    }
  } catch {}
  return { overrides: {}, deletedIds: [], lastSavedAt: '' }
}

function saveScheduleVault(data: ScheduleVaultData) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(data))
  } catch {}
}

export const HOSPITAL_MASTER_LOCATIONS = [
  { value: 'Block-1', label: 'Block-1 (Main Campus / Admin Block)' },
  { value: 'Block-2', label: 'Block-2 (Raazi Polyclinic II)' },
  { value: 'Block-3', label: 'Block-3 (Eye Clinic / R-3)' },
  { value: 'Block-4', label: 'Block-4 (Diagnostic Center / R-4)' },
  { value: 'Block-5', label: 'Block-5 (Gyne Block / R-5)' },
  { value: 'Block-6', label: 'Block-6 (Surgical Complex / R-6)' },
  { value: 'Block-9', label: 'Block-9 (Polyclinic & Lab / R-9)' },
  { value: 'Block-10', label: 'Block-10 (Children Hospital / R-10)' },
  { value: 'Block-11', label: 'Block-11 (Building R-11)' },
  { value: 'Raazi Polyclinic', label: 'Raazi Polyclinic' },
  { value: 'Executive Clinics', label: 'Executive OPD Clinics' },
  { value: 'Emergency', label: 'Emergency Department (24/7)' },
]

export function parseAppointmentLocation(note: string | null | undefined): { location: string; room: string } {
  if (!note || !note.trim()) return { location: '', room: '' }
  let raw = note.trim().replace(/^\((.+)\)$/, '$1').trim()

  if (raw.includes(' — ')) {
    const parts = raw.split(' — ')
    const locPart = (parts[0] || '').trim()
    const roomPart = parts.slice(1).join(' — ').trim()
    return { location: locPart, room: roomPart }
  }
  if (raw.includes(' - ')) {
    const parts = raw.split(' - ')
    const locPart = (parts[0] || '').trim()
    const match = HOSPITAL_MASTER_LOCATIONS.find(l => l.value.toLowerCase() === locPart.toLowerCase())
    if (match) {
      return { location: match.value, room: parts.slice(1).join(' - ').trim() }
    }
  }

  const lower = raw.toLowerCase()
  if (lower === 'block-1' || lower === 'block 1' || lower === 'r-1' || lower.includes('admin block')) return { location: 'Block-1', room: '' }
  if (lower === 'block-2' || lower === 'block 2' || lower === 'r-2' || lower.includes('polyclinic ii') || lower.includes('raazi 2')) return { location: 'Block-2', room: '' }
  if (lower === 'block-3' || lower === 'block 3' || lower === 'r-3' || lower.includes('eye clinic')) return { location: 'Block-3', room: '' }
  if (lower === 'block-4' || lower === 'block 4' || lower === 'r-4' || lower.includes('diagnostic center')) return { location: 'Block-4', room: '' }
  if (lower === 'block-5' || lower === 'block 5' || lower === 'r-5' || lower.includes('gyne block')) return { location: 'Block-5', room: '' }
  if (lower === 'block-6' || lower === 'block 6' || lower === 'r-6' || lower.includes('surgical block') || lower.includes('surgical complex')) return { location: 'Block-6', room: '' }
  if (lower === 'block-9' || lower === 'block 9' || lower === 'r-9') return { location: 'Block-9', room: '' }
  if (lower === 'block-10' || lower === 'block 10' || lower === 'r-10' || lower.includes('children hospital')) return { location: 'Block-10', room: '' }
  if (lower === 'block-11' || lower === 'block 11' || lower === 'r-11') return { location: 'Block-11', room: '' }
  if (lower.includes('polyclinic')) return { location: 'Raazi Polyclinic', room: '' }
  if (lower.includes('executive')) return { location: 'Executive Clinics', room: '' }
  if (lower.includes('emergency')) return { location: 'Emergency', room: '' }

  const directMatch = HOSPITAL_MASTER_LOCATIONS.find(l => l.value.toLowerCase() === lower)
  if (directMatch) return { location: directMatch.value, room: '' }

  return { location: raw, room: '' }
}

export function composeAppointmentLocation(location: string, room: string): string {
  const loc = location.trim()
  const rm = room.trim()
  if (loc && rm) return `${loc} — ${rm}`
  if (loc) return loc
  if (rm) return rm
  return ''
}

export interface DoctorScheduleManagerProps {
  showDashboardTabs?: boolean
  embedded?: boolean
  currentUser?: {
    name?: string
    email?: string
    role?: string
  }
}

export function DoctorScheduleManager({
  showDashboardTabs = true,
  embedded = false,
  currentUser,
}: DoctorScheduleManagerProps = {}) {
  // Resolve effective role: prop-supplied user (Payload CMS embed) or sessionStorage (standalone portal)
  const [effectiveRole, setEffectiveRole] = useState<string>(() => {
    if (currentUser?.role) return currentUser.role
    if (typeof window !== 'undefined') {
      try {
        const sessionStr = sessionStorage.getItem('raazi_admin_session')
        if (sessionStr) {
          const parsed = JSON.parse(sessionStr)
          return parsed?.user?.role || parsed?.role || ''
        }
      } catch {}
    }
    return ''
  })
  const isScheduleManager = effectiveRole === 'schedule_manager'

  const [sessionUser, setSessionUser] = useState<{ name?: string; email?: string } | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const sessionStr = sessionStorage.getItem('raazi_admin_session')
        if (sessionStr) {
          const parsed = JSON.parse(sessionStr)
          return parsed?.user || (parsed?.email ? { email: parsed.email } : null)
        }
      } catch {}
    }
    return null
  })

  useEffect(() => {
    if (currentUser?.role) {
      setEffectiveRole(currentUser.role)
      return
    }
    // Read from sessionStorage for standalone portal logins
    if (typeof window !== 'undefined') {
      try {
        const sessionStr = sessionStorage.getItem('raazi_admin_session')
        if (sessionStr) {
          const parsed = JSON.parse(sessionStr)
          const role = parsed?.user?.role || parsed?.role || ''
          if (role) setEffectiveRole(role)
          if (parsed?.user) setSessionUser(parsed.user)
        }
      } catch {}
    }
  }, [currentUser])
  const [accessDeniedNotice, setAccessDeniedNotice] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('denied') === 'content-studio'
    }
    return false
  })

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/schedule/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/admin-users/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/appointments/staff/me', { method: 'DELETE' })
    } catch {}
    if (typeof window !== 'undefined') {
      sessionStorage.clear()
      window.location.href = '/raazi-operations/login'
    }
  }
  const [doctors, setDoctors] = useState<AdminDoctor[]>([])
  const [originalDoctors, setOriginalDoctors] = useState<AdminDoctor[]>([])
  const [departments, setDepartments] = useState<Array<{ id: number; name: string; slug: string; nameUrdu?: string; rosterBlock?: number; isCustom?: boolean }>>([])
  const [specialties, setSpecialties] = useState<Array<{ id: number; name: string; slug: string; nameUrdu?: string; isCustom?: boolean }>>([])
  const [customLocations, setCustomLocations] = useState<Array<{ value: string; label: string; shortCode?: string; isCustom?: boolean }>>([])
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false)
  const [inlineQuickCreate, setInlineQuickCreate] = useState<{
    doctorId: number
    type: 'department' | 'specialty' | 'location'
    name: string
    nameUrdu: string
    rosterBlock: string
  } | null>(null)
  const [inlineCreatingBusy, setInlineCreatingBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [serverConnected, setServerConnected] = useState(true)
  const [serverLoadError, setServerLoadError] = useState<string | null>(null)
  const [isBackupsModalOpen, setIsBackupsModalOpen] = useState(false)
  const [unsyncedLocalCount, setUnsyncedLocalCount] = useState(0)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null)
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null)


  // Selection & bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [bulkModal, setBulkModal] = useState<'days' | 'timings' | 'template' | 'copy' | 'exception' | 'department' | null>(null)
  const [targetDeptIdForModal, setTargetDeptIdForModal] = useState<number | null>(null)
  const [copySourceDoctorId, setCopySourceDoctorId] = useState<number | null>(null)

  // Direct Add & Delete Consultant modals
  const [isAddDoctorModalOpen, setIsAddDoctorModalOpen] = useState(false)
  const [deleteConfirmDoctor, setDeleteConfirmDoctor] = useState<AdminDoctor | null>(null)
  const [deletingDoctor, setDeletingDoctor] = useState(false)

  // 1-Page Printable Daily OPD Roster Sheet (PDF) modal
  const [isRosterPdfOpen, setIsRosterPdfOpen] = useState(false)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState<string>('all')
  const [selectedSpec, setSelectedSpec] = useState<string>('all')
  const [selectedDay, setSelectedDay] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'configured' | 'active' | 'inactive' | 'verified' | 'unverified' | 'missing'>('all')

  // Pagination
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  // Expanded details drawer state
  const [expandedDoctorIds, setExpandedDoctorIds] = useState<Set<number>>(new Set())

  // Keep recently edited/saved rows visible ONLY within the exact search/filter context they were edited in
  const [recentlyEditedIds, setRecentlyEditedIds] = useState<Set<number>>(new Set())
  const [pinnedFilterKeyByDocId, setPinnedFilterKeyByDocId] = useState<Map<number, string>>(() => new Map())

  // Direct inline editing state
  const [inlineEditingIds, setInlineEditingIds] = useState<Set<number>>(new Set())

  const currentFilterKey = useMemo(
    () => `${searchQuery.trim().toLowerCase()}|${selectedDept}|${selectedSpec}|${selectedDay}|${statusFilter}`,
    [searchQuery, selectedDept, selectedSpec, selectedDay, statusFilter]
  )

  const prevFilterKeyRef = useRef(currentFilterKey)
  useEffect(() => {
    if (prevFilterKeyRef.current !== currentFilterKey) {
      prevFilterKeyRef.current = currentFilterKey
      setRecentlyEditedIds(new Set())
    }
  }, [currentFilterKey])

  const pinDoctorToCurrentFilter = useCallback(
    (ids: number[]) => {
      if (!ids || ids.length === 0) return
      setPinnedFilterKeyByDocId(prev => {
        const next = new Map(prev)
        for (const rawId of ids) {
          const numId = Number(rawId)
          if (numId > 0) next.set(numId, currentFilterKey)
        }
        return next
      })
    },
    [currentFilterKey]
  )

  const handleClearAllFilters = useCallback(() => {
    setSearchQuery('')
    setSelectedDept('all')
    setSelectedSpec('all')
    setSelectedDay('all')
    setStatusFilter('all')
    setRecentlyEditedIds(new Set())
    setPinnedFilterKeyByDocId(new Map())
    setExpandedDoctorIds(new Set())
    setInlineEditingIds(new Set())
    setPage(1)
  }, [])

  const toggleInlineEdit = (id: number) => {
    setInlineEditingIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
        pinDoctorToCurrentFilter([id])
      }
      return next
    })
  }

  // Interactive Time Picker Popover state
  const [activePopover, setActivePopover] = useState<{
    doctorId: number
    dayKey: DayCode
    slots: Array<{ start: string; end: string; note?: string; location?: string }>
    dayLocation?: string
    currentStatus?: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null
  } | null>(null)

  const toggleDoctorDetails = (id: number) => {
    setExpandedDoctorIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
        pinDoctorToCurrentFilter([id])
      }
      return next
    })
  }

  
function getShiftStatus(shift: OpdRow | undefined): 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null {
  if (!shift) return null
  return normalizeClinicalStatus(shift.startTime, shift.scheduleNote)
}

  const computeUpdatedDaysTimingDoc = (
    doc: AdminDoctor,
    dayKeys: DayCode[],
    slots: Array<{ start: string; end: string; note?: string; location?: string }>,
    dayLocation?: string
  ): AdminDoctor => {
    const targetDays = Array.from(
      new Set(dayKeys.map(d => String(d).toLowerCase().trim() as DayCode).filter(Boolean))
    )
    if (targetDays.length === 0) return doc
    const targetSet = new Set(targetDays)
    const normalizedDayLoc = normalizeLocationCode(dayLocation)

    // 1. Remove all target days cleanly before inserting updated shifts
    let schedule = (doc.opdSchedule || []).map(row => ({
      ...row,
      days: (row.days || []).filter(d => !targetSet.has(String(d).toLowerCase().trim() as DayCode))
    }))

    // 2. Apply every configured slot across the selected days while preserving per-day rooms & slot labels
    for (const normDayKey of targetDays) {
      for (const slot of slots) {
        const cleanStart = normalizeTimingWithMinutes(slot.start) || slot.start.trim()
        const cleanEnd = normalizeTimingWithMinutes(slot.end) || slot.end.trim()
        if (!cleanStart || !cleanEnd) continue

        const cleanNote = (slot.note || '').trim()
        const cleanLoc = normalizeLocationCode(slot.location) || normalizedDayLoc

        const matchingRow = schedule.find(row => {
          const rowNote = (row.scheduleNote || '').trim()
          const isSystem =
            rowNote.startsWith('Data Sheet') ||
            rowNote.startsWith('legacy') ||
            rowNote === 'approved' ||
            normalizeClinicalStatus(row.startTime, rowNote) !== null
          const rowNoteClean = isSystem ? '' : rowNote
          const rowLoc = normalizeLocationCode(row.location)
          return (
            rowNoteClean.toLowerCase() === cleanNote.toLowerCase() &&
            rowLoc.toLowerCase() === cleanLoc.toLowerCase() &&
            row.startTime.trim().toLowerCase() === cleanStart.trim().toLowerCase() &&
            row.endTime.trim().toLowerCase() === cleanEnd.trim().toLowerCase()
          )
        })

        if (matchingRow) {
          const hasDay = (matchingRow.days || []).some(d => String(d).toLowerCase().trim() === normDayKey)
          if (!hasDay) {
            matchingRow.days.push(normDayKey)
          }
          if (cleanNote) {
            matchingRow.scheduleNote = cleanNote
          }
          if (cleanLoc) {
            matchingRow.location = cleanLoc
          }
        } else {
          schedule.push({
            days: [normDayKey],
            startTime: cleanStart,
            endTime: cleanEnd,
            scheduleNote: cleanNote,
            scheduleVerified: true,
            ...(cleanLoc ? { location: cleanLoc } : {}),
          })
        }
      }
    }

    schedule = schedule.filter(row => (row.days || []).length > 0)
    return {
      ...doc,
      opdSchedule: schedule,
      statusTags: [],
    }
  }

  const computeUpdatedDaysStatusDoc = (
    doc: AdminDoctor,
    dayKeys: DayCode[],
    status: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of',
    dayLocation?: string
  ): AdminDoctor => {
    const targetDays = Array.from(
      new Set(dayKeys.map(d => String(d).toLowerCase().trim() as DayCode).filter(Boolean))
    )
    if (targetDays.length === 0) return doc
    const targetSet = new Set(targetDays)
    const cleanLoc = normalizeLocationCode(dayLocation)

    let schedule = (doc.opdSchedule || []).map(row => ({
      ...row,
      days: (row.days || []).filter(d => !targetSet.has(String(d).toLowerCase().trim() as DayCode))
    }))

    const canonical = getCanonicalStatusRowValues(status)

    const existingStatusRow = schedule.find(row => {
      const rowStatus = normalizeClinicalStatus(row.startTime, row.scheduleNote)
      const rowLoc = normalizeLocationCode(row.location)
      return rowStatus === status && rowLoc.toLowerCase() === cleanLoc.toLowerCase()
    })
    if (existingStatusRow) {
      existingStatusRow.startTime = canonical.startTime
      existingStatusRow.scheduleNote = canonical.scheduleNote
      for (const normDayKey of targetDays) {
        if (!existingStatusRow.days.some(d => String(d).toLowerCase().trim() === normDayKey)) {
          existingStatusRow.days.push(normDayKey)
        }
      }
    } else {
      schedule.push({
        days: targetDays,
        startTime: canonical.startTime,
        endTime: canonical.endTime,
        scheduleNote: canonical.scheduleNote,
        scheduleVerified: true,
        ...(cleanLoc ? { location: cleanLoc } : {}),
      })
    }

    schedule = schedule.filter(row => (row.days || []).length > 0)

    return {
      ...doc,
      opdSchedule: schedule,
      statusTags: [],
    }
  }

  const computeClearedDaysDoc = (doc: AdminDoctor, dayKeys: DayCode[]): AdminDoctor => {
    const targetSet = new Set(dayKeys.map(d => String(d).toLowerCase().trim()))
    if (targetSet.size === 0) return doc
    const schedule = (doc.opdSchedule || [])
      .map(row => ({
        ...row,
        days: (row.days || []).filter(d => !targetSet.has(String(d).toLowerCase().trim())),
      }))
      .filter(row => (row.days || []).length > 0)
    return { ...doc, opdSchedule: schedule, statusTags: [] }
  }

  const updateDoctorDaysTiming = (
    doctorId: number,
    dayKeys: DayCode[],
    slots: Array<{ start: string; end: string; note?: string; location?: string }>,
    dayLocation?: string
  ) => {
    updateDoctorRow(doctorId, doc => computeUpdatedDaysTimingDoc(doc, dayKeys, slots, dayLocation))
  }

  const updateDoctorDayTiming = (
    doctorId: number,
    dayKey: DayCode,
    slots: Array<{ start: string; end: string; note?: string; location?: string }>,
    dayLocation?: string
  ) => updateDoctorDaysTiming(doctorId, [dayKey], slots, dayLocation)

  const updateDoctorDaysStatus = (
    doctorId: number,
    dayKeys: DayCode[],
    status: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of',
    dayLocation?: string
  ) => {
    updateDoctorRow(doctorId, doc => computeUpdatedDaysStatusDoc(doc, dayKeys, status, dayLocation))
  }

  const updateDoctorDayStatus = (
    doctorId: number,
    dayKey: DayCode,
    status: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of',
    dayLocation?: string
  ) => updateDoctorDaysStatus(doctorId, [dayKey], status, dayLocation)

  const clearDoctorDaysTiming = (doctorId: number, dayKeys: DayCode[]) => {
    updateDoctorRow(doctorId, doc => computeClearedDaysDoc(doc, dayKeys))
  }

  const clearDoctorDayTiming = (doctorId: number, dayKey: DayCode) =>
    clearDoctorDaysTiming(doctorId, [dayKey])

  const handleDeleteDoctor = async (doctorId: number, mode: 'deactivate' | 'delete' = 'deactivate') => {
    try {
      setDeletingDoctor(true)
      const docObj = doctors.find(d => d.id === doctorId)
      const result = await safeApiFetch('/api/admin/schedule/delete-doctor', {
        method: 'POST',
        headers: getStaffAuthHeaders(),
        body: JSON.stringify({ id: doctorId, slug: docObj?.slug, mode }),
      })
      const data = result.data
      if (!result.ok || !data?.success) {
        throw new Error(data?.error || result.error || 'Failed to remove doctor')
      }

      if (mode === 'delete') {
        setDoctors(prev => prev.filter(d => d.id !== doctorId))
        setOriginalDoctors(prev => prev.filter(d => d.id !== doctorId))
        // Lock permanent deletion in client vault
        const v = loadScheduleVault()
        v.deletedIds = Array.from(new Set([...v.deletedIds, doctorId]))
        delete v.overrides[doctorId]
        saveScheduleVault(v)
      } else {
        setDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, isActive: false } : d))
        setOriginalDoctors(prev => prev.map(d => d.id === doctorId ? { ...d, isActive: false } : d))
        // Lock hidden/deactivated status in client vault
        const v = loadScheduleVault()
        v.overrides[doctorId] = {
          ...(v.overrides[doctorId] || {}),
          isActive: false,
          updatedAt: new Date().toISOString(),
        }
        saveScheduleVault(v)
      }
      if (typeof window !== 'undefined') {
        try {
          const nextDocs = mode === 'delete' ? doctors.filter(d => d.id !== doctorId) : doctors.map(d => d.id === doctorId ? { ...d, isActive: false } : d)
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(nextDocs))
        } catch {}
      }
      setDeleteConfirmDoctor(null)
      setSaveSuccessMsg(data.message || 'Consultant removed from active roster.')
    } catch (err: any) {
      alert(err.message || 'Error removing consultant')
    } finally {
      setDeletingDoctor(false)
    }
  }

  // Track edited doctor IDs
  const editedDoctorIds = useMemo(() => {
    const origMap = new Map(originalDoctors.map(d => [Number(d.id), d]))
    const ids = new Set<number>()

    for (const d of doctors) {
      const orig = origMap.get(Number(d.id))
      if (!orig) continue

      const normImg = (val: any) => (val === undefined || val === '' || val === '__NONE__') ? null : val
      if (
        (d.name || '') !== (orig.name || '') ||
        (d.nameUrdu || '') !== (orig.nameUrdu || '') ||
        Boolean(d.isActive) !== Boolean(orig.isActive) ||
        (d.appointmentNote || '') !== (orig.appointmentNote || '') ||
        Number(d.department?.id || 0) !== Number(orig.department?.id || 0) ||
        Number(d.specialty?.id || 0) !== Number(orig.specialty?.id || 0) ||
        (d.designation || '') !== (orig.designation || '') ||
        (d.qualifications || '') !== (orig.qualifications || '') ||
        (d.bioEn || '') !== (orig.bioEn || '') ||
        (d.pmdc || '') !== (orig.pmdc || '') ||
        normImg(d.imageUrl) !== normImg(orig.imageUrl) ||
        normImg(d.cardImageUrl) !== normImg(orig.cardImageUrl) ||
        (d.statusTags || []).join(',') !== (orig.statusTags || []).join(',')
      ) {
        ids.add(d.id)
        continue
      }

      if (JSON.stringify(d.opdSchedule) !== JSON.stringify(orig.opdSchedule)) {
        ids.add(d.id)
      }
    }
    return ids
  }, [doctors, originalDoctors])

  // Human-readable diff summary per edited doctor so admin always sees exact changes before saving
  const editedDoctorDiffs = useMemo(() => {
    const origMap = new Map(originalDoctors.map(d => [d.id, d]))
    const diffs: Array<{ id: number; label: string; fields: string[] }> = []

    for (const id of editedDoctorIds) {
      const d = doctors.find(item => item.id === id)
      const orig = origMap.get(id)
      if (!d || !orig) continue
      const fields: string[] = []
      if (d.name !== orig.name) fields.push(`Name: "${orig.name}" → "${d.name || '(empty)'}"`)
      if ((d.nameUrdu || '') !== (orig.nameUrdu || '')) fields.push('Urdu Name')
      if (d.designation !== orig.designation) fields.push('Designation')
      if ((d.qualifications || '') !== (orig.qualifications || '')) fields.push('Qualifications')
      if ((d.bioEn || '') !== (orig.bioEn || '')) fields.push('Description')
      if (d.appointmentNote !== orig.appointmentNote) fields.push('Location/Room')
      if (d.department?.id !== orig.department?.id) fields.push('Department')
      if (d.specialty?.id !== orig.specialty?.id) fields.push('Specialty')
      if (d.pmdc !== orig.pmdc) fields.push('PMDC')
      if (d.isActive !== orig.isActive) fields.push(d.isActive ? 'Activated' : 'Hidden')
      if (d.imageUrl !== orig.imageUrl || d.cardImageUrl !== orig.cardImageUrl) fields.push('Photo/Card')
      if ((d.statusTags || []).join(',') !== (orig.statusTags || []).join(',')) fields.push('Status')
      if (JSON.stringify(d.opdSchedule) !== JSON.stringify(orig.opdSchedule)) fields.push('OPD Timings')

      const fallbackName = orig.name || ROSTER_BASELINE_NAME_BY_KEY.get(`id:${d.id}`) || `Doctor #${d.id}`
      diffs.push({
        id: d.id,
        label: d.name !== orig.name ? `${fallbackName} → ${d.name || '(empty)'}` : (d.name || fallbackName),
        fields,
      })
    }
    return diffs
  }, [editedDoctorIds, doctors, originalDoctors])

  const revertDoctorRow = useCallback((doctorId: number) => {
    const orig = originalDoctors.find(d => d.id === doctorId)
    if (!orig) return
    setDoctors(prev => prev.map(d => d.id === doctorId ? JSON.parse(JSON.stringify(orig)) : d))
    const v = loadScheduleVault()
    if (v.overrides && v.overrides[doctorId]) {
      delete v.overrides[doctorId]
      saveScheduleVault(v)
      setUnsyncedLocalCount(Object.keys(v.overrides).length)
    }
    setSaveErrorMsg(null)
  }, [originalDoctors])

  const allMasterLocations = useMemo(() => {
    const out: Array<{ value: string; label: string; shortCode?: string; isCustom?: boolean }> = [...HOSPITAL_MASTER_LOCATIONS]
    const seen = new Set(out.map((l) => l.value.toLowerCase()))
    for (const loc of customLocations) {
      if (!loc?.value) continue
      const k = loc.value.toLowerCase().trim()
      if (!seen.has(k)) {
        seen.add(k)
        out.push({ value: loc.value, label: loc.label || loc.value, shortCode: loc.shortCode || loc.value, isCustom: true })
      }
    }
    return out
  }, [customLocations])

  const extraCustomRooms = useMemo(
    () =>
      customLocations
        .map((l) => normalizeLocationCode(l.shortCode || l.value) || l.value)
        .filter(Boolean),
    [customLocations]
  )

  const handleCreateCatalogItem = useCallback(
    async (
      type: 'department' | 'specialty' | 'location',
      payload: { name?: string; nameUrdu?: string; rosterBlock?: number | null; value?: string; label?: string; shortCode?: string }
    ): Promise<{ ok: boolean; item?: any; error?: string }> => {
      try {
        const res = await safeApiFetch('/api/admin/schedule/catalog', {
          method: 'POST',
          headers: getStaffAuthHeaders(),
          body: JSON.stringify({ type, action: 'add', ...payload }),
        })
        if (!res.ok || !res.data?.success) {
          return { ok: false, error: res.data?.error || res.error || `Failed to create ${type}` }
        }
        if (Array.isArray(res.data.departments)) setDepartments(res.data.departments)
        if (Array.isArray(res.data.specialties)) setSpecialties(res.data.specialties)
        if (Array.isArray(res.data.locations)) setCustomLocations(res.data.locations)
        return { ok: true, item: res.data.item }
      } catch (err: any) {
        return { ok: false, error: err?.message || `Failed to create ${type}` }
      }
    },
    []
  )

  const handleDeleteCatalogItem = useCallback(
    async (
      type: 'department' | 'specialty' | 'location',
      entry: { id?: number | string; slug?: string; value?: string }
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await safeApiFetch('/api/admin/schedule/catalog', {
          method: 'POST',
          headers: getStaffAuthHeaders(),
          body: JSON.stringify({ type, action: 'delete', ...entry }),
        })
        if (!res.ok || !res.data?.success) {
          return { ok: false, error: res.data?.error || res.error || `Failed to delete ${type}` }
        }
        if (Array.isArray(res.data.departments)) setDepartments(res.data.departments)
        if (Array.isArray(res.data.specialties)) setSpecialties(res.data.specialties)
        if (Array.isArray(res.data.locations)) setCustomLocations(res.data.locations)
        return { ok: true }
      } catch (err: any) {
        return { ok: false, error: err?.message || `Failed to delete ${type}` }
      }
    },
    []
  )

  const departmentCounts = useMemo(() => {
    const counts = new Map<string | number, number>()
    for (const doc of doctors) {
      if (doc.department) {
        if (doc.department.id !== undefined && doc.department.id !== null) {
          counts.set(doc.department.id, (counts.get(doc.department.id) || 0) + 1)
          counts.set(String(doc.department.id), (counts.get(String(doc.department.id)) || 0) + 1)
        }
        if (doc.department.name) {
          counts.set(doc.department.name, (counts.get(doc.department.name) || 0) + 1)
        }
        if (doc.department.slug) {
          counts.set(doc.department.slug, (counts.get(doc.department.slug) || 0) + 1)
        }
      }
    }
    return counts
  }, [doctors])

  const sortedDepartments = useMemo(() => {
    // Deduplicate departments by normalized name to eliminate any duplicate entries
    const seen = new Set<string>()
    const uniqueList: Array<{ id: number | string; name: string; slug: string }> = []
    for (const d of departments) {
      const norm = (d.name || '').trim().toLowerCase()
      if (norm && !seen.has(norm)) {
        seen.add(norm)
        uniqueList.push(d)
      }
    }

    return uniqueList.sort((a, b) => {
      const countA = departmentCounts.get(a.id) || departmentCounts.get(String(a.id)) || departmentCounts.get(a.name) || 0
      const countB = departmentCounts.get(b.id) || departmentCounts.get(String(b.id)) || departmentCounts.get(b.name) || 0
      if (countB !== countA) return countB - countA
      return a.name.localeCompare(b.name)
    })
  }, [departments, departmentCounts])

  const specialtyCounts = useMemo(() => {
    const counts = new Map<string | number, number>()
    for (const doc of doctors) {
      if (doc.specialty) {
        if (doc.specialty.id !== undefined && doc.specialty.id !== null) {
          counts.set(doc.specialty.id, (counts.get(doc.specialty.id) || 0) + 1)
          counts.set(String(doc.specialty.id), (counts.get(String(doc.specialty.id)) || 0) + 1)
        }
        if (doc.specialty.name) {
          counts.set(doc.specialty.name, (counts.get(doc.specialty.name) || 0) + 1)
        }
      }
    }
    return counts
  }, [doctors])

  const dayCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const day of ALL_DAYS) {
      const c = doctors.filter(d =>
        d.opdSchedule && d.opdSchedule.some(r =>
          r.days && r.days.some(k => String(k).toLowerCase().trim() === day.key)
        )
      ).length
      counts.set(day.key, c)
    }
    return counts
  }, [doctors])

  const isDirty = editedDoctorIds.size > 0

  // Window beforeunload guard
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  // Keyboard shortcut Ctrl+S
  const handleSaveAllRef = useRef<() => void>(() => {})

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (isDirty && !saving) {
          handleSaveAllRef.current()
        }
      } else if (e.key === 'Escape' && bulkModal) {
        setBulkModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDirty, saving, bulkModal])

  // Fetch doctors and filters strictly from authoritative live hospital server (NEVER fall back to static seed data)
  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      let data: any = null
      let loadedFromServer = false
      let lastApiError = ''
      try {
        const result = await safeApiFetch(`/api/admin/schedule/doctors?t=${Date.now()}`, {
          cache: 'no-store',
          headers: getStaffAuthHeaders(),
        })
        if (result.status === 401) {
          if (typeof window !== 'undefined') {
            try {
              sessionStorage.removeItem('raazi_staff_bearer')
            } catch {}
            window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
          }
          return
        }
        if (result.ok && result.data && Array.isArray(result.data.doctors) && result.data.doctors.length > 0) {
          data = result.data
          loadedFromServer = true
        } else {
          lastApiError =
            (result.data && (result.data.error || result.data.message)) ||
            result.error ||
            (result.status ? `Server responded with HTTP ${result.status}` : 'Live server returned an empty consultant list')
        }
      } catch (err: any) {
        lastApiError = err?.message || 'Network error while reaching /api/admin/schedule/doctors'
      }

      if (!loadedFromServer || !data || !Array.isArray(data.doctors) || data.doctors.length === 0) {
        setServerConnected(false)
        setServerLoadError(
          `${lastApiError ? lastApiError + '. ' : ''}Schedule Manager will NEVER load fallback/seed timings over your live roster. Verify your connection or session and click Retry.`
        )
        return
      }

      setServerLoadError(null)
      // Read client-side persistent safety vault
      const vault = loadScheduleVault()
      setServerConnected(loadedFromServer)

      let normalizedDoctors = (data.doctors || []).map((doc: any) => ({
        ...doc,
        cardImageUrl: doc.cardImageUrl || null,
        statusTags: Array.isArray(doc.statusTags) ? doc.statusTags : [],
        opdSchedule: (doc.opdSchedule || []).map((row: any) => ({
          ...row,
          startTime: normalizeTimingWithMinutes(row.startTime),
          endTime: normalizeTimingWithMinutes(row.endTime),
        }))
      }))

      const sortByRosterSequence = (list: AdminDoctor[]) =>
        [...list].sort((a: AdminDoctor, b: AdminDoctor) => {
          const oA = getRosterOrder(a)
          const oB = getRosterOrder(b)
          if (oA !== oB) return oA - oB
          return (a.name || '').localeCompare(b.name || '')
        })

      // Keep server baseline strictly pure so local-only browser drafts never impersonate saved server state!
      const sortedServerDoctors: AdminDoctor[] = sortByRosterSequence(normalizedDoctors)
      let displayDoctors: AdminDoctor[] = sortedServerDoctors
      let detectedUnsyncedLocal = 0

      if (!loadedFromServer && vault.deletedIds && vault.deletedIds.length > 0) {
        const delSet = new Set(vault.deletedIds)
        displayDoctors = displayDoctors.filter((d: any) => !delSet.has(d.id))
      }

      if (vault.overrides && Object.keys(vault.overrides).length > 0) {
        let vaultPruned = false
        displayDoctors = displayDoctors.map((doc: any) => {
          const v = vault.overrides[doc.id]
          if (!v) return doc

          const serverTs = Date.parse(doc.updatedAt || '') || 0
          const vaultTs = Date.parse(v.updatedAt || '') || 0

          // Clean up any accidentally corrupted blank name in client vault
          if (typeof v.name === 'string' && v.name.trim() === '') {
            delete v.name
            vaultPruned = true
          }

          const normImg = (val: any) => (val === undefined || val === '' || val === '__NONE__') ? null : val
          const matchesServerAlready =
            (!v.name || String(v.name).trim() === String(doc.name || '').trim()) &&
            (v.nameUrdu === undefined || (v.nameUrdu || '') === (doc.nameUrdu || '')) &&
            (v.isActive === undefined || v.isActive === doc.isActive) &&
            (v.designation === undefined || (v.designation || '') === (doc.designation || '')) &&
            (v.qualifications === undefined || (v.qualifications || '') === (doc.qualifications || '')) &&
            (v.bioEn === undefined || (v.bioEn || '') === (doc.bioEn || '')) &&
            (v.appointmentNote === undefined || (v.appointmentNote || '') === (doc.appointmentNote || '')) &&
            (v.imageUrl === undefined || normImg(v.imageUrl) === normImg(doc.imageUrl)) &&
            (v.cardImageUrl === undefined || normImg(v.cardImageUrl) === normImg(doc.cardImageUrl)) &&
            (v.statusTags === undefined || (v.statusTags || []).join(',') === (doc.statusTags || []).join(',')) &&
            (v.opdSchedule === undefined || JSON.stringify(v.opdSchedule) === JSON.stringify(doc.opdSchedule))

          if ((loadedFromServer && serverTs > 0 && vaultTs <= serverTs) || (loadedFromServer && matchesServerAlready)) {
            delete vault.overrides[doc.id]
            vaultPruned = true
            return doc
          }

          if (loadedFromServer) {
            detectedUnsyncedLocal++
          }

          const safeServerName = (doc.name && String(doc.name).trim())
            ? doc.name
            : (ROSTER_BASELINE_NAME_BY_KEY.get(`id:${doc.id}`) || ROSTER_BASELINE_NAME_BY_KEY.get(`slug:${String(doc.slug || '').toLowerCase()}`) || `Consultant #${doc.id}`)

          return {
            ...doc,
            opdSchedule: v.opdSchedule !== undefined ? v.opdSchedule : doc.opdSchedule,
            statusTags: v.statusTags !== undefined ? v.statusTags : doc.statusTags,
            isActive: v.isActive !== undefined ? v.isActive : doc.isActive,
            name: (v.name && String(v.name).trim()) ? v.name : safeServerName,
            nameUrdu: v.nameUrdu !== undefined ? v.nameUrdu : doc.nameUrdu,
            imageUrl: v.imageUrl !== undefined ? v.imageUrl : doc.imageUrl,
            cardImageUrl: v.cardImageUrl !== undefined ? v.cardImageUrl : doc.cardImageUrl,
            appointmentNote: v.appointmentNote !== undefined ? v.appointmentNote : doc.appointmentNote,
            designation: v.designation !== undefined ? v.designation : doc.designation,
            qualifications: v.qualifications !== undefined ? v.qualifications : doc.qualifications,
            bioEn: v.bioEn !== undefined ? v.bioEn : doc.bioEn,
            pmdc: v.pmdc !== undefined ? v.pmdc : doc.pmdc,
            department: v.department !== undefined ? v.department : doc.department,
            specialty: v.specialty !== undefined ? v.specialty : doc.specialty,
          }
        })
        if (vaultPruned) {
          saveScheduleVault(vault)
        }
      }

      setUnsyncedLocalCount(loadedFromServer ? detectedUnsyncedLocal : 0)

      if (loadedFromServer && typeof window !== 'undefined') {
        try {
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(sortedServerDoctors))
        } catch {}
      }

      displayDoctors = sortByRosterSequence(displayDoctors)

      setDoctors(displayDoctors)
      setOriginalDoctors(JSON.parse(JSON.stringify(loadedFromServer ? sortedServerDoctors : displayDoctors)))
      setDepartments(data.departments || [])
      setSpecialties(data.specialties || [])
      if (Array.isArray(data.locations)) setCustomLocations(data.locations)
    } catch (err: any) {
      setSaveErrorMsg(err.message || 'Error loading doctors')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Helper: check whether a doctor matches active search/dropdown filters
  const doesDoctorMatchFilters = useCallback((doc: AdminDoctor) => {
    if (searchQuery.trim()) {
      const { raw: q, tokens } = tokenizeDoctorSearchQuery(searchQuery)
      const origDoc = originalDoctors.find(o => o.id === doc.id)
      const baselineTemplateName =
        ROSTER_BASELINE_NAME_BY_KEY.get(`id:${doc.id}`) ||
        ROSTER_BASELINE_NAME_BY_KEY.get(`slug:${String(doc.slug || '').toLowerCase().trim()}`) ||
        ''
      const searchableFields = [
        doc.name || '',
        origDoc?.name || '',
        baselineTemplateName,
        (doc.slug || '').replace(/-/g, ' '),
        doc.slug || '',
        String((doc as any).docIdString || ''),
        doc.nameUrdu || '',
        doc.specialty?.name || '',
        doc.department?.name || '',
        doc.designation || '',
        doc.appointmentNote || '',
        doc.qualifications || '',
        doc.pmdc || '',
      ]
      const combinedLower = searchableFields.join(' ').toLowerCase()
      const nameWords = `${doc.name || ''} ${origDoc?.name || ''} ${baselineTemplateName}`
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean)

      const matchesFullPhrase = q ? combinedLower.includes(q) : true
      const matchesAllTokens =
        tokens.length > 0 &&
        tokens.every((tok) => {
          if (combinedLower.includes(tok)) return true
          if (tok.length >= 4) {
            const phonTok = normalizePakistaniNamePhonetics(tok)
            if (phonTok.length >= 4 && nameWords.some((w) => w.length >= 4 && normalizePakistaniNamePhonetics(w).startsWith(phonTok))) {
              return true
            }
          }
          return false
        })

      if (!matchesFullPhrase && !matchesAllTokens) {
        return false
      }
    }

    if (selectedDept !== 'all') {
      const dId = doc.department?.id !== undefined ? String(doc.department.id) : ''
      const dName = (doc.department?.name || '').toLowerCase()
      const dSlug = (doc.department?.slug || '').toLowerCase()
      const sId = doc.specialty?.id !== undefined ? String(doc.specialty.id) : ''
      const sName = (doc.specialty?.name || '').toLowerCase()
      const sSlug = (doc.specialty?.slug || '').toLowerCase()
      const target = selectedDept.toLowerCase()

      const matchesDept = dId === selectedDept || dName === target || dSlug === target || (target.length > 3 && dName.includes(target))
      const matchesSpec = sId === selectedDept || sName === target || sSlug === target || (target.length > 3 && sName.includes(target))

      if (!matchesDept && !matchesSpec) {
        return false
      }
    }

    if (selectedDay !== 'all') {
      const worksOnDay = doc.opdSchedule && doc.opdSchedule.some(r =>
        r.days && r.days.some(k => String(k).toLowerCase().trim() === selectedDay)
      )
      if (!worksOnDay) return false
    }

    if (statusFilter === 'configured') {
      const isConfigured = doc.opdSchedule.length > 0 && doc.opdSchedule.some(r => r.days.length > 0 && r.startTime && r.endTime)
      if (!isConfigured) return false
    }
    if (statusFilter === 'active' && !doc.isActive) return false
    if (statusFilter === 'inactive' && doc.isActive) return false
    if (statusFilter === 'verified') {
      const hasVerified = doc.opdSchedule.some(r => r.scheduleVerified)
      if (!hasVerified) return false
    }
    if (statusFilter === 'unverified') {
      const hasVerified = doc.opdSchedule.some(r => r.scheduleVerified)
      if (hasVerified) return false
    }
    if (statusFilter === 'missing') {
      const isConfigured = doc.opdSchedule.length > 0 && doc.opdSchedule.some(r => r.days.length > 0 && r.startTime && r.endTime)
      if (isConfigured) return false
    }

    return true
  }, [searchQuery, originalDoctors, selectedDept, selectedDay, statusFilter])

  // Filtered doctors — pin edited/saved rows ONLY within the active search/filter where editing started
  // so old searches NEVER pollute new unrelated searches or filter selections
  const isDoctorPinnedInCurrentFilter = useCallback(
    (doc: AdminDoctor) => {
      const isTrackedState =
        inlineEditingIds.has(doc.id) ||
        expandedDoctorIds.has(doc.id) ||
        editedDoctorIds.has(doc.id) ||
        recentlyEditedIds.has(doc.id)
      if (!isTrackedState) return false
      return pinnedFilterKeyByDocId.get(doc.id) === currentFilterKey
    },
    [inlineEditingIds, expandedDoctorIds, editedDoctorIds, recentlyEditedIds, pinnedFilterKeyByDocId, currentFilterKey]
  )

  const filteredDoctors = useMemo(() => {
    return doctors.filter(doc => {
      if (isDoctorPinnedInCurrentFilter(doc)) {
        return true
      }
      return doesDoctorMatchFilters(doc)
    }).sort((a, b) => {
      const oA = getRosterOrder(a)
      const oB = getRosterOrder(b)
      if (oA !== oB) return oA - oB
      return (a.name || '').localeCompare(b.name || '')
    })
  }, [doctors, isDoctorPinnedInCurrentFilter, doesDoctorMatchFilters])

  // Paginated doctors
  const totalPages = Math.ceil(filteredDoctors.length / pageSize) || 1
  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages)
    }
  }, [page, totalPages])
  const paginatedDoctors = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredDoctors.slice(start, start + pageSize)
  }, [filteredDoctors, page, pageSize])

  // Select all on page vs select all filtered
  const handleDownloadBackup = async () => {
    try {
      const res = await fetch(`/api/admin/schedule/backups?download=current&t=${Date.now()}`, {
        cache: 'no-store',
        headers: getStaffAuthHeaders(),
      })
      if (res.status === 401) {
        window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
        return
      }
      if (res.ok) {
        const blob = await res.blob()
        const cd = res.headers.get('Content-Disposition') || ''
        const m = cd.match(/filename="?([^"]+)"?/)
        const filename = (m && m[1]) ? m[1] : `raazi-schedule-backup-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
        return
      }
    } catch {}

    if (doctors.length > 0) {
      const payload = {
        version: 1,
        createdAt: new Date().toISOString(),
        reason: 'browser_roster_export',
        doctors,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `raazi-schedule-roster-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    }
  }

  const handleDownloadEmergencyLocalDraft = () => {
    try {
      const vault = localStorage.getItem(VAULT_STORAGE_KEY)
      const snap = localStorage.getItem('raazi_schedule_manager_snapshot_v1')
      const parsedSnap = snap ? JSON.parse(snap) : []
      const payload = {
        version: 1,
        createdAt: new Date().toISOString(),
        reason: 'emergency_browser_draft',
        doctors: Array.isArray(parsedSnap) ? parsedSnap : [],
        localVault: vault ? JSON.parse(vault) : null,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `raazi-emergency-local-draft-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {}
  }

  const isAllOnPageSelected = paginatedDoctors.length > 0 && paginatedDoctors.every(d => selectedIds.has(d.id))

  const toggleSelectAllOnPage = () => {
    const next = new Set(selectedIds)
    if (isAllOnPageSelected) {
      paginatedDoctors.forEach(d => next.delete(d.id))
    } else {
      paginatedDoctors.forEach(d => next.add(d.id))
    }
    setSelectedIds(next)
  }

  const selectAllFiltered = () => {
    const next = new Set(selectedIds)
    filteredDoctors.forEach(d => next.add(d.id))
    setSelectedIds(next)
  }

  const clearSelection = () => {
    setSelectedIds(new Set())
  }

  const toggleSelectOne = (id: number) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  const isDoctorDifferentFromOrig = (doc: AdminDoctor, orig: AdminDoctor | undefined): boolean => {
    if (!orig) return true
    return (
      doc.name !== orig.name ||
      (doc.nameUrdu || '') !== (orig.nameUrdu || '') ||
      doc.isActive !== orig.isActive ||
      (doc.appointmentNote || '') !== (orig.appointmentNote || '') ||
      doc.department?.id !== orig.department?.id ||
      doc.specialty?.id !== orig.specialty?.id ||
      (doc.designation || '') !== (orig.designation || '') ||
      (doc.qualifications || '') !== (orig.qualifications || '') ||
      (doc.bioEn || '') !== (orig.bioEn || '') ||
      (doc.pmdc || '') !== (orig.pmdc || '') ||
      (doc.imageUrl || '') !== (orig.imageUrl || '') ||
      (doc.cardImageUrl || '') !== (orig.cardImageUrl || '') ||
      (doc.statusTags || []).join(',') !== (orig.statusTags || []).join(',') ||
      JSON.stringify(doc.opdSchedule || []) !== JSON.stringify(orig.opdSchedule || [])
    )
  }

  const syncDoctorsToLocalVault = (updatedDoctors: AdminDoctor[], touchedIds?: number[]) => {
    if (typeof window === 'undefined') return
    const v = loadScheduleVault()
    const origMap = new Map(originalDoctors.map(d => [Number(d.id), d]))
    const docMap = new Map(updatedDoctors.map(d => [Number(d.id), d]))
    const idsToCheck = touchedIds && touchedIds.length > 0
      ? touchedIds
      : updatedDoctors.map(d => d.id)

    const nowMs = Date.now()
    for (const rawId of idsToCheck) {
      const id = Number(rawId)
      const doc = docMap.get(id)
      if (!doc) continue
      const orig = origMap.get(id)
      if (isDoctorDifferentFromOrig(doc, orig)) {
        const origUpdatedMs = orig?.updatedAt ? (Date.parse(orig.updatedAt) || 0) : 0
        const safeUpdatedIso = new Date(Math.max(nowMs, origUpdatedMs + 60_000)).toISOString()
        v.overrides[id] = {
          opdSchedule: doc.opdSchedule || [],
          statusTags: doc.statusTags || [],
          isActive: doc.isActive,
          name: doc.name,
          nameUrdu: doc.nameUrdu,
          imageUrl: doc.imageUrl ?? null,
          cardImageUrl: doc.cardImageUrl ?? null,
          appointmentNote: doc.appointmentNote || '',
          designation: doc.designation || '',
          qualifications: doc.qualifications ?? '',
          bioEn: doc.bioEn ?? '',
          pmdc: doc.pmdc || '',
          department: doc.department,
          specialty: doc.specialty,
          updatedAt: safeUpdatedIso,
        }
      } else {
        delete v.overrides[id]
      }
    }
    saveScheduleVault(v)
    setUnsyncedLocalCount(Object.keys(v.overrides).length)
  }

  // Row mutation helper (stages to React state + local browser safety vault)
  const updateDoctorRow = (id: number, updater: (prev: AdminDoctor) => AdminDoctor) => {
    pinDoctorToCurrentFilter([id])
    setDoctors(prev => {
      const next = prev.map(d => (d.id === id ? updater(d) : d))
      syncDoctorsToLocalVault(next, [id])
      return next
    })
  }

  // Inline day toggle for a doctor
  const toggleDoctorDay = (doctorId: number, rowIndex: number, day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun') => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      if (!schedule[rowIndex]) {
        schedule[rowIndex] = { days: [], startTime: '', endTime: '', scheduleNote: '', scheduleVerified: false }
      }
      const currentRow = { ...schedule[rowIndex] }
      const currentDays = [...currentRow.days]
      if (currentDays.includes(day)) {
        currentRow.days = currentDays.filter(d => d !== day)
      } else {
        currentRow.days = [...currentDays, day]
      }
      schedule[rowIndex] = currentRow
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Inline timing change for a doctor
  const setDoctorTiming = (doctorId: number, rowIndex: number, startTime: string, endTime: string) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      if (!schedule[rowIndex]) {
        schedule[rowIndex] = { days: [], startTime: '', endTime: '', scheduleNote: '', scheduleVerified: false }
      }
      schedule[rowIndex] = { ...schedule[rowIndex], startTime, endTime }
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Inline note change
  const setDoctorNote = (doctorId: number, rowIndex: number, scheduleNote: string) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      if (!schedule[rowIndex]) {
        schedule[rowIndex] = { days: [], startTime: '', endTime: '', scheduleNote: '', scheduleVerified: false }
      }
      schedule[rowIndex] = { ...schedule[rowIndex], scheduleNote }
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Inline verification toggle
  const toggleDoctorVerified = (doctorId: number, rowIndex: number) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      if (!schedule[rowIndex]) return doc
      const currentVerified = schedule[rowIndex].scheduleVerified
      schedule[rowIndex] = { ...schedule[rowIndex], scheduleVerified: !currentVerified }
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Add another schedule row to a doctor
  const addScheduleRow = (doctorId: number) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      schedule.push({
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
        startTime: '4:00 PM',
        endTime: '7:00 PM',
        scheduleNote: '',
        scheduleVerified: true,
      })
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Remove schedule row
  const removeScheduleRow = (doctorId: number, rowIndex: number) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = doc.opdSchedule.filter((_, idx) => idx !== rowIndex)
      return { ...doc, opdSchedule: schedule }
    })
  }

  // One-click quick shift preset for a doctor
  const applyQuickPreset = (doctorId: number, presetType: 'morning' | 'evening' | 'weekend') => {
    updateDoctorRow(doctorId, doc => {
      let days: DayCode[] = ['mon', 'tue', 'wed', 'thu', 'fri']
      let startTime = '08:00 AM'
      let endTime = '02:00 PM'
      let scheduleNote = 'Morning OPD Clinic'

      if (presetType === 'evening') {
        days = ['mon', 'tue', 'wed', 'thu', 'fri']
        startTime = '04:00 PM'
        endTime = '08:00 PM'
        scheduleNote = 'Evening Specialist Clinic'
      } else if (presetType === 'weekend') {
        days = ['sat', 'sun']
        startTime = '09:00 AM'
        endTime = '01:00 PM'
        scheduleNote = 'Weekend OPD Clinic'
      }

      const schedule = [...(doc.opdSchedule || [])]
      schedule.push({
        days,
        startTime,
        endTime,
        scheduleNote,
        scheduleVerified: true,
      })
      return { ...doc, opdSchedule: schedule }
    })
  }

  // Quick day grouping helper for a shift row
  const setDoctorDaysShortcut = (doctorId: number, rowIndex: number, days: DayCode[]) => {
    updateDoctorRow(doctorId, doc => {
      const schedule = [...(doc.opdSchedule || [])]
      if (!schedule[rowIndex]) {
        schedule[rowIndex] = { days: [], startTime: '08:00 AM', endTime: '02:00 PM', scheduleNote: '', scheduleVerified: true }
      }
      schedule[rowIndex] = { ...schedule[rowIndex], days: [...days] }
      return { ...doc, opdSchedule: schedule }
    })
  }

  const applySelectedDoctorsEdit = (
    targetSet: Set<number>,
    transform: (doc: AdminDoctor) => AdminDoctor
  ) => {
    if (targetSet.size === 0) return
    setDoctors(prev => {
      const next = prev.map(doc => (targetSet.has(doc.id) ? transform(doc) : doc))
      syncDoctorsToLocalVault(next, Array.from(targetSet))
      return next
    })
  }

  // Bulk actions on selected doctors
  const applyBulkDays = (days: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[]) => {
    applySelectedDoctorsEdit(selectedIds, doc => {
      const schedule = doc.opdSchedule.length > 0
        ? doc.opdSchedule.map(r => ({ ...r, days: [...days] }))
        : [{ days: [...days], startTime: '4:00 PM', endTime: '7:00 PM', scheduleNote: '', scheduleVerified: true }]
      return { ...doc, opdSchedule: schedule }
    })
    setBulkModal(null)
  }

  const applyBulkTimings = (startTime: string, endTime: string, note?: string, location?: string) => {
    const cleanNote = (note || '').trim()
    const cleanLoc = normalizeLocationCode(location || '')
    applySelectedDoctorsEdit(selectedIds, doc => {
      const schedule = doc.opdSchedule.length > 0
        ? doc.opdSchedule.map(r => ({
            ...r,
            startTime,
            endTime,
            ...(cleanNote ? { scheduleNote: cleanNote } : {}),
            ...(cleanLoc ? { location: cleanLoc } : {}),
          }))
        : [{
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as DayCode[],
            startTime,
            endTime,
            scheduleNote: cleanNote,
            scheduleVerified: true,
            ...(cleanLoc ? { location: cleanLoc } : {}),
          }]
      return { ...doc, opdSchedule: schedule }
    })
    setBulkModal(null)
  }

  const applyBulkTemplate = (template: { days: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[]; start: string; end: string; note?: string }) => {
    applySelectedDoctorsEdit(selectedIds, doc => ({
      ...doc,
      opdSchedule: [
        {
          days: [...template.days],
          startTime: template.start,
          endTime: template.end,
          scheduleNote: template.note || '',
          scheduleVerified: true,
        },
      ],
    }))
    setBulkModal(null)
  }

  const applyBulkCopy = () => {
    if (!copySourceDoctorId) return
    const sourceDoc = doctors.find(d => d.id === copySourceDoctorId)
    if (!sourceDoc) return

    applySelectedDoctorsEdit(selectedIds, doc => ({
      ...doc,
      opdSchedule: JSON.parse(JSON.stringify(sourceDoc.opdSchedule || [])),
      appointmentNote: sourceDoc.appointmentNote || '',
    }))
    setBulkModal(null)
    setCopySourceDoctorId(null)
  }

  const applyBulkException = (exceptionDate: string, noteText: string) => {
    if (!exceptionDate) return
    const exceptionString = `Exception [${exceptionDate}]: ${noteText || 'Closed / Holiday'}`

    applySelectedDoctorsEdit(selectedIds, doc => ({
      ...doc,
      opdSchedule: doc.opdSchedule.map(r => ({
        ...r,
        scheduleNote: r.scheduleNote ? `${r.scheduleNote} | ${exceptionString}` : exceptionString,
      })),
    }))
    setBulkModal(null)
  }

  // Bulk Clinical Status Tag Management
  const applyBulkStatusTag = (tagValue: string) => {
    if (selectedIds.size === 0) return
    applySelectedDoctorsEdit(selectedIds, doc => {
      const current = doc.statusTags || []
      if (current.includes(tagValue)) {
        return { ...doc, statusTags: current.filter(t => t !== tagValue) }
      }
      if (tagValue === 'on_leave') {
        return { ...doc, statusTags: ['on_leave'] }
      }
      return { ...doc, statusTags: [tagValue] }
    })
    setSaveSuccessMsg(`Updated status tag for ${selectedIds.size} consultant(s). Click "Save All Changes" to publish.`)
  }

  const clearBulkStatusTags = () => {
    if (selectedIds.size === 0) return
    applySelectedDoctorsEdit(selectedIds, doc => ({ ...doc, statusTags: [] }))
    setSaveSuccessMsg(`Cleared clinical status tags for ${selectedIds.size} consultant(s).`)
  }

  const commitDoctorsBatchToServer = async (
    targetDoctors: AdminDoctor[],
    opts?: { successMessage?: string; clearSelectedOnSuccess?: boolean; customBaseList?: AdminDoctor[] }
  ): Promise<{ ok: boolean; error?: string; message?: string }> => {
    if (targetDoctors.length === 0) {
      return { ok: true, message: 'No pending edits to save.' }
    }

    const origMap = new Map(originalDoctors.map(d => [Number(d.id), d]))
    const payloadDoctors = targetDoctors.map(doc => {
      const orig = origMap.get(Number(doc.id))
      return {
        id: Number(doc.id),
        slug: doc.slug,
        name: doc.name,
        nameUrdu: doc.nameUrdu,
        imageUrl: doc.imageUrl ?? null,
        cardImageUrl: doc.cardImageUrl ?? null,
        statusTags: doc.statusTags || [],
        isActive: doc.isActive,
        opdSchedule: doc.opdSchedule,
        appointmentNote: doc.appointmentNote,
        department: doc.department
          ? { id: doc.department.id, name: doc.department.name, slug: doc.department.slug, ...(doc.department.rosterBlock ? { rosterBlock: doc.department.rosterBlock } : {}) }
          : null,
        specialty: doc.specialty
          ? { id: doc.specialty.id, name: doc.specialty.name, slug: doc.specialty.slug }
          : null,
        designation: doc.designation || null,
        qualifications: doc.qualifications ?? '',
        bioEn: doc.bioEn ?? '',
        pmdc: doc.pmdc || null,
        expectedUpdatedAt: orig?.updatedAt,
      }
    })

    const invalidDoc = payloadDoctors.find(d => !d.name || d.name.trim().length < 2)
    if (invalidDoc) {
      setInlineEditingIds(prev => new Set([...prev, invalidDoc.id]))
      const errMsg = `Doctor name cannot be empty (check Consultant #${invalidDoc.id}). Please enter a valid full name before saving.`
      setSaveErrorMsg(errMsg)
      return { ok: false, error: errMsg }
    }

    setSaving(true)
    setSaveSuccessMsg(null)
    setSaveErrorMsg(null)

    try {
      const result = await safeApiFetch('/api/admin/schedule/batch-save', {
        method: 'POST',
        headers: getStaffAuthHeaders(),
        body: JSON.stringify({ doctors: payloadDoctors }),
      })

      const data = result.data

      if (!result.ok || !data?.success || Number(data.updatedCount ?? 0) === 0 || (data.errors && data.errors.length > 0)) {
        if (result.status === 401) {
          syncDoctorsToLocalVault(doctors, targetDoctors.map(d => Number(d.id)))
          throw new Error('Staff session expired. Your pending schedule changes are safely preserved locally — please sign in again and click "Save All Changes".')
        }
        if (result.status === 409) {
          throw new Error(data?.error || 'Concurrency conflict: Records were modified by another administrator.')
        }
        throw new Error(data?.errors?.[0]?.error || data?.error || result.error || 'Failed to save changes to server.')
      }

      const fallbackTs = new Date().toISOString()
      const updateMap = new Map<number, string>()
      if (Array.isArray(data.updatedDoctors)) {
        for (const u of data.updatedDoctors) {
          const numId = Number(u?.id)
          if (numId) updateMap.set(numId, String(u.updatedAt || fallbackTs))
        }
      }
      if (Array.isArray(data.updatedIds)) {
        for (const uid of data.updatedIds) {
          const numId = Number(uid)
          if (numId && !updateMap.has(numId)) updateMap.set(numId, fallbackTs)
        }
      }
      if (updateMap.size === 0) {
        for (const pDoc of payloadDoctors) {
          updateMap.set(Number(pDoc.id), fallbackTs)
        }
      }

      const targetById = new Map(targetDoctors.map(d => [Number(d.id), d]))
      const baseList = opts?.customBaseList || doctors
      const nextSnapshotDocs = baseList.map(d => {
        const numId = Number(d.id)
        const committed = targetById.get(numId)
        const baseDoc = committed || d
        return updateMap.has(numId) ? { ...baseDoc, updatedAt: updateMap.get(numId)! } : baseDoc
      })

      setDoctors(nextSnapshotDocs)
      setOriginalDoctors(prev => {
        const nextOrig = prev.map(d => {
          const numId = Number(d.id)
          if (!updateMap.has(numId)) return d
          const committed = targetById.get(numId) || nextSnapshotDocs.find(curr => Number(curr.id) === numId) || d
          return { ...JSON.parse(JSON.stringify(committed)), updatedAt: updateMap.get(numId)! }
        })
        const existingOrigIds = new Set(nextOrig.map(o => Number(o.id)))
        for (const [id, ts] of updateMap.entries()) {
          if (!existingOrigIds.has(id)) {
            const committed = targetById.get(id) || nextSnapshotDocs.find(curr => Number(curr.id) === id)
            if (committed) {
              nextOrig.push({ ...JSON.parse(JSON.stringify(committed)), updatedAt: ts })
            }
          }
        }
        return nextOrig
      })

      const savedDocIds = payloadDoctors.map(d => Number(d.id))
      setRecentlyEditedIds(prev => new Set([...prev, ...savedDocIds]))
      pinDoctorToCurrentFilter(savedDocIds)
      setInlineEditingIds(prev => {
        const next = new Set(prev)
        payloadDoctors.forEach(d => next.delete(Number(d.id)))
        return next
      })

      const finalMsg =
        opts?.successMessage ||
        `${data.message || `Successfully saved ${data.updatedCount} doctor schedule(s).`} (${payloadDoctors.map(d => d.name).slice(0, 3).join(', ')}${payloadDoctors.length > 3 ? '...' : ''})`
      setSaveSuccessMsg(finalMsg)

      // Server confirmed save — remove these IDs from local draft vault so all devices stay in strict sync
      const v = loadScheduleVault()
      for (const item of payloadDoctors) {
        delete v.overrides[item.id]
        delete v.overrides[Number(item.id)]
      }
      v.lastSavedAt = fallbackTs
      saveScheduleVault(v)
      setUnsyncedLocalCount(Object.keys(v.overrides).length)
      setServerConnected(true)

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(nextSnapshotDocs))
        } catch {}
      }
      if (opts?.clearSelectedOnSuccess) {
        clearSelection()
      }
      return { ok: true, message: finalMsg }
    } catch (err: any) {
      const errMsg = `${err.message || 'Error saving changes'}`
      setSaveErrorMsg(errMsg)
      return { ok: false, error: errMsg }
    } finally {
      setSaving(false)
    }
  }

  const handleSaveSelectedDoctors = async () => {
    if (selectedIds.size === 0) return
    const targetDocs = Array.from(selectedIds)
      .map(id => doctors.find(d => d.id === id))
      .filter((d): d is AdminDoctor => Boolean(d))
    await commitDoctorsBatchToServer(targetDocs, {
      successMessage: `Successfully saved ${targetDocs.length} selected consultant(s) (${targetDocs.map(d => d.name).slice(0, 3).join(', ')}${targetDocs.length > 3 ? '...' : ''}) directly to database.`,
      clearSelectedOnSuccess: true,
    })
  }

  const openDepartmentScheduleModal = (deptIdStr?: string) => {
    if (deptIdStr && deptIdStr !== 'all') {
      setTargetDeptIdForModal(Number(deptIdStr))
    } else if (departments.length > 0 && departments[0]) {
      setTargetDeptIdForModal(departments[0].id)
    }
    setBulkModal('department')
  }

  const applyDepartmentSchedule = (
    deptId: number,
    schedule: {
      days: DayCode[]
      startTime: string
      endTime: string
      scheduleNote: string
      scheduleVerified: boolean
      location?: string
    }
  ) => {
    const targetDept = departments.find(d => d.id === deptId)
    const matchingDocs = doctors.filter(doc => doc.department?.id === deptId)

    if (matchingDocs.length === 0) {
      alert(`No consultants currently found in department "${targetDept?.name || deptId}".`)
      return
    }

    const matchingIds = new Set(matchingDocs.map(d => d.id))
    const cleanLoc = normalizeLocationCode(schedule.location || '')

    applySelectedDoctorsEdit(matchingIds, doc => ({
      ...doc,
      opdSchedule: [
        {
          days: [...schedule.days],
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          scheduleNote: schedule.scheduleNote,
          scheduleVerified: schedule.scheduleVerified,
          ...(cleanLoc ? { location: cleanLoc } : {}),
        },
      ],
    }))

    // Select them to highlight in table
    setSelectedIds(matchingIds)
    setBulkModal(null)
    setSaveSuccessMsg(
      `Applied schedule (${schedule.days.map(d => d.toUpperCase()).join(', ')} · ${schedule.startTime} – ${schedule.endTime}) to all ${matchingDocs.length} consultant(s) in ${targetDept?.name || 'department'}. Click "Save All Changes" (Ctrl+S) to commit to database.`
    )
  }

  const applyBulkVerify = (verified: boolean) => {
    applySelectedDoctorsEdit(selectedIds, doc => ({
      ...doc,
      opdSchedule: doc.opdSchedule.map(r => ({ ...r, scheduleVerified: verified })),
    }))
  }

  const applyBulkActive = (active: boolean) => {
    applySelectedDoctorsEdit(selectedIds, doc => ({ ...doc, isActive: active }))
  }

  const applyBulkClearSchedule = () => {
    if (!window.confirm(`Are you sure you want to clear OPD schedules for ${selectedIds.size} selected doctor(s)?`)) {
      return
    }
    applySelectedDoctorsEdit(selectedIds, doc => ({ ...doc, opdSchedule: [] }))
  }

  // Discard all changes
  const handleDiscard = () => {
    if (!window.confirm('Discard all unsaved edits? This will reset all doctor fields to the live server state.')) {
      return
    }
    setDoctors(JSON.parse(JSON.stringify(originalDoctors)))
    const v = loadScheduleVault()
    v.overrides = {}
    saveScheduleVault(v)
    setUnsyncedLocalCount(0)
    setSaveSuccessMsg(null)
    setSaveErrorMsg(null)
  }

  // Single Global Save Action
  const handleSaveAll = async () => {
    const vault = loadScheduleVault()
    const vaultIds = Object.keys(vault.overrides || {}).map(Number).filter(n => !Number.isNaN(n) && n > 0)
    const combinedIds = new Set<number>([...Array.from(editedDoctorIds), ...vaultIds])
    if (combinedIds.size === 0) {
      setSaveErrorMsg(null)
      setSaveSuccessMsg('All consultant schedules are already synchronized with the live server.')
      return
    }
    const targetDocs = Array.from(combinedIds)
      .map(id => doctors.find(d => Number(d.id) === Number(id)))
      .filter((d): d is AdminDoctor => Boolean(d))
    if (targetDocs.length === 0) {
      setSaveErrorMsg(null)
      setSaveSuccessMsg('All consultant schedules are already synchronized with the live server.')
      return
    }
    await commitDoctorsBatchToServer(targetDocs)
  }
  handleSaveAllRef.current = handleSaveAll

  const handleSaveSingleDoctor = async (doctorId: number) => {
    const doc = doctors.find(d => d.id === doctorId)
    if (!doc) return
    await commitDoctorsBatchToServer([doc], {
      successMessage: `Profile & schedule for ${doc.name} saved live.`,
    })
  }

  return (
    <div className={cn(
      embedded ? 'p-2 sm:p-6 bg-[#0F1117] rounded-2xl' : 'min-h-screen bg-[#0F1117] p-4 sm:p-8',
      'text-zinc-100 font-sans selection:bg-[#C8102E] selection:text-white'
    )}>
      {/* 1-Click Dashboard Switcher Tabs (Only in Payload CMS standalone mode, hidden for restricted schedule managers) */}
      {showDashboardTabs && !isScheduleManager && (
        <div className="max-w-[1700px] mx-auto mb-4">
          <AdminDashboardTabs current="schedule-manager" userRole={currentUser?.role} />
        </div>
      )}

      {/* Access Restriction Notification Banner */}
      {accessDeniedNotice && (
        <div className="max-w-[1700px] mx-auto mb-4 p-3.5 rounded-xl bg-amber-950/60 border border-amber-700/70 text-amber-200 text-xs flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Restricted Access Scope:</strong> Your account is restricted to Consultant Schedule Management. Access to Website Content Studio and Core CMS collections is firewalled.
            </span>
          </div>
          <button
            onClick={() => setAccessDeniedNotice(false)}
            className="text-amber-400 hover:text-amber-100 p-1 rounded-lg hover:bg-amber-900/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Navigation & Status Bar */}
      <div className="max-w-[1700px] mx-auto mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0061af] to-[#0B4F9E] flex items-center justify-center text-white shadow-lg shadow-sky-950/40 font-bold text-lg">
              <Calendar className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-white">Doctor Schedule Manager</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  serverConnected
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/80'
                    : 'bg-red-950/80 text-red-300 border-red-700/80'
                }`}>
                  {serverConnected ? 'Live DB · Asia/Karachi' : 'Offline Cache (Not Live)'}
                </span>
                {(currentUser || sessionUser) && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-950/70 text-blue-300 border border-blue-800/60 flex items-center gap-1.5">
                    <UserCheck className="w-3 h-3 text-blue-400" />
                    <span>{currentUser?.name || currentUser?.email || sessionUser?.name || sessionUser?.email}</span>
                    {isScheduleManager && <span className="text-[10px] text-sky-300 font-bold uppercase tracking-wider">(Schedule Manager)</span>}
                  </span>
                )}
                {isDirty && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800/80 flex items-center gap-1.5 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    {editedDoctorIds.size} doctor{editedDoctorIds.size === 1 ? '' : 's'} edited
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Bulk OPD clinic rosters, operating days, timings & dates across all Raazi hospital departments.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Header */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {!embedded && !isScheduleManager && (
            <>
              <Link
                href="/raazi-operations"
                className="px-3 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors"
              >
                ← Return to Admin
              </Link>
              <Link
                href="/raazi-operations/content-studio"
                className="px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 hover:text-white bg-sky-950/40 hover:bg-sky-900/60 border border-sky-800/60 hover:border-sky-700 transition-colors flex items-center gap-1.5"
                title="Open Website Visual Content Studio"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-sky-400" />
                <span>Visual CMS</span>
              </Link>
            </>
          )}

          <button
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 hover:border-rose-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Log out of session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>

          <button
            onClick={fetchData}
            disabled={loading || saving}
            title="Reload verified data from database"
            className="p-2.5 rounded-xl text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-400' : ''}`} />
          </button>

          <button
            onClick={() => setIsRosterPdfOpen(true)}
            disabled={doctors.length === 0}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 via-sky-500 to-blue-700 hover:brightness-110 disabled:opacity-40 shadow-lg shadow-sky-950/60 flex items-center gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
            title="Generate 1-Page Printable Daily OPD Roster Sheet (PDF)"
          >
            <Calendar className="w-4 h-4 text-sky-200" />
            <span>Daily Roster PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBackup}
            disabled={loading || doctors.length === 0}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-emerald-200 hover:text-white bg-emerald-950/50 hover:bg-emerald-900/70 disabled:opacity-40 border border-emerald-700/60 hover:border-emerald-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Download full JSON backup snapshot of all live consultant schedules & overrides"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download Backup</span>
          </button>

          <button
            onClick={() => setIsCatalogModalOpen(true)}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-sky-200 hover:text-white bg-sky-950/40 hover:bg-sky-900/60 border border-sky-700/60 hover:border-sky-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Add or manage Hospital Departments, Clinical Specialties & Clinic Rooms on the fly"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Master Catalog ({departments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBackupsModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-amber-200 hover:text-white bg-amber-950/40 hover:bg-amber-900/60 border border-amber-700/60 hover:border-amber-500 transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="View server backups, restore a snapshot, or import ChatGPT/LLM scoped JSON schedules"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Backups / Import JSON</span>
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700 hover:border-zinc-600 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard Changes</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving || !serverConnected}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-40 ${
              isDirty
                ? 'bg-gradient-to-r from-[#C8102E] to-[#990011] hover:brightness-110 shadow-red-950/60 scale-100 hover:scale-[1.02] border border-red-500/40 ring-2 ring-red-500/20'
                : 'bg-emerald-900/60 hover:bg-emerald-900/80 text-emerald-200 border border-emerald-700/60 hover:border-emerald-500'
            }`}
            title={!serverConnected ? 'Click to attempt save / check live server connection' : isDirty ? `Save ${editedDoctorIds.size} pending change(s)` : 'Database is currently synchronized'}
          >
            <Save className={`w-4 h-4 ${saving ? 'animate-spin text-white' : isDirty ? 'text-white' : 'text-emerald-400'}`} />
            <span>
              {saving
                ? 'Saving changes...'
                : isDirty
                ? `Save All Changes (${editedDoctorIds.size} Pending)`
                : 'Save All Changes (Synced)'}
            </span>
          </button>
        </div>
      </div>



      {/* Notifications Banner */}
      {serverLoadError && (
        <div className="max-w-[1700px] mx-auto mb-4 p-5 rounded-2xl bg-rose-950/80 border border-rose-600/80 text-rose-100 text-xs flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-sm text-white">Live Server Connection Required — Static Fallback Locked</div>
              <p className="text-rose-200 leading-relaxed">{serverLoadError}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Retry Live Server</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadEmergencyLocalDraft}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Export Local Browser Cache</span>
            </button>
          </div>
        </div>
      )}
      {unsyncedLocalCount > 0 && editedDoctorIds.size > 0 && (
        <div className="max-w-[1700px] mx-auto mb-4 p-4 rounded-2xl bg-amber-950/70 border border-amber-600/80 text-amber-200 text-xs flex items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5 flex-wrap">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              <strong className="text-white">Pending Browser-Only Edits ({unsyncedLocalCount}):</strong>{' '}
              These changes exist in your browser cache and are <strong>not yet saved on the live public website</strong>.
              Click <strong className="text-white">&ldquo;Save All Changes ({editedDoctorIds.size} Pending)&rdquo;</strong> to publish them live across all devices.
            </span>
          </div>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="shrink-0 px-3.5 py-1.5 rounded-lg bg-[#C8102E] hover:bg-red-700 text-white font-bold text-xs cursor-pointer shadow-sm"
          >
            {saving ? 'Publishing...' : 'Publish to Live Site'}
          </button>
        </div>
      )}

      {saveSuccessMsg && (
        <div className="max-w-[1700px] mx-auto mb-4 p-4 rounded-2xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2 flex-wrap">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span className="font-semibold text-white">{saveSuccessMsg}</span>
            <span className="text-emerald-300 font-normal">— All changes are live immediately.</span>
            <a
              href="/doctors"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors"
            >
              <span>View Live Directory</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <button onClick={() => setSaveSuccessMsg(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {saveErrorMsg && (
        <div className="max-w-[1700px] mx-auto mb-4 p-4 rounded-2xl bg-red-950/60 border border-red-800 text-red-300 text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span className="font-medium">{saveErrorMsg}</span>
          </div>
          <button onClick={() => setSaveErrorMsg(null)} className="text-red-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="max-w-[1700px] mx-auto mb-6 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl p-4 shadow-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Query */}
          <div className="sm:col-span-2 lg:col-span-2 relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-20 text-zinc-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              dir="ltr"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search doctor name, PMDC, or specialty..."
              style={{ paddingLeft: '2.75rem', paddingRight: '2.25rem' }}
              className="w-full h-[40px] bg-[#161821] border border-zinc-700/80 rounded-xl py-2 pl-11 pr-9 !pl-11 !pr-9 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all relative z-10 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setRecentlyEditedIds(new Set())
                  setPage(1)
                }}
                className="absolute right-2.5 inset-y-0 my-auto h-6 w-6 flex items-center justify-center text-zinc-400 hover:text-white rounded-md hover:bg-zinc-800 transition-colors cursor-pointer z-20"
                aria-label="Clear doctor search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Department Filter (Consolidated & Deduplicated) */}
          <div>
            <select
              value={selectedDept}
              onChange={e => {
                setSelectedDept(e.target.value)
                setPage(1)
              }}
              className="w-full h-[40px] bg-[#161821] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
            >
              <option value="all">All Departments ({sortedDepartments.length})</option>
              {sortedDepartments.map(dept => {
                const count = departmentCounts.get(dept.id) || departmentCounts.get(String(dept.id)) || departmentCounts.get(dept.name) || 0
                return (
                  <option key={dept.id} value={String(dept.id)}>
                    {dept.name} ({count})
                  </option>
                )
              })}
            </select>
          </div>

          {/* Day Filter */}
          <div>
            <select
              value={selectedDay}
              onChange={e => {
                setSelectedDay(e.target.value)
                setPage(1)
              }}
              className="w-full h-[40px] bg-[#161821] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
            >
              <option value="all">All Operating Days ({doctors.length})</option>
              {ALL_DAYS.map(day => {
                const count = dayCounts.get(day.key) || 0
                return (
                  <option key={day.key} value={day.key}>
                    {day.label} ({count})
                  </option>
                )
              })}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value as any)
                setPage(1)
              }}
              className="w-full h-[40px] bg-[#161821] border border-zinc-700/80 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500 transition-colors cursor-pointer"
            >
              <option value="all">All Consultants ({doctors.length})</option>
              <option value="configured">
                Configured Schedules ({doctors.filter(d => d.opdSchedule.length > 0 && d.opdSchedule.some(r => r.days.length > 0 && r.startTime && r.endTime)).length})
              </option>
              <option value="missing">
                Unconfigured · WhatsApp Fallback ({doctors.filter(d => !d.opdSchedule || d.opdSchedule.length === 0 || !d.opdSchedule.some(r => r.days.length > 0 && r.startTime && r.endTime)).length})
              </option>
              <option value="active">
                Active Doctors ({doctors.filter(d => d.isActive).length})
              </option>
              <option value="inactive">
                Inactive Doctors ({doctors.filter(d => !d.isActive).length})
              </option>
              <option value="verified">
                Verified Schedules ({doctors.filter(d => d.opdSchedule.some(r => r.scheduleVerified)).length})
              </option>
              <option value="unverified">
                Unverified Schedules ({doctors.filter(d => !d.opdSchedule.some(r => r.scheduleVerified)).length})
              </option>
            </select>
          </div>
        </div>

        {/* Filter Summary & Bulk Toolbar */}
        <div className="mt-3.5 pt-3.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-white">{filteredDoctors.length}</strong> of{' '}
              <strong className="text-white">{doctors.length}</strong> consultants
            </span>
            {pageSize < filteredDoctors.length && (
              <button
                type="button"
                onClick={() => setPageSize(9999)}
                className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-sky-950/90 hover:bg-sky-900 text-sky-300 border border-sky-800 transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                title="Display all matching consultants on one single screen"
              >
                <span>Show All {filteredDoctors.length}</span>
              </button>
            )}
            {selectedIds.size > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-sky-950/80 text-sky-400 border border-sky-800 font-semibold">
                {selectedIds.size} selected
              </span>
            )}
            {(searchQuery || selectedDept !== 'all' || selectedSpec !== 'all' || selectedDay !== 'all' || statusFilter !== 'all' || recentlyEditedIds.size > 0 || expandedDoctorIds.size > 0 || inlineEditingIds.size > 0 || pinnedFilterKeyByDocId.size > 0) && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="text-sky-400 hover:text-sky-300 underline font-medium cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Quick Setup Presets & Department Actions */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <div className="inline-flex items-center gap-1 bg-[#12151E] border border-white/[0.08] rounded-xl p-1">
              <span className="px-2 text-[10.5px] font-semibold text-zinc-400 hidden sm:inline">Quick Preset:</span>
              {([
                { id: 'morning', label: 'M–F Morning', title: 'Apply Mon–Fri 08:00 AM – 02:00 PM to selected doctors' },
                { id: 'evening', label: 'M–F Evening', title: 'Apply Mon–Fri 04:00 PM – 08:00 PM to selected doctors' },
                { id: 'weekend', label: 'Sat–Sun Morning', title: 'Apply Sat–Sun 09:00 AM – 01:00 PM to selected doctors' },
              ] as const).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (selectedIds.size === 0) {
                      alert('Select one or more consultants using checkboxes first to apply a quick shift preset.')
                      return
                    }
                    selectedIds.forEach((id) => applyQuickPreset(id, preset.id))
                  }}
                  title={preset.title}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-zinc-300 hover:text-white bg-white/[0.03] hover:bg-sky-500/20 border border-transparent hover:border-sky-400/40 transition-all cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openDepartmentScheduleModal(selectedDept)}
              className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0B4F9E] to-[#0284c7] hover:brightness-110 text-white shadow-md shadow-sky-950/40 border border-sky-400/30 cursor-pointer transition-all"
              title="Set schedule and timings for an entire department in one operation"
            >
              <Clock className="w-3.5 h-3.5 text-sky-200" />
              <span>
                {selectedDept !== 'all'
                  ? `Set ${departments.find(d => String(d.id) === selectedDept)?.name || 'Department'} Schedule`
                  : 'Department Schedule'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddDoctorModalOpen(true)}
              className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-emerald-700/90 hover:bg-emerald-600 text-white shadow-md shadow-emerald-950/40 border border-emerald-500/40 cursor-pointer transition-all"
              title="Add a new consultant to the hospital roster"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-100" />
              <span>Add Consultant</span>
            </button>
          </div>

          {/* Bulk Action Controls */}
          {selectedIds.size > 0 ? (
            <div className="flex flex-col gap-2.5 bg-zinc-950/95 p-3 rounded-2xl border border-sky-800/80 shadow-2xl w-full">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-950 text-sky-300 border border-sky-700 text-xs font-bold">
                    {selectedIds.size} Consultants Selected
                  </span>
                  <button onClick={clearSelection} className="text-xs text-slate-400 hover:text-white underline cursor-pointer">
                    Deselect
                  </button>
                  <span className="text-slate-600">|</span>
                  <button onClick={selectAllFiltered} className="text-xs text-sky-400 hover:text-sky-300 underline cursor-pointer">
                    Select All ({filteredDoctors.length})
                  </button>
                </div>

                {/* Bulk Timing & Schedule Actions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bulk Timings:</span>
                  <button
                    type="button"
                    onClick={() => setBulkModal('timings')}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Set Timings ({selectedIds.size})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkModal('days')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-colors cursor-pointer"
                  >
                    Set Days...
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkModal('template')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-colors cursor-pointer"
                  >
                    Shift Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkModal('copy')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 transition-colors cursor-pointer"
                  >
                    Copy From...
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSelectedDoctors}
                    disabled={saving}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : `Save ${selectedIds.size} Doctors`}</span>
                  </button>
                </div>
              </div>

              {/* Bulk Clinical Status Tagger Strip */}
              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-800/80">
                <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span>Set Clinical Status for {selectedIds.size} Selected Doctors:</span>
                </span>
                {CLINICAL_STATUS_OPTIONS.map((tag) => (
                  <button
                    key={tag.value}
                    type="button"
                    onClick={() => applyBulkStatusTag(tag.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 hover:brightness-125 ${tag.activeClass}`}
                    title={`Toggle ${tag.labelEn} for all ${selectedIds.size} selected doctors`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current opacity-80" />
                    <span>{tag.labelEn}</span>
                    <span className="text-[10px] opacity-80 font-urdu">({tag.labelUr})</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearBulkStatusTags}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-slate-300 hover:text-white text-xs font-medium border border-zinc-700 transition-colors cursor-pointer ml-auto"
                  title="Clear all status tags for selected doctors"
                >
                  Clear Tags
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => openDepartmentScheduleModal(selectedDept)}
                className="px-2.5 py-1 rounded-lg bg-sky-900/60 hover:bg-sky-800 text-sky-200 text-xs font-bold border border-sky-700/60 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Bulk set the clinic timings and days for all doctors in any department"
              >
                <Building2 className="w-3.5 h-3.5 text-sky-300" />
                <span>Set Department Schedule...</span>
              </button>
              <span className="text-zinc-600" style={{ color: '#52525b' }}>·</span>
              <button
                onClick={toggleSelectAllOnPage}
                className="text-xs text-sky-400 hover:text-sky-300 underline font-medium"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#38bdf8', padding: '4px 6px', fontSize: '12px', fontWeight: 600, textDecoration: 'underline' }}
              >
                {isAllOnPageSelected ? 'Deselect page' : 'Select all on page'}
              </button>
              <span className="text-zinc-600" style={{ color: '#52525b' }}>·</span>
              <button
                onClick={selectAllFiltered}
                className="text-xs text-sky-400 hover:text-sky-300 underline font-medium"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#38bdf8', padding: '4px 6px', fontSize: '12px', fontWeight: 600, textDecoration: 'underline' }}
              >
                Select all {filteredDoctors.length} matching
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Table Spreadsheet Container */}
      <div 
        className="max-w-[1700px] mx-auto bg-zinc-900/70 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-2xl relative"
        style={{ width: '100%', maxWidth: '1700px', margin: '0 auto', backgroundColor: '#11131a', border: '1px solid #27272a', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' }}
      >
        <div 
          className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-140px)] relative" 
          style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 140px)', width: '100%' }}
        >
          <table className="w-full text-left text-xs border-collapse" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead className="sticky top-0 z-30 shadow-md">
              <tr 
                className="bg-[#09090b] text-zinc-400 font-semibold border-b border-zinc-800 select-none"
                style={{ backgroundColor: '#09090b', color: '#a1a1aa', borderBottom: '1px solid #27272a', userSelect: 'none' }}
              >
                <th className="sticky top-0 z-30 py-3.5 px-3 w-10 text-center bg-[#09090b]" style={{ padding: '12px 10px', textAlign: 'center', width: '40px', backgroundColor: '#09090b' }}>
                  <button onClick={toggleSelectAllOnPage} className="cursor-pointer text-zinc-400 hover:text-white" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#a1a1aa' }}>
                    {isAllOnPageSelected ? (
                      <CheckSquare className="w-4 h-4 text-sky-400" />
                    ) : (
                      <Square className="w-4 h-4 text-zinc-600" />
                    )}
                  </button>
                </th>
                <th className="sticky top-0 z-30 py-3.5 px-4 w-72 text-left bg-[#09090b]" style={{ padding: '12px 16px', width: '280px', fontWeight: '700', letterSpacing: '0.02em', backgroundColor: '#09090b' }}>
                  Doctor & Profile
                </th>
                {ALL_DAYS.map((day) => (
                  <th
                    key={day.key}
                    className="sticky top-0 z-30 py-2.5 px-2 text-center bg-[#131d31] text-sky-300 font-extrabold text-xs border-b border-slate-700/80 select-none shadow-xs"
                    style={{ padding: '10px 8px', width: '130px', fontWeight: '800', letterSpacing: '0.04em', backgroundColor: '#131d31' }}
                    title={day.label}
                  >
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-[12px] uppercase font-black tracking-wider text-white">{day.short}</span>
                      <span className="text-[9px] font-semibold text-sky-400/90">{day.label.slice(0, 3)}</span>
                    </div>
                  </th>
                ))}
                <th className="sticky top-0 z-30 py-3.5 px-4 w-36 text-center bg-[#09090b]" style={{ padding: '12px 16px', width: '150px', fontWeight: '700', letterSpacing: '0.02em', backgroundColor: '#09090b' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-20 text-center text-zinc-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-400 mb-2" />
                    <span>Loading authoritative doctor roster from database...</span>
                  </td>
                </tr>
              ) : paginatedDoctors.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-zinc-500">
                    <AlertCircle className="w-6 h-6 mx-auto text-zinc-600 mb-2" />
                    <div className="space-y-2">
                      <div>No doctors match the selected filters.</div>
                      <button
                        type="button"
                        onClick={handleClearAllFilters}
                        className="text-sky-400 hover:text-sky-300 underline text-xs font-medium cursor-pointer"
                      >
                        Clear all filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedDoctors.map(doctor => {
                  const isSelected = selectedIds.has(doctor.id)
                  const isEdited = editedDoctorIds.has(doctor.id)
                  const isExpanded = expandedDoctorIds.has(doctor.id)

                  return (
                    <React.Fragment key={doctor.id}>
                      <tr
                        className={`transition-colors group ${
                          isSelected
                            ? 'bg-sky-950/20'
                            : isEdited
                            ? 'bg-amber-950/15'
                            : 'hover:bg-zinc-800/30'
                        } ${isEdited ? 'border-l-4 border-l-amber-500' : ''}`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3 text-center align-middle">
                          <button
                            onClick={() => toggleSelectOne(doctor.id)}
                            className="cursor-pointer text-zinc-400 hover:text-white"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-sky-400" />
                            ) : (
                              <Square className="w-4 h-4 text-zinc-600 group-hover:text-zinc-500" />
                            )}
                          </button>
                        </td>

                        {/* Doctor Name, Avatar (Editable Photo), Specialty & Subtitle */}
                        <td className="py-3 px-4 align-middle">
                          <div className="flex items-center gap-3">
                            <StudioImageEditor
                              value={doctor.imageUrl}
                              fallbackUrl={getCategoryDefaultAvatar({ category: 'doctor', gender: doctor.gender, name: doctor.name })}
                              frameShape={(doctor as any).photoShape || (doctor.imageUrl?.includes('circle') ? 'circle' : 'square')}
                              onFrameShapeChange={(newShape) => {
                                updateDoctorRow(doctor.id, d => ({ ...d, photoShape: newShape } as any))
                              }}
                              onChange={(newUrl) => {
                                const clean = newUrl ?? null
                                updateDoctorRow(doctor.id, d => ({ ...d, imageUrl: clean, portraitUrl: clean, hasImage: Boolean(clean) }))
                              }}
                              aspect="card"
                              consultantMode="portrait"
                              compact
                              label={`Photo for ${doctor.name}`}
                            />

                            <div className="min-w-0 flex-1">
                              {inlineEditingIds.has(doctor.id) ? (
                                <div className="space-y-1.5 py-1">
                                  <div>
                                    <input
                                      type="text"
                                      value={doctor.name}
                                      onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, name: e.target.value }))}
                                      placeholder="Doctor Name"
                                      className="w-full px-2.5 py-1 rounded-lg bg-[#0c1424] border border-sky-400 text-white font-bold text-xs focus:outline-none"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <select
                                      value={String(doctor.department?.id || '')}
                                      onChange={(e) => {
                                        if (e.target.value === '__ADD_NEW__') {
                                          setInlineQuickCreate({ doctorId: doctor.id, type: 'department', name: '', nameUrdu: '', rosterBlock: '' })
                                          return
                                        }
                                        const deptId = Number(e.target.value)
                                        const found = departments.find(dep => dep.id === deptId)
                                        updateDoctorRow(doctor.id, d => ({
                                          ...d,
                                          department: found ? { id: found.id, name: found.name, slug: found.slug, ...(found.rosterBlock ? { rosterBlock: found.rosterBlock } : {}) } : null,
                                        }))
                                      }}
                                      className="w-full px-2 py-1 rounded-lg bg-[#0c1424] border border-slate-600 text-sky-300 text-[11px] focus:outline-none cursor-pointer"
                                    >
                                      <option value="">Department...</option>
                                      {departments.map(d => (
                                        <option key={`${d.id}-${d.slug}`} value={String(d.id)}>{d.name}</option>
                                      ))}
                                      <option value="__ADD_NEW__">+ Add New Department...</option>
                                    </select>
                                    <select
                                      value={doctor.specialty ? `${doctor.specialty.id}::${doctor.specialty.name}` : ''}
                                      onChange={(e) => {
                                        if (e.target.value === '__ADD_NEW__') {
                                          setInlineQuickCreate({ doctorId: doctor.id, type: 'specialty', name: '', nameUrdu: '', rosterBlock: '' })
                                          return
                                        }
                                        const found = specialties.find(sp => `${sp.id}::${sp.name}` === e.target.value || String(sp.id) === e.target.value)
                                        updateDoctorRow(doctor.id, d => ({
                                          ...d,
                                          specialty: found ? { id: found.id, name: found.name, slug: found.slug } : null,
                                        }))
                                      }}
                                      className="w-full px-2 py-1 rounded-lg bg-[#0c1424] border border-slate-600 text-zinc-300 text-[11px] focus:outline-none cursor-pointer"
                                    >
                                      <option value="">Specialty...</option>
                                      {specialties.map(s => (
                                        <option key={`${s.id}::${s.name}`} value={`${s.id}::${s.name}`}>{s.name}</option>
                                      ))}
                                      <option value="__ADD_NEW__">+ Add New Specialty...</option>
                                    </select>
                                  </div>
                                  {inlineQuickCreate && inlineQuickCreate.doctorId === doctor.id && (
                                    <div className="p-2 rounded-lg bg-[#080d17] border border-emerald-500/40 flex flex-wrap items-center gap-1.5">
                                      <input
                                        type="text"
                                        autoFocus
                                        value={inlineQuickCreate.name}
                                        onChange={e => setInlineQuickCreate({ ...inlineQuickCreate, name: e.target.value })}
                                        placeholder={`New ${inlineQuickCreate.type} name...`}
                                        className="flex-1 min-w-[140px] px-2 py-1 rounded bg-[#101829] border border-zinc-700 text-[11px] text-white outline-none focus:border-emerald-500"
                                      />
                                      <button
                                        type="button"
                                        disabled={inlineCreatingBusy || !inlineQuickCreate.name.trim()}
                                        onClick={async () => {
                                          setInlineCreatingBusy(true)
                                          const targetType = inlineQuickCreate.type
                                          const res = await handleCreateCatalogItem(
                                            targetType,
                                            targetType === 'location'
                                              ? { value: inlineQuickCreate.name.trim(), label: inlineQuickCreate.name.trim() }
                                              : { name: inlineQuickCreate.name.trim() }
                                          )
                                          setInlineCreatingBusy(false)
                                          if (res.ok && res.item) {
                                            updateDoctorRow(doctor.id, d => {
                                              if (targetType === 'department') return { ...d, department: res.item }
                                              if (targetType === 'specialty') return { ...d, specialty: res.item }
                                              const curRoom = parseAppointmentLocation(d.appointmentNote).room
                                              return { ...d, appointmentNote: composeAppointmentLocation(res.item.value, curRoom) }
                                            })
                                            setInlineQuickCreate(null)
                                          }
                                        }}
                                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold disabled:opacity-50 cursor-pointer"
                                      >
                                        {inlineCreatingBusy ? 'Adding...' : 'Add & Select'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setInlineQuickCreate(null)}
                                        className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  )}
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <select
                                      value={parseAppointmentLocation(doctor.appointmentNote).location}
                                      onChange={(e) => {
                                        if (e.target.value === '__ADD_NEW__') {
                                          setInlineQuickCreate({ doctorId: doctor.id, type: 'location', name: '', nameUrdu: '', rosterBlock: '' })
                                          return
                                        }
                                        const locVal = e.target.value
                                        const currentRoom = parseAppointmentLocation(doctor.appointmentNote).room
                                        updateDoctorRow(doctor.id, d => ({
                                          ...d,
                                          appointmentNote: composeAppointmentLocation(locVal, currentRoom),
                                        }))
                                      }}
                                      className="w-full px-2 py-0.5 rounded-lg bg-[#0c1424] border border-slate-700 text-zinc-300 text-[10px] focus:outline-none cursor-pointer"
                                    >
                                      {allMasterLocations.map(loc => (
                                        <option key={loc.value} value={loc.value}>{loc.label}</option>
                                      ))}
                                      <option value="__ADD_NEW__">+ Add New Building/Room...</option>
                                    </select>
                                    <input
                                      type="text"
                                      value={parseAppointmentLocation(doctor.appointmentNote).room}
                                      onChange={(e) => {
                                        const roomVal = e.target.value
                                        const currentLoc = parseAppointmentLocation(doctor.appointmentNote).location
                                        updateDoctorRow(doctor.id, d => ({
                                          ...d,
                                          appointmentNote: composeAppointmentLocation(currentLoc, roomVal),
                                        }))
                                      }}
                                      placeholder="Room/Floor Note"
                                      className="w-full px-2 py-0.5 rounded-lg bg-[#0c1424] border border-slate-700 text-zinc-300 text-[10px] focus:outline-none"
                                    />
                                  </div>
                                  <div className="flex items-center gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => toggleInlineEdit(doctor.id)}
                                      className="px-2.5 py-0.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold cursor-pointer"
                                    >
                                      ✓ Done Editing
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => toggleDoctorDetails(doctor.id)}
                                      className="text-[10px] text-sky-400 hover:underline cursor-pointer"
                                    >
                                      Full Profile & Tags
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-white text-sm truncate">{doctor.name}</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleInlineEdit(doctor.id)}
                                      className="p-1 rounded text-zinc-400 hover:text-sky-300 hover:bg-sky-950/60 cursor-pointer transition-colors"
                                      title="Click to edit doctor name & department directly inline"
                                    >
                                      <Pencil className="w-3 h-3 text-sky-400" />
                                    </button>
                                    {isEdited && (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800 shrink-0">
                                        Edited
                                      </span>
                                    )}
                                    {!isEdited && recentlyEditedIds.has(doctor.id) && (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 shrink-0">
                                        Saved
                                      </span>
                                    )}
                                    {!doesDoctorMatchFilters(doctor) && isDoctorPinnedInCurrentFilter(doctor) && (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-sky-950/90 text-sky-300 border border-sky-700/70 shrink-0">
                                        Pinned while editing
                                      </span>
                                    )}
                                  </div>
                                  {(() => {
                                    const baseName = ROSTER_BASELINE_NAME_BY_KEY.get(`id:${doctor.id}`) || ROSTER_BASELINE_NAME_BY_KEY.get(`slug:${String(doctor.slug || '').toLowerCase()}`)
                                    if (baseName && baseName.toLowerCase().trim() !== (doctor.name || '').toLowerCase().trim()) {
                                      return (
                                        <div className="text-[10px] text-amber-300/80 truncate mt-0.5">
                                          Originally: {baseName} · ID #{doctor.id}
                                        </div>
                                      )
                                    }
                                    return null
                                  })()}
                                  <div className="text-[11px] text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                                    <span className="text-sky-300 font-semibold">{doctor.specialty?.name || 'General OPD'}</span>
                                    <span className="text-zinc-500">·</span>
                                    <span className="text-zinc-300">{doctor.department?.name || 'Department'}</span>
                                  </div>
                                  <div className="text-[10px] text-zinc-400 truncate flex items-center gap-2 mt-0.5">
                                    <span>{doctor.designation || 'Consultant'}</span>
                                    {doctor.pmdc && (
                                      <>
                                        <span className="text-zinc-600">|</span>
                                        <span className="font-mono text-zinc-300">{doctor.pmdc}</span>
                                      </>
                                    )}
                                    {doctor.appointmentNote && (
                                      <>
                                        <span className="text-zinc-600">|</span>
                                        <span className="text-emerald-400 font-semibold">{doctor.appointmentNote}</span>
                                      </>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 mt-1">
                                    <button
                                      type="button"
                                      onClick={() => toggleInlineEdit(doctor.id)}
                                      className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer hover:underline"
                                    >
                                      <Pencil className="w-2.5 h-2.5" />
                                      <span>Edit In-Place</span>
                                    </button>
                                    <span className="text-zinc-600">·</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleDoctorDetails(doctor.id)}
                                      className="text-[10px] font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1 transition-colors cursor-pointer hover:underline"
                                    >
                                      <span>{isExpanded ? '▴ Hide Full Profile' : '▾ Full Profile & Card Graphic'}</span>
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 7 Weekday Columns: M, T, W, T, F, S, S */}
                        {ALL_DAYS.map((day) => {
                          const normKey = day.key.toLowerCase().trim()
                          const dayShifts = doctor.opdSchedule?.filter(r => (r.days || []).some(d => String(d).toLowerCase().trim() === normKey)) || []
                          const statusShift = dayShifts.find(r => Boolean(getShiftStatus(r)))
                          const status = getShiftStatus(statusShift)
                          const timingShifts = dayShifts.filter(r => !getShiftStatus(r) && r.startTime && r.endTime)
                          const dayLocationList = Array.from(
                            new Set(
                              dayShifts
                                .map(s => normalizeLocationCode(s.location) || extractLocationFromScheduleNote(s.scheduleNote))
                                .filter(Boolean)
                            )
                          )
                          const dayLocation = dayLocationList.join(' / ')
                          const primaryDayLocation = dayLocationList[0] || ''
                          const timingSlots = timingShifts.map(s => {
                            const noteTrim = (s.scheduleNote || '').trim()
                            const isSystem =
                              noteTrim.startsWith('Data Sheet') ||
                              noteTrim.startsWith('legacy') ||
                              noteTrim === 'approved' ||
                              normalizeClinicalStatus(s.startTime, noteTrim) !== null
                            const slotLoc = normalizeLocationCode(s.location) || extractLocationFromScheduleNote(s.scheduleNote)
                            return {
                              start: s.startTime,
                              end: s.endTime,
                              note: isSystem ? '' : noteTrim,
                              location: slotLoc,
                            }
                          })

                          const statusBadgeStyles: Record<string, { label: string; title: string; boxCls: string; dotCls: string; textCls: string; btnCls: string }> = {
                            ot_day: {
                              label: 'OT Day',
                              title: 'OT Day (Operation Theater Day)',
                              boxCls: 'bg-rose-950/80 hover:bg-rose-900 border-rose-500 hover:border-rose-400 text-rose-200',
                              dotCls: 'bg-rose-500',
                              textCls: 'text-rose-200',
                              btnCls: 'hover:bg-rose-800 text-rose-300',
                            },
                            on_leave: {
                              label: 'Off Today',
                              title: 'Off Today',
                              boxCls: 'bg-amber-950/80 hover:bg-amber-900 border-amber-500 hover:border-amber-400 text-amber-200',
                              dotCls: 'bg-amber-400',
                              textCls: 'text-amber-200',
                              btnCls: 'hover:bg-amber-800 text-amber-300',
                            },
                            revised_of: {
                              label: 'Revised Off',
                              title: 'Revised Off',
                              boxCls: 'bg-teal-950/80 hover:bg-teal-900 border-teal-500 hover:border-teal-400 text-teal-200',
                              dotCls: 'bg-teal-400',
                              textCls: 'text-teal-200',
                              btnCls: 'hover:bg-teal-800 text-teal-300',
                            },
                            not_confirmed: {
                              label: 'Not Confirmed Yet',
                              title: 'Not Confirmed Yet',
                              boxCls: 'bg-orange-950/80 hover:bg-orange-900 border-orange-500 hover:border-orange-400 text-orange-200',
                              dotCls: 'bg-orange-500',
                              textCls: 'text-orange-200',
                              btnCls: 'hover:bg-orange-800 text-orange-300',
                            },
                            call_before_visit: {
                              label: 'Call First',
                              title: 'Call Before Visit',
                              boxCls: 'bg-sky-950/80 hover:bg-sky-900 border-sky-500 hover:border-sky-400 text-sky-200',
                              dotCls: 'bg-sky-400',
                              textCls: 'text-sky-200',
                              btnCls: 'hover:bg-sky-800 text-sky-300',
                            },
                            by_appointment: {
                              label: 'By Appt',
                              title: 'By Appointment Only',
                              boxCls: 'bg-purple-950/80 hover:bg-purple-900 border-purple-500 hover:border-purple-400 text-purple-200',
                              dotCls: 'bg-purple-400',
                              textCls: 'text-purple-200',
                              btnCls: 'hover:bg-purple-800 text-purple-300',
                            },
                          }
                          const stStyle = status ? statusBadgeStyles[status] : null

                          return (
                            <td key={day.key} className="py-2.5 px-2 text-center align-middle">
                              {status && stStyle ? (
                                <div
                                  onClick={() => {
                                    setActivePopover({
                                      doctorId: doctor.id,
                                      dayKey: day.key,
                                      slots: timingSlots.length > 0 ? timingSlots : [{ start: '10:00 AM', end: '01:00 PM' }],
                                      dayLocation: primaryDayLocation,
                                      currentStatus: status,
                                    })
                                  }}
                                  className={`group inline-flex flex-col gap-0.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-all shadow-md w-full max-w-[144px] ${stStyle.boxCls}`}
                                  title={`${day.label}: ${stStyle.title}${dayLocation ? ` (${dayLocation})` : ''}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`truncate flex items-center gap-1.5 ${stStyle.textCls}`}>
                                      <span className={`w-2 h-2 rounded-full ${stStyle.dotCls} shrink-0 inline-block`} />
                                      <span className="truncate">{stStyle.label}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        clearDoctorDayTiming(doctor.id, day.key)
                                      }}
                                      className={`p-0.5 rounded hover:text-white shrink-0 ml-1 cursor-pointer ${stStyle.btnCls}`}
                                      title={`Clear ${day.label}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  {dayLocation && (
                                    <span className="text-[9.5px] font-mono text-left opacity-80 truncate">
                                      Loc: {dayLocation}
                                    </span>
                                  )}
                                </div>
                              ) : timingShifts.length > 1 ? (
                                /* MULTI-SHIFT DISPLAY (ANY NUMBER OF SLOTS IN A SINGLE DAY: 2, 3, 4+) */
                                <div
                                  onClick={() => {
                                    setActivePopover({
                                      doctorId: doctor.id,
                                      dayKey: day.key,
                                      slots: timingSlots,
                                      dayLocation: primaryDayLocation,
                                      currentStatus: null,
                                    })
                                  }}
                                  className="group flex flex-col gap-0.5 p-1.5 rounded-lg bg-[#0e274a] hover:bg-[#133769] border border-sky-400 hover:border-sky-300 text-sky-100 cursor-pointer transition-all shadow-md w-full max-w-[144px]"
                                  title={`Click to edit ${timingShifts.length} shifts for ${day.label}${dayLocation ? ` (${dayLocation})` : ''}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[9.5px] font-bold text-sky-300 uppercase tracking-wider truncate">
                                      {timingShifts.length} Shifts{dayLocation ? ` · ${dayLocation}` : ''}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        clearDoctorDayTiming(doctor.id, day.key)
                                      }}
                                      className="p-0.5 rounded hover:bg-sky-800 text-sky-300 hover:text-white shrink-0 cursor-pointer"
                                      title={`Clear all ${day.label} timings`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <div className="space-y-0.5 text-[10px] font-mono text-left font-bold text-white max-h-[68px] overflow-y-auto pr-0.5">
                                    {timingShifts.map((shift, sIdx) => {
                                      const colorClasses = ['text-emerald-300', 'text-sky-300', 'text-amber-300', 'text-purple-300', 'text-rose-300']
                                      const cClass = colorClasses[sIdx % colorClasses.length]
                                      const slotLabel = timingSlots[sIdx]?.note
                                      const compactLabel = slotLabel ? abbreviateClinicalLabel(slotLabel, 11).shortLabel : ''
                                      return (
                                        <div key={sIdx} className={`truncate ${cClass}`} title={`${slotLabel ? `${slotLabel}: ` : ''}${shift.startTime} – ${shift.endTime}`}>
                                          {compactLabel ? `${compactLabel}: ` : ''}{shift.startTime} – {shift.endTime}
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              ) : timingShifts.length === 1 ? (
                                /* SINGLE TIMING DISPLAY */
                                <div
                                  onClick={() => {
                                    setActivePopover({
                                      doctorId: doctor.id,
                                      dayKey: day.key,
                                      slots: timingSlots,
                                      dayLocation: primaryDayLocation,
                                      currentStatus: null,
                                    })
                                  }}
                                  className="group flex flex-col gap-0.5 px-2 py-1.5 rounded-lg bg-[#0e274a] hover:bg-[#133769] border border-sky-400 hover:border-sky-300 text-sky-100 text-[10.5px] font-mono cursor-pointer transition-all shadow-md w-full max-w-[144px]"
                                  title={`Click to edit timing for ${day.label}${dayLocation ? ` (${dayLocation})` : ''}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    {(() => {
                                      const s0 = timingShifts[0]
                                      return (
                                        <span className="truncate font-bold text-white text-left">
                                          {s0?.startTime} – {s0?.endTime}
                                        </span>
                                      )
                                    })()}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        clearDoctorDayTiming(doctor.id, day.key)
                                      }}
                                      className="p-0.5 rounded hover:bg-sky-800 text-sky-300 hover:text-white shrink-0 cursor-pointer"
                                      title={`Clear ${day.label} timing`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  {(timingSlots[0]?.note || dayLocation) && (
                                    <div className="flex items-center justify-between gap-1 text-[9.5px] font-sans text-left">
                                      <span className="truncate text-sky-200/90 font-semibold">
                                        {timingSlots[0]?.note ? abbreviateClinicalLabel(timingSlots[0].note, 12).shortLabel : ''}
                                      </span>
                                      {dayLocation && (
                                        <span className="shrink-0 font-mono font-bold px-1 py-0.2 rounded bg-sky-950 text-emerald-300 border border-sky-700/60">
                                          {dayLocation}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActivePopover({
                                      doctorId: doctor.id,
                                      dayKey: day.key,
                                      slots: [{ start: '10:00 AM', end: '01:00 PM' }],
                                      dayLocation: normalizeLocationCode(doctor.appointmentNote),
                                      currentStatus: null,
                                    })
                                  }}
                                  className="w-full h-8 rounded-lg bg-[#1a2538] hover:bg-[#253652] border border-slate-600/90 hover:border-sky-400 flex items-center justify-center text-slate-200 hover:text-white font-medium text-xs transition-all cursor-pointer group shadow-sm"
                                  title={`Click to set timing or status for ${day.label}`}
                                >
                                  <Plus className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-300 transition-colors" />
                                  <span className="text-[11px] ml-1 font-semibold text-slate-200 group-hover:text-white">Add</span>
                                </button>
                              )}
                            </td>
                          )
                        })}

                        {/* Actions (Quick Profile & CMS links) */}
                        <td className="py-3 px-4 text-center align-middle">
                          <div className="flex flex-col items-center gap-1.5 justify-center">
                            <button
                              type="button"
                              onClick={() => toggleDoctorDetails(doctor.id)}
                              className="text-[10px] text-sky-400 hover:text-sky-300 font-semibold cursor-pointer hover:underline"
                            >
                              {isExpanded ? 'Hide Quick Edit' : 'Quick Edit Profile'}
                            </button>
                            <div className="flex items-center gap-1.5 pt-0.5">
                              {!isScheduleManager && (
                                <>
                                  <a
                                    href={`/admin/collections/doctors/${doctor.id}`}
                                    className="text-[10px] text-zinc-500 hover:text-zinc-300 font-medium hover:underline"
                                  >
                                    Full Doc
                                  </a>
                                  <span className="text-zinc-700">·</span>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmDoctor(doctor)}
                                className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                                title="Permanently delete this consultant from schedule manager and live site"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                                <span>Delete Permanently</span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Quick Profile Editor Drawer */}
                      {isExpanded && (
                        <tr className="bg-[#0e1320] border-b border-zinc-800">
                          <td colSpan={10} className="px-6 py-4 text-xs text-zinc-300">
                            <div className="p-4 rounded-xl bg-[#131b2e] border border-sky-900/60 shadow-lg space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-700/60 pb-2.5">
                                <span className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                                  <Sparkles className="w-4 h-4 text-sky-400" />
                                  <span>Direct Profile Editor: {doctor.name}</span>
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Changes here are saved directly to database with <strong>Save Changes</strong>
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                {/* Doctor Name */}
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    Doctor Full Name (English) *
                                  </label>
                                  <input
                                    type="text"
                                    value={doctor.name}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, name: e.target.value }))}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
                                  />
                                </div>

                                {/* Department */}
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-[11px] font-bold text-slate-300">
                                      Clinical Department *
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setInlineQuickCreate({ doctorId: doctor.id, type: 'department', name: '', nameUrdu: '', rosterBlock: '' })}
                                      className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold cursor-pointer transition-colors"
                                    >
                                      + New Dept
                                    </button>
                                  </div>
                                  <select
                                    value={String(doctor.department?.id || '')}
                                    onChange={(e) => {
                                      if (e.target.value === '__ADD_NEW__') {
                                        setInlineQuickCreate({ doctorId: doctor.id, type: 'department', name: '', nameUrdu: '', rosterBlock: '' })
                                        return
                                      }
                                      const deptId = Number(e.target.value)
                                      const found = departments.find(dep => dep.id === deptId)
                                      updateDoctorRow(doctor.id, d => ({
                                        ...d,
                                        department: found ? { id: found.id, name: found.name, slug: found.slug, ...(found.rosterBlock ? { rosterBlock: found.rosterBlock } : {}) } : null,
                                      }))
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                                  >
                                    <option value="">Select Department...</option>
                                    {departments.map(dept => (
                                      <option key={`${dept.id}-${dept.slug}`} value={String(dept.id)}>
                                        {dept.name}
                                      </option>
                                    ))}
                                    <option value="__ADD_NEW__">+ Add New Department...</option>
                                  </select>
                                </div>

                                {/* Specialty */}
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-[11px] font-bold text-slate-300">
                                      Primary Clinical Specialty *
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setInlineQuickCreate({ doctorId: doctor.id, type: 'specialty', name: '', nameUrdu: '', rosterBlock: '' })}
                                      className="px-1.5 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-[10px] font-bold cursor-pointer transition-colors"
                                    >
                                      + New Spec
                                    </button>
                                  </div>
                                  <select
                                    value={doctor.specialty ? `${doctor.specialty.id}::${doctor.specialty.name}` : ''}
                                    onChange={(e) => {
                                      if (e.target.value === '__ADD_NEW__') {
                                        setInlineQuickCreate({ doctorId: doctor.id, type: 'specialty', name: '', nameUrdu: '', rosterBlock: '' })
                                        return
                                      }
                                      const found = specialties.find(sp => `${sp.id}::${sp.name}` === e.target.value || String(sp.id) === e.target.value)
                                      updateDoctorRow(doctor.id, d => ({
                                        ...d,
                                        specialty: found ? { id: found.id, name: found.name, slug: found.slug } : null,
                                      }))
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                                  >
                                    <option value="">Select Specialty...</option>
                                    {specialties.map(spec => (
                                      <option key={`${spec.id}::${spec.name}`} value={`${spec.id}::${spec.name}`}>
                                        {spec.name}
                                      </option>
                                    ))}
                                    <option value="__ADD_NEW__">+ Add New Specialty...</option>
                                  </select>
                                </div>

                                {inlineQuickCreate && inlineQuickCreate.doctorId === doctor.id && (
                                  <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-xl bg-[#090d16] border border-emerald-500/45 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                                        + Create New {inlineQuickCreate.type === 'department' ? 'Hospital Department' : inlineQuickCreate.type === 'specialty' ? 'Clinical Specialty' : 'Building / Room Location'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setInlineQuickCreate(null)}
                                        className="text-zinc-400 hover:text-white text-xs cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <input
                                        type="text"
                                        autoFocus
                                        value={inlineQuickCreate.name}
                                        onChange={e => setInlineQuickCreate({ ...inlineQuickCreate, name: e.target.value })}
                                        placeholder={
                                          inlineQuickCreate.type === 'department'
                                            ? 'e.g. Hepatobiliary Surgery'
                                            : inlineQuickCreate.type === 'specialty'
                                              ? 'e.g. Hepatobiliary Surgeon'
                                              : 'e.g. Block-12 or R-14'
                                        }
                                        className="px-2.5 py-1.5 rounded-lg bg-[#101829] border border-zinc-700 text-xs text-white outline-none focus:border-emerald-500"
                                      />
                                      <input
                                        type="text"
                                        value={inlineQuickCreate.nameUrdu}
                                        onChange={e => setInlineQuickCreate({ ...inlineQuickCreate, nameUrdu: e.target.value })}
                                        placeholder={inlineQuickCreate.type === 'location' ? 'Display Label (optional)' : 'Urdu Name (optional)'}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#101829] border border-zinc-700 text-xs text-white outline-none focus:border-emerald-500"
                                      />
                                      <div className="flex items-center gap-2">
                                        {inlineQuickCreate.type === 'department' && (
                                          <select
                                            value={inlineQuickCreate.rosterBlock}
                                            onChange={e => setInlineQuickCreate({ ...inlineQuickCreate, rosterBlock: e.target.value })}
                                            className="px-2 py-1.5 rounded-lg bg-[#101829] border border-zinc-700 text-[11px] text-zinc-200 outline-none"
                                            title="Daily Roster PDF Block placement"
                                          >
                                            <option value="">PDF Block: Auto</option>
                                            {[1, 2, 3, 4, 5, 6, 7].map(b => (
                                              <option key={b} value={String(b)}>Roster Block {b}</option>
                                            ))}
                                          </select>
                                        )}
                                        <button
                                          type="button"
                                          disabled={inlineCreatingBusy || !inlineQuickCreate.name.trim()}
                                          onClick={async () => {
                                            setInlineCreatingBusy(true)
                                            const t = inlineQuickCreate.type
                                            const res = await handleCreateCatalogItem(
                                              t,
                                              t === 'location'
                                                ? { value: inlineQuickCreate.name.trim(), label: inlineQuickCreate.nameUrdu.trim() || inlineQuickCreate.name.trim() }
                                                : {
                                                    name: inlineQuickCreate.name.trim(),
                                                    nameUrdu: inlineQuickCreate.nameUrdu.trim() || undefined,
                                                    rosterBlock: inlineQuickCreate.rosterBlock ? Number(inlineQuickCreate.rosterBlock) : undefined,
                                                  }
                                            )
                                            setInlineCreatingBusy(false)
                                            if (res.ok && res.item) {
                                              updateDoctorRow(doctor.id, d => {
                                                if (t === 'department') return { ...d, department: res.item }
                                                if (t === 'specialty') return { ...d, specialty: res.item }
                                                const curRoom = parseAppointmentLocation(d.appointmentNote).room
                                                return { ...d, appointmentNote: composeAppointmentLocation(res.item.value, curRoom) }
                                              })
                                              setInlineQuickCreate(null)
                                            }
                                          }}
                                          className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                                        >
                                          {inlineCreatingBusy ? 'Saving...' : 'Save & Assign'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Designation */}
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    Designation / Academic Title
                                  </label>
                                  <input
                                    type="text"
                                    value={doctor.designation || ''}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, designation: e.target.value }))}
                                    placeholder="e.g. Consultant Orthopaedic Surgeon"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
                                  />
                                </div>

                                {/* Name (Urdu) */}
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1 text-right font-urdu">
                                    نام (اردو)
                                  </label>
                                  <input
                                    type="text"
                                    dir="rtl"
                                    value={doctor.nameUrdu || ''}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, nameUrdu: e.target.value }))}
                                    placeholder="ڈاکٹر کا نام اردو میں"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500 font-urdu text-right"
                                  />
                                </div>

                                {/* Qualifications */}
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    Qualifications / Degrees
                                  </label>
                                  <input
                                    type="text"
                                    value={doctor.qualifications || ''}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, qualifications: e.target.value }))}
                                    placeholder="e.g. MBBS, FCPS, MRCP"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                                  />
                                </div>

                                {/* PMDC Number */}
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    PM&DC Registration Number
                                  </label>
                                  <input
                                    type="text"
                                    value={doctor.pmdc || ''}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, pmdc: e.target.value }))}
                                    placeholder="e.g. 12345-P"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs font-mono text-sky-400 focus:outline-none focus:border-sky-500"
                                  />
                                </div>

                                {/* Doctor Description / Clinical Bio */}
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                                    Doctor Description / Clinical Profile Summary
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={doctor.bioEn || ''}
                                    onChange={(e) => updateDoctorRow(doctor.id, d => ({ ...d, bioEn: e.target.value }))}
                                    placeholder="Clinical expertise, subspecialty focus, or short biography..."
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                                  />
                                </div>

                                {/* Hospital Campus Location & Room Note */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <label className="block text-[11px] font-bold text-slate-300">
                                      Hospital Campus Location & Consultation Room
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setInlineQuickCreate({ doctorId: doctor.id, type: 'location', name: '', nameUrdu: '', rosterBlock: '' })}
                                      className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 text-[10px] font-semibold cursor-pointer"
                                    >
                                      + New Room/Block
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <select
                                        value={parseAppointmentLocation(doctor.appointmentNote).location}
                                        onChange={(e) => {
                                          if (e.target.value === '__ADD_NEW__') {
                                            setInlineQuickCreate({ doctorId: doctor.id, type: 'location', name: '', nameUrdu: '', rosterBlock: '' })
                                            return
                                          }
                                          const locVal = e.target.value
                                          const currentRoom = parseAppointmentLocation(doctor.appointmentNote).room
                                          updateDoctorRow(doctor.id, d => ({
                                            ...d,
                                            appointmentNote: composeAppointmentLocation(locVal, currentRoom),
                                          }))
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                                      >
                                        <option value="">Select Hospital Location / Block...</option>
                                        {allMasterLocations.map(loc => (
                                          <option key={loc.value} value={loc.value}>{loc.label}</option>
                                        ))}
                                        {(() => {
                                          const parsedLoc = parseAppointmentLocation(doctor.appointmentNote).location
                                          if (parsedLoc && !allMasterLocations.some(l => l.value === parsedLoc)) {
                                            return <option value={parsedLoc}>{parsedLoc} (Custom)</option>
                                          }
                                          return null
                                        })()}
                                        <option value="__ADD_NEW__">+ Add New Building/Room...</option>
                                      </select>
                                    </div>
                                    <div>
                                      <input
                                        type="text"
                                        value={parseAppointmentLocation(doctor.appointmentNote).room}
                                        onChange={(e) => {
                                          const roomVal = e.target.value
                                          const currentLoc = parseAppointmentLocation(doctor.appointmentNote).location
                                          updateDoctorRow(doctor.id, d => ({
                                            ...d,
                                            appointmentNote: composeAppointmentLocation(currentLoc, roomVal),
                                          }))
                                        }}
                                        placeholder="Room / Floor (e.g. Room 4, 2nd Floor)"
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Media & Profile Card Management */}
                              <div className="pt-2 border-t border-slate-700/60">
                                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                                  Consultant Imagery & Profile Card Graphic
                                </label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* 1. Portrait Photo */}
                                  <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#21355a] space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                        <Camera className="w-3.5 h-3.5 text-sky-400" />
                                        <span>1. Portrait Photo (Avatar)</span>
                                      </span>
                                      <span className="text-[10px] text-slate-400">Card face photo</span>
                                    </div>
                                    <StudioImageEditor
                                      value={doctor.imageUrl}
                                      fallbackUrl={getCategoryDefaultAvatar({ category: 'doctor', gender: doctor.gender, name: doctor.name })}
                                      frameShape={(doctor as any).photoShape || (doctor.imageUrl?.includes('circle') ? 'circle' : 'square')}
                                      onFrameShapeChange={(newShape) => {
                                        updateDoctorRow(doctor.id, d => ({ ...d, photoShape: newShape } as any))
                                      }}
                                      onChange={(newUrl) => {
                                        const clean = newUrl ?? null
                                        updateDoctorRow(doctor.id, d => ({ ...d, imageUrl: clean, portraitUrl: clean, hasImage: Boolean(clean) }))
                                      }}
                                      aspect="card"
                                      consultantMode="portrait"
                                      compact={false}
                                      label={`Portrait for ${doctor.name}`}
                                    />
                                  </div>

                                  {/* 2. Official Profile Card Graphic (Modal) */}
                                  <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#21355a] space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                        <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                                        <span>2. Profile Card Graphic (Modal Certificate)</span>
                                      </span>
                                      <span className="text-[10px] text-sky-400 font-semibold">Shown when View Profile is tapped</span>
                                    </div>
                                    <StudioImageEditor
                                      value={doctor.cardImageUrl}
                                      onChange={(newUrl) => {
                                        updateDoctorRow(doctor.id, d => ({ ...d, cardImageUrl: newUrl ?? null }))
                                      }}
                                      aspect="card"
                                      allowShapeToggle={false}
                                      consultantMode="card-graphic"
                                      compact={false}
                                      placeholderText="No profile card image assigned (will show default credential card)"
                                      label={`Profile Card Graphic for ${doctor.name}`}
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Bottom row: Active toggle & Quick Action */}
                              <div className="flex items-center justify-between pt-2 border-t border-slate-700/60">
                                <div className="flex items-center gap-3">
                                  <span className="text-[11px] font-bold text-slate-400">Directory Visibility:</span>
                                  <button
                                    type="button"
                                    onClick={() => updateDoctorRow(doctor.id, d => ({ ...d, isActive: !d.isActive }))}
                                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                      doctor.isActive
                                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                                        : 'bg-zinc-800 text-zinc-500 border-zinc-700'
                                    }`}
                                  >
                                    {doctor.isActive ? 'Active on Public Website' : 'Draft / Hidden from Public'}
                                  </button>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmDoctor(doctor)}
                                    className="px-3.5 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-600 text-rose-200 hover:text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors shadow-sm"
                                    title="Permanently remove and delete this consultant from the schedule manager, database, and live site"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                    <span>Permanently Delete Consultant</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveSingleDoctor(doctor.id)}
                                    disabled={saving}
                                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                                    title="Save changes to this consultant profile directly"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Save Profile</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleDoctorDetails(doctor.id)}
                                    className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                                  >
                                    Close Editor
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        <div className="py-3.5 px-4 bg-zinc-950 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={e => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-white text-xs"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={9999}>All ({filteredDoctors.length})</option>
            </select>
            <span className="text-zinc-600 ml-2">|</span>
            <span className="ml-2">
              Page <strong className="text-white">{page}</strong> of <strong className="text-white">{totalPages}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-300 font-medium flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-300 font-medium flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Sticky Save Dock / Live Feedback Toast */}
      {isDirty ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0b0e14]/95 border-2 border-red-500/80 rounded-2xl px-6 py-4 shadow-[0_12px_48px_rgba(200,16,46,0.35)] backdrop-blur-xl flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-5 duration-200 min-w-[360px] max-w-[92vw]">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
              </span>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span>{editedDoctorIds.size} Consultant{editedDoctorIds.size === 1 ? '' : 's'} Modified</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-300 border border-red-800 uppercase tracking-wider">Unsaved</span>
                </div>
                <div className="text-xs text-zinc-300 font-medium mt-0.5">Press <strong>Ctrl+S</strong> or click Save All Changes to publish live</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-300 hover:text-white bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700 transition-colors cursor-pointer"
              >
                Discard Changes
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#C8102E] via-[#e01438] to-[#990011] hover:brightness-110 shadow-lg shadow-red-950/60 flex items-center gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
              >
                <Save className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
                <span>{saving ? 'Saving...' : `Save All Changes (${editedDoctorIds.size})`}</span>
              </button>
            </div>
          </div>

          {saveErrorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/70 text-rose-100 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{saveErrorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveErrorMsg(null)}
                className="text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {editedDoctorDiffs.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-800/80 max-h-24 overflow-y-auto">
              {editedDoctorDiffs.slice(0, 6).map(diff => (
                <div key={diff.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700/80 text-[11px] text-zinc-200">
                  <span className="font-bold text-amber-300 truncate max-w-[220px]">{diff.label}</span>
                  <span className="text-zinc-400">({diff.fields.join(', ')})</span>
                  <button
                    type="button"
                    onClick={() => revertDoctorRow(diff.id)}
                    className="ml-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                    title={`Revert edits for ${diff.label}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {editedDoctorDiffs.length > 6 && (
                <span className="text-[11px] text-zinc-400 self-center">+{editedDoctorDiffs.length - 6} more</span>
              )}
            </div>
          )}
        </div>
      ) : (saveSuccessMsg || saveErrorMsg) ? (
        <div
          className={`fixed bottom-6 right-6 z-50 max-w-md rounded-2xl px-4 py-3 shadow-2xl border backdrop-blur-xl flex items-center justify-between gap-3 text-xs animate-in fade-in slide-in-from-bottom-4 duration-150 ${
            saveErrorMsg
              ? 'bg-rose-950/95 border-rose-500/70 text-rose-100'
              : 'bg-emerald-950/95 border-emerald-500/70 text-emerald-100'
          }`}
        >
          <div className="flex items-center gap-2">
            {saveErrorMsg ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="font-medium">{saveErrorMsg || saveSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSaveErrorMsg(null)
              setSaveSuccessMsg(null)
            }}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {/* MODAL 1: Bulk Shift Templates */}
      {bulkModal === 'template' && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className="bg-[#0B0D13] border border-zinc-800 rounded-2xl max-w-md w-full shadow-[0_24px_80px_-16px_rgba(0,0,0,0.9)] flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-[#090B10] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-950/80 border border-sky-800/60 flex items-center justify-center">
                  <Layers className="w-4 h-4 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Shift Templates</h3>
                  <p className="text-[11px] text-zinc-400">Apply to {selectedIds.size} consultant(s)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBulkModal(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2">
              {[
                {
                  title: 'Morning OPD · 08:00 AM – 02:00 PM',
                  sub: 'Mon – Sat · Standard Morning',
                  days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as DayCode[],
                  start: '08:00 AM',
                  end: '02:00 PM',
                  note: 'Morning',
                },
                {
                  title: 'Evening OPD · 02:00 PM – 10:00 PM',
                  sub: 'Mon – Sat · Full Evening',
                  days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as DayCode[],
                  start: '02:00 PM',
                  end: '10:00 PM',
                  note: 'Evening',
                },
                {
                  title: 'Evening Clinic · 04:00 PM – 07:00 PM',
                  sub: 'Mon – Sat · Senior Clinic',
                  days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as DayCode[],
                  start: '04:00 PM',
                  end: '07:00 PM',
                  note: '',
                },
                {
                  title: 'Alt Morning · 09:00 AM – 01:00 PM',
                  sub: 'Mon, Wed, Fri · Visiting',
                  days: ['mon', 'wed', 'fri'] as DayCode[],
                  start: '09:00 AM',
                  end: '01:00 PM',
                  note: '',
                },
              ].map((tpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    applyBulkTemplate({
                      days: tpl.days,
                      start: tpl.start,
                      end: tpl.end,
                      note: tpl.note,
                    })
                  }
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#12151E] hover:bg-sky-950/40 border border-zinc-800 hover:border-sky-600/70 transition-all cursor-pointer flex items-center justify-between gap-2 group"
                >
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-sky-300">{tpl.title}</div>
                    <div className="text-[11px] text-zinc-400">{tpl.sub}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-sky-400 shrink-0" />
                </button>
              ))}
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-zinc-800/80 bg-[#090B10] shrink-0">
              <button
                type="button"
                onClick={() => setBulkModal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Bulk Copy Schedule from Doctor */}
      {bulkModal === 'copy' && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div 
            className="bg-zinc-900 border border-zinc-700 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-800 shrink-0">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Copy className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Copy Schedule to {selectedIds.size} Doctor(s)</span>
              </h3>
              <button 
                onClick={() => setBulkModal(null)} 
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <p className="text-xs text-zinc-400">
                Select an existing doctor whose weekly schedule and timings you want to clone into the {selectedIds.size} selected doctors:
              </p>

              <select
                value={copySourceDoctorId || ''}
                onChange={e => setCopySourceDoctorId(Number(e.target.value))}
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              >
                <option value="">-- Choose source consultant --</option>
                {doctors.map(d => {
                  const timingsSummary = d.opdSchedule.map(r => `${r.days.join(',')}: ${r.startTime}-${r.endTime}`).join('; ')
                  return (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.specialty?.name || 'General'}) — {timingsSummary || 'No timings set'}
                    </option>
                  )
                })}
              </select>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-zinc-800 bg-zinc-950/60 shrink-0">
              <button
                type="button"
                onClick={() => setBulkModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyBulkCopy}
                disabled={!copySourceDoctorId}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
              >
                Clone Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Bulk Date Exception */}
      {bulkModal === 'exception' && (
        <DateExceptionModal
          count={selectedIds.size}
          onClose={() => setBulkModal(null)}
          onApply={applyBulkException}
        />
      )}

      {/* MODAL 4: Bulk Set Days */}
      {bulkModal === 'days' && (
        <BulkDaysModal
          count={selectedIds.size}
          onClose={() => setBulkModal(null)}
          onApply={applyBulkDays}
        />
      )}

      {/* MODAL 5: Bulk Set Timings */}
      {bulkModal === 'timings' && (
        <BulkTimingsModal
          count={selectedIds.size}
          onClose={() => setBulkModal(null)}
          onApply={applyBulkTimings}
        />
      )}

      {/* MODAL 6: Set Entire Department Schedule */}
      {bulkModal === 'department' && (
        <DepartmentScheduleModal
          departments={departments}
          doctors={doctors}
          initialDeptId={targetDeptIdForModal}
          onClose={() => setBulkModal(null)}
          onApply={applyDepartmentSchedule}
        />
      )}

      {/* Interactive Time Picker Popover */}
      {activePopover && (() => {
        const activeDoc = doctors.find(d => d.id === activePopover.doctorId)
        const commitPopoverUpdate = async (
          updatedDoc: AdminDoctor | null,
          daysToApply: DayCode[],
          saveImmediately?: boolean,
          actionLabel?: string
        ): Promise<{ ok: boolean; error?: string }> => {
          if (!updatedDoc) return { ok: false, error: 'Consultant not found.' }
          const nextDocs = doctors.map(d => (d.id === updatedDoc.id ? updatedDoc : d))
          if (!saveImmediately) {
            setDoctors(nextDocs)
            syncDoctorsToLocalVault(nextDocs, [updatedDoc.id])
            setActivePopover(null)
            return { ok: true }
          }
          const daysSummary = daysToApply.map(d => d.toUpperCase()).join(', ')
          const res = await commitDoctorsBatchToServer([updatedDoc], {
            customBaseList: nextDocs,
            successMessage: `Saved ${updatedDoc.name} (${daysSummary}${actionLabel ? ` · ${actionLabel}` : ''}) live.`,
          })
          if (res.ok) {
            setActivePopover(null)
          }
          return res
        }

        return (
          <ScheduleTimePopover
            key={`${activePopover.doctorId}-${activePopover.dayKey}`}
            popover={activePopover}
            doctorName={activeDoc?.name || 'Consultant'}
            doctorSpecialty={activeDoc?.specialty?.name || ''}
            doctorDepartment={activeDoc?.department?.name || ''}
            doctorDefaultLocation={activeDoc?.appointmentNote || ''}
            doctorSchedule={activeDoc?.opdSchedule || []}
            dayLabel={ALL_DAYS.find(d => d.key === activePopover.dayKey)?.label || 'Clinic Day'}
            departments={departments}
            specialties={specialties}
            extraCustomRooms={extraCustomRooms}
            onClose={() => setActivePopover(null)}
            onApplyTiming={async (slots, dayLocation, targetDays, saveImmediately) => {
              const daysToApply = targetDays && targetDays.length > 0 ? targetDays : [activePopover.dayKey]
              const nextDoc = activeDoc
                ? computeUpdatedDaysTimingDoc(activeDoc, daysToApply, slots, dayLocation)
                : null
              const summary = slots.map(s => `${s.start}–${s.end}`).join(', ')
              return commitPopoverUpdate(nextDoc, daysToApply, saveImmediately, summary)
            }}
            onApplyStatus={async (status, dayLocation, targetDays, saveImmediately) => {
              const daysToApply = targetDays && targetDays.length > 0 ? targetDays : [activePopover.dayKey]
              const nextDoc = activeDoc
                ? computeUpdatedDaysStatusDoc(activeDoc, daysToApply, status, dayLocation)
                : null
              return commitPopoverUpdate(nextDoc, daysToApply, saveImmediately, status.replace(/_/g, ' '))
            }}
            onClear={async (targetDays, saveImmediately) => {
              const daysToClear = targetDays && targetDays.length > 0 ? targetDays : [activePopover.dayKey]
              const nextDoc = activeDoc ? computeClearedDaysDoc(activeDoc, daysToClear) : null
              return commitPopoverUpdate(nextDoc, daysToClear, saveImmediately, 'Cleared')
            }}
          />
        )
      })()}

      {/* MODAL: Add New Consultant */}
      {isAddDoctorModalOpen && (
        <AddDoctorModal
          departments={departments}
          specialties={specialties}
          locations={allMasterLocations}
          onCreateCatalogItem={handleCreateCatalogItem}
          onCatalogSync={(nextDepts, nextSpecs, nextLocs) => {
            if (Array.isArray(nextDepts) && nextDepts.length > 0) setDepartments(nextDepts)
            if (Array.isArray(nextSpecs) && nextSpecs.length > 0) setSpecialties(nextSpecs)
            if (Array.isArray(nextLocs)) setCustomLocations(nextLocs)
          }}
          onClose={() => setIsAddDoctorModalOpen(false)}
          onCreated={(newDoc) => {
            setDoctors(prev => [newDoc, ...prev])
            setOriginalDoctors(prev => [newDoc, ...prev])
            setRecentlyEditedIds(prev => new Set([...prev, newDoc.id]))
            pinDoctorToCurrentFilter([newDoc.id])
            setIsAddDoctorModalOpen(false)
            // Persist newly created consultant immediately in local safety vault
            const v = loadScheduleVault()
            v.overrides[newDoc.id] = {
              opdSchedule: newDoc.opdSchedule || [],
              isActive: true,
              appointmentNote: newDoc.appointmentNote || '',
              department: newDoc.department || undefined,
              specialty: newDoc.specialty || undefined,
              updatedAt: new Date().toISOString(),
            }
            v.deletedIds = (v.deletedIds || []).filter(id => id !== newDoc.id)
            saveScheduleVault(v)
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify([newDoc, ...doctors]))
              } catch {}
            }
            setSaveSuccessMsg(`Consultant "${newDoc.name}" added cleanly${newDoc.department?.name ? ` under ${newDoc.department.name}` : ''}!`)
          }}
        />
      )}

      {/* MODAL: Master Hospital Catalog Manager (Departments, Specialties, Rooms/Buildings) */}
      {isCatalogModalOpen && (
        <MasterCatalogModal
          departments={departments}
          specialties={specialties}
          locations={customLocations}
          onCreate={handleCreateCatalogItem}
          onDelete={handleDeleteCatalogItem}
          onClose={() => setIsCatalogModalOpen(false)}
        />
      )}

      {/* MODAL: Delete / Deactivate Consultant */}
      {deleteConfirmDoctor && (
        <DeleteDoctorConfirmModal
          doctor={deleteConfirmDoctor}
          isDeleting={deletingDoctor}
          onClose={() => setDeleteConfirmDoctor(null)}
          onConfirm={(mode) => handleDeleteDoctor(deleteConfirmDoctor.id, mode)}
        />
      )}

      {/* MODAL: Daily OPD Roster Sheet PDF */}
      <DailyRosterPdfModal
        isOpen={isRosterPdfOpen}
        onClose={() => setIsRosterPdfOpen(false)}
        doctors={doctors}
        catalogDepartments={departments}
      />

      {/* MODAL: Schedule Backups, Recovery & Scoped JSON Import */}
      {isBackupsModalOpen && (
        <ScheduleBackupsModal
          doctors={doctors}
          departments={departments}
          onClose={() => setIsBackupsModalOpen(false)}
          onRestored={async (msg) => {
            try {
              localStorage.removeItem(VAULT_STORAGE_KEY)
              localStorage.removeItem('raazi_schedule_vault_v1')
              localStorage.removeItem('raazi_schedule_manager_snapshot_v1')
            } catch {}
            setUnsyncedLocalCount(0)
            setIsBackupsModalOpen(false)
            await fetchData()
            setSaveSuccessMsg(msg)
            setTimeout(() => setSaveSuccessMsg(null), 9000)
          }}
          onBatchImported={async (updatedDocs, touchedIds, msg) => {
            const payloadDocs = touchedIds
              .map(id => updatedDocs.find(d => d.id === id))
              .filter((d): d is AdminDoctor => Boolean(d))
              .map(doc => {
                const orig = originalDoctors.find(o => o.id === doc.id)
                return {
                  id: doc.id,
                  slug: doc.slug,
                  name: doc.name,
                  nameUrdu: doc.nameUrdu,
                  imageUrl: doc.imageUrl ?? null,
                  cardImageUrl: doc.cardImageUrl ?? null,
                  statusTags: doc.statusTags || [],
                  statusTagsDate: (doc as any).statusTagsDate,
                  isActive: doc.isActive,
                  opdSchedule: doc.opdSchedule,
                  appointmentNote: doc.appointmentNote,
                  department: doc.department?.id || null,
                  specialty: doc.specialty?.id || null,
                  designation: doc.designation || null,
                  qualifications: doc.qualifications ?? '',
                  bioEn: doc.bioEn ?? '',
                  pmdc: doc.pmdc || null,
                  expectedUpdatedAt: orig?.updatedAt,
                }
              })

            const res = await safeApiFetch('/api/admin/schedule/batch-save', {
              method: 'POST',
              headers: getStaffAuthHeaders(),
              body: JSON.stringify({ doctors: payloadDocs }),
            })
            if (res.status === 401) {
              window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
              return
            }
            if (!res.ok || !res.data?.success) {
              throw new Error(res.data?.errors?.[0]?.error || res.data?.error || res.error || 'Failed to save imported schedules.')
            }
            setRecentlyEditedIds(prev => new Set([...prev, ...touchedIds]))
            pinDoctorToCurrentFilter(touchedIds)
            try {
              const rawVault = localStorage.getItem(VAULT_STORAGE_KEY)
              let remainingUnsynced = 0
              if (rawVault) {
                const parsedVault = JSON.parse(rawVault)
                if (parsedVault?.overrides && typeof parsedVault.overrides === 'object') {
                  for (const tid of touchedIds) {
                    delete parsedVault.overrides[String(tid)]
                  }
                  remainingUnsynced = Object.keys(parsedVault.overrides).length
                  if (remainingUnsynced > 0) {
                    parsedVault.savedAt = new Date().toISOString()
                    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(parsedVault))
                  } else {
                    localStorage.removeItem(VAULT_STORAGE_KEY)
                  }
                } else {
                  localStorage.removeItem(VAULT_STORAGE_KEY)
                }
              }
              localStorage.removeItem('raazi_schedule_vault_v1')
              localStorage.removeItem('raazi_schedule_manager_snapshot_v1')
              setUnsyncedLocalCount(remainingUnsynced)
            } catch {
              setUnsyncedLocalCount(0)
            }
            setIsBackupsModalOpen(false)
            await fetchData()
            setSaveSuccessMsg(msg)
            setTimeout(() => setSaveSuccessMsg(null), 9000)
          }}
        />
      )}
    </div>
  )
}

function DateExceptionModal({ count, onClose, onApply }: { count: number; onClose: () => void; onApply: (date: string, note: string) => void }) {
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('Closed (Public Holiday)')

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-[#0B0D13] border border-zinc-800 rounded-2xl max-w-md w-full shadow-[0_24px_80px_-16px_rgba(0,0,0,0.9)] flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-[#090B10] shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white">Date Exception</h3>
            <p className="text-[11px] text-zinc-400">{count} selected consultant(s)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Exception Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full h-9 bg-[#12151E] border border-zinc-800 focus:border-amber-500 rounded-xl px-3 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Reason Preset / Note</label>
              <select
                value={['Closed (Public Holiday)', 'Off Today (Leave)', 'OT Day Only', 'Special Eid Timings'].includes(reason) ? reason : '__custom__'}
                onChange={e => {
                  if (e.target.value !== '__custom__') setReason(e.target.value)
                }}
                className="w-full h-9 bg-[#12151E] border border-zinc-800 focus:border-amber-500 rounded-xl px-3 text-xs text-white outline-none mb-2 cursor-pointer"
              >
                <option value="Closed (Public Holiday)">Closed (Public Holiday)</option>
                <option value="Off Today (Leave)">Off Today (Leave)</option>
                <option value="OT Day Only">OT Day Only</option>
                <option value="Special Eid Timings">Special Eid Timings</option>
                <option value="__custom__">Custom Note...</option>
              </select>
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Reason or note..."
                className="w-full h-9 bg-[#090B10] border border-zinc-800 focus:border-amber-500 rounded-xl px-3 text-xs text-white outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-zinc-800/80 bg-[#090B10] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(date, reason)}
            disabled={!date}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
          >
            Apply Exception
          </button>
        </div>
      </div>
    </div>
  )
}

function BulkDaysModal({ count, onClose, onApply }: { count: number; onClose: () => void; onApply: (days: any[]) => void }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat']))

  const toggleDay = (key: string) => {
    const next = new Set(selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setSelected(next)
  }

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-[#0B0D13] border border-zinc-800 rounded-2xl max-w-md w-full shadow-[0_24px_80px_-16px_rgba(0,0,0,0.9)] flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-[#090B10] shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white">Set Operating Days</h3>
            <p className="text-[11px] text-zinc-400">{count} selected consultant(s)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-1.5">
            <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Weekly Days</span>
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { label: 'Mon–Sat', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
                { label: 'Mon–Fri', days: ['mon', 'tue', 'wed', 'thu', 'fri'] },
                { label: 'Daily', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] },
                { label: 'MWF', days: ['mon', 'wed', 'fri'] },
                { label: 'TTS', days: ['tue', 'thu', 'sat'] },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelected(new Set(preset.days))}
                  className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-sky-500/20 border border-white/[0.08] hover:border-sky-400/40 text-[10px] font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {ALL_DAYS.map(d => {
              const active = selected.has(d.key)
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => toggleDay(d.key)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                    active
                      ? 'bg-[#0B4F9E] text-white ring-1 ring-sky-400/60 shadow-sm'
                      : 'bg-[#12151E] border border-zinc-800 text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  <span>{d.short}</span>
                  <span className="text-[9px] font-normal opacity-75">{d.label.slice(0, 3)}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-zinc-800/80 bg-[#090B10] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(Array.from(selected))}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0B4F9E] to-[#0284c7] hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-sky-950/50"
          >
            Apply Days
          </button>
        </div>
      </div>
    </div>
  )
}

function formatShortPresetPill(start: string, end: string): string {
  const cleanHour = (s: string) => s.replace(/:00\s*(AM|PM)/i, '').replace(/\s*(AM|PM)/i, '').replace(/^0(\d)/, '$1').trim()
  const period = /am$/i.test(start.trim()) ? 'a' : 'p'
  return `${cleanHour(start)}–${cleanHour(end)}${period}`
}

function ClinicalTimeField({
  value,
  onChange,
  onEnter,
  placeholder = '10:00 AM',
  ariaLabel,
  className = '',
}: {
  value: string
  onChange: (val: string) => void
  onEnter?: () => void
  placeholder?: string
  ariaLabel?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; openUp: boolean } | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (wrapperRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const toggleGrid = () => {
    if (open) {
      setOpen(false)
      return
    }
    const rect = wrapperRef.current?.getBoundingClientRect()
    if (rect) {
      const openUp = window.innerHeight - rect.bottom < 230
      const clampedLeft = Math.min(rect.left, Math.max(12, window.innerWidth - 268))
      setMenuPos({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: clampedLeft,
        openUp,
      })
    }
    setOpen(true)
  }

  const normalizedVal = normalizeTimingWithMinutes(value) || value.trim()
  const amTimes = CLINICAL_TIME_OPTIONS.filter((t) => /am$/i.test(t))
  const pmTimes = CLINICAL_TIME_OPTIONS.filter((t) => /pm$/i.test(t))

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="flex items-center h-9 rounded-xl bg-[#090B10] border border-white/[0.1] hover:border-white/[0.2] focus-within:border-sky-400/80 transition-colors overflow-hidden">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => {
            const norm = normalizeTimingWithMinutes(e.target.value)
            if (norm) onChange(norm)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) onEnter()
            if (e.key === 'Escape') setOpen(false)
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full h-full bg-transparent pl-2.5 pr-1 text-xs font-mono text-white placeholder-zinc-500 outline-none"
        />
        <button
          type="button"
          onClick={toggleGrid}
          tabIndex={-1}
          title="Quick pick time"
          aria-label={`${ariaLabel || 'Time'} quick picker`}
          className={`h-full px-2 flex items-center justify-center transition-colors cursor-pointer shrink-0 border-l border-white/[0.06] ${
            open ? 'bg-sky-500/20 text-sky-300' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
        </button>
      </div>

      {open && menuPos && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: menuPos.openUp ? undefined : menuPos.top,
            bottom: menuPos.openUp ? window.innerHeight - menuPos.top : undefined,
            left: menuPos.left,
          }}
          className="z-[400] w-[256px] rounded-2xl bg-[#0D1018]/98 backdrop-blur-xl border border-white/[0.12] shadow-[0_20px_60px_-10px_rgba(0,0,0,0.95)] p-2.5 space-y-2 animate-in fade-in zoom-in-95 duration-100"
        >
          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300/80 mb-1 px-0.5">Morning (AM)</div>
            <div className="grid grid-cols-3 gap-1">
              {amTimes.map((t) => {
                const active = normalizedVal.toLowerCase() === t.toLowerCase()
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      onChange(t)
                      setOpen(false)
                    }}
                    className={`py-1 rounded-lg text-[10.5px] font-mono font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B4F9E] text-white ring-1 ring-sky-400/60'
                        : 'bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {t.replace(':00 ', ' ')}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="pt-1 border-t border-white/[0.06]">
            <div className="text-[9px] font-bold uppercase tracking-wider text-sky-300/80 mb-1 px-0.5">Evening / Night (PM)</div>
            <div className="grid grid-cols-3 gap-1 max-h-40 overflow-y-auto pr-0.5">
              {pmTimes.map((t) => {
                const active = normalizedVal.toLowerCase() === t.toLowerCase()
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      onChange(t)
                      setOpen(false)
                    }}
                    className={`py-1 rounded-lg text-[10.5px] font-mono font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B4F9E] text-white ring-1 ring-sky-400/60'
                        : 'bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {t.replace(':00 ', ' ')}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const PRIMARY_CLINIC_ROOMS = ['R-1', 'R-2', 'R-3', 'R-5', 'R-6', 'R-9', 'R-10', 'R-11', 'NICU', 'OT']

function TactileRoomBar({
  value,
  onChange,
  defaultLabel = 'Default',
  ariaLabel = 'Clinic Location or Room',
  compact = false,
  extraCustomRooms = [],
}: {
  value: string
  onChange: (val: string) => void
  defaultLabel?: string
  ariaLabel?: string
  compact?: boolean
  extraCustomRooms?: string[]
}) {
  const cleanVal = normalizeLocationCode(value)
  const isPrimaryRoom = !cleanVal || PRIMARY_CLINIC_ROOMS.some((r) => r.toUpperCase() === cleanVal.toUpperCase())
  const extraRooms = Array.from(
    new Set([...HOSPITAL_ROOM_LOCATIONS, ...extraCustomRooms])
  ).filter((r) => !PRIMARY_CLINIC_ROOMS.some((p) => p.toUpperCase() === r.toUpperCase()))
  const [customExpanded, setCustomExpanded] = useState(Boolean(cleanVal && !isPrimaryRoom))

  return (
    <div aria-label={ariaLabel} className="space-y-2">
      <div className="flex items-center flex-wrap gap-1">
        <button
          type="button"
          onClick={() => {
            setCustomExpanded(false)
            onChange('')
          }}
          className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} rounded-lg font-semibold transition-all cursor-pointer border ${
            !cleanVal
              ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/50 shadow-xs'
              : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-zinc-200 hover:border-white/[0.16]'
          }`}
        >
          {defaultLabel}
        </button>

        {PRIMARY_CLINIC_ROOMS.map((room) => {
          const active = cleanVal.toUpperCase() === room.toUpperCase()
          return (
            <button
              key={room}
              type="button"
              onClick={() => {
                setCustomExpanded(false)
                onChange(room)
              }}
              className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'} rounded-lg font-mono font-semibold transition-all cursor-pointer border ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-400/70 shadow-sm shadow-emerald-950/60'
                  : 'bg-white/[0.03] text-zinc-300 border-white/[0.07] hover:text-white hover:bg-white/[0.07] hover:border-white/[0.18]'
              }`}
            >
              {room}
            </button>
          )
        })}

        {cleanVal && !isPrimaryRoom && !customExpanded && (
          <button
            type="button"
            onClick={() => setCustomExpanded(true)}
            className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} rounded-lg font-mono font-semibold bg-emerald-600 text-white border border-emerald-400/70 cursor-pointer flex items-center gap-1`}
          >
            <span>{cleanVal}</span>
            <Pencil className="w-2.5 h-2.5 opacity-80" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setCustomExpanded((v) => !v)}
          className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'} rounded-lg font-semibold transition-all cursor-pointer border flex items-center gap-1 ${
            customExpanded
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
              : 'bg-white/[0.02] text-zinc-400 border-dashed border-white/[0.14] hover:text-zinc-200 hover:border-white/[0.28]'
          }`}
        >
          <Pencil className="w-2.5 h-2.5" />
          <span>{customExpanded ? 'Hide' : 'Other'}</span>
        </button>
      </div>

      {customExpanded && (
        <div className="p-2.5 rounded-xl bg-[#080A10] border border-white/[0.08] space-y-2 animate-in fade-in duration-100">
          <div className="flex items-center flex-wrap gap-1">
            {extraRooms.map((room) => {
              const active = cleanVal.toUpperCase() === room.toUpperCase()
              return (
                <button
                  key={room}
                  type="button"
                  onClick={() => {
                    onChange(room)
                    setCustomExpanded(false)
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono border transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-400/70'
                      : 'bg-white/[0.03] text-zinc-300 border-white/[0.07] hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {room}
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onBlur={(e) => onChange(normalizeLocationCode(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onChange(normalizeLocationCode(value))
                  setCustomExpanded(false)
                }
              }}
              placeholder="Or type any room/block (e.g. R-4, Dental OPD, ICU)"
              className="flex-1 h-8 bg-[#0D1018] border border-emerald-500/50 rounded-lg px-2.5 text-xs font-mono text-white placeholder-zinc-500 outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onChange(normalizeLocationCode(value))
                setCustomExpanded(false)
              }}
              className="h-8 px-2.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-200 text-[11px] font-semibold hover:bg-emerald-600/40 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function DepartmentLabelCombobox({
  value,
  onChange,
  recommended = [],
  purposes = [],
  specialties = [],
  departments = [],
  ariaLabel = 'Slot Label / Department',
  placeholder = 'Optional label (e.g. Ortho, Clubfoot, Morning)',
  showSuggestions = true,
}: {
  value: string
  onChange: (val: string) => void
  recommended?: string[]
  purposes?: string[]
  specialties?: string[]
  departments?: string[]
  ariaLabel?: string
  placeholder?: string
  showSuggestions?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const openMenu = () => {
    if (open) {
      setOpen(false)
      return
    }
    const rect = wrapRef.current?.getBoundingClientRect()
    if (rect) {
      const openUp = window.innerHeight - rect.bottom < 250
      const menuWidth = Math.max(rect.width, 255)
      const clampedLeft = Math.min(rect.left, Math.max(12, window.innerWidth - menuWidth - 12))
      setMenuPos({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: clampedLeft,
        width: menuWidth,
        openUp,
      })
    }
    setQuery('')
    setOpen(true)
  }

  const q = query.trim().toLowerCase()
  const filterItems = (items: string[]) =>
    q ? items.filter((item) => item.toLowerCase().includes(q)) : items

  const recList = filterItems(recommended)
  const specList = filterItems(specialties)
  const deptList = filterItems(departments)
  const purpList = filterItems(purposes)

  const compactSuggestions = recommended.slice(0, 5)

  return (
    <div ref={wrapRef} className="space-y-1.5">
      <div className="flex items-center h-9 rounded-xl bg-[#090B10] border border-white/[0.1] hover:border-white/[0.2] focus-within:border-sky-400/80 transition-colors overflow-hidden">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full h-full bg-transparent pl-2.5 pr-1 text-xs text-white placeholder-zinc-500 outline-none"
        />
        {value.trim() && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear label"
            className="px-1.5 h-full text-zinc-500 hover:text-white cursor-pointer flex items-center"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={openMenu}
          title="Browse hospital departments, specialties & slot labels"
          className={`h-full px-2.5 flex items-center gap-1 text-[10.5px] font-semibold transition-colors cursor-pointer shrink-0 border-l border-white/[0.06] ${
            open ? 'bg-sky-500/20 text-sky-300' : 'text-zinc-300 hover:text-white hover:bg-white/[0.04]'
          }`}
        >
          <span>Depts</span>
          <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {showSuggestions && compactSuggestions.length > 0 && (
        <div className="flex items-center flex-wrap gap-1">
          {compactSuggestions.map((label) => {
            const active = value.trim().toLowerCase() === label.toLowerCase()
            return (
              <button
                key={label}
                type="button"
                onClick={() => onChange(active ? '' : label)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#0B4F9E] text-white border-sky-400/60'
                    : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-zinc-200 hover:border-white/[0.16]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {open && menuPos && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: menuPos.openUp ? undefined : menuPos.top,
            bottom: menuPos.openUp ? window.innerHeight - menuPos.top : undefined,
            left: menuPos.left,
            width: menuPos.width,
          }}
          className="z-[400] rounded-2xl bg-[#0D1018]/98 backdrop-blur-xl border border-white/[0.12] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.95)] overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="p-2 border-b border-white/[0.07] bg-[#090B10]">
            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] focus-within:border-sky-400/70">
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter departments, specialties..."
                autoFocus
                className="w-full bg-transparent text-xs text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-2">
            {!q && (
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setOpen(false)
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] cursor-pointer flex items-center justify-between"
              >
                <span>No Label (Show Timing Only)</span>
                {!value.trim() && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
            )}

            {[
              { heading: 'Recommended', items: recList },
              { heading: 'Specialties', items: specList },
              { heading: 'Departments', items: deptList },
              { heading: 'Clinic / Shift Purposes', items: purpList },
            ]
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <div key={group.heading}>
                  <div className="px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">
                    {group.heading}
                  </div>
                  <div className="space-y-0.5 mt-0.5">
                    {group.items.map((item) => {
                      const active = value.trim().toLowerCase() === item.toLowerCase()
                      return (
                        <button
                          key={`${group.heading}-${item}`}
                          type="button"
                          onClick={() => {
                            onChange(item)
                            setOpen(false)
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? 'bg-[#0B4F9E]/80 text-white font-semibold'
                              : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <span className="truncate">{item}</span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}

            {q && recList.length === 0 && specList.length === 0 && deptList.length === 0 && purpList.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  onChange(query.trim())
                  setOpen(false)
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 cursor-pointer"
              >
                Use custom label: <strong className="text-white">&quot;{query.trim()}&quot;</strong>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function BulkTimingsModal({
  count,
  onClose,
  onApply,
}: {
  count: number
  onClose: () => void
  onApply: (start: string, end: string, note?: string, location?: string) => void
}) {
  const [startTime, setStartTime] = useState('04:00 PM')
  const [endTime, setEndTime] = useState('07:00 PM')
  const [slotLabel, setSlotLabel] = useState('')
  const [location, setLocation] = useState('')

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-[#0B0D13] border border-zinc-800 rounded-2xl max-w-md w-full shadow-[0_24px_80px_-16px_rgba(0,0,0,0.9)] flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-[#090B10] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-950/80 border border-sky-800/60 flex items-center justify-center">
              <Clock className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Bulk Set Timings</h3>
              <p className="text-[11px] text-zinc-400">{count} selected consultant(s)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 overflow-y-auto">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Quick Shift Presets
            </label>
            <div className="flex items-center flex-wrap gap-1">
              {CLINICAL_TIME_PRESETS.map((p) => {
                const active =
                  (normalizeTimingWithMinutes(startTime) || startTime).toLowerCase() === p.start.toLowerCase() &&
                  (normalizeTimingWithMinutes(endTime) || endTime).toLowerCase() === p.end.toLowerCase()
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setStartTime(p.start)
                      setEndTime(p.end)
                    }}
                    title={p.label}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                        : 'bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    {formatShortPresetPill(p.start, p.end)}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                Start Time
              </label>
              <ClinicalTimeField value={startTime} onChange={setStartTime} ariaLabel="Bulk start time" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                End Time
              </label>
              <ClinicalTimeField value={endTime} onChange={setEndTime} ariaLabel="Bulk end time" />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
              Slot Label (Optional)
            </label>
            <DepartmentLabelCombobox
              value={slotLabel}
              onChange={setSlotLabel}
              purposes={COMMON_SLOT_PURPOSE_PRESETS}
              showSuggestions={false}
              placeholder="Optional label (or pick from Depts)"
              ariaLabel="Bulk slot label"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Room / Location (Optional)
            </label>
            <TactileRoomBar
              compact
              value={location}
              onChange={setLocation}
              defaultLabel="Keep Existing"
              ariaLabel="Bulk room location"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-zinc-800/80 bg-[#090B10] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(normalizeTimingWithMinutes(startTime) || startTime, normalizeTimingWithMinutes(endTime) || endTime, slotLabel, location)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0B4F9E] to-[#0284c7] hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-sky-950/50"
          >
            Apply to {count} Doctors
          </button>
        </div>
      </div>
    </div>
  )
}

function DepartmentScheduleModal({
  departments,
  doctors,
  initialDeptId,
  onClose,
  onApply,
}: {
  departments: Array<{ id: number; name: string; slug: string }>
  doctors: AdminDoctor[]
  initialDeptId: number | null
  onClose: () => void
  onApply: (
    deptId: number,
    schedule: {
      days: DayCode[]
      startTime: string
      endTime: string
      scheduleNote: string
      scheduleVerified: boolean
      location?: string
    }
  ) => void
}) {
  const [selectedDeptId, setSelectedDeptId] = useState<number>(
    initialDeptId || (departments[0]?.id ?? 0)
  )
  const [selectedDays, setSelectedDays] = useState<Set<DayCode>>(
    new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'])
  )
  const [startTime, setStartTime] = useState('08:00 AM')
  const [endTime, setEndTime] = useState('02:00 PM')
  const [scheduleNote, setScheduleNote] = useState('')
  const [location, setLocation] = useState('')
  const [scheduleVerified, setScheduleVerified] = useState(true)

  const matchingDoctors = useMemo(() => {
    return doctors.filter(d => d.department?.id === selectedDeptId)
  }, [doctors, selectedDeptId])

  const selectedDeptObj = departments.find(d => d.id === selectedDeptId)

  const toggleDay = (key: DayCode) => {
    const next = new Set(selectedDays)
    if (next.has(key)) {
      if (next.size > 1) next.delete(key)
    } else {
      next.add(key)
    }
    setSelectedDays(next)
  }

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-[#0B0D13] border border-zinc-800 rounded-2xl max-w-lg w-full shadow-[0_24px_80px_-16px_rgba(0,0,0,0.9)] text-zinc-100 flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-[#090B10] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B4F9E] to-[#1d4ed8] flex items-center justify-center text-white shrink-0">
              <Building2 className="w-4 h-4 text-sky-100" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Department Bulk Schedule</h3>
              <p className="text-[11px] text-zinc-400">
                {selectedDeptObj?.name || 'Select department'} · <strong className="text-sky-300">{matchingDoctors.length}</strong> consultant(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
              Target Department
            </label>
            <select
              value={selectedDeptId}
              onChange={e => setSelectedDeptId(Number(e.target.value))}
              className="w-full h-9 bg-[#12151E] border border-white/[0.1] hover:border-white/[0.2] focus:border-sky-500 rounded-xl px-3 text-xs font-semibold text-white outline-none cursor-pointer"
            >
              {departments.map(dept => {
                const count = doctors.filter(d => d.department?.id === dept.id).length
                return (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({count})
                  </option>
                )
              })}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between flex-wrap gap-1.5 mb-1.5">
              <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                Operating Days ({selectedDays.size})
              </label>
              <div className="flex items-center gap-1 flex-wrap">
                {([
                  { label: 'Mon–Sat', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
                  { label: 'Mon–Fri', days: ['mon', 'tue', 'wed', 'thu', 'fri'] },
                  { label: 'Daily', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] },
                  { label: 'MWF', days: ['mon', 'wed', 'fri'] },
                  { label: 'TTS', days: ['tue', 'thu', 'sat'] },
                ] as const).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSelectedDays(new Set(preset.days as readonly DayCode[]))}
                    className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-sky-500/20 border border-white/[0.08] hover:border-sky-400/40 text-[10px] font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_DAYS.map(day => {
                const active = selectedDays.has(day.key)
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => toggleDay(day.key)}
                    className={`py-2 rounded-xl text-xs font-bold flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B4F9E] text-white ring-1 ring-sky-400/60 shadow-sm'
                        : 'bg-[#12151E] border border-zinc-800 text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <span>{day.short}</span>
                    <span className="text-[9px] font-normal opacity-75">{day.label.slice(0, 3)}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center flex-wrap gap-1">
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mr-1">Presets:</span>
              {CLINICAL_TIME_PRESETS.map((p) => {
                const active =
                  (normalizeTimingWithMinutes(startTime) || startTime).toLowerCase() === p.start.toLowerCase() &&
                  (normalizeTimingWithMinutes(endTime) || endTime).toLowerCase() === p.end.toLowerCase()
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setStartTime(p.start)
                      setEndTime(p.end)
                    }}
                    title={p.label}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                        : 'bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    {formatShortPresetPill(p.start, p.end)}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-12 gap-2.5 items-start">
              <div className="col-span-6 sm:col-span-3">
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                  Start
                </label>
                <ClinicalTimeField value={startTime} onChange={setStartTime} ariaLabel="Department start time" />
              </div>
              <div className="col-span-6 sm:col-span-3">
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                  End
                </label>
                <ClinicalTimeField value={endTime} onChange={setEndTime} ariaLabel="Department end time" />
              </div>
              <div className="col-span-12 sm:col-span-6">
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                  Slot Label (Optional)
                </label>
                <DepartmentLabelCombobox
                  value={scheduleNote}
                  onChange={setScheduleNote}
                  purposes={COMMON_SLOT_PURPOSE_PRESETS}
                  departments={departments.map((d) => d.name)}
                  showSuggestions={false}
                  placeholder="Optional label"
                  ariaLabel="Department slot label"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Room / Location (Optional)
            </label>
            <TactileRoomBar
              compact
              value={location}
              onChange={setLocation}
              defaultLabel="Default"
              ariaLabel="Department room location"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={scheduleVerified}
              onChange={e => setScheduleVerified(e.target.checked)}
              className="w-4 h-4 rounded text-sky-600 bg-zinc-900 border-zinc-700 cursor-pointer"
            />
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Mark schedule verified</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-zinc-800/80 bg-[#090B10] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={matchingDoctors.length === 0 || selectedDays.size === 0 || !startTime.trim() || !endTime.trim()}
            onClick={() => {
              onApply(selectedDeptId, {
                days: Array.from(selectedDays),
                startTime: normalizeTimingWithMinutes(startTime.trim()) || startTime.trim(),
                endTime: normalizeTimingWithMinutes(endTime.trim()) || endTime.trim(),
                scheduleNote: scheduleNote.trim(),
                scheduleVerified,
                location: normalizeLocationCode(location),
              })
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0B4F9E] to-[#0284c7] hover:brightness-110 shadow-lg shadow-sky-950/50 disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Apply to {matchingDoctors.length} Consultants</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function ScheduleTimePopover({
  popover,
  doctorName,
  doctorSpecialty,
  doctorDepartment,
  doctorDefaultLocation,
  doctorSchedule = [],
  dayLabel,
  departments,
  specialties,
  extraCustomRooms = [],
  onClose,
  onApplyTiming,
  onApplyStatus,
  onClear,
}: {
  popover: {
    doctorId: number
    dayKey: DayCode
    slots: Array<{ start: string; end: string; note?: string; location?: string }>
    dayLocation?: string
    currentStatus?: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null
  }
  doctorName: string
  doctorSpecialty?: string
  doctorDepartment?: string
  doctorDefaultLocation?: string
  doctorSchedule?: OpdRow[]
  dayLabel: string
  departments: Array<{ id: number; name: string; slug: string }>
  specialties: Array<{ id: number; name: string; slug: string }>
  extraCustomRooms?: string[]
  onClose: () => void
  onApplyTiming: (
    slots: Array<{ start: string; end: string; note?: string; location?: string }>,
    dayLocation?: string,
    targetDays?: DayCode[],
    saveImmediately?: boolean
  ) => Promise<{ ok: boolean; error?: string }> | void
  onApplyStatus: (
    status: 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of',
    dayLocation?: string,
    targetDays?: DayCode[],
    saveImmediately?: boolean
  ) => Promise<{ ok: boolean; error?: string }> | void
  onClear: (
    targetDays?: DayCode[],
    saveImmediately?: boolean
  ) => Promise<{ ok: boolean; error?: string }> | void
}) {
  const initialDayLoc = normalizeLocationCode(popover.dayLocation || '')
  const [dayLocation, setDayLocation] = useState<string>(initialDayLoc)
  const [targetDays, setTargetDays] = useState<Set<DayCode>>(() => new Set([popover.dayKey]))
  const [expandedSlotRooms, setExpandedSlotRooms] = useState<Record<number, boolean>>({})
  const [statusAutoSave, setStatusAutoSave] = useState<boolean>(true)
  const [submittingAction, setSubmittingAction] = useState<'save' | 'stage' | 'status' | 'clear' | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const initialSlots = popover.slots && popover.slots.length > 0
    ? popover.slots.map(s => ({
        start: s.start || '10:00 AM',
        end: s.end || '01:00 PM',
        note: s.note || '',
        location: normalizeLocationCode(s.location || ''),
      }))
    : [{ start: '10:00 AM', end: '01:00 PM', note: '', location: '' }]

  const [slots, setSlots] = useState<Array<{ start: string; end: string; note?: string; location?: string }>>(initialSlots)

  // Compute other days for this consultant that already have OPD shifts for 1-click Copy
  const copyableOtherDays = useMemo(() => {
    const out: Array<{
      key: DayCode
      shortName: string
      slots: Array<{ start: string; end: string; note?: string; location?: string }>
      dayLoc: string
    }> = []

    for (const dayDef of ALL_DAYS) {
      if (dayDef.key === popover.dayKey) continue
      const dayRows = (doctorSchedule || []).filter((r) => {
        const hasDay = (r.days || []).some((d) => String(d).toLowerCase().trim() === dayDef.key)
        if (!hasDay) return false
        return normalizeClinicalStatus(r.startTime, r.scheduleNote) === null && Boolean(r.startTime && r.endTime)
      })
      if (dayRows.length === 0) continue

      const copiedSlots = dayRows.map((r) => {
        const rawNote = (r.scheduleNote || '').trim()
        const isSysNote =
          rawNote.startsWith('Data Sheet') ||
          rawNote.startsWith('legacy') ||
          rawNote === 'approved' ||
          normalizeClinicalStatus(r.startTime, rawNote) !== null
        return {
          start: normalizeTimingWithMinutes(r.startTime) || r.startTime,
          end: normalizeTimingWithMinutes(r.endTime) || r.endTime,
          note: isSysNote ? '' : rawNote,
          location: normalizeLocationCode(r.location || ''),
        }
      })
      const firstLoc = copiedSlots.find((s) => s.location)?.location || ''
      out.push({
        key: dayDef.key,
        shortName: dayDef.label.slice(0, 3),
        slots: copiedSlots,
        dayLoc: firstLoc,
      })
    }
    return out
  }, [doctorSchedule, popover.dayKey])

  // Tailor slot label recommendations strictly to THIS doctor's clinical context
  const groupedLabelOptions = useMemo(() => {
    const contextText = `${doctorSpecialty || ''} ${doctorDepartment || ''}`.toLowerCase()
    const recommended: string[] = []
    if (contextText.includes('ortho') || contextText.includes('clubfoot')) {
      recommended.push('Ortho', 'Clubfoot', 'Ortho Evening', 'Paeds Ortho')
    }
    if (contextText.includes('gynae') || contextText.includes('obstetrics') || contextText.includes('fertility')) {
      recommended.push('Gynae', 'Gynae Fertility', 'Obstetrics')
    }
    if (contextText.includes('anesth') || contextText.includes('pain')) {
      recommended.push('Anesthesia', 'Pain Mgmt')
    }
    if (contextText.includes('ped') || contextText.includes('paed') || contextText.includes('nicu')) {
      recommended.push('Pediatrics', 'NICU', 'Paeds Surgery')
    }
    if (contextText.includes('surg')) {
      recommended.push('General Surgery', 'Procedure / OT')
    }
    if (contextText.includes('cardio')) {
      recommended.push('Cardiology', 'Echo Clinic')
    }
    if (contextText.includes('ent')) {
      recommended.push('ENT', 'Hearing Clinic')
    }
    if (contextText.includes('eye') || contextText.includes('ophthalm')) {
      recommended.push('Eye Care', 'Cataract Clinic')
    }
    if (contextText.includes('dent')) {
      recommended.push('Dental', 'Oral Surgery')
    }
    recommended.push('Morning', 'Evening', 'Night', 'Follow-up')

    const specNames = Array.from(new Set(specialties.map(s => s.name).filter(Boolean))).sort()
    const deptNames = Array.from(new Set(departments.map(d => d.name).filter(Boolean))).sort()
    const uniqueRecommended = Array.from(new Set(recommended))

    return {
      recommended: uniqueRecommended,
      purposes: COMMON_SLOT_PURPOSE_PRESETS.filter((p) => !uniqueRecommended.includes(p)),
      specialties: specNames,
      departments: deptNames,
    }
  }, [departments, specialties, doctorSpecialty, doctorDepartment])

  const toggleTargetDay = (key: DayCode) => {
    if (key === popover.dayKey) return
    setTargetDays((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const updateSlot = (index: number, field: 'start' | 'end' | 'note' | 'location', val: string) => {
    setSlots(prev => prev.map((s, idx) => idx === index ? { ...s, [field]: val } : s))
  }

  const addSlot = () => {
    const firstIsMorning = slots[0]?.start?.toLowerCase().includes('am')
    const defaultPairs = [
      { start: '10:00 AM', end: '01:00 PM', note: '', location: '' },
      firstIsMorning
        ? { start: '05:00 PM', end: '08:00 PM', note: '', location: '' }
        : { start: '09:00 AM', end: '01:00 PM', note: '', location: '' },
      { start: '02:00 PM', end: '05:00 PM', note: '', location: '' },
      { start: '07:00 PM', end: '10:00 PM', note: '', location: '' },
      { start: '11:00 AM', end: '02:00 PM', note: '', location: '' },
    ]
    const nextDefault = defaultPairs[slots.length] || { start: '06:00 PM', end: '09:00 PM', note: '', location: '' }
    setSlots(prev => [...prev, nextDefault])
  }

  const duplicateSlot = (index: number) => {
    const src = slots[index]
    if (!src) return
    setSlots(prev => [
      ...prev.slice(0, index + 1),
      { ...src, location: src.location || '' },
      ...prev.slice(index + 1),
    ])
  }

  const removeSlot = (index: number) => {
    if (slots.length <= 1) return
    setSlots(prev => prev.filter((_, idx) => idx !== index))
  }

  const buildSanitizedSlots = () => {
    const cleanDayLoc = normalizeLocationCode(dayLocation)
    const cleanSlots: Array<{ start: string; end: string; note?: string; location?: string }> = []
    for (const slot of slots) {
      const cleanStart = normalizeTimingWithMinutes(slot.start) || slot.start.trim()
      const cleanEnd = normalizeTimingWithMinutes(slot.end) || slot.end.trim()
      if (cleanStart && cleanEnd) {
        const cleanSlotLoc = normalizeLocationCode(slot.location) || cleanDayLoc
        cleanSlots.push({
          start: cleanStart,
          end: cleanEnd,
          note: slot.note?.trim() || '',
          ...(cleanSlotLoc ? { location: cleanSlotLoc } : {}),
        })
      }
    }
    if (cleanSlots.length === 0) {
      cleanSlots.push({
        start: '10:00 AM',
        end: '01:00 PM',
        note: '',
        ...(cleanDayLoc ? { location: cleanDayLoc } : {}),
      })
    }
    return { cleanDayLoc, cleanSlots }
  }

  const handleCommitTiming = async (saveImmediately: boolean) => {
    if (submittingAction) return
    setLocalError(null)
    setSubmittingAction(saveImmediately ? 'save' : 'stage')
    try {
      const { cleanDayLoc, cleanSlots } = buildSanitizedSlots()
      const res = await onApplyTiming(cleanSlots, cleanDayLoc, Array.from(targetDays), saveImmediately)
      if (res && !res.ok) {
        setLocalError(res.error || 'Could not save changes to server. Try "Apply Only" to stage locally.')
      }
    } finally {
      setSubmittingAction(null)
    }
  }

  const handleCommitStatus = async (
    status: 'ot_day' | 'on_leave' | 'revised_of' | 'not_confirmed' | 'call_before_visit' | 'by_appointment'
  ) => {
    if (submittingAction) return
    setLocalError(null)
    setSubmittingAction('status')
    try {
      const res = await onApplyStatus(status, normalizeLocationCode(dayLocation), Array.from(targetDays), statusAutoSave)
      if (res && !res.ok) {
        setLocalError(res.error || 'Could not save status to server.')
      }
    } finally {
      setSubmittingAction(null)
    }
  }

  const handleClearAction = async () => {
    if (submittingAction) return
    setLocalError(null)
    setSubmittingAction('clear')
    try {
      const res = await onClear(Array.from(targetDays), statusAutoSave)
      if (res && !res.ok) {
        setLocalError(res.error || 'Could not clear timings on server.')
      }
    } finally {
      setSubmittingAction(null)
    }
  }

  const normalizedDefaultDocLoc = normalizeLocationCode(doctorDefaultLocation)
  const dayAbbr = dayLabel.slice(0, 3).toUpperCase()
  const amPresets = CLINICAL_TIME_PRESETS.filter((p) => /am$/i.test(p.start))
  const pmPresets = CLINICAL_TIME_PRESETS.filter((p) => /pm$/i.test(p.start))
  const effectiveRoomDisplay = dayLocation || normalizedDefaultDocLoc || 'Default'

  const livePreviewChunks = slots.map((s) => {
    const st = normalizeTimingWithMinutes(s.start) || s.start.trim() || '10:00 AM'
    const en = normalizeTimingWithMinutes(s.end) || s.end.trim() || '01:00 PM'
    const lbl = s.note?.trim() ? `${abbreviateClinicalLabel(s.note.trim(), 13).shortLabel}: ` : ''
    return `${lbl}${st} – ${en}`
  })

  const statusMatrix: Array<{
    value: 'ot_day' | 'on_leave' | 'revised_of' | 'not_confirmed' | 'call_before_visit' | 'by_appointment'
    title: string
    dotCls: string
    activeCls: string
    idleCls: string
  }> = [
    {
      value: 'ot_day',
      title: 'OT Day',
      dotCls: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]',
      activeCls: 'bg-rose-950/90 text-rose-100 border-rose-500 ring-1 ring-rose-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-rose-500/60 hover:bg-rose-950/35',
    },
    {
      value: 'on_leave',
      title: 'Off Today',
      dotCls: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]',
      activeCls: 'bg-amber-950/90 text-amber-100 border-amber-500 ring-1 ring-amber-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-amber-500/60 hover:bg-amber-950/35',
    },
    {
      value: 'revised_of',
      title: 'Revised Off',
      dotCls: 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.7)]',
      activeCls: 'bg-teal-950/90 text-teal-100 border-teal-500 ring-1 ring-teal-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-teal-500/60 hover:bg-teal-950/35',
    },
    {
      value: 'not_confirmed',
      title: 'Not Confirmed',
      dotCls: 'bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.7)]',
      activeCls: 'bg-orange-950/90 text-orange-100 border-orange-500 ring-1 ring-orange-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-orange-500/60 hover:bg-orange-950/35',
    },
    {
      value: 'call_before_visit',
      title: 'Call First',
      dotCls: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]',
      activeCls: 'bg-sky-950/90 text-sky-100 border-sky-500 ring-1 ring-sky-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-sky-500/60 hover:bg-sky-950/35',
    },
    {
      value: 'by_appointment',
      title: 'By Appt',
      dotCls: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.7)]',
      activeCls: 'bg-purple-950/90 text-purple-100 border-purple-500 ring-1 ring-purple-500/40',
      idleCls: 'bg-white/[0.03] text-zinc-200 border-white/[0.08] hover:border-purple-500/60 hover:bg-purple-950/35',
    },
  ]

  const currentStatusMeta = popover.currentStatus
    ? statusMatrix.find((s) => s.value === popover.currentStatus)
    : null

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-[#0A0D14] border border-white/[0.12] rounded-2xl max-w-[630px] w-full shadow-[0_32px_90px_-16px_rgba(0,0,0,0.95)] text-zinc-100 flex flex-col max-h-[calc(100dvh-1.5rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-sky-400/60 to-transparent shrink-0" />

        {/* Architectural Header + Instant Public Card Preview */}
        <div className="px-5 py-3 bg-[#090B10] border-b border-white/[0.07] shrink-0 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B4F9E] to-[#1e40af] border border-sky-400/35 flex items-center justify-center font-black text-[11px] tracking-wider text-white shrink-0 shadow-[0_0_20px_-4px_rgba(14,165,233,0.45)]">
                {dayAbbr}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-white tracking-tight truncate">{doctorName}</h3>
                  {currentStatusMeta && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.1] text-[10px] font-semibold text-zinc-200 shrink-0">
                      <span className={`w-1.5 h-1.5 rounded-full ${currentStatusMeta.dotCls}`} />
                      {currentStatusMeta.title}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 truncate">
                  {dayLabel}
                  {(doctorSpecialty || doctorDepartment) ? ` · ${doctorSpecialty || doctorDepartment}` : ''}
                  {normalizedDefaultDocLoc ? ` · Default ${normalizedDefaultDocLoc}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.025] border border-white/[0.06] text-[10.5px] overflow-x-auto">
            <span className="text-zinc-500 font-semibold uppercase tracking-wider shrink-0">Card Preview:</span>
            {dayLocation || normalizedDefaultDocLoc ? (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-mono font-bold shrink-0">
                {effectiveRoomDisplay}
              </span>
            ) : null}
            <span className="text-sky-200 font-mono font-semibold truncate">
              {livePreviewChunks.join('  ·  ')}
            </span>
          </div>
        </div>

        {/* Settings Ribbon: Clinic Room + Multi-Day Selector */}
        <div className="px-5 py-3 bg-[#0D111A]/90 border-b border-white/[0.07] shrink-0 space-y-2.5">
          {/* Clinic Room */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>Clinic Room / Location</span>
              </span>
              <span className="text-[10.5px] font-mono text-zinc-400">
                Selected:{' '}
                <strong className={dayLocation ? 'text-emerald-300' : 'text-zinc-300'}>
                  {dayLocation || (normalizedDefaultDocLoc ? `Default (${normalizedDefaultDocLoc})` : 'Default')}
                </strong>
              </span>
            </div>
            <TactileRoomBar
              value={dayLocation}
              onChange={setDayLocation}
              defaultLabel={normalizedDefaultDocLoc ? `Default (${normalizedDefaultDocLoc})` : 'Default'}
              ariaLabel={`Clinic Room / Location for ${dayLabel}`}
              extraCustomRooms={extraCustomRooms}
            />
          </div>

          {/* Apply to Days + Copy Existing */}
          <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-white/[0.05]">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400 mr-1">
                Apply Days:
              </span>
              {ALL_DAYS.map((d) => {
                const isOrigin = d.key === popover.dayKey
                const selected = targetDays.has(d.key)
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => toggleTargetDay(d.key)}
                    title={isOrigin ? `${d.label} (Opened Day)` : `Also apply to ${d.label}`}
                    className={`px-2 h-6 rounded-lg text-[10.5px] font-bold transition-all flex items-center justify-center border ${
                      isOrigin
                        ? 'bg-[#0B4F9E] text-white border-sky-400/75 shadow-xs cursor-default'
                        : selected
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/55 cursor-pointer'
                          : 'bg-white/[0.03] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.18] cursor-pointer'
                    }`}
                  >
                    {d.label.slice(0, 3)}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => setTargetDays(new Set(['mon', 'tue', 'wed', 'thu', 'fri', popover.dayKey]))}
                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-zinc-400 hover:text-sky-300 hover:bg-white/[0.04] cursor-pointer"
              >
                M–F
              </button>
              <button
                type="button"
                onClick={() => setTargetDays(new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', popover.dayKey]))}
                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-zinc-400 hover:text-sky-300 hover:bg-white/[0.04] cursor-pointer"
              >
                M–S
              </button>
              {targetDays.size > 1 && (
                <button
                  type="button"
                  onClick={() => setTargetDays(new Set([popover.dayKey]))}
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-medium text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  Only {dayAbbr}
                </button>
              )}
            </div>

            {copyableOtherDays.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-semibold text-zinc-500 flex items-center gap-1">
                  <Copy className="w-2.5 h-2.5" />
                  <span>Copy:</span>
                </span>
                {copyableOtherDays.slice(0, 5).map((src) => (
                  <button
                    key={src.key}
                    type="button"
                    onClick={() => {
                      setSlots(src.slots.map((s) => ({ ...s })))
                      if (src.dayLoc) setDayLocation(src.dayLoc)
                    }}
                    title={`Copy ${src.slots.map((s) => `${s.start}–${s.end}`).join(', ')}`}
                    className="px-1.5 py-0.5 rounded-md bg-white/[0.04] hover:bg-sky-500/20 border border-white/[0.08] hover:border-sky-400/40 text-[10px] font-semibold text-zinc-300 hover:text-sky-200 transition-colors cursor-pointer"
                  >
                    {src.shortName}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Shift Editor Canvas */}
        <div className="px-5 py-3.5 overflow-y-auto space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400">
              {slots.length === 1 ? 'OPD Shift Timing & Label' : `${slots.length} OPD Shift Slots`}
            </span>
            <button
              type="button"
              onClick={addSlot}
              className="text-[11px] font-semibold text-sky-300 hover:text-white flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 border border-sky-400/30 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Shift</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {slots.map((slot, index) => {
              const dotColors = ['bg-emerald-400', 'bg-sky-400', 'bg-amber-400', 'bg-purple-400', 'bg-rose-400']
              const dotColor = dotColors[index % dotColors.length]
              const cleanNote = slot.note?.trim() || ''
              const previewAbbrev = cleanNote ? abbreviateClinicalLabel(cleanNote, 13) : null
              const normSlotStart = normalizeTimingWithMinutes(slot.start) || slot.start.trim()
              const normSlotEnd = normalizeTimingWithMinutes(slot.end) || slot.end.trim()
              const slotRoomOpen = Boolean(expandedSlotRooms[index] || (slots.length > 1 && slot.location && slot.location !== dayLocation))

              return (
                <div
                  key={index}
                  className="p-3.5 rounded-xl bg-[#111521] border border-white/[0.08] hover:border-white/[0.15] transition-colors space-y-3"
                >
                  {/* Shift Header */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0`} />
                      <span className="text-xs font-bold text-white">Shift {index + 1}</span>
                      {previewAbbrev ? (
                        <span
                          title={`${previewAbbrev.fullLabel}: ${normSlotStart} – ${normSlotEnd}`}
                          className="px-2 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-[10.5px] font-mono truncate max-w-[260px]"
                        >
                          {previewAbbrev.shortLabel}: {normSlotStart} – {normSlotEnd}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06] text-zinc-400 text-[10.5px] font-mono truncate max-w-[200px]">
                          {normSlotStart} – {normSlotEnd}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {slots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExpandedSlotRooms(prev => ({ ...prev, [index]: !slotRoomOpen }))}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border transition-colors cursor-pointer flex items-center gap-1 ${
                            slot.location
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                          }`}
                          title="Set a different room just for this shift slot"
                        >
                          <MapPin className="w-2.5 h-2.5" />
                          <span>{slot.location || dayLocation || 'Room'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => duplicateSlot(index)}
                        className="p-1 rounded-lg text-zinc-500 hover:text-sky-300 hover:bg-white/[0.05] transition-colors cursor-pointer"
                        title={`Duplicate Shift ${index + 1}`}
                        aria-label={`Duplicate Shift ${index + 1}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {slots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlot(index)}
                          className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title={`Remove Shift ${index + 1}`}
                          aria-label={`Remove Shift ${index + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Grouped AM / PM Quick Presets */}
                  <div className="flex items-center flex-wrap gap-1.5 text-[10px]">
                    <span className="font-bold text-amber-300/80 uppercase tracking-wider">AM</span>
                    {amPresets.map((p) => {
                      const active =
                        normSlotStart.toLowerCase() === p.start.toLowerCase() &&
                        normSlotEnd.toLowerCase() === p.end.toLowerCase()
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            updateSlot(index, 'start', p.start)
                            updateSlot(index, 'end', p.end)
                          }}
                          title={p.label}
                          className={`px-2 py-0.5 rounded-md font-mono font-semibold transition-all cursor-pointer border ${
                            active
                              ? 'bg-sky-500/20 text-sky-200 border-sky-400/60 shadow-xs'
                              : 'bg-white/[0.03] text-zinc-300 border-white/[0.08] hover:text-white hover:bg-white/[0.08]'
                          }`}
                        >
                          {formatShortPresetPill(p.start, p.end)}
                        </button>
                      )
                    })}
                    <span className="text-white/[0.15] mx-0.5">|</span>
                    <span className="font-bold text-sky-300/80 uppercase tracking-wider">PM</span>
                    {pmPresets.map((p) => {
                      const active =
                        normSlotStart.toLowerCase() === p.start.toLowerCase() &&
                        normSlotEnd.toLowerCase() === p.end.toLowerCase()
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            updateSlot(index, 'start', p.start)
                            updateSlot(index, 'end', p.end)
                          }}
                          title={p.label}
                          className={`px-2 py-0.5 rounded-md font-mono font-semibold transition-all cursor-pointer border ${
                            active
                              ? 'bg-sky-500/20 text-sky-200 border-sky-400/60 shadow-xs'
                              : 'bg-white/[0.03] text-zinc-300 border-white/[0.08] hover:text-white hover:bg-white/[0.08]'
                          }`}
                        >
                          {formatShortPresetPill(p.start, p.end)}
                        </button>
                      )
                    })}
                  </div>

                  {/* Start + End + Dept/Purpose Label */}
                  <div className="grid grid-cols-12 gap-2.5 items-start">
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                        Start Time
                      </label>
                      <ClinicalTimeField
                        value={slot.start}
                        onChange={(v) => updateSlot(index, 'start', v)}
                        onEnter={() => handleCommitTiming(true)}
                        ariaLabel={`Shift ${index + 1} start time`}
                      />
                    </div>

                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                        End Time
                      </label>
                      <ClinicalTimeField
                        value={slot.end}
                        onChange={(v) => updateSlot(index, 'end', v)}
                        onEnter={() => handleCommitTiming(true)}
                        ariaLabel={`Shift ${index + 1} end time`}
                      />
                    </div>

                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                        Purpose / Dept Label (Optional)
                      </label>
                      <DepartmentLabelCombobox
                        value={slot.note || ''}
                        onChange={(val) => updateSlot(index, 'note', val)}
                        recommended={groupedLabelOptions.recommended}
                        purposes={groupedLabelOptions.purposes}
                        specialties={groupedLabelOptions.specialties}
                        departments={groupedLabelOptions.departments}
                        ariaLabel="Slot Label / Department"
                      />
                    </div>
                  </div>

                  {slots.length > 1 && slotRoomOpen && (
                    <div className="pt-2 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400/90">
                          Shift {index + 1} Room Override
                        </span>
                      </div>
                      <TactileRoomBar
                        compact
                        value={slot.location || ''}
                        onChange={(v) => updateSlot(index, 'location', v)}
                        defaultLabel={`Same (${dayLocation || 'Day'})`}
                        ariaLabel={`Shift ${index + 1} room`}
                        extraCustomRooms={extraCustomRooms}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Always-Visible Compact Day Status Dock */}
        <div className="px-5 py-2.5 bg-[#0C0F16] border-t border-white/[0.07] shrink-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Or Set Status {targetDays.size > 1 ? `(${targetDays.size} Days)` : `(${dayAbbr})`}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[10.5px] text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={statusAutoSave}
                onChange={(e) => setStatusAutoSave(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-zinc-900 border-zinc-600 text-sky-500 cursor-pointer"
              />
              <span>Publish status live on click</span>
            </label>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {statusMatrix.map((opt) => {
              const isCurrent = popover.currentStatus === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={Boolean(submittingAction)}
                  onClick={() => handleCommitStatus(opt.value)}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 ${
                    isCurrent ? opt.activeCls : opt.idleCls
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${opt.dotCls} shrink-0`} />
                  <span className="truncate">{opt.title}</span>
                </button>
              )
            })}
          </div>
        </div>

        {localError && (
          <div className="px-5 py-2 bg-rose-950/85 border-t border-rose-500/50 text-rose-100 text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{localError}</span>
            </div>
            <button
              type="button"
              onClick={() => setLocalError(null)}
              className="text-rose-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Docked Footer Action Bar */}
        <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-3 bg-[#090B10] border-t border-white/[0.08] shrink-0">
          <button
            type="button"
            disabled={Boolean(submittingAction)}
            onClick={handleClearAction}
            className="text-xs text-rose-400/90 hover:text-rose-300 font-semibold px-2.5 py-1.5 hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer disabled:opacity-40"
          >
            {submittingAction === 'clear' ? 'Clearing...' : `Clear ${targetDays.size > 1 ? `${targetDays.size} Days` : dayAbbr}`}
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={Boolean(submittingAction)}
              onClick={onClose}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={Boolean(submittingAction)}
              onClick={() => handleCommitTiming(false)}
              title="Stage into table without publishing yet (use Save All Changes to publish batch)"
              className="px-3 py-2 rounded-xl text-xs font-semibold text-sky-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-sky-400/35 transition-all cursor-pointer disabled:opacity-40"
            >
              {submittingAction === 'stage' ? 'Applying...' : 'Apply Only'}
            </button>
            <button
              type="button"
              disabled={Boolean(submittingAction)}
              onClick={() => handleCommitTiming(true)}
              title="Apply and immediately save & publish changes to the live server"
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#0B4F9E] to-[#0284c7] hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-sky-950/60 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className={`w-3.5 h-3.5 ${submittingAction === 'save' ? 'animate-spin' : ''}`} />
              <span>
                {submittingAction === 'save'
                  ? 'Saving Live...'
                  : `Save & Publish ${targetDays.size > 1 ? `(${targetDays.size}d)` : dayAbbr}${dayLocation ? ` · ${dayLocation}` : ''}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface AddDoctorModalProps {
  departments: Array<{ id: number; name: string; slug: string; rosterBlock?: number }>
  specialties: Array<{ id: number; name: string; slug: string }>
  locations: Array<{ value: string; label: string; shortCode?: string }>
  onCreateCatalogItem: (
    type: 'department' | 'specialty' | 'location',
    payload: { name?: string; nameUrdu?: string; rosterBlock?: number | null; value?: string; label?: string; shortCode?: string }
  ) => Promise<{ ok: boolean; item?: any; error?: string }>
  onCatalogSync?: (departments?: any[], specialties?: any[], locations?: any[]) => void
  onClose: () => void
  onCreated: (newDoctor: AdminDoctor) => void
}

function AddDoctorModal({
  departments,
  specialties,
  locations,
  onCreateCatalogItem,
  onCatalogSync,
  onClose,
  onCreated,
}: AddDoctorModalProps) {
  const [name, setName] = useState('')
  const [nameUrdu, setNameUrdu] = useState('')
  const [departmentId, setDepartmentId] = useState<string>('')
  const [specialtySelectVal, setSpecialtySelectVal] = useState<string>('')
  const [designation, setDesignation] = useState('Consultant')
  const [qualifications, setQualifications] = useState('')
  const [bioEn, setBioEn] = useState('')
  const [pmdc, setPmdc] = useState('')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [locationBlock, setLocationBlock] = useState('Block-1')
  const [roomNote, setRoomNote] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [configureScheduleNow, setConfigureScheduleNow] = useState(false)
  const [selectedDays, setSelectedDays] = useState<Set<DayCode>>(new Set(['mon', 'tue', 'wed', 'thu', 'fri']))
  const [startTime, setStartTime] = useState('09:00 AM')
  const [endTime, setEndTime] = useState('01:00 PM')
  const [slotLocation, setSlotLocation] = useState('')
  const [slotLabel, setSlotLabel] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // On-the-fly catalog creation state (Department / Specialty / Building-Room)
  const [showNewDept, setShowNewDept] = useState(false)
  const [newDeptName, setNewDeptName] = useState('')
  const [newDeptUrdu, setNewDeptUrdu] = useState('')
  const [newDeptRosterBlock, setNewDeptRosterBlock] = useState<string>('')
  const [creatingDept, setCreatingDept] = useState(false)

  const [showNewSpec, setShowNewSpec] = useState(false)
  const [newSpecName, setNewSpecName] = useState('')
  const [creatingSpec, setCreatingSpec] = useState(false)

  const [showNewLoc, setShowNewLoc] = useState(false)
  const [newLocValue, setNewLocValue] = useState('')
  const [newLocLabel, setNewLocLabel] = useState('')
  const [creatingLoc, setCreatingLoc] = useState(false)

  const toggleDay = (day: DayCode) => {
    const next = new Set(selectedDays)
    if (next.has(day)) next.delete(day)
    else next.add(day)
    setSelectedDays(next)
  }

  const handleQuickCreateDept = async () => {
    const trimmed = newDeptName.trim()
    if (!trimmed) return
    setCreatingDept(true)
    setErrorMsg(null)
    const res = await onCreateCatalogItem('department', {
      name: trimmed,
      nameUrdu: newDeptUrdu.trim() || undefined,
      rosterBlock: newDeptRosterBlock ? Number(newDeptRosterBlock) : undefined,
    })
    setCreatingDept(false)
    if (res.ok && res.item) {
      setDepartmentId(String(res.item.id))
      setShowNewDept(false)
      setNewDeptName('')
      setNewDeptUrdu('')
      setNewDeptRosterBlock('')
    } else if (!res.ok) {
      setErrorMsg(res.error || 'Could not create department')
    }
  }

  const handleQuickCreateSpec = async () => {
    const trimmed = newSpecName.trim()
    if (!trimmed) return
    setCreatingSpec(true)
    setErrorMsg(null)
    const res = await onCreateCatalogItem('specialty', { name: trimmed })
    setCreatingSpec(false)
    if (res.ok && res.item) {
      setSpecialtySelectVal(`${res.item.id}::${res.item.name}`)
      setShowNewSpec(false)
      setNewSpecName('')
    } else if (!res.ok) {
      setErrorMsg(res.error || 'Could not create specialty')
    }
  }

  const handleQuickCreateLoc = async () => {
    const trimmed = newLocValue.trim()
    if (!trimmed) return
    setCreatingLoc(true)
    setErrorMsg(null)
    const res = await onCreateCatalogItem('location', {
      value: trimmed,
      label: newLocLabel.trim() || trimmed,
    })
    setCreatingLoc(false)
    if (res.ok && res.item) {
      setLocationBlock(res.item.value)
      setShowNewLoc(false)
      setNewLocValue('')
      setNewLocLabel('')
    } else if (!res.ok) {
      setErrorMsg(res.error || 'Could not create location')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setErrorMsg('Doctor name is required.')
      return
    }

    try {
      setIsSubmitting(true)
      setErrorMsg(null)

      const pendingDeptName = showNewDept && newDeptName.trim() ? newDeptName.trim() : null
      const pendingSpecName = showNewSpec && newSpecName.trim() ? newSpecName.trim() : null
      const pendingLocValue = showNewLoc && newLocValue.trim() ? newLocValue.trim() : null

      const effectiveBlock = pendingLocValue || locationBlock
      const effectiveRowLoc = normalizeLocationCode(slotLocation.trim() || effectiveBlock) || effectiveBlock
      const composedRoom = composeAppointmentLocation(effectiveBlock, roomNote)

      const opdSchedule = configureScheduleNow && selectedDays.size > 0 ? [{
        days: Array.from(selectedDays),
        startTime: normalizeTimingWithMinutes(startTime) || '09:00 AM',
        endTime: normalizeTimingWithMinutes(endTime) || '01:00 PM',
        scheduleNote: slotLabel.trim() || 'OPD Consultation',
        scheduleVerified: true,
        location: effectiveRowLoc,
      }] : []

      const selectedDeptObj = departmentId ? departments.find(d => String(d.id) === departmentId) : undefined
      const selectedSpecObj = specialtySelectVal
        ? specialties.find(s => `${s.id}::${s.name}` === specialtySelectVal || String(s.id) === specialtySelectVal)
        : undefined

      const payload: Record<string, any> = {
        name: name.trim(),
        nameUrdu: nameUrdu.trim() || null,
        gender,
        department: pendingDeptName ? null : (selectedDeptObj || (departmentId ? Number(departmentId) : null)),
        specialty: pendingSpecName ? null : (selectedSpecObj || null),
        ...(pendingDeptName
          ? {
              newDepartmentName: pendingDeptName,
              newDepartmentUrdu: newDeptUrdu.trim() || undefined,
              newDepartmentRosterBlock: newDeptRosterBlock ? Number(newDeptRosterBlock) : undefined,
            }
          : {}),
        ...(pendingSpecName ? { newSpecialtyName: pendingSpecName } : {}),
        ...(pendingLocValue
          ? { newLocationValue: pendingLocValue, newLocationLabel: newLocLabel.trim() || pendingLocValue }
          : {}),
        designation: designation.trim() || 'Consultant',
        qualifications: qualifications.trim() || undefined,
        bioEn: bioEn.trim() || undefined,
        pmdc: pmdc.trim() || null,
        imageUrl: imageUrl.trim() || null,
        room: composedRoom || null,
        isActive: true,
        opdSchedule,
      }

      const result = await safeApiFetch('/api/admin/schedule/create-doctor', {
        method: 'POST',
        headers: getStaffAuthHeaders(),
        body: JSON.stringify(payload),
      })

      const data = result.data
      if (!result.ok || !data?.success) {
        throw new Error(data?.error || result.error || 'Failed to create consultant')
      }

      if (onCatalogSync) {
        onCatalogSync(data.departments, data.specialties, data.locations)
      }
      onCreated(data.doctor)
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating consultant')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div 
        className="bg-[#11131a] border border-zinc-700/80 rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-800 bg-[#0d0f15] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-950/80 border border-emerald-600/40 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Add New Consultant</h3>
              <p className="text-xs text-zinc-400">Add consultant &amp; create new departments, specialties or clinic locations on the fly</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Name & Urdu Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">
                Full Name (English) <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Dr. Muhammad Tariq"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1 text-right">
                نام (اردو)
              </label>
              <input
                type="text"
                dir="rtl"
                value={nameUrdu}
                onChange={e => setNameUrdu(e.target.value)}
                placeholder="مثلاً: ڈاکٹر محمد طارق"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 text-right font-serif"
              />
            </div>
          </div>

          {/* Department & Specialty with on-the-fly creation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-zinc-300">Hospital Department</label>
                <button
                  type="button"
                  onClick={() => setShowNewDept(v => !v)}
                  className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 cursor-pointer transition-colors"
                >
                  {showNewDept ? 'Close' : '+ New Department'}
                </button>
              </div>
              <select
                value={showNewDept ? '__ADD_NEW__' : departmentId}
                onChange={e => {
                  if (e.target.value === '__ADD_NEW__') {
                    setShowNewDept(true)
                  } else {
                    setShowNewDept(false)
                    setDepartmentId(e.target.value)
                  }
                }}
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="">-- Select Department --</option>
                {departments.map(d => (
                  <option key={`${d.id}-${d.slug}`} value={String(d.id)}>{d.name}</option>
                ))}
                <option value="__ADD_NEW__">+ Add New Department...</option>
              </select>
              {showNewDept && (
                <div className="mt-2 p-3 rounded-xl bg-emerald-950/25 border border-emerald-600/40 space-y-2 animate-in fade-in duration-100">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                    New Hospital Department (Master)
                  </div>
                  <input
                    type="text"
                    value={newDeptName}
                    onChange={e => setNewDeptName(e.target.value)}
                    placeholder="e.g. Hepatobiliary Surgery"
                    className="w-full bg-[#0e1118] border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={newDeptUrdu}
                      onChange={e => setNewDeptUrdu(e.target.value)}
                      placeholder="Urdu title (optional)"
                      className="bg-[#0e1118] border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                    />
                    <select
                      value={newDeptRosterBlock}
                      onChange={e => setNewDeptRosterBlock(e.target.value)}
                      className="bg-[#0e1118] border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none"
                      title="Which block column on the Daily Roster PDF"
                    >
                      <option value="">Roster PDF: Auto</option>
                      {[1, 2, 3, 4, 5, 6, 7].map(b => (
                        <option key={b} value={String(b)}>PDF Block {b}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowNewDept(false)}
                      className="px-2.5 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-white bg-zinc-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={creatingDept || !newDeptName.trim()}
                      onClick={handleQuickCreateDept}
                      className="px-3 py-1 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                    >
                      {creatingDept ? 'Saving...' : 'Create & Select'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-zinc-300">Specialty</label>
                <button
                  type="button"
                  onClick={() => setShowNewSpec(v => !v)}
                  className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/40 cursor-pointer transition-colors"
                >
                  {showNewSpec ? 'Close' : '+ New Specialty'}
                </button>
              </div>
              <select
                value={showNewSpec ? '__ADD_NEW__' : specialtySelectVal}
                onChange={e => {
                  if (e.target.value === '__ADD_NEW__') {
                    setShowNewSpec(true)
                  } else {
                    setShowNewSpec(false)
                    setSpecialtySelectVal(e.target.value)
                  }
                }}
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="">-- Select Specialty --</option>
                {specialties.map(s => (
                  <option key={`${s.id}::${s.name}`} value={`${s.id}::${s.name}`}>{s.name}</option>
                ))}
                <option value="__ADD_NEW__">+ Add New Specialty...</option>
              </select>
              {showNewSpec && (
                <div className="mt-2 p-3 rounded-xl bg-sky-950/25 border border-sky-600/40 space-y-2 animate-in fade-in duration-100">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                    New Clinical Specialty
                  </div>
                  <input
                    type="text"
                    value={newSpecName}
                    onChange={e => setNewSpecName(e.target.value)}
                    placeholder="e.g. Hepatobiliary Surgeon"
                    className="w-full bg-[#0e1118] border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowNewSpec(false)}
                      className="px-2.5 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-white bg-zinc-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={creatingSpec || !newSpecName.trim()}
                      onClick={handleQuickCreateSpec}
                      className="px-3 py-1 rounded-lg text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-50 cursor-pointer"
                    >
                      {creatingSpec ? 'Saving...' : 'Create & Select'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Designation & Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Designation / Subspecialty</label>
              <input
                type="text"
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                placeholder="e.g. Hepatobiliary Surgeon"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Gender</label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value as 'male' | 'female')}
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          {/* Consultation Location & Room */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-zinc-300">
                  Hospital Building / Block
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewLoc(v => !v)}
                  className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 cursor-pointer"
                >
                  {showNewLoc ? 'Close' : '+ New Block/Room'}
                </button>
              </div>
              <select
                value={showNewLoc ? '__ADD_NEW__' : locationBlock}
                onChange={e => {
                  if (e.target.value === '__ADD_NEW__') {
                    setShowNewLoc(true)
                  } else {
                    setShowNewLoc(false)
                    setLocationBlock(e.target.value)
                  }
                }}
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {locations.map(loc => (
                  <option key={loc.value} value={loc.value}>{loc.label}</option>
                ))}
                <option value="__ADD_NEW__">+ Add New Building / Room...</option>
              </select>
              {showNewLoc && (
                <div className="mt-2 p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={newLocValue}
                      onChange={e => setNewLocValue(e.target.value)}
                      placeholder="Code (e.g. R-14 / Block-12)"
                      className="bg-[#0e1118] border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newLocLabel}
                      onChange={e => setNewLocLabel(e.target.value)}
                      placeholder="Display Label (optional)"
                      className="bg-[#0e1118] border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button type="button" onClick={() => setShowNewLoc(false)} className="px-2 py-1 rounded text-[11px] bg-zinc-800 text-zinc-300 cursor-pointer">Cancel</button>
                    <button
                      type="button"
                      disabled={creatingLoc || !newLocValue.trim()}
                      onClick={handleQuickCreateLoc}
                      className="px-2.5 py-1 rounded text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 cursor-pointer"
                    >
                      {creatingLoc ? 'Saving...' : 'Add Location'}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Room / Floor Note (Optional)</label>
              <input
                type="text"
                value={roomNote}
                onChange={e => setRoomNote(e.target.value)}
                placeholder="e.g. Room 204, 2nd Floor"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Qualifications & PMDC & Photo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Qualifications (Optional)</label>
              <input
                type="text"
                value={qualifications}
                onChange={e => setQualifications(e.target.value)}
                placeholder="e.g. MBBS, FCPS"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">PMDC Number</label>
              <input
                type="text"
                value={pmdc}
                onChange={e => setPmdc(e.target.value)}
                placeholder="e.g. 54321-P"
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">Photo URL (Optional)</label>
              <input
                type="text"
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                placeholder="/images/doctors/..."
                className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1">Clinical Summary / Bio (Optional)</label>
            <input
              type="text"
              value={bioEn}
              onChange={e => setBioEn(e.target.value)}
              placeholder="Short clinical focus or bio shown on profile..."
              className="w-full bg-[#161821] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Initial Schedule Configuration */}
          <div className="pt-2 border-t border-zinc-800">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={configureScheduleNow}
                onChange={e => setConfigureScheduleNow(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-500/40 w-4 h-4 cursor-pointer"
              />
              <span className="text-xs font-semibold text-zinc-200">
                Configure initial clinic OPD timings now
              </span>
            </label>
            <p className="text-[11px] text-zinc-500 ml-6 mt-0.5">
              If unchecked, consultant cards will show &quot;OPD Timings: View on WhatsApp&quot; until a schedule is assigned.
            </p>

            {configureScheduleNow && (
              <div className="mt-3 p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3">
                <div>
                  <span className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5">Operating Days</span>
                  <div className="grid grid-cols-7 gap-1.5">
                    {ALL_DAYS.map(d => {
                      const active = selectedDays.has(d.key)
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => toggleDay(d.key)}
                          className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                            active ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                          }`}
                        >
                          {d.short}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Start Time</label>
                    <ClinicalTimeField value={startTime} onChange={setStartTime} ariaLabel="Initial start time" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">End Time</label>
                    <ClinicalTimeField value={endTime} onChange={setEndTime} ariaLabel="Initial end time" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Room / Loc Override</label>
                    <input
                      type="text"
                      value={slotLocation}
                      onChange={e => setSlotLocation(e.target.value)}
                      placeholder={normalizeLocationCode(locationBlock) || locationBlock}
                      className="w-full h-9 bg-[#12151E] border border-white/[0.08] rounded-xl px-2.5 text-xs font-mono text-white placeholder-zinc-500 outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">Slot Label</label>
                    <input
                      type="text"
                      value={slotLabel}
                      onChange={e => setSlotLabel(e.target.value)}
                      placeholder="Optional (e.g. OPD)"
                      className="w-full h-9 bg-[#12151E] border border-white/[0.08] rounded-xl px-2.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Submit */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:brightness-110 disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-950/50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Adding Consultant...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add to Hospital Roster</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface DeleteDoctorConfirmModalProps {
  doctor: AdminDoctor
  isDeleting: boolean
  onClose: () => void
  onConfirm: (mode: 'deactivate' | 'delete') => void
}

function DeleteDoctorConfirmModal({ doctor, isDeleting, onClose, onConfirm }: DeleteDoctorConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div 
        className="bg-[#11131a] border border-rose-900/60 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-800 bg-[#0d0f15] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-950/80 border border-rose-700/60 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Permanently Delete Consultant</h3>
              <p className="text-xs text-zinc-400">Purge consultant from Schedule Manager, Database &amp; Live Site</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5 text-sky-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-white text-sm truncate">{doctor.name}</div>
              <div className="text-xs text-zinc-400 truncate">{doctor.designation || 'Consultant'} · {doctor.specialty?.name || 'General'}</div>
              <div className="text-[11px] text-zinc-500 mt-1">
                Department: {doctor.department?.name || 'General Hospital'} · Status: {doctor.isActive ? 'Active' : 'Inactive'}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-200 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Warning: Irreversible Permanent Deletion</span>
              </div>
              <p className="text-rose-200/90 text-[11px] leading-relaxed">
                This action will completely remove <strong>{doctor.name}</strong> from the database, all assigned OPD schedules, the Schedule Manager table, and live directory listings. This cannot be undone.
              </p>
              <p className="text-zinc-400 text-[10.5px] leading-relaxed pt-0.5">
                Tip: If you only want to hide this consultant temporarily from the public, click Cancel and use the <strong>Directory Visibility: Draft / Hidden from Public</strong> toggle in their profile instead.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              disabled={isDeleting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onConfirm('delete')}
              className="flex-1 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-rose-700 to-red-800 hover:from-rose-600 hover:to-red-700 border border-rose-600 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-950/60"
            >
              {isDeleting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting Consultant...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 text-rose-200" />
                  <span>Permanently Delete Consultant</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="px-6 py-2.5 border-t border-zinc-800/80 bg-[#0d0f15] flex justify-between items-center text-[10.5px] text-zinc-500">
          <span>Action applies to Live DB &amp; Public Roster</span>
          <span>Raazi Administrative Operations</span>
        </div>
      </div>
    </div>
  )
}

interface ScheduleBackupSummary {
  id: string
  filename: string
  createdAt: string
  createdAtPkt: string
  reason: string
  doctorCount: number
  overrideCount: number
  sizeBytes: number
}

function ScheduleBackupsModal({
  doctors,
  departments,
  onClose,
  onRestored,
  onBatchImported,
}: {
  doctors: AdminDoctor[]
  departments: Array<{ id: number; name: string; slug: string }>
  onClose: () => void
  onRestored: (message: string) => Promise<void> | void
  onBatchImported: (updatedDoctors: AdminDoctor[], touchedIds: number[], message: string) => Promise<void>
}) {
  const [backups, setBackups] = useState<ScheduleBackupSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [pasteMode, setPasteMode] = useState(false)
  const [rawPasteText, setRawPasteText] = useState('')
  const [pendingPreview, setPendingPreview] = useState<{
    sourceName: string
    result: ScopedJsonMergeResult<AdminDoctor>
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadBackups = useCallback(async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      const res = await safeApiFetch(`/api/admin/schedule/backups?t=${Date.now()}`, {
        cache: 'no-store',
        headers: getStaffAuthHeaders(),
      })
      if (res.status === 401) {
        window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
        return
      }
      if (res.ok && res.data && Array.isArray(res.data.backups)) {
        setBackups(res.data.backups)
      } else {
        setErrorMsg((res.data && res.data.error) || res.error || 'Could not load server backup history.')
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load server backup snapshots.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBackups()
  }, [loadBackups])

  const handleDownloadSnapshot = async (backupId: string) => {
    try {
      const res = await fetch(`/api/admin/schedule/backups?downloadId=${encodeURIComponent(backupId)}&t=${Date.now()}`, {
        cache: 'no-store',
        headers: getStaffAuthHeaders(),
      })
      if (res.status === 401) {
        window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
        return
      }
      if (!res.ok) {
        setErrorMsg('Failed to download backup snapshot.')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = backupId
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setErrorMsg('Failed to download backup snapshot.')
    }
  }

  const handleRestoreServerBackup = async (backup: ScheduleBackupSummary) => {
    if (
      !window.confirm(
        `Restore snapshot from ${backup.createdAtPkt || backup.createdAt} (${backup.overrideCount} overrides, ${backup.doctorCount} doctors)?\n\nYour current live schedules will automatically be saved as an emergency pre-restore backup first.`
      )
    ) {
      return
    }
    try {
      setRestoringId(backup.id)
      setErrorMsg(null)
      const res = await safeApiFetch('/api/admin/schedule/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getStaffAuthHeaders(),
        },
        body: JSON.stringify({ backupId: backup.id }),
      })
      if (res.status === 401) {
        window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
        return
      }
      if (!res.ok || !res.data?.success) {
        setErrorMsg((res.data && res.data.error) || res.error || 'Restore failed.')
        return
      }
      await onRestored(
        `Restored server backup (${backup.createdAtPkt || backup.id}) across ${res.data.restoredOverridesCount || backup.overrideCount} overrides.`
      )
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error during restore.')
    } finally {
      setRestoringId(null)
    }
  }

  const analyzeAndStageJson = (rawText: string, sourceName: string) => {
    setErrorMsg(null)
    setInfoMsg(null)
    const parsed = JSON.parse(rawText)
    const result = parseAndMergeLlmOrBackupJson<AdminDoctor>(doctors, parsed)
    setPendingPreview({ sourceName, result })
  }

  const handleUploadBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setErrorMsg(null)
      const rawText = await file.text()
      analyzeAndStageJson(rawText, file.name)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not parse uploaded JSON file.')
    }
  }

  const handleAnalyzePastedJson = () => {
    try {
      if (!rawPasteText.trim()) {
        setErrorMsg('Paste valid backup or schedule JSON data first.')
        return
      }
      analyzeAndStageJson(rawPasteText, 'Pasted JSON')
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid JSON syntax in pasted input.')
    }
  }

  const handleCommitPendingImport = async () => {
    if (!pendingPreview) return
    try {
      setUploading(true)
      setErrorMsg(null)
      const { result, sourceName } = pendingPreview

      if (result.mode === 'full_backup' && result.rawFullBackupPayload) {
        const res = await safeApiFetch('/api/admin/schedule/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getStaffAuthHeaders(),
          },
          body: JSON.stringify({ backupData: result.rawFullBackupPayload }),
        })
        if (res.status === 401) {
          window.location.replace('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
          return
        }
        if (!res.ok || !res.data?.success) {
          setErrorMsg((res.data && res.data.error) || res.error || 'Failed to restore uploaded backup file.')
          return
        }
        await onRestored(`Successfully restored full schedule backup from "${sourceName}".`)
        return
      }

      if (result.touchedDoctorIds.length === 0) {
        setErrorMsg('No matching consultants found in the JSON payload. Verify consultant names/IDs and try again.')
        return
      }

      const summaryScopes = Array.from(
        new Set(result.changes.map(c => c.scopedDepartment).filter(Boolean))
      ).join(', ')
      await onBatchImported(
        result.updatedDoctors,
        result.touchedDoctorIds,
        `Imported ${result.touchedDoctorIds.length} consultant schedule update(s)${summaryScopes ? ` (Department Scope: ${summaryScopes})` : ''} from "${sourceName}".`
      )
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to commit JSON schedule import.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-[#11131a] border border-zinc-800 rounded-3xl max-w-3xl w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-800 bg-[#0d0f15] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-950/70 border border-amber-700/60 flex items-center justify-center">
              <FileJson className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Schedule Backups &amp; JSON Restore</h3>
              <p className="text-xs text-zinc-400">
                Upload a backup or schedule `.json` file, or restore a server auto-snapshot
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors cursor-pointer"
            aria-label="Close backups modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-700/70 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-700/70 text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white">Restore or Import Schedule File (.json)</div>
                <div className="text-[11px] text-zinc-400">
                  Supports full server backup bundles and department-scoped schedule JSON updates.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPasteMode(v => !v)}
                  className="px-3 py-2 rounded-xl text-[11px] font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{pasteMode ? 'Hide Paste Box' : 'Paste JSON'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleUploadBackupFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading || restoringId !== null}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload JSON</span>
                </button>
              </div>
            </div>

            {pasteMode && (
              <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                <textarea
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  rows={5}
                  placeholder="Paste backup or schedule JSON content here..."
                  className="w-full bg-[#0b0d13] border border-zinc-700 focus:border-sky-500 rounded-xl p-3 text-xs font-mono text-zinc-100 placeholder-zinc-500 outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAnalyzePastedJson}
                    className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 cursor-pointer"
                  >
                    Preview JSON
                  </button>
                </div>
              </div>
            )}

            {pendingPreview && (
              <div className="p-3.5 rounded-xl bg-sky-950/30 border border-sky-700/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-sky-200">
                    {pendingPreview.result.mode === 'full_backup'
                      ? `Full Server Backup Verified: "${pendingPreview.sourceName}"`
                      : `Scoped JSON Merge Preview (${pendingPreview.result.changes.length} consultant(s) matched)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingPreview(null)}
                    className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancel Preview
                  </button>
                </div>

                {pendingPreview.result.mode === 'scoped_merge' && (
                  <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1 text-[11px]">
                    {pendingPreview.result.changes.map((chg) => (
                      <div key={chg.doctorId} className="p-2 rounded-lg bg-[#0d1018] border border-zinc-800 flex flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-white">{chg.doctorName}</span>
                          {chg.scopedDepartment && (
                            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-bold">
                              Scope: {chg.scopedDepartment}
                            </span>
                          )}
                        </div>
                        <div className="text-zinc-400 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>Days updated: <strong className="text-zinc-200">{chg.addedOrUpdatedDays.join(', ') || 'None'}</strong></span>
                          {chg.preservedOtherDeptSlots > 0 && (
                            <span className="text-sky-300">Preserved {chg.preservedOtherDeptSlots} other-dept slot(s)</span>
                          )}
                          {chg.otDaysAssigned > 0 && (
                            <span className="text-rose-300 font-semibold">OT Day: {chg.otDaysAssigned}</span>
                          )}
                          {chg.offDaysAssigned > 0 && (
                            <span className="text-amber-300">Off Day: {chg.offDaysAssigned}</span>
                          )}
                          {chg.locationChanges.length > 0 && (
                            <span className="text-emerald-300 font-mono">Rooms: {chg.locationChanges.join(', ')}</span>
                          )}
                        </div>
                      </div>
                    ))}
                    {pendingPreview.result.unmatchedTargets.length > 0 && (
                      <div className="p-2 rounded-lg bg-amber-950/50 border border-amber-700/60 text-amber-200">
                        Unmatched: {pendingPreview.result.unmatchedTargets.join('; ')}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleCommitPendingImport}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {uploading
                        ? 'Saving to Live DB...'
                        : pendingPreview.result.mode === 'full_backup'
                          ? 'Confirm Full Backup Restore'
                          : `Apply & Save ${pendingPreview.result.touchedDoctorIds.length} Consultant(s)`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-300">Server Auto-Snapshots ({backups.length})</span>
              <button
                type="button"
                onClick={loadBackups}
                disabled={loading}
                className="text-sky-400 hover:text-sky-300 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-zinc-500">Loading server snapshots...</div>
            ) : backups.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-2xl">
                No automatic snapshots recorded yet — one will be created automatically on your next Save All Changes.
              </div>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {backups.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-white">{b.createdAtPkt || b.createdAt}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-zinc-800 text-amber-300 border border-zinc-700">
                          {b.reason}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {b.overrideCount} overrides · {b.doctorCount} roster records · {Math.max(1, Math.round(b.sizeBytes / 1024))} KB
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadSnapshot(b.id)}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        disabled={restoringId !== null}
                        onClick={() => handleRestoreServerBackup(b)}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className={`w-3 h-3 ${restoringId === b.id ? 'animate-spin' : ''}`} />
                        <span>{restoringId === b.id ? 'Restoring...' : 'Restore'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function MasterCatalogModal({
  departments,
  specialties,
  locations,
  onCreate,
  onDelete,
  onClose,
}: {
  departments: Array<{ id: number; name: string; slug: string; nameUrdu?: string; rosterBlock?: number; isCustom?: boolean }>
  specialties: Array<{ id: number; name: string; slug: string; nameUrdu?: string; isCustom?: boolean }>
  locations: Array<{ value: string; label: string; shortCode?: string; isCustom?: boolean }>
  onCreate: (
    type: 'department' | 'specialty' | 'location',
    payload: { name?: string; nameUrdu?: string; rosterBlock?: number | null; value?: string; label?: string }
  ) => Promise<{ ok: boolean; item?: any; error?: string }>
  onDelete: (
    type: 'department' | 'specialty' | 'location',
    entry: { id?: number | string; slug?: string; value?: string }
  ) => Promise<{ ok: boolean; error?: string }>
  onClose: () => void
}) {
  const [tab, setTab] = useState<'department' | 'specialty' | 'location'>('department')
  const [name, setName] = useState('')
  const [nameUrdu, setNameUrdu] = useState('')
  const [rosterBlock, setRosterBlock] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [okMsg, setOkMsg] = useState<string | null>(null)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setErr(null)
    setOkMsg(null)
    const res = await onCreate(
      tab,
      tab === 'location'
        ? { value: name.trim(), label: nameUrdu.trim() || name.trim() }
        : {
            name: name.trim(),
            nameUrdu: nameUrdu.trim() || undefined,
            rosterBlock: tab === 'department' && rosterBlock ? Number(rosterBlock) : undefined,
          }
    )
    setBusy(false)
    if (!res.ok) {
      setErr(res.error || 'Could not add catalog item')
      return
    }
    setOkMsg(`Added "${name.trim()}" cleanly to hospital master catalog.`)
    setName('')
    setNameUrdu('')
    setRosterBlock('')
  }

  return (
    <div className="fixed inset-0 z-[230] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#11131a] border border-zinc-700/80 rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-800 bg-[#0d0f15] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-950/80 border border-sky-600/40 flex items-center justify-center">
              <Layers className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Hospital Master Catalog</h3>
              <p className="text-xs text-zinc-400">Create new Departments, Clinical Specialties &amp; Clinic Locations on the fly</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 flex items-center gap-2 border-b border-zinc-800 pb-3 shrink-0">
          {([
            { id: 'department', label: `Departments (${departments.length})` },
            { id: 'specialty', label: `Specialties (${specialties.length})` },
            { id: 'location', label: `Custom Rooms/Blocks (${locations.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setErr(null); setOkMsg(null) }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#0B4F9E] text-white shadow-sm'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {err && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">{err}</div>
          )}
          {okMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs">{okMsg}</div>
          )}

          <form onSubmit={handleAdd} className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
            <div className="text-xs font-bold text-zinc-200">
              {tab === 'department' ? '+ Add New Hospital Department' : tab === 'specialty' ? '+ Add New Clinical Specialty' : '+ Add New Building / Clinic Room'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={
                  tab === 'department'
                    ? 'e.g. Hepatobiliary Surgery'
                    : tab === 'specialty'
                      ? 'e.g. Hepatobiliary Surgeon'
                      : 'Code (e.g. R-14 or Block-12)'
                }
                className="bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
              <input
                type="text"
                value={nameUrdu}
                onChange={e => setNameUrdu(e.target.value)}
                placeholder={tab === 'location' ? 'Display Label (e.g. Block-12 R-12)' : 'Urdu Name (optional)'}
                className="bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
              {tab === 'department' ? (
                <select
                  value={rosterBlock}
                  onChange={e => setRosterBlock(e.target.value)}
                  className="bg-[#161821] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                >
                  <option value="">Roster PDF Block: Auto</option>
                  {[1, 2, 3, 4, 5, 6, 7].map(b => (
                    <option key={b} value={String(b)}>Daily Roster Block {b}</option>
                  ))}
                </select>
              ) : (
                <button
                  type="submit"
                  disabled={busy || !name.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Adding...' : 'Add to Catalog'}
                </button>
              )}
            </div>
            {tab === 'department' && (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy || !name.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Saving...' : 'Add Department'}
                </button>
              </div>
            )}
          </form>

          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {tab === 'department' && departments.map(d => (
              <div key={`${d.id}-${d.slug}`} className="px-3 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-white truncate">{d.name}</span>
                  {d.isCustom && <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-bold">Custom</span>}
                  {d.rosterBlock && <span className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 text-[10px]">PDF Block {d.rosterBlock}</span>}
                </div>
                {d.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDelete('department', { id: d.id, slug: d.slug })}
                    className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                    title="Remove custom department"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            {tab === 'specialty' && specialties.map(s => (
              <div key={`${s.id}::${s.name}`} className="px-3 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-white truncate">{s.name}</span>
                  {s.isCustom && <span className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-700/60 text-[10px] font-bold">Custom</span>}
                </div>
                {s.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDelete('specialty', { id: s.id, slug: s.slug })}
                    className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                    title="Remove custom specialty"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            {tab === 'location' && (
              locations.length === 0 ? (
                <div className="text-center py-6 text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                  12 default hospital campus blocks are already built in. Use the form above to add custom clinics or room codes.
                </div>
              ) : (
                locations.map(l => (
                  <div key={l.value} className="px-3 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-300">{l.value}</span>
                      <span className="text-zinc-400">{l.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDelete('location', { value: l.value })}
                      className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                      title="Remove custom location"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DoctorScheduleManager
