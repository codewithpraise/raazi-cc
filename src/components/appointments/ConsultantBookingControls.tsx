'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Search,
  Filter,
  Eye,
  EyeOff,
  Clock,
  Calendar,
  Check,
  RefreshCw,
  Stethoscope,
  Building2,
  Sparkles,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Sliders,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getStaffAuthBearerHeaders } from '@/lib/api-client'
import { DoctorAvatar } from './DoctorAvatar'

interface ClinicSessionSummary {
  id: number
  dayOfWeek: number
  startTime: string
  startTime12h: string
  endTime: string
  endTime12h: string
  roomNumber: string
  slotDurationMinutes: number
  capacityPerSlot: number
  bookingMode: string
  availableSlotsCount: number
}

interface ConsultantData {
  id: number
  name: string
  slug: string
  designation: string
  pmdc: string
  roomNumber: string
  imageUrl?: string | null
  departmentId: number
  departmentName: string
  isHiddenForBooking: boolean
  sessions: ClinicSessionSummary[]
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DURATION_PRESETS = [10, 15, 20, 30, 45, 60]

export function ConsultantBookingControls() {
  const [consultants, setConsultants] = useState<ConsultantData[]>([])
  const [departments, setDepartments] = useState<{ id: number; name: string; slug?: string; isHiddenForBooking?: boolean; feeDisplay?: string | null }[]>([])
  const [showDeptStrip, setShowDeptStrip] = useState(true)
  const [updatingDeptId, setUpdatingDeptId] = useState<number | null>(null)
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState('all')
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all')
  const [showAllConsultants, setShowAllConsultants] = useState(false)
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [updatingDoctorId, setUpdatingDoctorId] = useState<number | null>(null)
  const [updatingSessionId, setUpdatingSessionId] = useState<number | null>(null)
  const [batchUpdating, setBatchUpdating] = useState(false)

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ type, text })
    setTimeout(() => setToastMsg(null), 3500)
  }, [])

  const fetchConsultants = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/appointments/staff/consultants', {
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })
      const data = await res.json()
      if (data.success) {
        setConsultants(data.doctors || [])
        setDepartments(data.departments || [])
      } else {
        showToast(data.error || 'Failed to load consultants', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch consultants', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    fetchConsultants()
  }, [fetchConsultants])

  // Handle Toggle Separate Department Visibility
  async function handleToggleDeptVisibility(dept: { id: number; name: string; slug?: string; isHiddenForBooking?: boolean }) {
    setUpdatingDeptId(dept.id)
    const nextHidden = !dept.isHiddenForBooking
    try {
      const res = await fetch('/api/appointments/staff/departments/toggle-visibility', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ departmentId: dept.id, departmentSlug: dept.slug || '', departmentName: dept.name || '', hidden: nextHidden }),
      })
      const data = await res.json()
      if (data.success) {
        setDepartments((prev) => prev.map((d) => (d.id === dept.id ? { ...d, isHiddenForBooking: nextHidden } : d)))
        showToast(nextHidden ? `${dept.name} hidden from online booking.` : `${dept.name} visible in online booking.`)
      } else {
        showToast(data.error || 'Permission denied or update failed.', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Network error updating department visibility', 'error')
    } finally {
      setUpdatingDeptId(null)
    }
  }

  // Handle Verified Fee Save (blank clears to Payable at Counter)
  async function handleSaveDeptFee(deptId: number) {
    const val = (feeDrafts[`dept_${deptId}`] ?? '').trim()
    try {
      const res = await fetch('/api/appointments/staff/fees', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ scope: 'dept', id: deptId, feeDisplay: val }),
      })
      const data = await res.json()
      if (data.success) {
        setDepartments((prev) => prev.map((d) => (d.id === deptId ? { ...d, feeDisplay: data.feeDisplay } : d)))
        showToast(data.feeDisplay ? `Fee saved: ${data.feeDisplay}` : 'Fee reset to Payable at Counter.')
      } else {
        showToast(data.error || 'Permission denied or failed saving fee.', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving fee', 'error')
    }
  }

  // Handle Toggle Consultant Visibility
  async function handleToggleVisibility(doctorId: number, currentHidden: boolean) {
    setUpdatingDoctorId(doctorId)
    const newHidden = !currentHidden
    try {
      const res = await fetch('/api/appointments/staff/consultants/toggle-visibility', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ doctorId, hidden: newHidden }),
      })
      const data = await res.json()
      if (data.success) {
        setConsultants((prev) =>
          prev.map((doc) => (doc.id === doctorId ? { ...doc, isHiddenForBooking: newHidden } : doc))
        )
        showToast(
          newHidden
            ? 'Consultant hidden from public booking (Walk-in only).'
            : 'Consultant is now visible for public online booking.'
        )
      } else {
        showToast(data.error || 'Failed to update visibility', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Network error updating visibility', 'error')
    } finally {
      setUpdatingDoctorId(null)
    }
  }

  // Handle Update Per-Day Slot Duration
  async function handleUpdateSlotDuration(sessionId: number, newDuration: number) {
    setUpdatingSessionId(sessionId)
    try {
      const res = await fetch('/api/appointments/staff/consultants/update-slot-duration', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ sessionId, slotDurationMinutes: newDuration }),
      })
      const data = await res.json()
      if (data.success) {
        setConsultants((prev) =>
          prev.map((doc) => ({
            ...doc,
            sessions: doc.sessions.map((sess) =>
              sess.id === sessionId
                ? { ...sess, slotDurationMinutes: newDuration, availableSlotsCount: data.slotsGenerated }
                : sess
            ),
          }))
        )
        showToast(`Slot duration set to ${newDuration} mins (${data.slotsGenerated} active slots generated).`)
      } else {
        showToast(data.error || 'Failed to update slot duration', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Network error updating slot duration', 'error')
    } finally {
      setUpdatingSessionId(null)
    }
  }

  // Handle Bulk Visibility Toggle (Per-Department or Hospital-Wide)
  async function handleBatchVisibility(departmentId: number | 'all', hidden: boolean) {
    const deptName =
      departmentId === 'all'
        ? 'all departments hospital-wide'
        : departments.find((d) => d.id === departmentId)?.name || 'this department'

    const actionWord = hidden ? 'HIDE' : 'SHOW / ENABLE'
    const confirmMsg = `Are you sure you want to ${actionWord} all consultants in ${deptName} for public online booking?`

    if (typeof window !== 'undefined' && !window.confirm(confirmMsg)) {
      return
    }

    setBatchUpdating(true)
    try {
      const res = await fetch('/api/appointments/staff/consultants/batch-visibility', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ departmentId, hidden }),
      })
      const data = await res.json()
      if (data.success) {
        setConsultants((prev) =>
          prev.map((doc) => {
            if (departmentId === 'all' || doc.departmentId === departmentId) {
              return { ...doc, isHiddenForBooking: hidden }
            }
            return doc
          })
        )
        showToast(data.message || `Updated booking visibility for ${data.affectedSessions} sessions.`)
      } else {
        showToast(data.error || 'Failed to update batch visibility', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Network error updating batch visibility', 'error')
    } finally {
      setBatchUpdating(false)
    }
  }

  // Filtered consultants
  const filtered = useMemo(() => {
    return consultants.filter((c) => {
      if (selectedDept !== 'all' && String(c.departmentId) !== selectedDept) return false
      if (visibilityFilter === 'visible' && c.isHiddenForBooking) return false
      if (visibilityFilter === 'hidden' && !c.isHiddenForBooking) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesName = c.name.toLowerCase().includes(q)
        const matchesPmdc = (c.pmdc || '').toLowerCase().includes(q)
        const matchesDept = (c.departmentName || '').toLowerCase().includes(q)
        const matchesDesig = (c.designation || '').toLowerCase().includes(q)
        if (!matchesName && !matchesPmdc && !matchesDept && !matchesDesig) return false
      }
      return true
    })
  }, [consultants, selectedDept, visibilityFilter, searchQuery])

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-bottom-3 duration-200',
            toastMsg.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-rose-600 text-white border-rose-500'
          )}
        >
          {toastMsg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header & Subtitle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 border-l-4 border-l-[#0B4F9E]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4F9E] dark:text-sky-400 mb-1">
            <Sliders className="h-4 w-4" />
            <span>Consultant Clinical Booking & Slot Management</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-zinc-100">
            Consultant Visibility & Per-Day Slot Durations
          </h2>
          <p className="text-xs text-neutral-600 dark:text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            Control which specialists are available for public online appointment booking, and customize the consultation slot duration for each day of the week separately (e.g. 15 min follow-ups vs. 30 min initial consultations).
          </p>
        </div>

        <button
          type="button"
          onClick={fetchConsultants}
          disabled={loading}
          className="self-start md:self-auto px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-50 dark:hover:bg-zinc-700 text-xs font-bold text-neutral-700 dark:text-zinc-200 flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin text-[#0B4F9E]')} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Separate Department Visibility & Fee Controls */}
      {departments.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setShowDeptStrip((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-neutral-800 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/60 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400" />
              <span>Department Visibility & Fees (Independent from Doctors)</span>
            </span>
            <span className="text-[11px] font-medium text-neutral-500">
              {showDeptStrip ? 'Hide' : 'Show'} ({departments.filter((d) => d.isHiddenForBooking).length} hidden)
            </span>
          </button>

          {showDeptStrip && (
            <div className="px-4 pb-4 pt-2 border-t border-neutral-100 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {departments.map((d) => (
                <div
                  key={d.id}
                  className={cn(
                    'p-3 rounded-xl border flex flex-col gap-2 text-xs',
                    d.isHiddenForBooking
                      ? 'bg-rose-50/40 dark:bg-rose-950/15 border-rose-200 dark:border-rose-900/50'
                      : 'bg-neutral-50/50 dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-neutral-900 dark:text-zinc-100 truncate">{d.name}</span>
                    <button
                      type="button"
                      disabled={updatingDeptId === d.id}
                      onClick={() => handleToggleDeptVisibility(d)}
                      className={cn(
                        'px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 cursor-pointer',
                        d.isHiddenForBooking
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-emerald-600 text-white border-emerald-600'
                      )}
                    >
                      {d.isHiddenForBooking ? 'Hidden' : 'Visible'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={feeDrafts[`dept_${d.id}`] ?? d.feeDisplay ?? ''}
                      onChange={(e) => setFeeDrafts((prev) => ({ ...prev, [`dept_${d.id}`]: e.target.value }))}
                      placeholder="Fee (blank = Counter)"
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveDeptFee(d.id)}
                      className="px-2 py-1 rounded-lg bg-[#0B4F9E] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Set
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 shadow-xs">
        {/* Search Input */}
        <div className="sm:col-span-5 relative">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search consultant name, PM&DC, or specialty..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-neutral-100/70 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-[#0B4F9E] text-neutral-900 dark:text-zinc-100 placeholder:text-neutral-400"
          />
        </div>

        {/* Department Filter */}
        <div className="sm:col-span-4">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-neutral-100/70 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-[#0B4F9E] text-neutral-900 dark:text-zinc-100"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Visibility Filter */}
        <div className="sm:col-span-3">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-neutral-100/70 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-[#0B4F9E] text-neutral-900 dark:text-zinc-100"
          >
            <option value="all">All Booking Status</option>
            <option value="visible">🟢 Online Booking Enabled</option>
            <option value="hidden">🔴 Hidden (Walk-in Only)</option>
          </select>
        </div>
      </div>

      {/* Smart Bulk Visibility Controls Ribbon */}
      <div className="p-4 rounded-2xl bg-neutral-100/80 dark:bg-zinc-900/90 border border-neutral-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Sliders className="h-4 w-4 text-[#0B4F9E] dark:text-sky-400 shrink-0" />
          <span className="font-bold text-neutral-800 dark:text-zinc-200">
            Bulk Visibility Controls:
          </span>
          {selectedDept !== 'all' ? (
            <span className="px-2.5 py-0.5 rounded-lg bg-[#0B4F9E]/10 text-[#0B4F9E] dark:text-sky-300 font-bold border border-[#0B4F9E]/20">
              Department: {departments.find((d) => String(d.id) === selectedDept)?.name || 'Selected'}
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-lg bg-neutral-200 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400 font-semibold">
              Scope: All {consultants.length > 0 ? consultants.length : 152} Consultants Hospital-Wide
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedDept !== 'all' ? (
            <>
              <button
                type="button"
                disabled={batchUpdating}
                onClick={() => handleBatchVisibility(parseInt(selectedDept, 10), true)}
                className="px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Hide all doctors in this department from online booking"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Hide All in Department</span>
              </button>

              <button
                type="button"
                disabled={batchUpdating}
                onClick={() => handleBatchVisibility(parseInt(selectedDept, 10), false)}
                className="px-3.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Enable all doctors in this department for online booking"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Show All in Department</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={batchUpdating}
                onClick={() => handleBatchVisibility('all', true)}
                className="px-3.5 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Disable online public booking for all doctors hospital-wide"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Hide All Hospital-Wide</span>
              </button>

              <button
                type="button"
                disabled={batchUpdating}
                onClick={() => handleBatchVisibility('all', false)}
                className="px-3.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Enable online public booking for all doctors hospital-wide"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Enable All Hospital-Wide</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between text-xs text-neutral-500 px-1">
        <span>
          Showing <strong>{filtered.length}</strong> of {consultants.length} specialists
        </span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Online Bookable</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Hidden / Walk-in Only</span>
          </span>
        </div>
      </div>

      {/* Consultants Grid */}
      {loading ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-3 text-neutral-400">
          <RefreshCw className="h-8 w-8 animate-spin text-[#0B4F9E]" />
          <span className="text-sm font-medium">Loading clinical schedules & slot parameters...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-neutral-50 dark:bg-zinc-900/50 border border-dashed border-neutral-300 dark:border-zinc-800">
          <Stethoscope className="h-10 w-10 text-neutral-400 mx-auto mb-2" />
          <h3 className="text-base font-bold text-neutral-800 dark:text-zinc-200">No matching consultants found</h3>
          <p className="text-xs text-neutral-500 mt-1">Try clearing your search query or department filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {(showAllConsultants || searchQuery.trim() ? filtered : filtered.slice(0, 15)).map((doc) => {
            const isToggling = updatingDoctorId === doc.id
            const isHidden = doc.isHiddenForBooking

            return (
              <div
                key={doc.id}
                className={cn(
                  'rounded-3xl border transition-all shadow-xs overflow-hidden',
                  isHidden
                    ? 'bg-rose-50/20 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40'
                    : 'bg-white dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800 hover:border-neutral-300'
                )}
              >
                {/* Doctor Header Bar */}
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-100 dark:border-zinc-800/80">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <DoctorAvatar src={doc.imageUrl} name={doc.name} size="md" className="rounded-2xl" />

                    {/* Metadata */}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-neutral-900 dark:text-zinc-100 text-base">
                          {doc.name}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0B4F9E]/10 text-[#0B4F9E] dark:text-sky-300">
                          {doc.departmentName}
                        </span>
                        {doc.pmdc && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400">
                            {doc.pmdc}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
                        {doc.designation} · {doc.roomNumber}
                      </p>
                    </div>
                  </div>

                  {/* Booking Visibility Switch */}
                  <div className="flex items-center gap-3 shrink-0 self-end lg:self-auto">
                    <div className="text-end">
                      <div className="text-xs font-bold">
                        {isHidden ? (
                          <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hidden (Walk-in Only)</span>
                          </span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            <span>Online Booking Active</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-neutral-500 block">
                        {isHidden ? 'Not listed in patient wizard' : 'Open in patient booking wizard'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(doc.id, isHidden)}
                      disabled={isToggling}
                      className={cn(
                        'relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]',
                        isHidden ? 'bg-neutral-300 dark:bg-zinc-700' : 'bg-emerald-600'
                      )}
                      title={isHidden ? 'Click to show consultant for online booking' : 'Click to hide consultant from online booking'}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out flex items-center justify-center',
                          isHidden ? 'translate-x-0 text-neutral-400' : 'translate-x-6 text-emerald-600'
                        )}
                      >
                        {isToggling ? (
                          <RefreshCw className="h-3 w-3 animate-spin text-neutral-500" />
                        ) : isHidden ? (
                          <EyeOff className="h-3 w-3" />
                        ) : (
                          <Eye className="h-3 w-3" />
                        )}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Per-Day Schedule & Slot Duration Configuration */}
                <div className="p-5 bg-neutral-50/50 dark:bg-zinc-950/40">
                  <div className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#0B4F9E]" />
                    <span>Configured Clinic Days & Independent Slot Durations</span>
                  </div>

                  {doc.sessions.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>No active clinic shifts configured in CMS schedule for this consultant.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {doc.sessions.map((sess) => {
                        const isUpdating = updatingSessionId === sess.id
                        const dayName = DAY_NAMES[sess.dayOfWeek] || `Day ${sess.dayOfWeek}`

                        return (
                          <div
                            key={sess.id}
                            className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 shadow-2xs space-y-3"
                          >
                            {/* Day Header */}
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-neutral-100 dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100">
                                {dayName}
                              </span>
                              <span className="text-[11px] font-bold text-[#0B4F9E] dark:text-sky-400">
                                {sess.startTime12h} – {sess.endTime12h}
                              </span>
                            </div>

                            {/* Slot Count & Room Info */}
                            <div className="flex items-center justify-between text-xs text-neutral-500">
                              <span>{sess.roomNumber || 'OPD Room'}</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {sess.availableSlotsCount} future slots
                              </span>
                            </div>

                            {/* Slot Duration Selector */}
                            <div className="pt-2 border-t border-neutral-100 dark:border-zinc-800">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                Time Slot Duration (This Day)
                              </label>

                              <div className="grid grid-cols-6 gap-1">
                                {DURATION_PRESETS.map((dur) => {
                                  const isActive = sess.slotDurationMinutes === dur

                                  return (
                                    <button
                                      key={dur}
                                      type="button"
                                      disabled={isUpdating}
                                      onClick={() => handleUpdateSlotDuration(sess.id, dur)}
                                      className={cn(
                                        'py-1.5 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer',
                                        isActive
                                          ? 'bg-[#0B4F9E] text-white shadow-xs ring-2 ring-[#0B4F9E]/20'
                                          : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-400 hover:bg-neutral-200 dark:hover:bg-zinc-700'
                                      )}
                                      title={`Set ${dur} minutes per consultation slot for ${dayName}`}
                                    >
                                      {isUpdating && isActive ? (
                                        <RefreshCw className="h-3 w-3 animate-spin mx-auto" />
                                      ) : (
                                        `${dur}m`
                                      )}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {!searchQuery.trim() && filtered.length > 15 && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <span className="text-xs text-neutral-500 tabular-nums">
                Showing {showAllConsultants ? filtered.length : 15} of {filtered.length} consultants
              </span>
              <button
                type="button"
                aria-expanded={showAllConsultants}
                onClick={() => setShowAllConsultants((v) => !v)}
                className="px-5 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-[#0B4F9E] dark:text-sky-400 hover:border-[#0B4F9E] hover:bg-[#0B4F9E]/5 transition-colors cursor-pointer"
              >
                {showAllConsultants ? 'Show fewer consultants' : `View all ${filtered.length} consultants`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

