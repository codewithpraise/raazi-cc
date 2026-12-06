'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import {
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  Phone,
  MessageCircle,
  Stethoscope,
  Filter,
  X,
  ExternalLink,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Doctor } from '@/lib/data/doctors'
import { formatDoctorSchedule } from '@/lib/utils/schedule-formatter'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { WHATSAPP_TIMINGS_CHANNEL_URL } from '@/lib/business-logic/hospital-config'

interface DoctorTimingsRosterProps {
  doctors: Doctor[]
  locale: string
}

const DAYS = [
  { key: 'all', en: 'All Days', ur: 'تمام دن' },
  { key: 'monday', en: 'Mon', ur: 'پیر' },
  { key: 'tuesday', en: 'Tue', ur: 'منگل' },
  { key: 'wednesday', en: 'Wed', ur: 'بدھ' },
  { key: 'thursday', en: 'Thu', ur: 'جمعرات' },
  { key: 'friday', en: 'Fri', ur: 'جمعہ' },
  { key: 'saturday', en: 'Sat', ur: 'ہفتہ' },
  { key: 'sunday', en: 'Sun', ur: 'اتوار' },
]

export function DoctorTimingsRoster({ doctors, locale }: DoctorTimingsRosterProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const [search, setSearch] = useState('')
  const [selectedDay, setSelectedDay] = useState('all')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [liveDoctors, setLiveDoctors] = useState<Doctor[] | null>(null)

  const rosterDoctors = useMemo(() => {
    return liveDoctors && liveDoctors.length > 0 ? liveDoctors : doctors
  }, [liveDoctors, doctors])

  // Real-time synchronization: fetches latest OPD timings and OT schedules from CMS
  useEffect(() => {
    let cancelled = false
    const fetchLive = async () => {
      try {
        const res = await fetch(`/api/public/doctors?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data?.success && Array.isArray(data.doctors) && data.doctors.length > 0) {
          const apiBySlug = new Map<string, any>()
          const apiById = new Map<string, any>()
          for (const d of data.doctors) {
            if (d.slug) {
              const sLower = d.slug.toLowerCase().trim()
              apiBySlug.set(sLower, d)
              apiBySlug.set(sLower.replace(/^dr-/, ''), d)
              apiBySlug.set(`dr-${sLower.replace(/^dr-/, '')}`, d)
            }
            if (d.id) apiById.set(String(d.id).trim(), d)
            if (d.numericId) apiById.set(String(d.numericId).trim(), d)
          }

          const deactivatedSet = new Set<string>()
          if (Array.isArray(data.deactivatedSlugs)) {
            data.deactivatedSlugs.forEach((s: string) => {
              const clean = String(s).toLowerCase().trim()
              deactivatedSet.add(clean)
              deactivatedSet.add(clean.replace(/^dr-/, ''))
              deactivatedSet.add(`dr-${clean.replace(/^dr-/, '')}`)
            })
          }

          const deactivatedIdSet = new Set<string>()
          if (Array.isArray(data.deactivatedIds)) {
            data.deactivatedIds.forEach((id: any) => {
              const clean = String(id).trim()
              deactivatedIdSet.add(clean)
              deactivatedIdSet.add(clean.replace(/^doc-/, ''))
              deactivatedIdSet.add(clean.replace(/^doc-dr-/, ''))
            })
          }

          const baseList = doctors && doctors.length > 0 ? doctors : []
          const merged = baseList
            .filter((doc: Doctor) => {
              const slugLower = (doc.slug || '').toLowerCase().trim()
              const cleanSlug = slugLower.replace(/^dr-/, '')
              const idStr = String(doc.id || '').trim()
              const numIdStr = (doc as any).numericId ? String((doc as any).numericId).trim() : ''

              // Exclude if explicitly marked deactivated by slug or ID
              if (deactivatedSet.has(slugLower) || deactivatedSet.has(cleanSlug) || deactivatedSet.has(`dr-${cleanSlug}`)) return false
              if (deactivatedIdSet.has(idStr) || (numIdStr && deactivatedIdSet.has(numIdStr))) return false

              const apiDoc = (slugLower ? apiBySlug.get(slugLower) : null) ||
                             (cleanSlug ? apiBySlug.get(cleanSlug) : null) ||
                             (cleanSlug ? apiBySlug.get(`dr-${cleanSlug}`) : null) ||
                             (idStr ? apiById.get(idStr) : null) ||
                             (numIdStr ? apiById.get(numIdStr) : null)

              // Exclude if apiDoc explicitly says isActive === false
              if (apiDoc && apiDoc.isActive === false) return false

              // If API returned a comprehensive doctor roster (> 20 doctors) and this doctor is omitted, exclude
              if (data.doctors.length > 20 && !apiDoc) return false

              return true
            })
            .map((doc: Doctor) => {
              const slugLower = (doc.slug || '').toLowerCase().trim()
              const cleanSlug = slugLower.replace(/^dr-/, '')
              const idStr = String(doc.id || '').trim()
              const numIdStr = (doc as any).numericId ? String((doc as any).numericId).trim() : ''
              const apiDoc = (slugLower ? apiBySlug.get(slugLower) : null) ||
                             (cleanSlug ? apiBySlug.get(cleanSlug) : null) ||
                             (cleanSlug ? apiBySlug.get(`dr-${cleanSlug}`) : null) ||
                             (idStr ? apiById.get(idStr) : null) ||
                             (numIdStr ? apiById.get(numIdStr) : null)
              if (!apiDoc) return doc
              return mergeLiveApiDoctor(doc, apiDoc)
            })

          const seenSlugs = new Set<string>()
          const seenIds = new Set<string>()
          for (const d of merged) {
            if (d.slug) {
              const sl = d.slug.toLowerCase().trim()
              seenSlugs.add(sl)
              seenSlugs.add(sl.replace(/^dr-/, ''))
            }
            if (d.id) seenIds.add(String(d.id).trim())
            if ((d as any).numericId) seenIds.add(String((d as any).numericId).trim())
          }

          for (const apiDoc of data.doctors) {
            const sl = String(apiDoc.slug || '').toLowerCase().trim()
            const cleanSl = sl.replace(/^dr-/, '')
            const idStr = String(apiDoc.id || '').trim()
            const numStr = apiDoc.numericId ? String(apiDoc.numericId).trim() : ''
            if (seenSlugs.has(sl) || seenSlugs.has(cleanSl) || seenIds.has(idStr) || (numStr && seenIds.has(numStr))) continue
            if (deactivatedSet.has(sl) || deactivatedSet.has(cleanSl) || deactivatedSet.has(`dr-${cleanSl}`)) continue
            if (deactivatedIdSet.has(idStr) || (numStr && deactivatedIdSet.has(numStr))) continue
            if (apiDoc.isActive === false) continue
            merged.push(mergeLiveApiDoctor(undefined, apiDoc))
          }
          setLiveDoctors(merged)
        }
      } catch {}
    }
    fetchLive()
    return () => {
      cancelled = true
    }
  }, [doctors])

  const departments = useMemo(() => {
    const set = new Set<string>()
    rosterDoctors.forEach((d) => {
      const dept = isUrdu ? d.departmentUr || d.department : d.department
      if (dept) set.add(dept)
    })
    return Array.from(set).sort()
  }, [rosterDoctors, isUrdu])

  const filteredDoctors = useMemo(() => {
    return rosterDoctors.filter((doc) => {
      // Search query filter
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const nameEn = (doc.name || '').toLowerCase()
        const nameUr = (doc.nameUr || '').toLowerCase()
        const specEn = (doc.displaySpecialtyEn || '').toLowerCase()
        const specUr = (doc.displaySpecialtyUr || '').toLowerCase()
        const deptEn = (doc.department || '').toLowerCase()
        const deptUr = (doc.departmentUr || '').toLowerCase()

        const matches =
          nameEn.includes(q) ||
          nameUr.includes(q) ||
          specEn.includes(q) ||
          specUr.includes(q) ||
          deptEn.includes(q) ||
          deptUr.includes(q)

        if (!matches) return false
      }

      // Department filter
      if (departmentFilter !== 'all') {
        const dept = isUrdu ? doc.departmentUr || doc.department : doc.department
        if (dept !== departmentFilter) return false
      }

      // Day filter: checks live Schedule Manager opdSchedule
      if (selectedDay !== 'all') {
        const dayKey = selectedDay.slice(0, 3).toLowerCase()
        let worksOnDay = false
        if (Array.isArray(doc.opdSchedule) && doc.opdSchedule.length > 0) {
          worksOnDay = doc.opdSchedule.some((r: any) =>
            Array.isArray(r.days) && r.days.some((d: string) => String(d).toLowerCase().startsWith(dayKey))
          )
        }
        if (!worksOnDay) return false
      }

      return true
    })
  }, [rosterDoctors, search, departmentFilter, selectedDay, isUrdu])

  return (
    <div className="w-full mt-10">
      <div className={cn('mb-6', isRTL && 'text-right')}>
        <h2 className={cn('text-2xl font-bold text-[#0E1626] dark:text-white', isUrdu && 'font-urdu-heading')}>
          {isUrdu ? 'کنسلٹنٹ او پی ڈی شیڈول و اوقاتِ کار' : 'Consultant OPD Clinic Hours & Roster'}
        </h2>
        <p className={cn('text-sm text-neutral-600 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu')}>
          {isUrdu
            ? `کل ${filteredDoctors.length} مستند کنسلٹنٹس کے تفصیلی کلینک کے دن اور اوقات۔`
            : `Verified clinic timings and consultation days for ${filteredDoctors.length} specialists.`}
        </p>
      </div>

      {/* Filters & Search Control Bar */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-[#E4E8EE] dark:border-zinc-800 shadow-sm mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isUrdu
                  ? 'ڈاکٹر کا نام، شعبہ یا اسپیشلٹی تلاش کریں...'
                  : 'Search doctor by name, specialty, or department...'
              }
              className={cn(
                'w-full ps-11 pe-9 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-800/60 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#0061af]',
                isUrdu && 'font-urdu'
              )}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Department Select */}
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-800/60 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0061af]"
          >
            <option value="all">{isUrdu ? 'تمام شعبہ جات (Departments)' : 'All Departments'}</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        {/* Days of Week Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none">
          <span className="text-xs font-semibold text-neutral-500 dark:text-zinc-400 mr-2 shrink-0 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {isUrdu ? 'دن:' : 'Day:'}
          </span>
          {DAYS.map((d) => {
            const active = selectedDay === d.key
            return (
              <button
                key={d.key}
                onClick={() => setSelectedDay(d.key)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 border',
                  active
                    ? 'bg-[#0061af] text-white border-[#0061af] shadow-xs'
                    : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 border-transparent hover:bg-neutral-200 dark:hover:bg-zinc-700'
                )}
              >
                {isUrdu ? d.ur : d.en}
              </button>
            )
          })}
        </div>
      </div>

      {/* Roster Table / List */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-[#E4E8EE] dark:border-zinc-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-neutral-50 dark:bg-zinc-800/70 border-b border-[#E4E8EE] dark:border-zinc-800 text-neutral-600 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">{isUrdu ? 'ڈاکٹر و عہدہ' : 'Doctor & Specialty'}</th>
                <th className="py-3.5 px-4">{isUrdu ? 'شعبہ' : 'Department'}</th>
                <th className="py-3.5 px-4">{isUrdu ? 'کلینک کے دن' : 'Clinic Days'}</th>
                <th className="py-3.5 px-4">{isUrdu ? 'او پی ڈی اوقات' : 'OPD Timings'}</th>
                <th className="py-3.5 px-4 text-right sm:pr-6">{isUrdu ? 'رہنمائی' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E8EE] dark:divide-zinc-800">
              {filteredDoctors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-500 dark:text-zinc-400">
                    <Stethoscope className="w-8 h-8 mx-auto text-neutral-300 dark:text-zinc-600 mb-2" />
                    <p className="text-sm font-semibold">
                      {isUrdu ? 'کوئی ڈاکٹر تلاش کے معیار پر پورا نہیں اترا' : 'No consultants found matching your filters.'}
                    </p>
                    <button
                      onClick={() => {
                        setSearch('')
                        setSelectedDay('all')
                        setDepartmentFilter('all')
                      }}
                      className="mt-3 text-xs font-bold text-[#0061af] hover:underline"
                    >
                      {isUrdu ? 'تمام فلٹرز ختم کریں' : 'Clear all filters'}
                    </button>
                  </td>
                </tr>
              ) : (
                filteredDoctors.map((doc) => {
                  const name = isUrdu ? doc.nameUr || doc.name : doc.name
                  const specialty = isUrdu ? doc.displaySpecialtyUr || doc.displaySpecialtyEn : doc.displaySpecialtyEn
                  const department = isUrdu ? doc.departmentUr || doc.department : doc.department

                  // Resolve schedule strictly from Schedule Manager (opdSchedule)
                  const sched = formatDoctorSchedule(doc.opdSchedule, isUrdu ? 'ur' : 'en')
                  const hasSchedule = sched.hasSchedule
                  const days = hasSchedule ? sched.summaryDays : null
                  const timings = hasSchedule ? sched.summaryTimings : null

                  return (
                    <tr
                      key={doc.id || doc.slug}
                      className="hover:bg-blue-50/40 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      {/* Doctor Info */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div>
                            <Link
                              href={isUrdu ? `/ur/doctors/${doc.slug}` : `/doctors/${doc.slug}`}
                              className="font-bold text-[#0E1626] dark:text-white hover:text-[#0061af] dark:hover:text-sky-400 transition-colors flex items-center gap-1.5"
                            >
                              <span>{name}</span>
                              {doc.verified && (
                                <span title="Verified" className="inline-flex items-center">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                </span>
                              )}
                            </Link>
                            <p className="text-xs text-neutral-500 dark:text-zinc-400 line-clamp-1">{specialty}</p>
                          </div>
                        </div>
                      </td>

                      {/* Department */}
                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-zinc-800 text-xs font-medium text-neutral-700 dark:text-zinc-300">
                          {department || 'Clinical OPD'}
                        </span>
                      </td>

                      {/* Clinic Days */}
                      <td className="py-3.5 px-4">
                        {hasSchedule && days ? (
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-zinc-200">
                            <Calendar className="w-3.5 h-3.5 text-[#0061af] shrink-0" />
                            <span>{days}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400 italic">
                            {isUrdu ? 'زیرِ تصدیق' : 'Pending Schedule'}
                          </span>
                        )}
                      </td>

                      {/* OPD Timings */}
                      <td className="py-3.5 px-4">
                        {hasSchedule && timings ? (
                          <div className={cn(
                            "flex items-center gap-1.5 text-xs font-bold",
                            (timings.toLowerCase().includes('ot day') || timings.toLowerCase().includes('operation theater') || timings.includes('آپریشن تھیٹر'))
                              ? "text-rose-600 dark:text-rose-400"
                              : (timings.toLowerCase().includes('off today') || timings.toLowerCase().includes('leave'))
                              ? "text-amber-600 dark:text-amber-400"
                              : (timings.toLowerCase().includes('not confirmed') || timings.includes('زیرِ تصدیق'))
                              ? "text-orange-600 dark:text-orange-400"
                              : "text-emerald-700 dark:text-emerald-400"
                          )}>
                            <Clock className={cn(
                              "w-3.5 h-3.5 shrink-0",
                              (timings.toLowerCase().includes('ot day') || timings.toLowerCase().includes('operation theater') || timings.includes('آپریشن تھیٹر'))
                                ? "text-rose-600 dark:text-rose-400"
                                : (timings.toLowerCase().includes('off today') || timings.toLowerCase().includes('leave'))
                                ? "text-amber-600 dark:text-amber-400"
                                : (timings.toLowerCase().includes('not confirmed') || timings.includes('زیرِ تصدیق'))
                                ? "text-orange-600 dark:text-orange-400"
                                : "text-emerald-700 dark:text-emerald-400"
                            )} />
                            <span>{timings}</span>
                          </div>
                        ) : (
                          <a
                            href={WHATSAPP_TIMINGS_CHANNEL_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0061af] dark:text-sky-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          >
                            <span>{isUrdu ? 'واٹس ایپ چینل پر دیکھیں' : 'View on WhatsApp Channel'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right sm:pr-6">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={`https://wa.me/923000544522?text=${encodeURIComponent(
                              `As-salamu alaykum. I would like to inquire about the clinic timing and consultation schedule for ${name} (${specialty}).`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-all border border-emerald-200 dark:border-emerald-800"
                            title="Inquire via WhatsApp Desk"
                          >
                            <MessageCircle className="w-3 h-3 text-[#25D366]" />
                            <span className="hidden sm:inline">{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                          </a>
                          <Link
                            href={isUrdu ? `/ur/doctors/${doc.slug}` : `/doctors/${doc.slug}`}
                            className="p-1 rounded-lg text-neutral-400 hover:text-[#0061af] hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                            title="View Full Profile"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
