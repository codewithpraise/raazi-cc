/**
 * Raazi Hospital Rawalpindi — Authoritative Doctor Schedule Formatter
 * Formats weekly recurring shifts and date-specific exceptions for English and Urdu displays.
 */

export interface OpdScheduleRow {
  days?: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[] | null
  startTime?: string | null
  endTime?: string | null
  scheduleNote?: string | null
  scheduleVerified?: boolean | null
}

const DAY_LABELS_EN: Record<string, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}

const DAY_LABELS_UR: Record<string, string> = {
  mon: 'پیر',
  tue: 'منگل',
  wed: 'بدھ',
  thu: 'جمعرات',
  fri: 'جمعہ',
  sat: 'ہفتہ',
  sun: 'اتوار',
}

/**
 * Format a list of day codes into a compact string like "Mon – Sat" or "Mon, Wed, Fri"
 */
export function formatDays(days: string[] = [], isUrdu = false): string {
  if (!days || days.length === 0) return ''

  const order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  const sorted = [...days].sort((a, b) => order.indexOf(a) - order.indexOf(b))

  // Common pattern checks
  const isMonToSat = sorted.length === 6 && !sorted.includes('sun')
  if (isMonToSat) {
    return isUrdu ? 'پیر تا ہفتہ' : 'Mon – Sat'
  }

  const isEveryDay = sorted.length === 7
  if (isEveryDay) {
    return isUrdu ? 'تمام دن' : 'Daily'
  }

  const isMonToFri = sorted.length === 5 && !sorted.includes('sat') && !sorted.includes('sun')
  if (isMonToFri) {
    return isUrdu ? 'پیر تا جمعہ' : 'Mon – Fri'
  }

  const isAltMonWedFri = sorted.length === 3 && sorted.includes('mon') && sorted.includes('wed') && sorted.includes('fri')
  if (isAltMonWedFri) {
    return isUrdu ? 'پیر، بدھ، جمعہ' : 'Mon, Wed, Fri'
  }

  const isAltTueThuSat = sorted.length === 3 && sorted.includes('tue') && sorted.includes('thu') && sorted.includes('sat')
  if (isAltTueThuSat) {
    return isUrdu ? 'منگل، جمعرات، ہفتہ' : 'Tue, Thu, Sat'
  }

  const labels = isUrdu ? DAY_LABELS_UR : DAY_LABELS_EN
  const separator = isUrdu ? '، ' : ', '
  return sorted.map(d => labels[d] || d).join(separator)
}

/**
 * Converts English time string to clean localized Urdu time representation
 */
export function formatTimeUrdu(timeStr: string): string {
  if (!timeStr) return ''
  return timeStr
    .replace(/AM/gi, 'صبح')
    .replace(/PM/gi, 'شام')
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
}

export interface FormattedDoctorSchedule {
  hasSchedule: boolean
  isVerified: boolean
  displaySchedule: string
  exceptionNote: string | null
  summaryDays: string
  summaryTimings: string
}

/**
 * Formats full doctor schedule for card display
 */
