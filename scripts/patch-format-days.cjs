const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/lib/business-logic/doctor-schedule-resolver.ts';
let code = fs.readFileSync(path, 'utf8');

const target = `export function formatDaysSummary(rawDays: (string | DayAbbr)[], isUrdu = false): string {
  if (!rawDays || rawDays.length === 0) return ''
  const set = new Set<DayAbbr>()
  for (const d of rawDays) {
    const key = resolveDayToken(String(d))
    if (key) set.add(key)
  }
  if (set.size === 0) return ''`;

const replacement = `export function formatDaysSummary(rawDays: any, isUrdu = false): string {
  if (!rawDays) return ''
  let dayList: any[] = []
  if (Array.isArray(rawDays)) {
    dayList = rawDays
  } else if (typeof rawDays === 'string') {
    dayList = rawDays.replace(/[{}"'\\[\\]]/g, '').split(',').map(s => s.trim()).filter(Boolean)
  }
  if (dayList.length === 0) return ''

  const set = new Set<DayAbbr>()
  for (const d of dayList) {
    const key = resolveDayToken(String(d))
    if (key) set.add(key)
  }
  if (set.size === 0) return ''`;

code = code.replace(target, replacement);
fs.writeFileSync(path, code, 'utf8');
console.log('Successfully updated formatDaysSummary in doctor-schedule-resolver.ts');

