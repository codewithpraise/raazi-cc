const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/lib/business-logic/doctor-schedule-resolver.ts';
let code = fs.readFileSync(path, 'utf8');

// 1. Add weeklyTimingDisplay to interface
code = code.replace(
  `  /** Whether the doctor has an active clinic session today in PKT */
  hasScheduleToday: boolean`,
  `  /** Whether the doctor has an active clinic session today in PKT */
  hasScheduleToday: boolean
  /** Formatted weekly schedule with days and timings (e.g. "Mon-Fri · 04:00 PM – 07:00 PM") */
  weeklyTimingDisplay: string | null`
);

// 2. Add formatDaysSummary and formatTime12h helper functions
const helpers = `
const CANONICAL_DAYS: DayAbbr[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

/**
 * Formats a list of day tokens into a clean, properly cased summary range:
 * e.g. Mon-Fri, Mon-Sat, Mon-Thu, Wed, Thu, Sat, Mon, Fri, Daily
 */
export function formatDaysSummary(rawDays: (string | DayAbbr)[], isUrdu = false): string {
  if (!rawDays || rawDays.length === 0) return ''
  const set = new Set<DayAbbr>()
  for (const d of rawDays) {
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
    return isUrdu ? 'پیر تا ہفتہ' : 'Mon-Sat'
  }
  // Mon to Fri (5 days)
  if (sorted.length === 5 && !set.has('sat') && !set.has('sun')) {
    return isUrdu ? 'پیر تا جمعہ' : 'Mon-Fri'
  }
  // Mon to Thu (4 days)
  if (sorted.length === 4 && set.has('mon') && set.has('tue') && set.has('wed') && set.has('thu')) {
    return isUrdu ? 'پیر تا جمعرات' : 'Mon-Thu'
  }

  // Check if sorted forms any other contiguous range >= 3 days
  const indices = sorted.map(d => CANONICAL_DAYS.indexOf(d))
  let isContiguous = true
  for (let i = 0; i < indices.length - 1; i++) {
    if (indices[i + 1] !== indices[i] + 1) {
      isContiguous = false
      break
    }
  }

  if (isContiguous && sorted.length >= 3) {
    const first = sorted[0]
    const last = sorted[sorted.length - 1]
    const firstLabel = isUrdu ? DAY_NAMES_UR[first].short : DAY_NAMES_EN[first].short
    const lastLabel = isUrdu ? DAY_NAMES_UR[last].short : DAY_NAMES_EN[last].short
    return isUrdu ? \`\${firstLabel} تا \${lastLabel}\` : \`\${firstLabel}-\${lastLabel}\`
  }

  // Mon-Thu, Sat
  if (sorted.length === 5 && set.has('mon') && set.has('tue') && set.has('wed') && set.has('thu') && set.has('sat')) {
    return isUrdu ? 'پیر تا جمعرات، ہفتہ' : 'Mon-Thu, Sat'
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
  if (/^\\d{1,2}:\\d{2}\\s*(am|pm)$/i.test(clean)) {
    return clean.toUpperCase()
  }
  const match24 = clean.match(/^(\\d{1,2}):(\\d{2})(?::\\d{2})?$/)
  if (match24) {
    let hours = parseInt(match24[1], 10)
    const mins = match24[2]
    const ampm = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12 || 12
    return \`\${String(hours).padStart(2, '0')}:\${mins} \${ampm}\`
  }
  return clean
}
`;

// Insert helpers right after resolveDayToken and expandDayRange
code = code.replace(
  'function expandDayRange(start: DayAbbr, end: DayAbbr): DayAbbr[] {',
  helpers + '\nfunction expandDayRange(start: DayAbbr, end: DayAbbr): DayAbbr[] {'
);

fs.writeFileSync(path, code, 'utf8');
console.log('Helpers added to doctor-schedule-resolver.ts');

