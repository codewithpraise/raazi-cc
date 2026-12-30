/**
 * AL-KHIDMAT RAAZI HOSPITAL — DYNAMIC DAILY DOCTOR SCHEDULE RESOLVER
 *
 * Resolves doctor OPD timings dynamically according to the current Pakistan Standard Time (PKT, UTC+5) day.
 *
 * Rules:
 * 1. Timings of a certain day stay active on the card throughout that day.
 * 2. When the day moves to the next day:
 *    - If the doctor has timings configured for the next day, they automatically CHANGE to that day's timings.
 *    - If the doctor has NO timings configured for the next day, they are automatically REMOVED,
 *      reverting the card to the default WhatsApp channel link state.
 * 3. Supports multi-shift schedules, recurring weekday ranges (e.g. Mon-Fri), single-day clinics,
 *    and bilingual English/Urdu formatting.
 */

import type { Doctor } from '@/lib/data/doctors'
import { getPakistanTime } from './hospital-status'
import {
  normalizeClinicalStatus,
  extractVisibleSlotLabel,
  extractLocationFromScheduleNote,
  normalizeLocationCode,
  abbreviateClinicalLabel,
} from './schedule-status-and-labels'

export type DayAbbr = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'

export const DAY_KEYS: DayAbbr[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export const DAY_NAMES_EN: Record<DayAbbr, { short: string; full: string }> = {
  sun: { short: 'Sun', full: 'Sunday' },
  mon: { short: 'Mon', full: 'Monday' },
  tue: { short: 'Tue', full: 'Tuesday' },
  wed: { short: 'Wed', full: 'Wednesday' },
  thu: { short: 'Thu', full: 'Thursday' },
  fri: { short: 'Fri', full: 'Friday' },
  sat: { short: 'Sat', full: 'Saturday' },
}

export const DAY_NAMES_UR: Record<DayAbbr, { short: string; full: string }> = {
  sun: { short: 'اتوار', full: 'اتوار' },
  mon: { short: 'پیر', full: 'پیر' },
  tue: { short: 'منگل', full: 'منگل' },
  wed: { short: 'بدھ', full: 'بدھ' },
  thu: { short: 'جمعرات', full: 'جمعرات' },
  fri: { short: 'جمعہ', full: 'جمعہ' },
  sat: { short: 'ہفتہ', full: 'ہفتہ' },
}

export interface TodaySlotItem {
  start: string
  end: string
  timeFormatted: string
  label?: string
  shortLabel?: string
  displayText?: string
  location?: string
  fullText: string
}

export interface ResolvedDailyDoctorSchedule {
  /** Whether the doctor has an active clinic session today in PKT */
  hasScheduleToday: boolean
  /** Formatted weekly schedule with days and timings (e.g. "Mon-Fri · 04:00 PM – 07:00 PM") */
  weeklyTimingDisplay: string | null
  /** Formatted weekly timing without day prefix when days are identical across shifts (e.g. "04:00 PM – 07:00 PM") */
  weeklyTimeOnlyDisplay?: string | null
  /** Formatted individual timing slots across the weekly schedule (e.g. ["09:00 AM – 01:00 PM", "07:00 PM – 10:00 PM"]) */
  weeklySlots?: string[]
  /** Formatted timing string for TODAY ONLY (e.g. "11:00 AM – 01:00 PM", or "Off Today", or "Operation Theater (OT) Day", or "On Leave") */
  todayTimingDisplay: string | null
  /** Formatted individual timing slots for today (e.g. ["10:00 AM – 01:00 PM", "05:00 PM – 08:00 PM"]) */
  todaySlots?: string[]
  /** Structured slot items for interactive rendering */
  todaySlotItems?: TodaySlotItem[]
  /** Dynamic clinic room / location resolved for TODAY ONLY (e.g. "R-5" or "R-6 / R-10") */
  todayLocationCode?: string | null
  /** Formatted operating days summary across the week (e.g. "Mon–Fri", "Sat", "Mon, Wed, Fri") */
  operatingDaysDisplay?: string | null
  /** Raw day string for today */
  todayDayDisplay: string | null
  /** Current day key in PKT ('sun' | 'mon' | etc.) */
  currentDayKey: DayAbbr
  /** Full week schedule summary (for profile modal / directory reference) */
  fullScheduleSummary: string | null
  /** Whether the doctor has any verified configured schedule across any day */
  hasAnyConfiguredSchedule: boolean
  /** Whether today is a special clinical status (e.g. On Leave, OT Day, Off Today, Not Yet Confirmed, Revised Of) */
  statusType?: 'on_leave' | 'ot_day' | 'off_today' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null
}

const DAY_ORDER: DayAbbr[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

function resolveDayToken(token: string): DayAbbr | null {
  const t = token.toLowerCase().trim()
  if (t.startsWith('mon') || t.includes('پیر')) return 'mon'
  if (t.startsWith('tue') || t.includes('منگل')) return 'tue'
  if (t.startsWith('wed') || t.includes('بدھ')) return 'wed'
  if (t.startsWith('thu') || t.startsWith('thur') || t.includes('جمعرات')) return 'thu'
  if (t.startsWith('fri') || t.includes('جمعہ')) return 'fri'
  if (t.startsWith('sat') || t.includes('ہفتہ')) return 'sat'
  if (t.startsWith('sun') || t.includes('اتوار')) return 'sun'
  return null
}


const CANONICAL_DAYS: DayAbbr[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

/**
 * Formats a list of day tokens into a clean, properly cased summary range:
 * e.g. Mon-Fri, Mon-Sat, Mon-Thu, Wed, Thu, Sat, Mon, Fri, Daily
 */
export function formatDaysSummary(rawDays: any, isUrdu = false): string {
  if (!rawDays) return ''
  let dayList: any[] = []
  if (Array.isArray(rawDays)) {
    dayList = rawDays
  } else if (typeof rawDays === 'string') {
    dayList = rawDays.replace(/[{}"'\[\]]/g, '').split(',').map(s => s.trim()).filter(Boolean)
  }
  if (dayList.length === 0) return ''

  const set = new Set<DayAbbr>()
  for (const d of dayList) {
    const key = resolveDayToken(String(d))
    if (key) set.add(key)
  }
  if (set.size === 0) return ''

  const sorted = CANONICAL_DAYS.filter(d => set.has(d))

  // All 7 days
  if (sorted.length === 7) {
    return isUrdu ? 'روزانہ' : 'Daily'
  }
  // Mon to Sat (6 days)
  if (sorted.length === 6 && !set.has('sun')) {
    return isUrdu ? 'پیر تا ہفتہ' : 'Mon to Sat'
  }
  // Mon to Fri (5 days)
  if (sorted.length === 5 && !set.has('sat') && !set.has('sun')) {
    return isUrdu ? 'پیر تا جمعہ' : 'Mon to Fri'
  }
  // Mon to Thu (4 days)
  if (sorted.length === 4 && set.has('mon') && set.has('tue') && set.has('wed') && set.has('thu')) {
    return isUrdu ? 'پیر تا جمعرات' : 'Mon to Thu'
  }

  // Check if sorted forms any other contiguous range >= 3 days
  const indices = sorted.map(d => CANONICAL_DAYS.indexOf(d))
  let isContiguous = true
  for (let i = 0; i < indices.length - 1; i++) {
    const curr = indices[i]
    const next = indices[i + 1]
    if (curr === undefined || next === undefined || next !== curr + 1) {
      isContiguous = false
      break
    }
  }

  if (isContiguous && sorted.length >= 3) {
    const first = sorted[0]
    const last = sorted[sorted.length - 1]
    if (first && last) {
      const firstLabel = isUrdu ? DAY_NAMES_UR[first].short : DAY_NAMES_EN[first].short
      const lastLabel = isUrdu ? DAY_NAMES_UR[last].short : DAY_NAMES_EN[last].short
      return isUrdu ? `${firstLabel} تا ${lastLabel}` : `${firstLabel} to ${lastLabel}`
    }
  }

  // Mon to Thu, Sat
  if (sorted.length === 5 && set.has('mon') && set.has('tue') && set.has('wed') && set.has('thu') && set.has('sat')) {
    return isUrdu ? 'پیر تا جمعرات، ہفتہ' : 'Mon to Thu, Sat'
  }

  // Otherwise list individual days
  return sorted
    .map(d => (isUrdu ? DAY_NAMES_UR[d].short : DAY_NAMES_EN[d].short))
    .join(isUrdu ? '، ' : ', ')
}

/**
 * Normalizes time string to 12-hour format with AM/PM (e.g. "16:00:00" -> "04:00 PM")
 */
export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return ''
  const clean = timeStr.trim()
  if (/^\d{1,2}:\d{2}\s*(am|pm)$/i.test(clean)) {
    return clean.toUpperCase()
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (match24 && match24[1] && match24[2]) {
    let hours = parseInt(match24[1], 10)
    const mins = match24[2]
    const ampm = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12 || 12
    return `${String(hours).padStart(2, '0')}:${mins} ${ampm}`
  }
  return clean
}

function expandDayRange(start: DayAbbr, end: DayAbbr): DayAbbr[] {
  const startIdx = DAY_ORDER.indexOf(start)
  const endIdx = DAY_ORDER.indexOf(end)
  if (startIdx === -1 || endIdx === -1) return [start, end]
  if (startIdx <= endIdx) {
    return DAY_ORDER.slice(startIdx, endIdx + 1)
  }
  return [...DAY_ORDER.slice(startIdx), ...DAY_ORDER.slice(0, endIdx + 1)]
}

/**
 * Normalizes day string representation to a list of DayAbbr keys
 */
export function parseDaysStringToDayKeys(daysStr?: string | null): DayAbbr[] {
  if (!daysStr) return []
  const clean = daysStr.toLowerCase().trim()

  if (clean.includes('daily') || clean.includes('everyday') || clean.includes('روزانہ')) {
    return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  }

  // Handle exceptions like "except fri"
  const hasExceptFri = clean.includes('except fri') || clean.includes('سواۓ جمعہ')
  const hasExceptSun = clean.includes('except sun') || clean.includes('سواۓ اتوار')

  const result = new Set<DayAbbr>()

  // Check for ranges like "mon to fri", "mon–fri", "mon - fri", "tue to sat", "thu to sat"
  const rangeRegex = /(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun)\s*(?:to|–|-|تا|سے)\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun)/gi
  let match: RegExpExecArray | null

  while ((match = rangeRegex.exec(clean)) !== null) {
    const startDay = resolveDayToken(match[1] || '')
    const endDay = resolveDayToken(match[2] || '')
    if (startDay && endDay) {
      expandDayRange(startDay, endDay).forEach((d) => result.add(d))
    }
  }

  // Also check individual day tokens if no range or if there are additional tokens like "& Sat" or "Mon, Wed, Fri"
  const tokens = clean.split(/[\s,;&+/]+/)
  for (const token of tokens) {
    const day = resolveDayToken(token)
    if (day) {
      result.add(day)
    }
  }

  if (hasExceptFri) result.delete('fri')
  if (hasExceptSun) result.delete('sun')

  return Array.from(result)
}

/**
 * Formats time string to Urdu numerals
 */
function toUrduDigits(timeStr: string): string {
  return timeStr
    .replace(/0/g, '۰')
    .replace(/1/g, '۱')
    .replace(/2/g, '۲')
    .replace(/3/g, '۳')
    .replace(/4/g, '۴')
    .replace(/5/g, '۵')
    .replace(/6/g, '۶')
    .replace(/7/g, '۷')
    .replace(/8/g, '۸')
    .replace(/9/g, '۹')
    .replace(/am/gi, 'صبح')
    .replace(/pm/gi, 'شام')
}

/**
 * Converts a time string (12h or 24h, e.g. "09:00 AM", "7:00 PM", "14:30") to minutes from midnight.
 * Used for chronological sorting so morning sessions always appear before evening sessions.
 */
export function parseTimeToMinutes(timeStr: string | null | undefined): number {
  if (!timeStr) return 9999
  const s = timeStr.trim().toLowerCase()
  // Match 12h time like "09:00 am", "7:00 pm", "12:30 pm", "09:00am", "9 am"
  const m12 = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|صبح|شام)/i)
  if (m12 && m12[1]) {
    let h = parseInt(m12[1], 10)
    const m = m12[2] ? parseInt(m12[2], 10) : 0
    const mer = (m12[3] || '').toLowerCase()
    const isPm = mer === 'pm' || mer === 'شام'
    const isAm = mer === 'am' || mer === 'صبح'
    if (isPm && h < 12) h += 12
    if (isAm && h === 12) h = 0
    return h * 60 + m
  }
  // Match 24h time like "09:00", "19:30"
  const m24 = s.match(/(\d{1,2}):(\d{2})/)
  if (m24 && m24[1] && m24[2]) {
    const h = parseInt(m24[1], 10)
    const m = parseInt(m24[2], 10)
    return h * 60 + m
  }
  return 9999
}

/**
 * Extracts the start time in minutes from a slot string (e.g. "09:00 AM – 01:00 PM" -> 540)
 */
export function getSlotStartMinutes(slotStr: string | null | undefined): number {
  if (!slotStr) return 9999
  const dashMatch = slotStr.match(/(\d{1,2}:\d{2}\s*(?:am|pm|صبح|شام)?)/i)
  if (dashMatch && dashMatch[1]) {
    return parseTimeToMinutes(dashMatch[1])
  }
  return parseTimeToMinutes(slotStr)
}

/**
 * Resolves doctor's schedule for a specific date (defaults to current Pakistan Standard Time).
 */
export function resolveDoctorScheduleForDate(
  doctor: Doctor | any,
  baseDate: Date = new Date(),
  isUrdu = false
): ResolvedDailyDoctorSchedule {
  if (!doctor) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      weeklyTimingDisplay: null,
      todayDayDisplay: null,
      currentDayKey: 'sun',
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
    }
  }

  const docAny = doctor as any
  const pktDate = getPakistanTime(baseDate)
  const dayIndex = pktDate.getDay() // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const currentDayKey: DayAbbr = DAY_KEYS[dayIndex] ?? 'sun'
  const dayLabel = isUrdu ? DAY_NAMES_UR[currentDayKey].short : DAY_NAMES_EN[currentDayKey].short

  // 1. Check doctor-level active status tags first (evaluate ot_day strictly before on_leave)
  const statusTagsRefDate = docAny.statusTagsDate || docAny.updatedAt
  const activeDoctorTags = resolveActiveStatusTags(docAny.statusTags, statusTagsRefDate, baseDate)
  if (activeDoctorTags.includes('ot_day')) {
    const text = isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'ot_day',
    }
  }
  if (activeDoctorTags.includes('on_leave')) {
    const text = isUrdu ? 'آج چھٹی پر' : 'Off Today'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'on_leave',
    }
  }
  if (activeDoctorTags.includes('revised_of') || activeDoctorTags.includes('revised_off') || activeDoctorTags.includes('revised')) {
    const text = isUrdu ? 'ریوائزڈ آف' : 'Revised Off'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'revised_of',
    }
  }
  if (activeDoctorTags.includes('not_confirmed') || activeDoctorTags.includes('not_yet_confirmed')) {
    const text = isUrdu ? 'زیرِ تصدیق' : 'Not Yet Confirmed'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'not_confirmed',
    }
  }
  if (activeDoctorTags.includes('call_before_visit')) {
    const text = isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'call_before_visit',
    }
  }
  if (activeDoctorTags.includes('by_appointment')) {
    const text = isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only'
    return {
      hasScheduleToday: true,
      todayTimingDisplay: text,
      weeklyTimingDisplay: text,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: text,
      hasAnyConfiguredSchedule: true,
      statusType: 'by_appointment',
    }
  }

  // 2. Check structured opdSchedule array (Authoritative Schedule Manager Source of Truth)
  let opdScheduleRows: any[] = []
  let hasStructuredSchedule = false
  if (Array.isArray(docAny.opdSchedule)) {
    hasStructuredSchedule = true
    opdScheduleRows = docAny.opdSchedule
  } else if (typeof docAny.opdSchedule === 'string' && docAny.opdSchedule.trim()) {
    try {
      const parsed = JSON.parse(docAny.opdSchedule)
      if (Array.isArray(parsed)) {
        hasStructuredSchedule = true
        opdScheduleRows = parsed
      }
    } catch {}
  }

  const getRowStatusType = (row: any): 'ot_day' | 'on_leave' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null => {
    return normalizeClinicalStatus(row?.startTime || row?.status, row?.scheduleNote)
  }

  const validScheduleRows = opdScheduleRows
    .filter((row) => {
      if (!Array.isArray(row.days) || row.days.length === 0) return false
      const hasTimings = Boolean(row.startTime?.trim() && row.endTime?.trim() && !getRowStatusType(row))
      const hasStatus = Boolean(getRowStatusType(row))
      return hasTimings || hasStatus
    })
    .sort((a, b) => {
      const timeA = parseTimeToMinutes(a.startTime)
      const timeB = parseTimeToMinutes(b.startTime)
      return timeA - timeB
    })

  if (validScheduleRows.length > 0) {
    // Find shifts active TODAY
    const todayShifts = validScheduleRows.filter((row) =>
      row.days.some((d: string) => d.toLowerCase() === currentDayKey)
    )

    // Build full schedule summary across all days
    const fullSummaryParts = validScheduleRows.map((row) => {
      const daysStr = formatDaysSummary(row.days, isUrdu)
      const st = getRowStatusType(row)
      if (st === 'ot_day') return `${daysStr} · ${isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'}`
      if (st === 'on_leave') return `${daysStr} · ${isUrdu ? 'آج چھٹی پر' : 'Off Today'}`
      if (st === 'revised_of') return `${daysStr} · ${isUrdu ? 'ریوائزڈ آف' : 'Revised Off'}`
      if (st === 'not_confirmed') return `${daysStr} · ${isUrdu ? 'زیرِ تصدیق' : 'Not Yet Confirmed'}`
      if (st === 'call_before_visit') return `${daysStr} · ${isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit'}`
      if (st === 'by_appointment') return `${daysStr} · ${isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only'}`

      const start12 = formatTime12h(row.startTime)
      const end12 = formatTime12h(row.endTime)
      const timeStr = isUrdu
        ? `${toUrduDigits(start12)} تا ${toUrduDigits(end12)}`
        : `${start12} – ${end12}`
      return `${daysStr} · ${timeStr}`
    })
    const fullScheduleSummary = fullSummaryParts.join(' | ')

    // Collect all unique operating days across all valid shifts
    const allConfiguredDays: DayAbbr[] = []
    validScheduleRows.forEach((row) => {
      if (Array.isArray(row.days)) {
        row.days.forEach((d: string) => {
          const k = resolveDayToken(d)
          if (k && !allConfiguredDays.includes(k)) allConfiguredDays.push(k)
        })
      }
    })
    const operatingDaysDisplay = allConfiguredDays.length > 0 ? formatDaysSummary(allConfiguredDays, isUrdu) : null

    // Check if today is a special day status (OT Day, On Leave, etc.)
    const statusShift = todayShifts.find(r => Boolean(getRowStatusType(r)))

    // Build weekly timing display across all valid shifts (both regular shifts and OT / clinical status days)
    const timingParts: string[] = []

    validScheduleRows.forEach((row) => {
      const daysLabel = formatDaysSummary(row.days, isUrdu)
      const st = getRowStatusType(row)
      if (st === 'ot_day') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'}`)
      } else if (st === 'on_leave') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'آج چھٹی پر' : 'Off Today'}`)
      } else if (st === 'revised_of') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'ریوائزڈ آف' : 'Revised Off'}`)
      } else if (st === 'not_confirmed') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'زیرِ تصدیق' : 'Not Yet Confirmed'}`)
      } else if (st === 'call_before_visit') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit'}`)
      } else if (st === 'by_appointment') {
        timingParts.push(`${daysLabel} · ${isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only'}`)
      } else if (row.startTime && row.endTime) {
        const start12 = formatTime12h(row.startTime)
        const end12 = formatTime12h(row.endTime)
        if (start12 && end12) {
          const timeRange = isUrdu
            ? `${toUrduDigits(start12)} تا ${toUrduDigits(end12)}`
            : `${start12} – ${end12}`
          timingParts.push(`${daysLabel} · ${timeRange}`)
        }
      }
    })

    let weeklyTimingDisplay: string | null = null
    let weeklyTimeOnlyDisplay: string | null = null
    let weeklySlots: string[] = []

    if (timingParts.length === 1 && timingParts[0]) {
      const parts = timingParts[0].split(' · ')
      weeklyTimeOnlyDisplay = (parts.length > 1 ? parts.slice(1).join(' · ') : parts[0]) || null
      weeklyTimingDisplay = weeklyTimeOnlyDisplay
      if (weeklyTimeOnlyDisplay) {
        weeklySlots = [weeklyTimeOnlyDisplay]
      }
    } else if (timingParts.length > 1) {
      // Check if all shifts have identical days (e.g. Mon-Sat 08:00 AM – 10:00 AM & 08:00 PM – 10:00 PM)
      const dayPrefixes = timingParts.map(p => p.split(' · ')[0])
      const extractedTimes: string[] = Array.from(new Set(timingParts.map((p) => {
        const parts = p.split(' · ')
        return (parts.length > 1 ? parts.slice(1).join(' · ') : parts[0]) || ''
      }))).filter((t): t is string => Boolean(t)).sort((a, b) => getSlotStartMinutes(a) - getSlotStartMinutes(b))

      weeklySlots = extractedTimes

      if (dayPrefixes.every(p => p === dayPrefixes[0])) {
        weeklyTimeOnlyDisplay = extractedTimes.join(isUrdu ? ' اور ' : ' & ')
        weeklyTimingDisplay = weeklyTimeOnlyDisplay
      } else {
        weeklyTimingDisplay = timingParts.join(' | ')
        weeklyTimeOnlyDisplay = extractedTimes.join(isUrdu ? ' اور ' : ' & ')
      }
    }

    // Determine strict single-day timing for TODAY ONLY (chronologically sorted)
    const regularTodayShifts = todayShifts
      .filter(r => !getRowStatusType(r) && r.startTime && r.endTime)
      .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime))

    const resolvedLocationTokens = Array.from(
      new Set(
        (regularTodayShifts.length > 0 ? regularTodayShifts : todayShifts)
          .map((row) => normalizeLocationCode(row.location || row.room) || extractLocationFromScheduleNote(row.scheduleNote))
          .filter(Boolean)
      )
    )
    const todayLocationCode = resolvedLocationTokens.length > 0 ? resolvedLocationTokens.join(' / ') : null

    let todayTimingDisplay: string | null = null
    let todaySlots: string[] = []
    let hasScheduleToday = false
    let todayStatusType: 'ot_day' | 'on_leave' | 'off_today' | 'not_confirmed' | 'call_before_visit' | 'by_appointment' | 'revised_of' | null = null

    if (statusShift && !(regularTodayShifts.length > 0 && statusShift.department)) {
      const st = getRowStatusType(statusShift)
      todayStatusType = st
      hasScheduleToday = true
      todayTimingDisplay = st === 'ot_day' ? (isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day')
        : st === 'on_leave' ? (isUrdu ? 'آج چھٹی پر' : 'Off Today')
        : st === 'revised_of' ? (isUrdu ? 'ریوائزڈ آف' : 'Revised Off')
        : st === 'not_confirmed' ? (isUrdu ? 'زیرِ تصدیق' : 'Not Yet Confirmed')
        : st === 'call_before_visit' ? (isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit')
        : (isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only')
    } else if (regularTodayShifts.length > 0) {
      hasScheduleToday = true
      const allTodayNotes = regularTodayShifts.map((r) => (r.scheduleNote || '').trim())
      const todaySlotItems: TodaySlotItem[] = regularTodayShifts.map((row) => {
        const start12 = formatTime12h(row.startTime)
        const end12 = formatTime12h(row.endTime)
        const timeFormatted = isUrdu
          ? `${toUrduDigits(start12)} تا ${toUrduDigits(end12)}`
          : `${start12} – ${end12}`

        const label = extractVisibleSlotLabel(row.scheduleNote, allTodayNotes)
        const { shortLabel } = abbreviateClinicalLabel(label, 13)
        const rowLoc = normalizeLocationCode(row.location || row.room) || extractLocationFromScheduleNote(row.scheduleNote) || undefined
        const fullText = label ? `${label}: ${timeFormatted}` : timeFormatted
        const displayText = shortLabel ? `${shortLabel}: ${timeFormatted}` : timeFormatted

        return {
          start: row.startTime,
          end: row.endTime,
          timeFormatted,
          label: label || undefined,
          shortLabel: shortLabel || undefined,
          displayText,
          location: rowLoc,
          fullText,
        }
      })

      const todayTimes = todaySlotItems.map(s => s.fullText)
      todayTimingDisplay = `${dayLabel} · ${todayTimes.join(isUrdu ? ' اور ' : ' & ')}`
      todaySlots = todayTimes

      return {
        hasScheduleToday,
        todayTimingDisplay,
        todaySlots,
        todaySlotItems,
        todayLocationCode,
        operatingDaysDisplay,
        weeklyTimingDisplay: weeklyTimingDisplay || fullScheduleSummary,
        weeklyTimeOnlyDisplay,
        weeklySlots,
        todayDayDisplay: dayLabel,
        currentDayKey,
        fullScheduleSummary,
        hasAnyConfiguredSchedule: true,
        statusType: todayStatusType,
      }
    } else {
      // Doctor has active schedules on other days, but NO clinic TODAY (revert cleanly to WhatsApp channel)
      hasScheduleToday = false
      todayStatusType = null
      todayTimingDisplay = null
    }

    return {
      hasScheduleToday,
      todayTimingDisplay,
      todaySlots,
      todayLocationCode,
      operatingDaysDisplay,
      weeklyTimingDisplay: weeklyTimingDisplay || fullScheduleSummary,
      weeklyTimeOnlyDisplay,
      weeklySlots,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary,
      hasAnyConfiguredSchedule: true,
      statusType: todayStatusType,
    }
  }

  // Schedule Manager enforces an explicit empty/cleared opdSchedule array (`[]`):
  // NEVER fall back to legacy displayDays/timings strings when structured schedule exists and has 0 valid rows.
  if (hasStructuredSchedule) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      operatingDaysDisplay: null,
      weeklyTimingDisplay: null,
      weeklyTimeOnlyDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
      statusType: null,
    }
  }

  // 3. Fallback: Check displayDays & displayTimings strings (only for unmigrated mock objects with opdSchedule undefined)
  const daysStr = (docAny.displayDays || docAny.days || '').trim()
  const timingsStr = (docAny.displayTimings || docAny.timings || '').trim()

  if (!daysStr || !timingsStr) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      operatingDaysDisplay: null,
      weeklyTimingDisplay: null,
      weeklyTimeOnlyDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
      statusType: null,
    }
  }

  // Keywords that indicate no actual timing is configured
  const unconfiguredKeywords = [
    'call before visit',
    'call to confirm',
    'pending',
    'consult hospital desk',
    'contact hospital desk',
    'ot schedule only',
    'on-call',
    'not provided',
    'off today',
    'on leave',
    'revised of',
    'revised off',
    'not confirmed',
    'not yet confirmed',
    'whatsapp',
    'فراہم نہیں',
    'زیر تصدیق',
    'رابطہ کریں',
    'to be confirmed',
    'by appointment',
  ]
  const lowerDays = daysStr.toLowerCase()
  const lowerTimings = timingsStr.toLowerCase()
  if (unconfiguredKeywords.some((kw) => lowerDays.includes(kw) || lowerTimings.includes(kw))) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      operatingDaysDisplay: null,
      weeklyTimingDisplay: null,
      weeklyTimeOnlyDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
      statusType: null,
    }
  }

  // Must have a real timing indicator: digits or am/pm
  const hasTimeIndicator = /\d{1,2}(:\d{2})?\s*(am|pm|صبح|شام|\–|-|\sto\s)/i.test(timingsStr)
  if (!hasTimeIndicator) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      operatingDaysDisplay: null,
      weeklyTimingDisplay: null,
      weeklyTimeOnlyDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
      statusType: null,
    }
  }

  const configuredDayKeys = parseDaysStringToDayKeys(daysStr)
  const isDoctorSittingToday = configuredDayKeys.length > 0 && configuredDayKeys.includes(currentDayKey)

  const rawCleanD = (isUrdu ? (docAny.displayDaysUr || daysStr) : daysStr).trim()
  let daysLabel = configuredDayKeys.length > 0 ? formatDaysSummary(configuredDayKeys, isUrdu) : rawCleanD
  if (!isUrdu && typeof daysLabel === 'string') {
    daysLabel = daysLabel.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)-(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g, '$1 to $2')
  }
  const cleanT = (isUrdu ? (docAny.displayTimingsUr || timingsStr) : timingsStr).trim()
  const fullSummary = cleanT.toLowerCase().startsWith(daysLabel.toLowerCase()) ? cleanT : `${daysLabel} · ${cleanT}`

  if (isDoctorSittingToday) {
    return {
      hasScheduleToday: true,
      todayTimingDisplay: fullSummary,
      operatingDaysDisplay: daysLabel,
      weeklyTimingDisplay: fullSummary,
      weeklyTimeOnlyDisplay: cleanT,
      todayDayDisplay: dayLabel,
      currentDayKey,
      fullScheduleSummary: fullSummary,
      hasAnyConfiguredSchedule: true,
      statusType: null,
    }
  }

  // Not sitting today -> removed according to the next day
  return {
    hasScheduleToday: false,
    todayTimingDisplay: null,
    operatingDaysDisplay: daysLabel,
    weeklyTimingDisplay: fullSummary,
    weeklyTimeOnlyDisplay: cleanT,
    todayDayDisplay: null,
    currentDayKey,
    fullScheduleSummary: fullSummary,
    hasAnyConfiguredSchedule: true,
    statusType: null,
  }
}

