'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  UserCheck,
  XCircle,
  TrendingUp,
  RefreshCw,
  ArrowRight,
  Activity,
  Users,
  Building,
  Filter,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getStaffAuthBearerHeaders } from '@/lib/api-client'

interface AnalyticsSummary {
  totalAppointments: number
  pendingCount: number
  confirmedCount: number
  checkedInCount: number
  completedCount: number
  cancelledCount: number
  noShowCount: number
  confirmationRate: number
  attendanceRate: number
}

interface DepartmentStat {
  department: string
  count: number
  percentage: number
}

interface SourceStat {
  source: string
  count: number
}

interface HourlyStat {
  hour: string
  count: number
}

interface DeviceStats {
  mobile: number
  desktop: number
  tablet: number
}

interface FeedItem {
  id: string
  action: string
  actorType: string
  sender: string
  reference: string | null
  type: string | null
  message: string | null
  createdAt: string
}

interface AnalyticsData {
  range: string
  summary: AnalyticsSummary
  departmentBreakdown: DepartmentStat[]
  sourceBreakdown: SourceStat[]
  hourlyDistribution: HourlyStat[]
  deviceStats: DeviceStats
  recentFeed: FeedItem[]
  generatedAt: string
}

interface AppointmentAnalyticsViewProps {
  isUrdu?: boolean
}

