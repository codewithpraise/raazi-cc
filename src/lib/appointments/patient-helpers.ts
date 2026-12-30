/**
 * Al-Khidmat Raazi Hospital — Zero-Bloat Patient Helpers
 *  - .ics calendar export (RFC 5545)
 *  - WhatsApp pre-filled bilingual share link (family-friendly)
 *  - Building wayfinding resolver (staff overrides merged with verified locations.ts URLs; never fabricates R-11)
 *  - Grounded pre-visit "What to Bring" checklist (Pakistan hospital reality)
 */

import { getCampusBlockByCode } from '@/lib/data/locations'
import { getBuildingMeta, type BuildingTokenConfig, type TokenConfig } from './buildings-types'

export interface VerifiedBuildingWayfinding {
  code: string
  nameEn: string
  nameUr: string
  addressEn: string
  addressUr: string
  phone: string
  mapsUrl: string
  nearestGate: string
  parkingNote: string
  wheelchairAccess: boolean
  wheelchairNote: string
  hoursEn: string
  hoursUr: string
  tokenCutoffEn: string
  tokenCutoffUr: string
  breakNoteEn: string
  breakNoteUr: string
  alertBannerEn: string
  alertBannerUr: string
  bookingPaused: boolean
  pauseNoteEn: string
  pauseNoteUr: string
  hasEmergency247: boolean
  isConfirmed: boolean
}

export function getVerifiedBuildingWayfinding(
  code?: string | null,
  tokenConfig?: TokenConfig | null
): VerifiedBuildingWayfinding | null {
  const c = String(code || '').toUpperCase().trim()
  if (!c) return null
  const custom: BuildingTokenConfig | undefined = tokenConfig ? getBuildingMeta(tokenConfig, c) : undefined
  const repo = getCampusBlockByCode(c)
  if (!custom && !repo) return null

  const mapsUrl = (custom?.mapsUrl || repo?.mapsUrl || '').trim()
  return {
    code: c,
    nameEn: custom?.nameEn || repo?.nameEn || `Al-Khidmat Raazi Hospital (${c})`,
    nameUr: custom?.nameUr || repo?.nameUr || `الخدمت رازی ہسپتال (${c})`,
    addressEn: custom?.addressEn || repo?.addressEn || 'Chandni Chowk, Satellite Town, Rawalpindi',
    addressUr: custom?.addressUr || repo?.addressUr || 'چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی',
    phone: custom?.phone || repo?.phone || '051-111-122-333',
    mapsUrl,
    nearestGate: custom?.nearestGate || '',
    parkingNote: custom?.parkingNote || '',
    wheelchairAccess: custom ? custom.wheelchairAccess : true,
    wheelchairNote: custom?.wheelchairNote || '',
    hoursEn: custom?.hoursEn || '',
    hoursUr: custom?.hoursUr || '',
    tokenCutoffEn: custom?.tokenCutoffEn || '',
    tokenCutoffUr: custom?.tokenCutoffUr || '',
    breakNoteEn: custom?.breakNoteEn || '',
    breakNoteUr: custom?.breakNoteUr || '',
    alertBannerEn: custom?.alertBannerEn || '',
    alertBannerUr: custom?.alertBannerUr || '',
    bookingPaused: Boolean(custom?.bookingPaused),
    pauseNoteEn: custom?.pauseNoteEn || '',
    pauseNoteUr: custom?.pauseNoteUr || '',
    hasEmergency247: Boolean(custom?.hasEmergency247 ?? repo?.hasEmergency247),
    isConfirmed: Boolean(mapsUrl || (custom?.isConfirmed ?? repo?.isConfirmed)),
  }
}