export function formatDoctorSchedule(
  opdSchedule?: OpdScheduleRow[] | null,
  locale = 'en'
): FormattedDoctorSchedule {
  const isUrdu = locale === 'ur'

  if (!opdSchedule || opdSchedule.length === 0) {
    return {
      hasSchedule: false,
      isVerified: false,
      displaySchedule: isUrdu ? 'ہسپتال ڈیسک سے رابطہ کریں' : 'Consult Hospital Desk',
      exceptionNote: null,
      summaryDays: isUrdu ? 'بذریعہ اپوائنٹمنٹ' : 'By Appointment',
      summaryTimings: isUrdu ? 'ہسپتال ڈیسک سے رابطہ کریں' : 'Consult Hospital Desk',
    }
  }

  const parts: string[] = []
  let anyVerified = false
  let exceptionNote: string | null = null
  const allDaysSet = new Set<string>()
  const timingsParts: string[] = []

  for (const row of opdSchedule) {
    if (row.scheduleVerified) anyVerified = true

    // Check for exception note
    if (row.scheduleNote && row.scheduleNote.includes('Exception')) {
      exceptionNote = row.scheduleNote
    }

    const daysStr = formatDays(row.days as string[], isUrdu)
    row.days?.forEach(d => allDaysSet.add(d))

    const note = (row.scheduleNote || '').toLowerCase().trim()
    const start = (row.startTime || '').toLowerCase().trim()
    const isOt = note === 'ot_day' || note === 'ot' || start === 'ot day' || start === 'ot' ||
                 note.includes('ot day') || note.includes('operation theater') || note.includes('operation theatre') ||
                 start.includes('operation theater') || start.includes('operation theatre') ||
                 note === 'ot_only' || note === 'ot only' || start === 'ot_only' || start === 'ot only' ||
                 (start.startsWith('ot') && !start.startsWith('other')) || (note.startsWith('ot') && !note.startsWith('other'))
    const isLeave = note === 'on_leave' || start === 'on leave' || note.includes('on leave')
    const isRevisedOf = note === 'revised_of' || note === 'revised_off' || start === 'revised of' || start === 'revised off' || note.includes('revised of') || note === 'revised' || start === 'revised'
    const isCall = note === 'call_before_visit' || start === 'call before visit'
    const isAppt = note === 'by_appointment' || start === 'by appointment'

    if (isOt) {
      const statusText = isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'
      timingsParts.push(statusText)
      parts.push(daysStr ? `${daysStr} · ${statusText}` : statusText)
    } else if (isLeave) {
      const statusText = isUrdu ? 'چھٹی پر' : 'On Leave'
      timingsParts.push(statusText)
      parts.push(daysStr ? `${daysStr} · ${statusText}` : statusText)
    } else if (isRevisedOf) {
      const statusText = isUrdu ? 'ریوائزڈ آف' : 'Revised Off'
      timingsParts.push(statusText)
      parts.push(daysStr ? `${daysStr} · ${statusText}` : statusText)
    } else if (isCall) {
      const statusText = isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit'
      timingsParts.push(statusText)
      parts.push(daysStr ? `${daysStr} · ${statusText}` : statusText)
    } else if (isAppt) {
      const statusText = isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only'
      timingsParts.push(statusText)
      parts.push(daysStr ? `${daysStr} · ${statusText}` : statusText)
    } else if (row.startTime && row.endTime) {
      const timeStr = isUrdu
        ? `${formatTimeUrdu(row.startTime)} تا ${formatTimeUrdu(row.endTime)}`
        : `${row.startTime} – ${row.endTime}`
      timingsParts.push(timeStr)

      if (daysStr) {
        parts.push(`${daysStr} · ${timeStr}`)
      } else {
        parts.push(timeStr)
      }
    } else if (daysStr) {
      parts.push(daysStr)
    }
  }

  const combinedDays = formatDays(Array.from(allDaysSet), isUrdu)
  const combinedTimings = timingsParts.join('; ')

  if (parts.length === 0) {
    return {
      hasSchedule: false,
      isVerified: anyVerified,
      displaySchedule: isUrdu ? 'ہسپتال ڈیسک سے رابطہ کریں' : 'Consult Hospital Desk',
      exceptionNote,
      summaryDays: combinedDays || (isUrdu ? 'بذریعہ اپوائنٹمنٹ' : 'By Appointment'),
      summaryTimings: isUrdu ? 'ہسپتال ڈیسک سے رابطہ کریں' : 'Consult Hospital Desk',
    }
  }

  return {
    hasSchedule: true,
    isVerified: anyVerified,
    displaySchedule: parts.join(' | '),
    exceptionNote,
    summaryDays: combinedDays || (isUrdu ? 'بذریعہ اپوائنٹمنٹ' : 'By Appointment'),
    summaryTimings: combinedTimings || (isUrdu ? 'ہسپتال ڈیسک سے رابطہ کریں' : 'Consult Hospital Desk'),
  }
}
