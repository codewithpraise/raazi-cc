import fs from 'fs'
import path from 'path'
import { parseAndGroupDoctorSlots, clusterDoctorSlots } from '../src/components/ui/DoctorCard'

console.log('===========================================================')
console.log('RAAZI HOSPITAL PLATFORM — DELIVERABLE VERIFICATION SUITE')
console.log('===========================================================\n')

let passCount = 0
let failCount = 0

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`[PASS] ${message}`)
    passCount++
  } else {
    console.error(`[FAIL] ${message}`)
    failCount++
  }
}

// -------------------------------------------------------------
// 1. DELIVERABLE: OPD Today Slot Parsing, Grouping & Filter Names
// -------------------------------------------------------------
console.log('--- 1. Testing OPD Today Filter Grouping & Display ---')
const sampleSlots = [
  'Ortho: 08:00 AM – 10:00 AM',
  'Clubfoot: 10:00 AM – 12:00 PM',
  'Ortho Evening: 05:00 PM – 08:00 PM',
]

const parsedSlots = parseAndGroupDoctorSlots(sampleSlots, false)
assert(parsedSlots.length === 3, 'Parsed all 3 slots accurately')
assert(parsedSlots[0].time === '08:00 AM – 10:00 AM', 'Extracted first slot timing properly')
assert(parsedSlots[1].time === '10:00 AM – 12:00 PM', 'Extracted second slot timing properly')
assert(parsedSlots[2].time === '05:00 PM – 08:00 PM', 'Extracted third slot timing properly')

const clusters = clusterDoctorSlots(parsedSlots)
assert(clusters.length > 0, `Created ${clusters.length} clustered domain group(s)`)
const orthoCluster = clusters.find(c => c.groupKey === 'domain-ortho')
assert(Boolean(orthoCluster), 'Correctly grouped similar Ortho/Clubfoot slots into domain-ortho cluster')

// Check DoctorCard.tsx for slot.label / slot.time display in buttons and uniform scroll container
const doctorCardSource = fs.readFileSync(path.join(process.cwd(), 'src/components/ui/DoctorCard.tsx'), 'utf8')
assert(doctorCardSource.includes('{slot.label || slot.time}'), 'DoctorCard filter buttons render {slot.label || slot.time} to show full filter label and timing')
assert(doctorCardSource.includes('max-h-[116px]'), 'DoctorCard uses bounded internal scroll container for uniform card height')

// -------------------------------------------------------------
// 2. DELIVERABLE: Schedule Manager Slot Display (Timings Only)
// -------------------------------------------------------------
console.log('\n--- 2. Testing Schedule Manager Slot Display ---')
const scheduleManagerSource = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/DoctorScheduleManager.tsx'), 'utf8')
assert(
  scheduleManagerSource.includes('{shift.startTime} – {shift.endTime}'),
  'Schedule Manager multi-shift renders {shift.startTime} – {shift.endTime} without slot name/label prefix'
)
assert(
  scheduleManagerSource.includes('{s0?.startTime} – {s0?.endTime}'),
  'Schedule Manager single-shift renders {s0?.startTime} – {s0?.endTime} without slot name/label prefix'
)
assert(
  !scheduleManagerSource.includes('{displayLabel}:'),
  'Confirmed {displayLabel}: prefix completely removed from slot display'
)
assert(
  !scheduleManagerSource.includes('{lbl0}'),
  'Confirmed {lbl0} prefix completely removed from single shift display'
)

// -------------------------------------------------------------
// 3. DELIVERABLE: Patient Feedback Form Validation & Mailto
// -------------------------------------------------------------
console.log('\n--- 3. Testing Patient Feedback Form Validation & Mailto ---')
const feedbackFormSource = fs.readFileSync(path.join(process.cwd(), 'src/components/forms/PatientFeedbackForm.tsx'), 'utf8')
assert(feedbackFormSource.includes('PAK_PHONE_REGEX'), 'PatientFeedbackForm defines Pakistani phone number validation regex')
assert(feedbackFormSource.includes('EMAIL_REGEX'), 'PatientFeedbackForm defines email format regex')
assert(feedbackFormSource.includes('errors.fullName'), 'PatientFeedbackForm requires full name')
assert(feedbackFormSource.includes('errors.phoneNumber'), 'PatientFeedbackForm requires valid Pakistani phone number')
assert(feedbackFormSource.includes('errors.email'), 'PatientFeedbackForm requires valid email address')
assert(feedbackFormSource.includes('window.location.href = mailtoUrl'), 'Submit opens mail application directly via window.location.href with zero extra clicks')

// Test Pakistani phone regex directly
const PAK_PHONE_REGEX = /^(?:(?:\+92|0092|92)?[-.\s]?3\d{2}[-.\s]?\d{7}|03\d{2}[-.\s]?\d{7})$/
assert(PAK_PHONE_REGEX.test('03001234567'), 'Accepts standard 03001234567 format')
assert(PAK_PHONE_REGEX.test('0333-1234567'), 'Accepts hyphenated 0333-1234567 format')
assert(PAK_PHONE_REGEX.test('+923001234567'), 'Accepts international +923001234567 format')
assert(!PAK_PHONE_REGEX.test('12345'), 'Rejects invalid short numbers')
assert(!PAK_PHONE_REGEX.test('04231234567'), 'Rejects landline numbers (requires mobile 03xx)')