function escapeIcsText(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export interface CalendarInviteInput {
  reference: string
  tokenNumber?: string | null
  status?: string
  doctorName: string
  departmentName: string
  startTimeIso: string
  endTimeIso?: string
  buildingCode?: string | null
  buildingName?: string | null
  roomNumber?: string | null
  mapsUrl?: string | null
  graceMinutes?: number
  prepNote?: string | null
}

export function buildAppointmentIcs(input: CalendarInviteInput): string {
  const start = new Date(input.startTimeIso)
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start
  const endCandidate = input.endTimeIso ? new Date(input.endTimeIso) : null
  const validEnd =
    endCandidate && !Number.isNaN(endCandidate.getTime()) && endCandidate.getTime() > validStart.getTime()
      ? endCandidate
      : new Date(validStart.getTime() + 30 * 60 * 1000)

  const isConfirmed = Boolean(input.tokenNumber) && input.status !== 'pending_confirmation' && input.status !== 'expired' && input.status !== 'rejected'
  const locParts = [
    input.buildingCode ? `${input.buildingCode}` : '',
    input.buildingName || 'Al-Khidmat Raazi Hospital',
    input.roomNumber || '',
    'Chandni Chowk, Satellite Town, Rawalpindi',
  ].filter(Boolean)

  const descLines = [
    isConfirmed ? `Token: ${input.tokenNumber}` : `Status: Pending Acceptance (No token issued yet)`,
    `Reference: ${input.reference}`,
    `Doctor: ${input.doctorName}`,
    `Department: ${input.departmentName}`,
    isConfirmed
      ? `Arrive 15 min early (grace window: ${input.graceMinutes || 15} min).`
      : 'Check tracking page in a few minutes to confirm reception acceptance before visiting.',
    'Bring: Original CNIC/B-Form, old prescriptions, lab reports & medicine list.',
    input.prepNote ? `Clinic Note: ${input.prepNote}` : '',
    input.mapsUrl ? `Google Maps: ${input.mapsUrl}` : '',
    'Helpline: 051-111-122-333',
  ].filter(Boolean)

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Alkhidmat Raazi Hospital//OPD Appointment//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(input.reference)}@alkhidmatraazi.com`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(validStart)}`,
    `DTEND:${formatIcsUtc(validEnd)}`,
    `SUMMARY:${escapeIcsText(`OPD: ${input.doctorName}${isConfirmed ? ` (Token ${input.tokenNumber})` : ' (Pending Confirmation)'}`)}`,
    `LOCATION:${escapeIcsText(locParts.join(' · '))}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    `STATUS:${isConfirmed ? 'CONFIRMED' : 'TENTATIVE'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function downloadAppointmentIcs(input: CalendarInviteInput): void {
  if (typeof window === 'undefined') return
  const content = buildAppointmentIcs(input)
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `raazi-opd-${(input.reference || 'appointment').replace(/[^A-Za-z0-9-]/g, '')}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function buildWhatsAppShareUrl(opts: {
  reference: string
  tokenNumber?: string | null
  status?: string
  doctorName: string
  departmentName: string
  appointmentDate: string
  timeLabel: string
  buildingCode?: string | null
  buildingName?: string | null
  mapsUrl?: string | null
  trackingUrl?: string | null
  graceMinutes?: number
  locale?: string
}): string {
  const isUrdu = opts.locale === 'ur'
  const isAccepted = Boolean(opts.tokenNumber) && opts.status !== 'pending_confirmation' && opts.status !== 'expired' && opts.status !== 'rejected'
  const lines = isUrdu
    ? [
        isAccepted
          ? `*الخدمت رازی ہسپتال راولپنڈی — او پی ڈی ٹوکن*`
          : `*الخدمت رازی ہسپتال راولپنڈی — اپوائنٹمنٹ درخواست (زیرِ جائزہ)*`,
        isAccepted
          ? `ٹوکن نمبر: *${opts.tokenNumber}*`
          : `کیفیت: عملے کی منظوری کا انتظار ہے (ٹوکن ابھی جاری نہیں ہوا)`,
        `ریفرنس: ${opts.reference}`,
        `ڈاکٹر: ${opts.doctorName} (${opts.departmentName})`,
        `تاریخ و وقت: ${opts.appointmentDate} · ${opts.timeLabel}`,
        opts.buildingCode ? `بلڈنگ: ${opts.buildingCode}${opts.buildingName ? ` — ${opts.buildingName}` : ''}` : '',
        isAccepted
          ? `ہدایت: وقت سے ۱۵ منٹ پہلے تشریف لائیں (اصل شناختی کارڈ/ب فارم اور پرانی رپورٹس ساتھ لائیں)۔`
          : `برائے مہربانی چند منٹ بعد لائیو لنک پر منظوری چیک کریں۔`,
        opts.mapsUrl ? `گوگل میپس: ${opts.mapsUrl}` : '',
        opts.trackingUrl ? `لائیو ٹریکنگ: ${opts.trackingUrl}` : '',
        `ہیلپ لائن: 051-111-122-333`,
      ]
    : [
        isAccepted
          ? `*Al-Khidmat Raazi Hospital Rawalpindi — OPD Token*`
          : `*Al-Khidmat Raazi Hospital Rawalpindi — Booking Request (Pending)*`,
        isAccepted
          ? `Token: *${opts.tokenNumber}*`
          : `Status: Awaiting Reception Acceptance (Token not issued yet)`,
        `Reference: ${opts.reference}`,
        `Doctor: ${opts.doctorName} (${opts.departmentName})`,
        `When: ${opts.appointmentDate} · ${opts.timeLabel}`,
        opts.buildingCode ? `Building: ${opts.buildingCode}${opts.buildingName ? ` — ${opts.buildingName}` : ''}` : '',
        isAccepted
          ? `Note: Arrive 15 min early (grace window: ${opts.graceMinutes || 15} min). Bring original CNIC/B-Form & old reports.`
          : `Check the live status link in a few minutes to see if reception accepted your request.`,
        opts.mapsUrl ? `Directions: ${opts.mapsUrl}` : '',
        opts.trackingUrl ? `Live Status: ${opts.trackingUrl}` : '',
        `Helpline: 051-111-122-333`,
      ]
  return `https://wa.me/?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`
}

export function getPreVisitChecklist(isUrdu: boolean): Array<{ id: string; text: string }> {
  if (isUrdu) {
    return [
      { id: 'cnic', text: 'اصل شناختی کارڈ یا ب فارم (کم عمر بچوں کے لیے والد/سرپرست کا شناختی کارڈ)' },
      { id: 'mrn', text: 'سابقہ ایم آر نمبر یا پرانی پرچی (اس نسخے پر ٹیسٹ ۷ دن میں اسی پرچی پر دکھائے جا سکتے ہیں)' },
      { id: 'reports', text: 'پرانی لیب رپورٹس، ایکسرے، الٹراساؤنڈ اور سابقہ نسخہ جات' },
      { id: 'meds', text: 'موجودہ استعمال ہونے والی ادویات کے پتے یا موبائل میں ان کی صاف تصاویر' },
      { id: 'comfort', text: 'چشمہ، سماعت کا آلہ، اور بزرگ مریضوں کے لیے ہلکی چادر یا ضروری سوالات کی فہرست' },
    ]
  }
  return [
    { id: 'cnic', text: 'Original CNIC or B-Form (parent/guardian CNIC for patients under 18)' },
    { id: 'mrn', text: 'Previous MR # or old slip (prescribed tests may be reviewed within 7 days on the same slip)' },
    { id: 'reports', text: 'Prior lab reports, X-rays, scans, and previous prescriptions' },
    { id: 'meds', text: 'Current medicine strips/bottles — or clear phone photos of their labels' },
    { id: 'comfort', text: 'Reading glasses, hearing aid, warm shawl for AC clinics & a short list of questions' },
  ]
}

export const ACCESSIBILITY_OPTIONS = [
  { key: 'wheelchair', en: 'Wheelchair at gate', ur: 'گیٹ پر وہیل چیئر درکار' },
  { key: 'senior_priority', en: 'Senior 60+ priority seating', ur: 'بزرگ (۶۰+) ترجیحی نشست' },
  { key: 'companion', en: 'Companion / family assisting', ur: 'تیماردار / اہل خانہ ہمراہ' },
  { key: 'hearing_visual', en: 'Hearing / visual assistance', ur: 'سماعت / بصارت معاونت' },
] as const

export type AccessibilityFlag = (typeof ACCESSIBILITY_OPTIONS)[number]['key']

export const PRIORITY_REASON_OPTIONS = [
  { key: 'senior_65', en: 'Senior 65+' },
  { key: 'wheelchair', en: 'Wheelchair / Mobility' },
  { key: 'pregnant', en: 'Pregnant Patient' },
  { key: 'clinical_urgent', en: 'Clinically Urgent' },
  { key: 'peds_infant', en: 'Infant / Sick Child' },
  { key: 'staff_referred', en: 'Doctor / Desk Referral' },
] as const
