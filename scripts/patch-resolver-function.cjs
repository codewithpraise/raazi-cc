const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/lib/business-logic/doctor-schedule-resolver.ts';
let code = fs.readFileSync(path, 'utf8');

// Replace the entire resolveDoctorScheduleForDate function with the updated version that computes weeklyTimingDisplay
const startMarker = 'export function resolveDoctorScheduleForDate(';
const endMarker = '/**\n * Formats a Date to a YYYY-MM-DD string';

const startIndex = code.indexOf(startMarker);
const endIndex = code.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
  console.error('Markers not found in doctor-schedule-resolver.ts');
  process.exit(1);
}

const newFunction = `export function resolveDoctorScheduleForDate(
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

  // 1. Check doctor-level active status tags first (e.g. On Leave, OT Day)
  const activeDoctorTags = resolveActiveStatusTags(docAny.statusTags, docAny.updatedAt, baseDate)
  if (activeDoctorTags.includes('on_leave')) {
    const text = isUrdu ? 'چھٹی پر' : 'On Leave'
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

  // 2. Check structured opdSchedule array
  let opdScheduleRows: any[] = []
  if (Array.isArray(docAny.opdSchedule)) {
    opdScheduleRows = docAny.opdSchedule
  } else if (typeof docAny.opdSchedule === 'string' && docAny.opdSchedule.trim()) {
    try {
      const parsed = JSON.parse(docAny.opdSchedule)
      if (Array.isArray(parsed)) opdScheduleRows = parsed
    } catch {}
  }

  const getRowStatusType = (row: any): 'ot_day' | 'on_leave' | 'call_before_visit' | 'by_appointment' | null => {
    const note = (row.scheduleNote || '').toLowerCase().trim()
    const start = (row.startTime || '').toLowerCase().trim()
    if (note === 'ot_day' || start === 'ot day' || note.includes('ot day') || note.includes('operation theater')) return 'ot_day'
    if (note === 'on_leave' || start === 'on leave' || note.includes('on leave')) return 'on_leave'
    if (note === 'call_before_visit' || start === 'call before visit' || note.includes('call before')) return 'call_before_visit'
    if (note === 'by_appointment' || start === 'by appointment' || note.includes('appointment')) return 'by_appointment'
    return null
  }

  const validScheduleRows = opdScheduleRows.filter((row) => {
    if (!Array.isArray(row.days) || row.days.length === 0) return false
    const hasTimings = Boolean(row.startTime?.trim() && row.endTime?.trim() && !getRowStatusType(row))
    const hasStatus = Boolean(getRowStatusType(row))
    return hasTimings || hasStatus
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
      if (st === 'ot_day') return \`\${daysStr} · \${isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'}\`
      if (st === 'on_leave') return \`\${daysStr} · \${isUrdu ? 'چھٹی پر' : 'On Leave'}\`
      if (st === 'call_before_visit') return \`\${daysStr} · \${isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit'}\`
      if (st === 'by_appointment') return \`\${daysStr} · \${isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only'}\`

      const start12 = formatTime12h(row.startTime)
      const end12 = formatTime12h(row.endTime)
      const timeStr = isUrdu
        ? \`\${toUrduDigits(start12)} تا \${toUrduDigits(end12)}\`
        : \`\${start12} – \${end12}\`
      return \`\${daysStr} · \${timeStr}\`
    })
    const fullScheduleSummary = fullSummaryParts.join(' | ')

    // Check if today is a special day status (OT Day, On Leave, etc.)
    const statusShift = todayShifts.find(r => Boolean(getRowStatusType(r)))
    if (statusShift) {
      const st = getRowStatusType(statusShift)
      const text = st === 'ot_day' ? (isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day')
        : st === 'on_leave' ? (isUrdu ? 'چھٹی پر' : 'On Leave')
        : st === 'call_before_visit' ? (isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit')
        : (isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only')

      return {
        hasScheduleToday: true,
        todayTimingDisplay: text,
        weeklyTimingDisplay: text,
        todayDayDisplay: dayLabel,
        currentDayKey,
        fullScheduleSummary,
        hasAnyConfiguredSchedule: true,
        statusType: st,
      }
    }

    // Build weekly timing display across all valid regular shifts
    const regularShifts = validScheduleRows.filter(r => !getRowStatusType(r) && r.startTime && r.endTime)
    const timingParts: string[] = []

    regularShifts.forEach((row) => {
      const daysLabel = formatDaysSummary(row.days, isUrdu)
      const start12 = formatTime12h(row.startTime)
      const end12 = formatTime12h(row.endTime)
      if (!start12 || !end12) return

      const timeRange = isUrdu
        ? \`\${toUrduDigits(start12)} تا \${toUrduDigits(end12)}\`
        : \`\${start12} – \${end12}\`

      timingParts.push(\`\${daysLabel} · \${timeRange}\`)
    })

    let weeklyTimingDisplay: string | null = null
    if (timingParts.length === 1) {
      weeklyTimingDisplay = timingParts[0]
    } else if (timingParts.length > 1) {
      // Check if all shifts have identical days (e.g. Mon-Sat 08:00 AM-10:00 AM & 08:00 PM-10:00 PM)
      const dayPrefixes = timingParts.map(p => p.split(' · ')[0])
      if (dayPrefixes.every(p => p === dayPrefixes[0])) {
        const times = timingParts.map(p => p.split(' · ')[1])
        weeklyTimingDisplay = \`\${dayPrefixes[0]} · \${times.join(isUrdu ? ' اور ' : ' & ')}\`
      } else {
        weeklyTimingDisplay = timingParts.join(isUrdu ? ' | ' : ' | ')
      }
    }

    if (weeklyTimingDisplay) {
      return {
        hasScheduleToday: true,
        todayTimingDisplay: weeklyTimingDisplay,
        weeklyTimingDisplay,
        todayDayDisplay: dayLabel,
        currentDayKey,
        fullScheduleSummary,
        hasAnyConfiguredSchedule: true,
      }
    }
  }

  // 3. Check fallback displayDays & displayTimings strings
  const daysStr = (docAny.displayDays || docAny.days || '').trim()
  const timingsStr = (docAny.displayTimings || docAny.timings || '').trim()

  if (!daysStr || !timingsStr) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      weeklyTimingDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
    }
  }

  // Keywords that indicate no actual timing is configured
  const unconfiguredKeywords = [
    'call before visit',
    'call to confirm',
    'pending',
    'consult hospital desk',
    'ot schedule only',
    'on-call',
    'not provided',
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
      weeklyTimingDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
    }
  }

  // Must have a real timing indicator: digits or am/pm
  const hasTimeIndicator = /\\d{1,2}(:\\d{2})?\\s*(am|pm|صبح|شام|–|-|\\sto\\s)/i.test(timingsStr)
  if (!hasTimeIndicator) {
    return {
      hasScheduleToday: false,
      todayTimingDisplay: null,
      weeklyTimingDisplay: null,
      todayDayDisplay: null,
      currentDayKey,
      fullScheduleSummary: null,
      hasAnyConfiguredSchedule: false,
    }
  }

  const configuredDayKeys = parseDaysStringToDayKeys(daysStr)
  const daysLabel = configuredDayKeys.length > 0 ? formatDaysSummary(configuredDayKeys, isUrdu) : daysStr

  let cleanTimings = timingsStr
  const matchRange = timingsStr.match(/^(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?)\\s*(?:-|–|to|تا)\\s*(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?)$/i)
  if (matchRange) {
    const s = formatTime12h(matchRange[1])
    const e = formatTime12h(matchRange[2])
    cleanTimings = isUrdu ? \`\${toUrduDigits(s)} تا \${toUrduDigits(e)}\` : \`\${s} – \${e}\`
  }

  const fullSummary = cleanTimings.toLowerCase().startsWith(daysLabel.toLowerCase()) ? cleanTimings : \`\${daysLabel} · \${cleanTimings}\`

  return {
    hasScheduleToday: true,
    todayTimingDisplay: fullSummary,
    weeklyTimingDisplay: fullSummary,
    todayDayDisplay: dayLabel,
    currentDayKey,
    fullScheduleSummary: fullSummary,
    hasAnyConfiguredSchedule: true,
  }
}
\n`;

code = code.slice(0, startIndex) + newFunction + code.slice(endIndex);
fs.writeFileSync(path, code, 'utf8');
console.log('Successfully patched resolveDoctorScheduleForDate in doctor-schedule-resolver.ts');