/**
 * Formats a Date to a YYYY-MM-DD string in Pakistan Standard Time (PKT, UTC+5).
 */
export function getPakistanDateString(date: Date = new Date()): string {
  const pkt = getPakistanTime(date)
  const y = pkt.getFullYear()
  const m = String(pkt.getMonth() + 1).padStart(2, '0')
  const d = String(pkt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Resolves active status tags for a doctor according to current Pakistan Standard Time (PKT).
 *
 * Rules:
 * 1. Status tags set today stay active on the public card and in the admin manager throughout today.
 * 2. Status tags set on a previous day are automatically removed the next day.
 * 3. Supports structured object `{ tags: string[], date: 'YYYY-MM-DD' }`, raw JSON array,
 *    and fallback timestamp verification against `updatedAt`.
 */
export function resolveActiveStatusTags(
  statusTagsVal: any,
  updatedAt?: string | Date | null,
  baseDate: Date = new Date()
): string[] {
  if (!statusTagsVal) return []

  const currentPktDate = getPakistanDateString(baseDate)

  const normalizeTags = (list: string[]) =>
    Array.from(
      new Set(
        list
          .filter((t: string) => t !== 'whatsapp_channel' && t !== 'whatsapp_only')
          .map((t: string) => normalizeClinicalStatus(t, '') || t.trim())
          .filter(Boolean)
      )
    )

  // Case 1: Structured object with explicit date: { tags: string[], date: 'YYYY-MM-DD' }
  if (typeof statusTagsVal === 'object' && !Array.isArray(statusTagsVal) && statusTagsVal !== null) {
    const tags: string[] = Array.isArray(statusTagsVal.tags) ? statusTagsVal.tags.map(String) : []
    const tagDate = typeof statusTagsVal.date === 'string' ? statusTagsVal.date.trim() : null
    if (tagDate) {
      return tagDate === currentPktDate ? normalizeTags(tags) : []
    }
    return normalizeTags(tags)
  }

  // Case 2: String value - could be JSON string of { tags, date } or JSON array or comma-separated
  let rawTags: string[] = []
  let tagDate: string | null = null

  if (typeof statusTagsVal === 'string' && statusTagsVal.trim()) {
    try {
      const parsed = JSON.parse(statusTagsVal)
      if (typeof parsed === 'object' && !Array.isArray(parsed) && parsed !== null) {
        rawTags = Array.isArray(parsed.tags) ? parsed.tags.map(String) : []
        tagDate = typeof parsed.date === 'string' ? parsed.date.trim() : null
        if (tagDate) {
          return tagDate === currentPktDate ? normalizeTags(rawTags) : []
        }
      } else if (Array.isArray(parsed)) {
        rawTags = parsed.map(String)
      } else {
        rawTags = [String(parsed)]
      }
    } catch {
      rawTags = statusTagsVal.split(',').map((s: string) => s.trim()).filter(Boolean)
    }
  } else if (Array.isArray(statusTagsVal)) {
    rawTags = statusTagsVal.map(String)
  }

  if (rawTags.length === 0) return []

  // If no explicit date was in the payload, use updatedAt / updated_at
  if (updatedAt) {
    try {
      const updatedDate = new Date(updatedAt)
      if (!isNaN(updatedDate.getTime())) {
        const updatedPktDate = getPakistanDateString(updatedDate)
        if (updatedPktDate !== currentPktDate) {
          return []
        }
      }
    } catch {}
  }

  return normalizeTags(rawTags)
}