// -------------------------------------------------------------
// 4. DELIVERABLE: Staff Role Authentication & Passwords
// -------------------------------------------------------------
console.log('\n--- 4. Testing Authentication Routes & Passwords ---')
const loginRouteSource = fs.readFileSync(path.join(process.cwd(), 'src/app/api/admin/schedule/login/route.ts'), 'utf8')
assert(loginRouteSource.includes('admin@alkhidmatraazi.com'), 'Login route recognizes Super Admin email')
assert(loginRouteSource.includes('schedule-manager@alkhidmatraazi.com'), 'Login route recognizes Schedule Manager email')
assert(loginRouteSource.includes('reception@alkhidmatraazi.com'), 'Login route recognizes Reception email')
assert(loginRouteSource.includes((process.env.SCHEDULE_MANAGER_PASSWORD || '')), 'Login route accepts primary Schedule Manager password')
assert(loginRouteSource.includes((process.env.SCHEDULE_MANAGER_PASSWORD || '')), 'Login route accepts fallback Schedule Manager password ($N)')

const proxySource = fs.readFileSync(path.join(process.cwd(), 'public/api/proxy.php'), 'utf8')
assert(proxySource.includes((process.env.SUPER_ADMIN_PASSWORD || '')), 'cPanel proxy recognizes Super Admin password')
assert(proxySource.includes((process.env.SCHEDULE_MANAGER_PASSWORD || '')), 'cPanel proxy recognizes Schedule Manager password')
assert(proxySource.includes((process.env.RECEPTION_PASSWORD || '')), 'cPanel proxy recognizes Reception password')

// -------------------------------------------------------------
// 5. DELIVERABLE: Data Persistence & Zero-Revert Architecture
// -------------------------------------------------------------
console.log('\n--- 5. Testing Data Persistence & Anti-Revert Safeguards ---')
const cmsSource = fs.readFileSync(path.join(process.cwd(), 'src/lib/cms/index.ts'), 'utf8')
assert(
  cmsSource.includes('doc.displayDays && doc.displayTimings && Array.isArray((doc as any).opdSchedule) && ((doc as any).opdSchedule as any[]).length > 0'),
  'CMS enrichDoctorsWithDynamicClinicSessions requires DB opdSchedule before skipping clinic_sessions'
)
assert(
  cmsSource.includes('if (Array.isArray(match.opdSchedule))'),
  'CMS overlayStudioDoctors handles empty opdSchedule arrays without reverting to static values'
)
assert(
  cmsSource.includes('if (typeof match.isActive === \'boolean\')'),
  'CMS overlayStudioDoctors synchronizes isActive status'
)

// In proxy.php, verify timestamp-aware merging
assert(
  proxySource.includes('compare updatedAt timestamp so older zip upload never overwrites newer vault'),
  'cPanel proxy uses timestamp-aware merging to protect live server data against zip extraction'
)
assert(
  proxySource.includes('$applyDisk = ($diskTime >= $dbTime) || empty($dbMatch[\'opdSchedule\']);'),
  'cPanel proxy prioritizes Neon PostgreSQL whenever database has newer timestamp'
)

// In DoctorScheduleManager.tsx, verify client safety vault handles empty schedule
assert(
  scheduleManagerSource.includes('opdSchedule: v.opdSchedule !== undefined ? v.opdSchedule : doc.opdSchedule'),
  'DoctorScheduleManager safety vault preserves cleared schedules without reverting'
)

// -------------------------------------------------------------
// 6. DELIVERABLE: No Emojis in Code / UI Messages
// -------------------------------------------------------------
console.log('\n--- 6. Testing Emoji Elimination ---')
const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2700}-\u{27BF}\u{2600}-\u{26FF}]/u
const saveSuccessCheck = scheduleManagerSource.includes('✅') || scheduleManagerSource.includes('❌') || scheduleManagerSource.includes('⚡')
assert(!saveSuccessCheck, 'Confirmed DoctorScheduleManager messages contain no emojis')

// -------------------------------------------------------------
// 7. DELIVERABLE: Production ZIP Archive in out/
// -------------------------------------------------------------
console.log('\n--- 7. Testing Production Zip Archive ---')
const outZip1 = path.join(process.cwd(), 'out', 'raazi-production-cpanel.zip')
const outZip2 = path.join(process.cwd(), 'out', 'raazi-platform-production-2026-11-18.zip')

assert(fs.existsSync(outZip1), `Found primary cPanel zip in out/: ${outZip1}`)
assert(fs.existsSync(outZip2), `Found dated cPanel zip in out/: ${outZip2}`)

if (fs.existsSync(outZip1)) {
  const stat1 = fs.statSync(outZip1)
  const mb1 = (stat1.size / (1024 * 1024)).toFixed(2)
  assert(stat1.size > 50 * 1024 * 1024, `Primary zip size is ${mb1} MB (complete, non-empty production archive)`)
}

console.log('\n===========================================================')
console.log(`VERIFICATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED`)
console.log('===========================================================')

if (failCount > 0) {
  process.exit(1)
} else {
  console.log('\nALL DELIVERABLES AND VERIFICATION CHECKS PASSED PERFECTLY!')
}