export function AppointmentAnalyticsView({ isUrdu = false }: AppointmentAnalyticsViewProps) {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('30d')
  const [department, setDepartment] = useState<string>('all')
  const [loading, setLoading] = useState<boolean>(true)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      let url = `/api/appointments/staff/analytics?range=${range}`
      if (department !== 'all') {
        url += `&department=${encodeURIComponent(department)}`
      }

      const res = await fetch(url, {
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })

      if (!res.ok) {
        throw new Error('Failed to retrieve clinical analytics')
      }

      const result = await res.json()
      if (result.success) {
        setData(result)
      } else {
        throw new Error(result.error || 'Failed to aggregate analytics')
      }
    } catch (err: any) {
      setError(err?.message || 'Error loading clinical analytics.')
    } finally {
      setLoading(false)
    }
  }, [range, department])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const summary = data?.summary || {
    totalAppointments: 0,
    pendingCount: 0,
    confirmedCount: 0,
    checkedInCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    noShowCount: 0,
    confirmationRate: 100,
    attendanceRate: 0,
  }

  // Format booking source label
  function formatSourceName(src: string) {
    if (src === 'patient_portal' || src === 'online_guest') return 'Online Patient Web Pass'
    if (src === 'walk_in_reception') return 'Hospital Reception Walk-in Desk'
    if (src === 'telephone_booking') return 'Hospital Call Center / Phone Desk'
    return src.replace(/_/g, ' ')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Analytics Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0B4F9E] dark:text-sky-400 mb-1">
            <BarChart3 className="h-4 w-4" />
            <span>Al-Khidmat Raazi Hospital · OPD Intelligence</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-zinc-100 tracking-tight">
            Clinical Operations & Appointment Analytics
          </h2>
          <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
            Real-time consultation volume, department capacity saturation, patient attendance, and operational metrics.
          </p>
        </div>

        {/* Range Selector & Refresh */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: 'Past 7 Days' },
                { id: '30d', label: 'Past 30 Days' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  range === item.id
                    ? 'bg-white dark:bg-zinc-900 text-[#0B4F9E] dark:text-sky-400 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchAnalytics}
            className="p-2 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-neutral-100 dark:hover:bg-zinc-700 text-neutral-600 dark:text-zinc-300 transition-colors cursor-pointer"
            title="Refresh Analytics"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin text-[#0B4F9E]')} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Level Clinical KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Consultations */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-semibold">Total Consultations</span>
            <Calendar className="h-4 w-4 text-[#0B4F9E]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-zinc-100">
            {summary.totalAppointments}
          </div>
        </div>

        {/* Confirmed Rate */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-semibold">Confirmed / Approved</span>
            <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-sky-400">
            {summary.confirmedCount + summary.checkedInCount + summary.completedCount}
          </div>
        </div>

        {/* Attendance (Checked-In Arrivals) */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-semibold">Patient Check-Ins</span>
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {summary.checkedInCount + summary.completedCount}
          </div>
        </div>

        {/* Pending Triage Requests */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-semibold">Pending Triage</span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400">
            {summary.pendingCount}
          </div>
        </div>

        {/* Declines & No-Shows */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-xs font-semibold">Declines / No-Shows</span>
            <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-neutral-700 dark:text-zinc-300">
            {summary.cancelledCount + summary.noShowCount}
          </div>
        </div>
      </div>

      {/* Main Grid: Department Utilization & Acquisition Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Department Utilization (8 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4 text-[#0B4F9E]" />
                <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-zinc-100">
                  Department Utilization Matrix
                </h3>
              </div>
              <span className="text-xs text-neutral-400">
                {data?.departmentBreakdown.length || 0} Specialties Active
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-neutral-400">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#0B4F9E]" />
                <span className="text-xs">Computing department utilization...</span>
              </div>
            ) : data?.departmentBreakdown && data.departmentBreakdown.length > 0 ? (
              <div className="space-y-3.5">
                {data.departmentBreakdown.map((dept, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-neutral-800 dark:text-zinc-200 flex items-center gap-2">
                        <span className="w-5 text-neutral-400 font-mono text-[10px]">{idx + 1}.</span>
                        <span>{dept.department}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-neutral-500 text-[11px]">{dept.count} visits</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-neutral-100 dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-400 font-extrabold">
                          {dept.percentage}%
                        </span>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="h-2 w-full bg-neutral-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-linear-to-r from-[#0B4F9E] to-sky-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(4, dept.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-neutral-400">
                No department bookings found in the selected range.
              </div>
            )}
          </div>

          {/* Hourly Consultation Traffic Curve */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-600" />
                <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-zinc-100">
                  Hourly OPD Clinic Traffic & Patient Arrivals
                </h3>
              </div>
              <span className="text-xs text-neutral-400">Peak Hours (08:00 - 22:00)</span>
            </div>

            {data?.hourlyDistribution && data.hourlyDistribution.length > 0 ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2 pt-2">
                {data.hourlyDistribution.map((slot, idx) => {
                  const maxCount = Math.max(...data.hourlyDistribution.map((h) => h.count), 1)
                  const heightPct = Math.round((slot.count / maxCount) * 100)
                  return (
                    <div key={idx} className="flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-neutral-600 dark:text-zinc-300">
                        {slot.count}
                      </span>
                      <div className="h-24 w-full bg-neutral-100 dark:bg-zinc-800 rounded-xl flex items-end p-1">
                        <div
                          className="w-full bg-[#0B4F9E] dark:bg-sky-500 rounded-lg transition-all duration-500 min-h-[4px]"
                          style={{ height: `${Math.max(6, heightPct)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400">{slot.hour}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-neutral-400">
                No hourly distribution data available for selected range.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Channels, Ethical Telemetry & Live Interaction Stream (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Booking Channels */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200 dark:border-zinc-800 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <h3 className="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-zinc-100">
                Patient Acquisition Channels
              </h3>
            </div>

            <div className="space-y-3">
              {data?.sourceBreakdown && data.sourceBreakdown.length > 0 ? (
                data.sourceBreakdown.map((src, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-neutral-50 dark:bg-zinc-900/60 border border-neutral-200/80 dark:border-zinc-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-neutral-800 dark:text-zinc-200 block">
                        {formatSourceName(src.source)}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-mono">
                        Source Key: {src.source}
                      </span>
                    </div>
                    <span className="font-mono text-base font-extrabold text-[#0B4F9E] dark:text-sky-400">
                      {src.count}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-neutral-400">No source data recorded</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
