'use client'

import { useState, useEffect, memo } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock, MapPin, Phone, X, Stethoscope, ChevronRight,
  ExternalLink, ShieldCheck, Award, Calendar
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Doctor } from '@/lib/data/doctors'
import { getDoctorCardImageUrl, hasDoctorPhoto } from '@/lib/data/doctor-card-map'
import { WHATSAPP_TIMINGS_CHANNEL_URL } from '@/lib/business-logic/hospital-config'
import {
  resolveDoctorScheduleForDate,
  getSlotStartMinutes,
  type ResolvedDailyDoctorSchedule,
} from '@/lib/business-logic/doctor-schedule-resolver'
import {
  extractVisibleSlotLabel,
  abbreviateClinicalLabel,
} from '@/lib/business-logic/schedule-status-and-labels'

export const HOD_DEPARTMENT_MAP: Record<string, { en: string; ur: string }> = {
  // Dr Khalil Ahmad
  'doc-khalil-ahmad': { en: 'Orthopaedics', ur: 'آرتھوپیڈکس' },
  'dr-khalil-ahmad': { en: 'Orthopaedics', ur: 'آرتھوپیڈکس' },
  'khalil-ahmad': { en: 'Orthopaedics', ur: 'آرتھوپیڈکس' },
  'doc-dr-khalil-ahmad': { en: 'Orthopaedics', ur: 'آرتھوپیڈکس' },

  // Dr Brig Riaz Anwar Bashir
  'doc-riaz-anwar-bashir': { en: 'General Surgery', ur: 'جنرل سرجری' },
  'dr-brig-riaz-anwar-bashir': { en: 'General Surgery', ur: 'جنرل سرجری' },
  'riaz-anwar-bashir': { en: 'General Surgery', ur: 'جنرل سرجری' },

  // Dr Naveed Butt
  'doc-dr-naveed-butt': { en: 'Paediatrics', ur: 'پیڈیاٹرکس' },
  'dr-naveed-butt': { en: 'Paediatrics', ur: 'پیڈیاٹرکس' },
  'naveed-butt': { en: 'Paediatrics', ur: 'پیڈیاٹرکس' },

  // Dr Raffia Shahid
  'doc-dr-raffia-shahid': { en: 'Obs & Gynae', ur: 'گائنی و زچہ و بچہ' },
  'dr-raffia-shahid': { en: 'Obs & Gynae', ur: 'گائنی و زچہ و بچہ' },
  'raffia-shahid': { en: 'Obs & Gynae', ur: 'گائنی و زچہ و بچہ' },

  // Dr Madiha Maryum Azam
  'doc-dr-madiha-maryum-azam': { en: 'Radiology', ur: 'ریڈیالوجی' },
  'dr-madiha-maryum-azam': { en: 'Radiology', ur: 'ریڈیالوجی' },
  'madiha-maryum-azam': { en: 'Radiology', ur: 'ریڈیالوجی' },

  // Dr Muhammad Saqib Butt
  'doc-dr-muhammad-saqib-butt': { en: 'Anaesthesiology', ur: 'اینستھیزیالوجی' },
  'dr-muhammad-saqib-butt': { en: 'Anaesthesiology', ur: 'اینستھیزیالوجی' },
  'muhammad-saqib-butt': { en: 'Anaesthesiology', ur: 'اینستھیزیالوجی' },
}

export function getHODDepartment(doctor: Doctor, isUrdu = false): string | null {
  if (!doctor.isHOD) return null
  const mapping = HOD_DEPARTMENT_MAP[doctor.id] || HOD_DEPARTMENT_MAP[doctor.slug]
  if (mapping) {
    return isUrdu ? mapping.ur : mapping.en
  }
  return isUrdu
    ? (doctor.displaySpecialtyUr || doctor.specialtyUr || '')
    : (doctor.displaySpecialtyEn || doctor.displaySpecialty || doctor.specialtyEn || '')
}

// Helper to parse and group multi-shift session slots by similarity
export interface ParsedDoctorSlot {
  originalIndex: number
  label: string
  time: string
  full: string
  groupKey: string
  groupLabel: string
  categoryType: 'domain' | 'shift'
}

export interface DoctorSlotCluster {
  groupKey: string
  groupLabel: string
  categoryType: 'domain' | 'shift'
  slots: ParsedDoctorSlot[]
}

function parseTimeHour(timeStr: string): { hour: number; isPm: boolean } | null {
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(am|pm|صبح|شام)?/i)
  if (!match || !match[1]) return null
  let hour = parseInt(match[1], 10)
  const meridian = (match[3] || '').toLowerCase()
  const isPm = meridian === 'pm' || meridian === 'شام'
  const isAm = meridian === 'am' || meridian === 'صبح'
  if (isPm && hour < 12) hour += 12
  if (isAm && hour === 12) hour = 0
  return { hour, isPm }
}

function inferShiftInfo(timeStr: string, isUrdu = false): { label: string; groupKey: string; groupLabel: string } {
  const parsed = parseTimeHour(timeStr)
  if (!parsed) {
    return {
      label: isUrdu ? 'کلینک شفٹ' : 'Clinic Shift',
      groupKey: 'shift-general',
      groupLabel: isUrdu ? 'کلینک کے اوقات' : 'Clinic Shifts',
    }
  }
  const h = parsed.hour
  if (h >= 5 && h < 12) {
    return {
      label: isUrdu ? 'صبح کا شفٹ' : 'Morning Shift',
      groupKey: 'shift-morning',
      groupLabel: isUrdu ? 'صبح کے اوقات' : 'Morning Shifts',
    }
  }
  if (h >= 12 && h < 17) {
    return {
      label: isUrdu ? 'دوپہر کا شفٹ' : 'Afternoon Shift',
      groupKey: 'shift-afternoon',
      groupLabel: isUrdu ? 'دوپہر کے اوقات' : 'Afternoon Shifts',
    }
  }
  if (h >= 17 && h < 22) {
    return {
      label: isUrdu ? 'شام کا شفٹ' : 'Evening Shift',
      groupKey: 'shift-evening',
      groupLabel: isUrdu ? 'شام کے اوقات' : 'Evening Shifts',
    }
  }
  return {
    label: isUrdu ? 'رات کا شفٹ' : 'Night Shift',
    groupKey: 'shift-night',
    groupLabel: isUrdu ? 'رات کے اوقات' : 'Night Shifts',
  }
}

function inferDomainInfo(text: string, isUrdu = false): { groupKey: string; groupLabel: string } | null {
  const clean = text.toLowerCase().trim()
  if (
    clean.includes('ortho') ||
    clean.includes('clubfoot') ||
    clean.includes('club foot') ||
    clean.includes('joint') ||
    clean.includes('bone') ||
    clean.includes('fracture') ||
    clean.includes('spine') ||
    clean.includes('آرتھو') ||
    clean.includes('جوڑ')
  ) {
    return {
      groupKey: 'domain-ortho',
      groupLabel: isUrdu ? 'آرتھوپیڈکس و جوڑ' : 'Orthopedics & Joint',
    }
  }
  if (
    clean.includes('pain') ||
    clean.includes('anesthe') ||
    clean.includes('anaesthe') ||
    clean.includes('sedation') ||
    clean.includes('اینستھیزیا') ||
    clean.includes('درد')
  ) {
    return {
      groupKey: 'domain-pain',
      groupLabel: isUrdu ? 'پین مینجمنٹ و اینستھیزیا' : 'Pain Management & Anesthesia',
    }
  }
  if (
    clean.includes('peds') ||
    clean.includes('paed') ||
    clean.includes('child') ||
    clean.includes('neonat') ||
    clean.includes('infant') ||
    clean.includes('اطفال') ||
    clean.includes('بچے')
  ) {
    return {
      groupKey: 'domain-pediatric',
      groupLabel: isUrdu ? 'امراض اطفال' : 'Pediatrics & Child Health',
    }
  }
  if (
    clean.includes('gyn') ||
    clean.includes('obs') ||
    clean.includes('maternal') ||
    clean.includes('fertility') ||
    clean.includes('women') ||
    clean.includes('گائنی') ||
    clean.includes('زچہ و بچہ')
  ) {
    return {
      groupKey: 'domain-gynae',
      groupLabel: isUrdu ? 'گائنی و زچہ و بچہ' : 'Obstetrics & Gynecology',
    }
  }
  if (clean.includes('cardio') || clean.includes('heart') || clean.includes('دل')) {
    return {
      groupKey: 'domain-cardio',
      groupLabel: isUrdu ? 'امراض قلب' : 'Cardiology',
    }
  }
  if (clean.includes('eye') || clean.includes('ophth') || clean.includes('vision') || clean.includes('آنکھ')) {
    return {
      groupKey: 'domain-eye',
      groupLabel: isUrdu ? 'امراض چشم' : 'Ophthalmology',
    }
  }
  if (
    clean.includes('ent') ||
    clean.includes('ear') ||
    clean.includes('nose') ||
    clean.includes('throat') ||
    clean.includes('کان') ||
    clean.includes('ناک') ||
    clean.includes('گلا')
  ) {
    return {
      groupKey: 'domain-ent',
      groupLabel: isUrdu ? 'ناک، کان، گلا' : 'ENT',
    }
  }
  if (clean.includes('dental') || clean.includes('dent') || clean.includes('oral') || clean.includes('دانت')) {
    return {
      groupKey: 'domain-dental',
      groupLabel: isUrdu ? 'ڈینٹل سرجری' : 'Dental & Oral Surgery',
    }
  }
  if (clean.includes('skin') || clean.includes('derma') || clean.includes('cosmet') || clean.includes('جلد')) {
    return {
      groupKey: 'domain-derma',
      groupLabel: isUrdu ? 'امراض جلد' : 'Dermatology',
    }
  }
  if (
    clean.includes('surgery') ||
    clean.includes('surgical') ||
    clean.includes('operation') ||
    clean.includes('ot') ||
    clean.includes('سرجری')
  ) {
    return {
      groupKey: 'domain-surgery',
      groupLabel: isUrdu ? 'جنرل سرجری' : 'General Surgery',
    }
  }
  if (
    clean.includes('physician') ||
    clean.includes('medicine') ||
    clean.includes('internal') ||
    clean.includes('طبیب')
  ) {
    return {
      groupKey: 'domain-medicine',
      groupLabel: isUrdu ? 'جنرل میڈیسن' : 'General Medicine',
    }
  }
  return null
}

export function parseAndGroupDoctorSlots(slots: string[], isUrdu = false): ParsedDoctorSlot[] {
  if (!slots || slots.length === 0) return []

  const parsed: ParsedDoctorSlot[] = slots.map((slotStr, index) => {
    // Match optional custom label prefix before time: e.g. "Morning: 09:00 AM - 01:00 PM"
    const colonMatch = slotStr.match(/^([A-Za-z0-9\u0600-\u06FF\s&/().,-]+?):\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm|صبح|شام).+)$/i)
    let label = ''
    let time = slotStr.trim()

    if (colonMatch && colonMatch[1] && colonMatch[2]) {
      const candidateLabel = colonMatch[1].trim()
      time = colonMatch[2].trim()
      if (candidateLabel && isNaN(Number(candidateLabel))) {
        label = candidateLabel
      }
    }

    const domainInfo = inferDomainInfo(label || slotStr, isUrdu)
    let groupKey: string
    let groupLabel: string
    let categoryType: 'domain' | 'shift'

    if (domainInfo) {
      groupKey = domainInfo.groupKey
      groupLabel = domainInfo.groupLabel
      categoryType = 'domain'
      if (!label) {
        label = domainInfo.groupLabel
      }
    } else {
      const shiftInfo = inferShiftInfo(time, isUrdu)
      categoryType = 'shift'
      groupKey = shiftInfo.groupKey
      groupLabel = shiftInfo.groupLabel
      if (!label) {
        label = shiftInfo.label
      }
    }

    return {
      originalIndex: index,
      label,
      time,
      full: slotStr,
      groupKey,
      groupLabel,
      categoryType,
    }
  })

  // Disambiguate duplicate labels within the parsed list
  const labelCounts = new Map<string, number>()
  parsed.forEach((p) => {
    labelCounts.set(p.label, (labelCounts.get(p.label) || 0) + 1)
  })
  const labelOccurrence = new Map<string, number>()
  parsed.forEach((p) => {
    if ((labelCounts.get(p.label) || 0) > 1) {
      const occ = (labelOccurrence.get(p.label) || 0) + 1
      labelOccurrence.set(p.label, occ)
      p.label = `${p.label} ${occ}`
    }
  })

  // Group similar slots together while preserving group priority
  const groupMap = new Map<string, ParsedDoctorSlot[]>()
  for (const item of parsed) {
    if (!groupMap.has(item.groupKey)) {
      groupMap.set(item.groupKey, [])
    }
    groupMap.get(item.groupKey)!.push(item)
  }

  const result: ParsedDoctorSlot[] = []
  for (const group of groupMap.values()) {
    result.push(...group)
  }
  return result
}

export function clusterDoctorSlots(slots: ParsedDoctorSlot[]): DoctorSlotCluster[] {
  const map = new Map<string, DoctorSlotCluster>()
  for (const slot of slots) {
    if (!map.has(slot.groupKey)) {
      map.set(slot.groupKey, {
        groupKey: slot.groupKey,
        groupLabel: slot.groupLabel,
        categoryType: slot.categoryType,
        slots: [],
      })
    }
    map.get(slot.groupKey)!.slots.push(slot)
  }
  return Array.from(map.values())
}

export function getDoctorCardSpecialty(doctor: Doctor, isUrdu = false): string {
  const slug = (doctor.slug || '').toLowerCase().trim()
  const name = (doctor.name || '').toLowerCase().trim()
  const id = String(doctor.id || '').toLowerCase().trim()

  // Dr. Hidayat Ullah: Orthopedics & Clubfoot
  if (slug.includes('hidayat') || name.includes('hidayat') || id === '107' || id.includes('hidayat')) {
    return isUrdu ? 'ہڈی و جوڑ اور کلب فٹ' : 'Orthopedics & Clubfoot'
  }

  // Dr. Misbah Asghar: Anesthesiology & Pain Management
  if (slug.includes('misbah-asghar') || (name.includes('misbah') && name.includes('asghar')) || id === '11') {
    return isUrdu ? 'اینستھیزیالوجی اور پین مینجمنٹ' : 'Anesthesiology & Pain Management'
  }

  if (isUrdu) {
    return doctor.displaySpecialtyUr || doctor.specialtyUr || doctor.specialty || ''
  }
  return doctor.displaySpecialtyEn || doctor.displaySpecialty || doctor.specialtyEn || doctor.specialty || ''
}

export function formatDoctorDisplayName(doctor: Doctor, isUrdu = false): string {
  if (isUrdu) {
    let urName = doctor.displayNameUr || doctor.nameUr || ''
    if (!urName || urName.trim() === 'ڈاکٹر' || urName.trim().length <= 4) {
      urName = 'ماہر معالج'
    }
    const rank = (doctor.academicRank || '').toLowerCase()
    if ((rank.includes('associate') || urName.includes('ایسوسی ایٹ')) && !urName.startsWith('ایسوسی ایٹ پروفیسر')) {
      urName = urName.replace(/^(ڈاکٹر\s+)?/i, 'ایسوسی ایٹ پروفیسر ڈاکٹر ')
    } else if ((rank.includes('assistant') || urName.includes('اسسٹنٹ')) && !urName.startsWith('اسسٹنٹ پروفیسر')) {
      urName = urName.replace(/^(ڈاکٹر\s+)?/i, 'اسسٹنٹ پروفیسر ڈاکٹر ')
    } else if ((rank === 'professor' || urName.includes('پروفیسر')) && !urName.startsWith('پروفیسر')) {
      urName = urName.replace(/^(ڈاکٹر\s+)?/i, 'پروفیسر ڈاکٹر ')
    }
    return urName
  }

  let rawName = doctor.displayName || doctor.name || doctor.nameEn || ''
  if (!rawName || rawName.trim() === 'Dr.' || rawName.trim() === 'Dr' || rawName.trim().length <= 4) {
    rawName = doctor.cleanName ? `Dr ${doctor.cleanName}` : 'Specialist Consultant'
  }
  let name = rawName.replace(/^MS\s+/i, 'Ms ')
  const rank = (doctor.academicRank || '').toLowerCase()
  if ((rank.includes('associate') || name.toLowerCase().includes('asso prof')) && !name.startsWith('Asso Prof')) {
    name = name.replace(/^Dr\s+/i, 'Asso Prof Dr ')
  } else if ((rank.includes('assistant') || name.toLowerCase().includes('asst prof') || name.toLowerCase().includes('asst. prof')) && !name.startsWith('Asst. Prof')) {
    name = name.replace(/^Dr\s+/i, 'Asst. Prof Dr ')
  } else if ((rank === 'professor' || name.toLowerCase().includes('prof dr') || name.toLowerCase().includes('professor')) && !name.startsWith('Prof')) {
    name = name.replace(/^Dr\s+/i, 'Prof Dr ')
  }
  return name
}

export function getAcademicBadge(_doctor: Doctor, _isUrdu = false): string | null {
  // Academic ranks are embedded into doctor names per client mandate, tags strictly restricted to HOD, MS, and Specialist
  return null
}

export function hasConfiguredOpdSchedule(doctor: Doctor | any): boolean {
  if (!doctor) return false
  return resolveDoctorScheduleForDate(doctor).hasAnyConfiguredSchedule
}

export function formatDoctorCardTiming(doctor: Doctor, isUrdu = false): string {
  if (!doctor) return ''
  const resolved = resolveDoctorScheduleForDate(doctor, undefined, isUrdu)
  return resolved.weeklyTimingDisplay || resolved.todayTimingDisplay || resolved.fullScheduleSummary || ''
}

export function cleanTimingDisplay(str: string | null | undefined, operatingDays?: string | null): string {
  if (!str) return ''
  let cleaned = str.trim()

  // Normalize dashes between times to strictly have a space before and after: '09:00 AM – 01:00 PM'
  cleaned = cleaned
    .replace(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)\s*[–—\-]\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)/gi, '$1 – $2')
    .replace(/(\d{1,2}\s*(?:AM|PM|am|pm))\s*[–—\-]\s*(\d{1,2}\s*(?:AM|PM|am|pm))/gi, '$1 – $2')

  // If the string contains pipes from multi-shift entries (e.g. 'Fri · 07:00 PM – 10:00 PM | Wed, Thu · 09:00 AM – 01:00 PM')
  if (cleaned.includes(' | ')) {
    const segments = cleaned.split(' | ')
    const timeParts: string[] = []
    for (const seg of segments) {
      const segCleaned = cleanTimingDisplay(seg, operatingDays)
      if (segCleaned && !timeParts.includes(segCleaned)) {
        timeParts.push(segCleaned)
      }
    }
    timeParts.sort((a, b) => getSlotStartMinutes(a) - getSlotStartMinutes(b))
    if (timeParts.length > 0) {
      return timeParts.join(' & ')
    }
  }

  // 1. Strip internal verification or sheet annotations
  cleaned = cleaned
    .replace(/^(?:Consultant\s+Sheet|Data\s+Sheet|Sheet|Verified\s+Clinic\s+Session|Verified\s+Clinical\s+Session|Verified\s+Clinic|Verified\s+Session|Verified)[^:]*:\s*/i, '')
    .replace(/(?:Consultant\s+Sheet|Data\s+Sheet|Verified\s+Clinic\s+Session|Verified\s+Clinical\s+Session|Verified\s+Clinic|Verified\s+Session)[^:]*:\s*/gi, '')

  // 2. Strip room prefixes like '6):', '2):', '(R-2):', 'R-2:'
  cleaned = cleaned.replace(/^\s*(?:(?:\(?[rR]-?\d+\)?|\d+\)):\s*)+/i, '').trim()

  // 3. Strip leading day specs like 'Sun · ', 'Mon, Tue · ', 'Mon to Sat – ', 'Daily · '
  cleaned = cleaned.replace(/^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:\s*(?:to|–|-|,)\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))*|Daily)\s*[·•:–\-]\s*/i, '')

  // 4. Preserve intentional slot department/purpose label (`Label: 08:00 AM – 10:00 AM`) while stripping legacy noise
  let preservedLabel = ''
  const labelAndTimeMatch = cleaned.match(/^([^:\d][^:]{0,60}):\s*((?:0?[1-9]|1[0-2]):[0-5]\d\s*(?:AM|PM|am|pm).*|[0-2]?\d:[0-5]\d\s*(?:–|-|to)\s*[0-2]?\d:[0-5]\d.*)$/i)
  if (labelAndTimeMatch && labelAndTimeMatch[1] && labelAndTimeMatch[2]) {
    const candidateLabel = extractVisibleSlotLabel(labelAndTimeMatch[1], [labelAndTimeMatch[1]])
    if (candidateLabel) {
      preservedLabel = candidateLabel
      cleaned = labelAndTimeMatch[2].trim()
    } else {
      cleaned = labelAndTimeMatch[2].trim()
    }
  } else {
    // Extract pure time starting from the first valid time pattern (handles noise like '6):', 'OPD Today: 6):')
    const timeStartMatch = cleaned.match(/(?:^|[^\d])((?:0?[1-9]|1[0-2]):[0-5]\d\s*(?:AM|PM|am|pm)(?:.*))/i)
    const matched1 = timeStartMatch ? timeStartMatch[1] : undefined
    if (matched1) {
      cleaned = matched1.trim()
    } else {
      // Fallback: 24-hr time range like '09:00 - 13:00'
      const time24Match = cleaned.match(/(?:^|[^\d])([0-2]?\d:[0-5]\d\s*(?:–|-|to)\s*[0-2]?\d:[0-5]\d.*)/i)
      const matched2 = time24Match ? time24Match[1] : undefined
      if (matched2) {
        cleaned = matched2.trim()
      }
    }
  }

  // 5. Strip trailing notes in parentheses like '(R-2)' or room tags
  cleaned = cleaned.replace(/\s*\([^)]{1,20}\)\s*$/, '').trim()

  // 6. If operatingDays is provided, strip any duplicate leading days
  if (operatingDays) {
    const daysTrimmed = operatingDays.trim()
    if (daysTrimmed) {
      const escaped = daysTrimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp('^' + escaped + '\\s*[·•:–\-]\\s*', 'i')
      cleaned = cleaned.replace(regex, '').trim()
    }
    cleaned = cleaned.replace(/^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:\s*(?:to|–|-|,)\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))*|Daily)\s*[·•:–\-]\s*/i, '').trim()
  }

  // 7. Re-apply dash normalization to guarantee space before and after: '09:00 AM – 01:00 PM'
  cleaned = cleaned
    .replace(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)\s*[–—\-]\s*(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)/gi, '$1 – $2')
    .replace(/(\d{1,2}\s*(?:AM|PM|am|pm))\s*[–—\-]\s*(\d{1,2}\s*(?:AM|PM|am|pm))/gi, '$1 – $2')

  return preservedLabel ? `${preservedLabel}: ${cleaned}` : cleaned
}

/**
 * Extracts and chronologically sorts individual timing slots from a doctor's schedule.
 * Guarantees morning shifts (e.g. 09:00 AM) appear before afternoon/evening shifts (e.g. 07:00 PM).
 */
function splitCombinedSlotString(raw: string): string[] {
  const s = (raw || '').trim()
  if (!s) return []
  // Split only when `&` separates two distinct time-containing clauses (never split `'Orthopaedics & Trauma Surgery: 08:00 AM'`)
  const hasTimeToken = (chunk: string) => /\d{1,2}(?::\d{2})?\s*(?:am|pm|صبح|شام)|\d{1,2}:\d{2}/i.test(chunk)
  const ampParts = s.split(/\s+&\s+/)
  if (ampParts.length > 1) {
    const merged: string[] = []
    let buffer = ampParts[0] || ''
    for (let i = 1; i < ampParts.length; i++) {
      const nextPart = ampParts[i] || ''
      if (hasTimeToken(buffer) && hasTimeToken(nextPart)) {
        merged.push(buffer.trim())
        buffer = nextPart
      } else {
        buffer = `${buffer} & ${nextPart}`
      }
    }
    if (buffer.trim()) merged.push(buffer.trim())
    return merged
  }
  return [s]
}

export function extractDoctorTimingSlots(
  schedule: ResolvedDailyDoctorSchedule,
  isUrdu = false,
  todayOnly = false
): string[] {
  const rawCandidates: string[] = []

  if (schedule.hasScheduleToday) {
    if (schedule.todaySlots && schedule.todaySlots.length > 0) {
      for (const s of schedule.todaySlots) {
        rawCandidates.push(...splitCombinedSlotString(s))
      }
    } else if (schedule.todayTimingDisplay) {
      rawCandidates.push(...splitCombinedSlotString(schedule.todayTimingDisplay))
    }
  } else {
    if (todayOnly) {
      // Strictly show no time slots for OPD Today when no timing is set for today
      return []
    }
    // Weekly mode (for explicit weekly slot extraction): extract from weeklySlots or weeklyTimingDisplay
    if (schedule.weeklySlots && schedule.weeklySlots.length > 0) {
      for (const s of schedule.weeklySlots) {
        rawCandidates.push(...splitCombinedSlotString(s))
      }
    } else if (schedule.weeklyTimeOnlyDisplay) {
      rawCandidates.push(...splitCombinedSlotString(schedule.weeklyTimeOnlyDisplay))
    } else if (schedule.weeklyTimingDisplay) {
      if (schedule.weeklyTimingDisplay.includes(' | ')) {
        rawCandidates.push(...schedule.weeklyTimingDisplay.split(' | '))
      } else {
        rawCandidates.push(...splitCombinedSlotString(schedule.weeklyTimingDisplay))
      }
    }
  }

  // Clean each slot
  const cleanedSlots: string[] = []
  for (const raw of rawCandidates) {
    const c = cleanTimingDisplay(raw, schedule.operatingDaysDisplay)
    if (c) {
      if (c.includes(' | ')) {
        c.split(' | ').forEach((sub) => {
          const subClean = cleanTimingDisplay(sub, schedule.operatingDaysDisplay)
          if (subClean && !cleanedSlots.includes(subClean)) {
            cleanedSlots.push(subClean)
          }
        })
      } else {
        splitCombinedSlotString(c).forEach((sub) => {
          const subClean = cleanTimingDisplay(sub, schedule.operatingDaysDisplay)
          if (subClean && !cleanedSlots.includes(subClean)) {
            cleanedSlots.push(subClean)
          }
        })
      }
    }
  }

  // Chronologically sort slots: morning (e.g. 09:00 AM) first, evening (e.g. 07:00 PM) later
  cleanedSlots.sort((a, b) => getSlotStartMinutes(a) - getSlotStartMinutes(b))

  return cleanedSlots
}

export function getDoctorOpdSchedule(doctor: Doctor, isUrdu = false): string {
  if (!doctor) return isUrdu ? 'او پی ڈی اوقات: واٹس ایپ چینل پر دیکھیں' : 'OPD Timings: View on WhatsApp Channel'

  // Obey explicit empty Schedule Manager opdSchedule array (never leak stale displayDays/displayTimings)
  const rawSched = (doctor as any).opdSchedule
  if (Array.isArray(rawSched) && rawSched.length === 0) {
    return isUrdu ? 'او پی ڈی اوقات: واٹس ایپ چینل پر دیکھیں' : 'OPD Timings: View on WhatsApp Channel'
  }

  // If doctor is visiting surgeon or OT only with no regular OPD
  if (doctor.isVisitingSurgeon && !doctor.displayTimings && !doctor.displayDays) {
    return isUrdu ? 'او پی ڈی شیڈول زیر تصدیق ہے' : 'OPD schedule to be confirmed'
  }

  const days = isUrdu ? (doctor.displayDaysUr || doctor.displayDays) : doctor.displayDays
  const timings = isUrdu ? (doctor.displayTimingsUr || doctor.displayTimings) : doctor.displayTimings

  if (!days || !timings || timings.toLowerCase().includes('call to confirm') || days.toLowerCase().includes('pending')) {
    if (timings && timings.toLowerCase().includes('call before visit')) {
      return isUrdu ? 'رابطہ کر کے تشریف لائیں' : 'Call before visit'
    }
    return isUrdu ? 'او پی ڈی اوقات: واٹس ایپ چینل پر دیکھیں' : 'OPD Timings: View on WhatsApp Channel'
  }

  return isUrdu
    ? `او پی ڈی: ${days}، ${timings}`
    : `OPD: ${days}, ${timings}`
}

interface DoctorCardProps {
  doctor: Doctor
  isUrdu?: boolean
  priority?: boolean
}

function DoctorCardComponent({ doctor, isUrdu = false, priority = false }: DoctorCardProps) {
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [showUan, setShowUan] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [modalImgError, setModalImgError] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const hasPhoto = hasDoctorPhoto(doctor)
  const cardGraphicUrl = doctor.cardImageUrl !== undefined
    ? (doctor.cardImageUrl || null)
    : (doctor.slug ? getDoctorCardImageUrl(doctor.slug) : null)
  const hodDept = getHODDepartment(doctor, isUrdu)
  const isMS = Boolean(doctor.isMedicalSuperintendent || doctor.id === 'doc-asso-prof-dr-usman-zafar-ms' || doctor.slug === 'usman-zafar')
  const formattedDisplayName = formatDoctorDisplayName(doctor, isUrdu)
  const schedule = resolveDoctorScheduleForDate(doctor, undefined, isUrdu)

  const hasCustomPortrait = Boolean(
    doctor.portraitUrl &&
    !doctor.portraitUrl.includes('consultant-avatar') &&
    !doctor.portraitUrl.includes('default-avatar') &&
    !doctor.portraitUrl.includes('-demi') &&
    !doctor.portraitUrl.includes('/cards/')
  )
  const hasCustomImageUrl = Boolean(
    doctor.imageUrl &&
    !doctor.imageUrl.includes('consultant-avatar') &&
    !doctor.imageUrl.includes('default-avatar') &&
    !doctor.imageUrl.includes('-demi') &&
    !doctor.imageUrl.includes('/cards/')
  )
  // When an admin updates an image via Schedule Manager / CMS, imageUrl takes precedence!
  const rawPhotoUrl = hasCustomImageUrl
    ? doctor.imageUrl
    : (hasCustomPortrait ? doctor.portraitUrl : null)

  // Map to normalized portrait (Patch M.1: offline standardized 800x1000 canvas)
  const getNormalizedUrl = (url: string | null) => {
    if (!url) return null
    // Never rewrite remote CDN/R2 URLs, data URLs, or user uploads
    if (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('//') ||
      url.startsWith('/media/uploads/')
    ) {
      return url
    }
    if (url.includes('/portraits-normalized/')) return url
    const filename = url.split('/').pop()?.replace(/\.(webp|png|jpg|jpeg)$/i, '')
    if (filename) {
      return `/media/doctors/portraits-normalized/${filename}.webp`
    }
    return url
  }

  const isBaqai = doctor.id === 'doc-dr-mohammad-tariq-baqai' ||
                  doctor.slug === 'mohammad-tariq-baqai' ||
                  doctor.displayName?.toLowerCase().includes('tariq baqai') ||
                  doctor.name?.toLowerCase().includes('tariq baqai')

  const normalizedPhotoUrl = isBaqai
    ? '/media/doctors/portraits-normalized/prof-dr-m-tariq-baqai.webp'
    : getNormalizedUrl(rawPhotoUrl)

  const isFemale = doctor.gender === 'female' ||
    Boolean(doctor.displayName && /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i.test(doctor.displayName)) ||
    Boolean(doctor.name && /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i.test(doctor.name)) ||
    Boolean(doctor.slug && /misbah|ramlah/i.test(doctor.slug))

  const defaultSilhouetteUrl = isFemale
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'
  const displayPhotoUrl = normalizedPhotoUrl || defaultSilhouetteUrl

  const [photoSrc, setPhotoSrc] = useState(displayPhotoUrl)

  
  useEffect(() => {
    setPhotoSrc(displayPhotoUrl)
    setImgError(false)
  }, [displayPhotoUrl])

  return (
    <>
      <div
        data-doctor-card
        data-has-photo={hasPhoto ? 'true' : 'false'}
        tabIndex={0}
        role="button"
        aria-label={`${formattedDisplayName} - ${isUrdu ? 'پروفائل دیکھیں' : 'View Profile'}`}
        onClick={() => {
          setModalImgError(false)
          setIsImageModalOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setModalImgError(false)
            setIsImageModalOpen(true)
          }
        }}
        className={cn(
          'group flex flex-col h-full rounded-2xl bg-white dark:bg-[#121216]',
          // Crisp brand contour + ambient elevation
          'border border-[rgba(0,97,175,0.22)] dark:border-sky-800/60',
          'ring-1 ring-[rgba(0,97,175,0.06)] dark:ring-sky-900/30',
          'shadow-[0_2px_8px_rgba(0,97,175,0.06),0_8px_20px_rgba(0,97,175,0.05)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)]',
          'outline outline-4 outline-[rgba(0,97,175,0.04)] -outline-offset-4',
          // Radiant Sapphire Glow on Hover
          'hover:border-[#0061af] dark:hover:border-sky-400',
          'hover:shadow-[0_0_0_1px_rgba(0,97,175,0.30),0_8px_24px_rgba(0,97,175,0.18),0_16px_40px_rgba(0,97,175,0.12),0_0_20px_rgba(0,97,175,0.14)]',
          'hover:-translate-y-1',
          'cursor-pointer',
          'focus-visible:outline-2 focus-visible:outline-[#0061af] focus-visible:outline-offset-2',
          'transition-all duration-300 ease-out overflow-hidden',
          !hasPhoto && 'bg-gradient-to-b from-white to-slate-50/50 dark:from-[#121216] dark:to-[#0f0f13]'
        )}
      >
        {/* ── PHOTO STAGE: COMPACT 4:3 RATIO TO FIT SINGLE SCREEN LENGTH ── */}
        <div className="relative aspect-[4/3] w-full shrink-0 bg-white dark:bg-[#121216] flex items-start justify-center overflow-hidden">
          <div className="relative z-10 w-full h-full flex items-start justify-center">
            {!imgError ? (
              <Image
                src={photoSrc}
                alt={formattedDisplayName}
                width={600}
                height={450}
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 320px"
                priority={priority}
                loading={priority ? undefined : 'lazy'}
                decoding="async"
                unoptimized={true}
                onError={() => {
                  if (photoSrc !== defaultSilhouetteUrl) {
                    setPhotoSrc(defaultSilhouetteUrl)
                  } else {
                    setImgError(true)
                  }
                }}
                className={cn(
                  'w-full h-full transition-transform duration-300 group-hover:scale-[1.02]',
                  isBaqai
                    ? 'object-contain object-top'
                    : (hasPhoto && photoSrc && (photoSrc.includes('/uploads/') || photoSrc.includes('circle') || photoSrc.startsWith('data:')))
                    ? 'object-contain object-center'
                    : 'object-cover object-top',
                  !hasPhoto && 'opacity-90 dark:opacity-85'
                )}
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center pb-4 text-neutral-400 dark:text-zinc-500">
                <div className="h-12 w-12 rounded-full bg-blue-50 dark:bg-zinc-800 flex items-center justify-center mb-1.5">
                  <Stethoscope className="w-6 h-6 text-[#0061af] dark:text-sky-400" />
                </div>
                <span className="text-[11px] font-semibold">{isUrdu ? 'کنسلٹنٹ' : 'Consultant'}</span>
              </div>
            )}
          </div>
          
          {/* Subtle bottom gradient blend */}
          <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-white via-white/40 to-transparent dark:from-[#121216] dark:via-[#121216]/40 to-transparent pointer-events-none z-15" />
        </div>

        {/* ── CARD BODY: COMPACT, ZERO DEAD SPACE ── */}
        <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-white dark:bg-[#121216]">
          <div className="space-y-1.5">
            {/* 1. Doctor Name (Includes Prof, Asso Prof, Asst Prof prefix per mandate) */}
            <div className="min-h-[2.25rem] flex items-start">
              <h3 className={cn(
                'font-bold text-sm sm:text-base text-[#0E1626] dark:text-white leading-snug group-hover:text-[#0061af] dark:group-hover:text-sky-400 transition-colors line-clamp-2',
                isUrdu && 'font-urdu text-right text-base'
              )}>
                {formattedDisplayName}
              </h3>
            </div>

            {/* 2. Specialty Line */}
            <div className="min-h-[1.125rem]">
              <span className={cn(
                'text-xs font-semibold text-[#0061af] dark:text-sky-400 line-clamp-1',
                isUrdu && 'font-urdu text-right'
              )}>
                {getDoctorCardSpecialty(doctor, isUrdu)}
              </span>
            </div>

            {/* Badges Row: ONLY Medical Superintendent, HOD, and Fertility Specialist tags per strict mandate */}
            {(isMS || (doctor.isHOD && hodDept) || doctor.isFertilitySpecialist) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 min-h-[1.25rem]">
                {isMS && (
                  <span className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-blue-50 text-[#0B4F9E] border border-blue-200 dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-800/60',
                    isUrdu && 'font-urdu'
                  )}>
                    {isUrdu ? 'میڈیکل سپرنٹنڈنٹ' : 'Medical Superintendent'}
                  </span>
                )}

                {doctor.isHOD && hodDept && (
                  <span className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-blue-50 text-[#0B4F9E] border border-blue-200 dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-800/60',
                    isUrdu && 'font-urdu'
                  )}>
                    {isUrdu ? `سربراہ شعبہ — ${hodDept}` : `HOD — ${hodDept}`}
                  </span>
                )}

                {doctor.isFertilitySpecialist && (
                  <span className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-pink-50 text-pink-700 border border-pink-200 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800/60',
                    isUrdu && 'font-urdu'
                  )}>
                    {isUrdu ? 'فرٹیلیٹی اسپیشلسٹ' : 'Fertility Specialist'}
                  </span>
                )}
              </div>
            )}

            {/* 3. OPD Schedule / Clinical Day Status (Strict Single-Day Display: Today's Timing in front of OPD, Operating Days Underneath) */}
            <div className="min-w-0">
              {schedule.statusType === 'ot_day' ? (
                // ── CASE 1: OT DAY TODAY (ENTIRE LINE IN RED, OPERATING DAYS UNDERNEATH) ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-rose-700 dark:text-rose-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-rose-600 dark:text-rose-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : schedule.statusType === 'on_leave' ? (
                // ── CASE 2: OFF TODAY / ON LEAVE (ENTIRE LINE IN YELLOW/AMBER, OPERATING DAYS UNDERNEATH) ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-amber-700 dark:text-amber-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-amber-600 dark:text-amber-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'آج چھٹی پر' : 'Off Today')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : schedule.statusType === 'revised_of' ? (
                // ── CASE: REVISED OFF (ENTIRE LINE IN TEAL, OPERATING DAYS UNDERNEATH) ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-teal-700 dark:text-teal-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-teal-600 dark:text-teal-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'ریوائزڈ آف' : 'Revised Off')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : schedule.statusType === 'not_confirmed' ? (
                // ── CASE: NOT YET CONFIRMED (ENTIRE LINE IN VIBRANT ORANGE, OPERATING DAYS UNDERNEATH) ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-orange-600 dark:text-orange-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-orange-700 dark:text-orange-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-orange-600 dark:text-orange-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'زیرِ تصدیق' : 'Not Confirmed Yet')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : schedule.statusType === 'call_before_visit' ? (
                // ── CASE: CALL BEFORE VISIT ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-sky-700 dark:text-sky-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-sky-600 dark:text-sky-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'پہلے رابطہ کریں' : 'Call Before Visit')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : schedule.statusType === 'by_appointment' ? (
                // ── CASE: BY APPOINTMENT ONLY ──
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-purple-600 dark:text-purple-400" />
                    <span className={cn('font-bold text-xs shrink-0 text-purple-700 dark:text-purple-300', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                    </span>
                    <span className={cn('font-bold text-xs sm:text-[13px] tracking-tight select-all text-purple-600 dark:text-purple-400', isUrdu && 'font-urdu')}>
                      {schedule.todayTimingDisplay || (isUrdu ? 'صرف پیشگی وقت' : 'By Appointment Only')}
                    </span>
                  </div>
                  {schedule.operatingDaysDisplay && (
                    <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-5', isUrdu && 'font-urdu pl-0 pr-5')}>
                      {schedule.operatingDaysDisplay}
                    </div>
                  )}
                </div>
              ) : (() => {
                const whatsappChannelRow = (
                  <div className="flex items-center gap-1 flex-nowrap min-w-0 w-full whitespace-nowrap">
                    <Clock className="w-3 h-3 xl:w-3.5 xl:h-3.5 shrink-0 text-[#0061af] dark:text-sky-400" />
                    <span className={cn('font-bold text-neutral-500 dark:text-zinc-400 text-[11px] xl:text-xs tracking-[-0.015em] xl:tracking-tight shrink-0 whitespace-nowrap', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'او پی ڈی:' : 'OPD:'}
                    </span>
                    <a
                      href={WHATSAPP_TIMINGS_CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={cn(
                        'group/wa inline-flex items-center gap-0.5 font-semibold text-[#0061af] dark:text-sky-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap select-none text-[11px] xl:text-xs tracking-[-0.015em] xl:tracking-tight shrink-0',
                        isUrdu && 'font-urdu'
                      )}
                      title={isUrdu ? 'واٹس ایپ چینل پر اوقات کار دیکھیں' : 'View Timings on WhatsApp Channel'}
                    >
                      <span>{isUrdu ? 'واٹس ایپ چینل پر دیکھیں' : 'View on WhatsApp Channel'}</span>
                      <ExternalLink className="w-2.5 h-2.5 xl:w-3 xl:h-3 shrink-0 group-hover/wa:translate-x-0.5 transition-transform" />
                    </a>
                  </div>
                )

                if (schedule.hasAnyConfiguredSchedule) {
                  // ── CASE 3: STRICTLY TODAY'S OPD TIMINGS (NO TIMING TODAY -> VIEW ON WHATSAPP CHANNEL IN SINGLE LINE) ──
                  const cleanSlots = schedule.hasScheduleToday
                    ? extractDoctorTimingSlots(schedule, isUrdu, true)
                    : []
                  const structuredSlots =
                    schedule.hasScheduleToday && schedule.todaySlotItems && schedule.todaySlotItems.length > 0
                      ? schedule.todaySlotItems.map((item) => {
                          const { shortLabel } = abbreviateClinicalLabel(item.label || '', 13)
                          return {
                            shortLabel,
                            fullLabel: item.label || '',
                            timeFormatted: item.timeFormatted,
                            displayText: shortLabel ? `${shortLabel}: ${item.timeFormatted}` : item.timeFormatted,
                            fullText: item.fullText,
                          }
                        })
                      : cleanSlots.map((slot) => {
                          const splitMatch = slot.match(/^([^:]+):\s*(.+)$/)
                          if (splitMatch && splitMatch[1] && splitMatch[2]) {
                            const { shortLabel } = abbreviateClinicalLabel(splitMatch[1].trim(), 13)
                            return {
                              shortLabel,
                              fullLabel: splitMatch[1].trim(),
                              timeFormatted: splitMatch[2].trim(),
                              displayText: `${shortLabel}: ${splitMatch[2].trim()}`,
                              fullText: slot,
                            }
                          }
                          return { shortLabel: '', fullLabel: '', timeFormatted: slot, displayText: slot, fullText: slot }
                        })

                  return (
                    <div className="min-w-0">
                      {structuredSlots.length > 1 ? (
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Clock className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className={cn('font-bold text-emerald-800 dark:text-emerald-300 text-xs sm:text-[13px] shrink-0', isUrdu && 'font-urdu')}>
                              {isUrdu ? 'آج او پی ڈی:' : 'OPD Today:'}
                            </span>
                          </div>
                          <div className={cn('space-y-0.5 pl-4 min-w-0', isUrdu && 'pl-0 pr-4')}>
                            {structuredSlots.map((item, sIdx) => (
                              <div
                                key={sIdx}
                                title={item.fullText}
                                className={cn(
                                  'tracking-tight select-all font-semibold text-[11.5px] sm:text-xs text-emerald-700 dark:text-emerald-400 leading-snug whitespace-nowrap truncate block min-w-0',
                                  isUrdu && 'font-urdu'
                                )}
                              >
                                {item.shortLabel ? (
                                  <>
                                    <span className="font-bold text-emerald-900 dark:text-emerald-200">{item.shortLabel}: </span>
                                    <span>{item.timeFormatted}</span>
                                  </>
                                ) : (
                                  <span>{item.displayText}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : structuredSlots.length === 1 && structuredSlots[0] ? (
                        <div className="flex items-center gap-1 flex-nowrap min-w-0 w-full whitespace-nowrap overflow-hidden text-xs">
                          <Clock className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span className={cn('font-bold text-emerald-800 dark:text-emerald-300 text-xs sm:text-[13px] shrink-0 whitespace-nowrap', isUrdu && 'font-urdu')}>
                            {structuredSlots[0].shortLabel
                              ? (isUrdu ? 'او پی ڈی:' : 'OPD:')
                              : (isUrdu ? 'آج او پی ڈی:' : 'OPD Today:')}
                          </span>
                          <span
                            title={structuredSlots[0].fullText}
                            className={cn('tracking-tight select-all font-semibold text-[11.5px] sm:text-xs text-emerald-700 dark:text-emerald-400 whitespace-nowrap truncate min-w-0', isUrdu && 'font-urdu')}
                          >
                            {structuredSlots[0].shortLabel ? (
                              <>
                                <span className="font-bold text-emerald-900 dark:text-emerald-200">{structuredSlots[0].shortLabel}: </span>
                                <span>{structuredSlots[0].timeFormatted}</span>
                              </>
                            ) : (
                              structuredSlots[0].displayText
                            )}
                          </span>
                        </div>
                      ) : (
                        whatsappChannelRow
                      )}

                      {schedule.operatingDaysDisplay && (
                        <div className={cn('text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-0.5 pl-4 xl:pl-5', isUrdu && 'font-urdu pl-0 pr-4 xl:pr-5')}>
                          {schedule.operatingDaysDisplay}
                        </div>
                      )}
                    </div>
                  )
                }

                // ── CASE 4: UNCONFIGURED FALLBACK (WHATSAPP CHANNEL, SINGLE LINE) ──
                return whatsappChannelRow
              })()}
            </div>

            {/* 4. Visiting Surgeon Note */}
            {(doctor.isVisitingSurgeon || doctor.visitingNote) && (
              <div className="pt-0.5">
                <span className={cn(
                  'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/90 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
                  isUrdu && 'font-urdu'
                )}>
                  {isUrdu
                    ? (doctor.visitingNoteUr || 'وزیٹنگ سرجن — صرف او ٹی')
                    : (doctor.visitingNote || 'Visiting Surgeon — OT only')}
                </span>
              </div>
            )}

            {/* 5. Clickable Location */}
            <div className="min-h-[1.75rem] flex items-start pt-0.5">
              {(() => {
                const rawLocText = isUrdu
                  ? (doctor.displayLocationNameUr || doctor.displayLocationName || 'الخدمت رازی ہسپتال')
                  : (doctor.displayLocationName || 'Al-Khidmat Raazi Hospital')
                const resolvedDayRoom =
                  schedule.todayLocationCode ||
                  (doctor.displayLocationCode && doctor.displayLocationCode !== 'OPD' ? doctor.displayLocationCode : '')
                const isR11Loc =
                  resolvedDayRoom.toUpperCase() === 'R-11' ||
                  String(doctor.displayLocationCode || '').toUpperCase() === 'R-11' ||
                  /audiology\s*clinic|r-11\s*building|^\s*raa?zi\s*11\s*$|oncology\s*department\s*(?:&|and)\s*general\s*ward/i.test(rawLocText)
                const locText = isR11Loc
                  ? (isUrdu ? 'الخدمت رازی آنکولوجی ڈیپارٹمنٹ اور جنرل وارڈ' : 'Al-Khidmat Raazi Oncology Department and General Ward')
                  : rawLocText.replace(/\bAl[\s-]?[Kk]hidmat\s+Raazi\b/g, 'Al-Khidmat Raazi')
                const effectiveMapUrl = isR11Loc
                  ? 'https://maps.app.goo.gl/Ag7b4eL2CBpkfcZ7A'
                  : (doctor.mapUrl || 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw')

                return (
                  <a
                    href={effectiveMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-xs text-neutral-600 dark:text-zinc-300 hover:text-[#0061af] dark:hover:text-sky-400 transition-colors min-w-0 max-w-full"
                    title={isUrdu ? 'گوگل میپس پر لوکیشن دیکھیں' : 'View hospital location on Google Maps'}
                  >
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span className={cn('truncate', isUrdu && 'font-urdu text-right text-xs')}>
                      {locText}
                    </span>
                    {resolvedDayRoom && !locText.includes(resolvedDayRoom) && (
                      <span className="shrink-0 font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-200 border border-neutral-200 dark:border-zinc-700">
                        {resolvedDayRoom}
                      </span>
                    )}
                  </a>
                )
              })()}
            </div>
          </div>

          {/* ── CARD FOOTER ACTIONS ── */}
          <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-zinc-800 flex items-center gap-2">
            {/* View Profile Button: clicks trigger modal */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setModalImgError(false)
                setIsImageModalOpen(true)
              }}
              className={cn(
                'btn-awwwards-glass group flex-1 py-1.5 px-2.5 sm:px-3 rounded-xl whitespace-nowrap shrink-0',
                'text-xs font-semibold text-[#0061af] dark:text-sky-300',
                'flex items-center justify-center gap-1 cursor-pointer active:scale-95',
                isUrdu && 'font-urdu'
              )}
              title={isUrdu ? 'مکمل پروفائل کارڈ دیکھیں' : 'View Full Profile Card'}
            >
              <span className="whitespace-nowrap">{isUrdu ? 'پروفائل دیکھیں' : 'View Profile'}</span>
              <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
            </button>

            {/* Appointment Button: stops propagation so modal does NOT open */}
            {!showUan ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setShowUan(true)
                }}
                className={cn(
                  'btn-awwwards-primary group py-1.5 px-2.5 sm:px-3 rounded-xl shrink-0 whitespace-nowrap',
                  'text-xs font-semibold text-white',
                  'flex items-center justify-center gap-1.5 cursor-pointer active:scale-95',
                  isUrdu && 'font-urdu'
                )}
                title={isUrdu ? 'ملاقات کا وقت لیں' : 'Appointment'}
              >
                <Calendar className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 shrink-0" />
                <span className="whitespace-nowrap">
                  {isUrdu ? 'اپوائنٹمنٹ' : 'Appointment'}
                </span>
              </button>
            ) : (
              <a
                href="tel:051111122333"
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  'btn-awwwards-crimson group py-1.5 px-2.5 rounded-xl shrink-0 whitespace-nowrap',
                  'text-xs font-bold font-mono text-white',
                  'flex items-center justify-center gap-1.5 active:scale-95 animate-in fade-in duration-150',
                  isUrdu && 'font-urdu'
                )}
                aria-label="Call Hospital UAN 051-111-122-333"
              >
                <Phone className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span className="whitespace-nowrap">051-111-122-333</span>
              </a>
            )}
          </div>

        </div>
      </div>

      {/* ── EXPANDED PROFILE MODAL (FULL SCREEN CENTERED VIA REACT PORTAL) ── */}
      {isImageModalOpen && mounted && typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isImageModalOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${doctor.nameEn} Profile`}
              className="fixed inset-0 z-[2147483647] flex flex-col items-center justify-center p-2 sm:p-3 md:p-4 bg-black/85 backdrop-blur-md overflow-y-auto overscroll-contain"
              onClick={() => setIsImageModalOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="relative w-full max-w-4xl lg:max-w-5xl max-h-[min(90vh,calc(100dvh-1.5rem))] rounded-2xl overflow-hidden bg-[#0D1117] border border-neutral-800 shadow-2xl flex flex-col my-auto shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header Action Bar */}
                <div className="w-full h-12 sm:h-13 flex items-center justify-between px-3 sm:px-4 py-2 border-b border-neutral-800 bg-[#161B22] shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className={cn('text-xs sm:text-sm font-bold text-white whitespace-nowrap', isUrdu && 'font-urdu')}>
                      {formattedDisplayName}
                    </span>
                    {isMS && (
                      <span className="inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-sky-300 border border-blue-500/40 shrink-0">
                        {isUrdu ? 'میڈیکل سپرنٹنڈنٹ' : 'Medical Superintendent'}
                      </span>
                    )}
                    <span className="hidden sm:inline-flex text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                      PM&DC Verified
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {cardGraphicUrl && !modalImgError && (
                      <a
                        href={cardGraphicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        title={isUrdu ? 'مکمل سائز میں کھولیں' : 'Open in New Tab'}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{isUrdu ? 'مکمل سائز' : 'Full Size ↗'}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsImageModalOpen(false)}
                      className="p-1.5 sm:p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white transition-all cursor-pointer active:scale-90"
                      aria-label="Close modal"
                    >
                      <X className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>

                {/* Profile Presentation Stage */}
                <div className="relative w-full flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2 sm:p-3 flex flex-col items-center justify-center custom-modal-scrollbar">
                  {cardGraphicUrl && (hasPhoto || Boolean(doctor.cardImageUrl)) && !modalImgError ? (
                    /* Case A: Official Profile Graphic Certificate with Authoritative Live Schedule Sync */
                    <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center p-0.5 sm:p-1 overflow-hidden gap-2">
                      <img
                        src={cardGraphicUrl}
                        alt={`${doctor.displayName} Profile Certificate`}
                        className="w-auto h-auto max-w-full object-contain rounded-xl shadow-2xl border border-neutral-800/80 select-none"
                        style={{
                          maxHeight: 'min(64vh, calc(100dvh - 9rem))',
                        }}
                        loading="eager"
                        onError={() => setModalImgError(true)}
                      />
                      {(schedule.todayTimingDisplay || schedule.fullScheduleSummary) && (
                        <div className="w-full max-w-xl bg-neutral-900/95 border border-sky-500/50 rounded-xl px-3 sm:px-4 py-2 flex items-center justify-between gap-3 text-xs shadow-xl backdrop-blur-md">
                          <div className="flex items-center gap-2 text-sky-400 shrink-0 font-bold">
                            <Clock className="w-3.5 h-3.5 text-sky-400" />
                            <span>{isUrdu ? 'لائیو کلینک شیڈول:' : 'Live Verified OPD Schedule:'}</span>
                          </div>
                          <div className="text-right font-medium text-white select-all">
                            <span>
                              {schedule.hasScheduleToday
                                ? (schedule.todaySlots && schedule.todaySlots.length > 1 ? schedule.todaySlots.join(' | ') : schedule.todayTimingDisplay)
                                : (schedule.fullScheduleSummary || schedule.weeklyTimingDisplay || schedule.todayTimingDisplay)}
                            </span>
                            {!schedule.hasScheduleToday && (
                              <span className="text-[11px] text-amber-400 ml-1.5 font-normal">
                                {isUrdu ? '(آج کلینک نہیں ہے)' : '(No clinic scheduled today)'}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Case B: Verified Digital Credential Card */
                    <div className="w-full max-w-2xl bg-neutral-900/90 border border-neutral-800 rounded-2xl p-3 sm:p-5 md:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-5 shadow-2xl my-auto max-h-full overflow-y-auto">
                      {(photoSrc || defaultSilhouetteUrl) && (
                        <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-neutral-800 border-2 border-[#0B4F9E]/50 overflow-hidden shrink-0 flex items-center justify-center shadow-lg">
                          <Image
                            src={photoSrc || defaultSilhouetteUrl}
                            alt={doctor.displayName}
                            width={200}
                            height={200}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex-1 text-center sm:text-start space-y-2.5">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 text-xs font-semibold">
                              <Award className="w-3.5 h-3.5" />
                              <span>{doctor.displaySpecialty || doctor.department || 'Specialist Consultant'}</span>
                            </span>
                            {isMS && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/40 text-sky-300 text-xs font-bold">
                                {isUrdu ? 'میڈیکل سپرنٹنڈنٹ' : 'Medical Superintendent'}
                              </span>
                            )}
                            {doctor.isHOD && hodDept && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/40 text-sky-300 text-xs font-bold">
                                {isUrdu ? `سربراہ شعبہ — ${hodDept}` : `HOD — ${hodDept}`}
                              </span>
                            )}
                            {doctor.isFertilitySpecialist && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-pink-300 text-xs font-bold">
                                {isUrdu ? 'فرٹیلیٹی اسپیشلسٹ' : 'Fertility Specialist'}
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg sm:text-2xl font-extrabold text-white">
                            {formattedDisplayName}
                          </h3>
                          <p className="text-xs text-neutral-400 mt-0.5">
                            {doctor.displayQualification || doctor.qualification || 'Verified PM&DC Consultant'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-neutral-800 space-y-1.5 text-xs text-neutral-300">
                          <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                            <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>{((String(doctor.displayLocationCode || '').toUpperCase() === 'R-11' || /audiology\s*clinic|r-11\s*building|^\s*raa?zi\s*11\s*$|oncology\s*department\s*(?:&|and)\s*general\s*ward/i.test(doctor.displayLocationName || '')) ? 'Al-Khidmat Raazi Oncology Department and General Ward' : String(doctor.displayLocationName || 'Al-Khidmat Raazi Hospital Rawalpindi').replace(/\bAl[\s-]?[Kk]hidmat\s+Raazi\b/g, 'Al-Khidmat Raazi'))}</span>
                            {(schedule.todayLocationCode || (doctor.displayLocationCode && doctor.displayLocationCode !== 'OPD')) && (
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-800 text-sky-300 border border-zinc-700">
                                {schedule.todayLocationCode || doctor.displayLocationCode}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                            <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-neutral-400">{isUrdu ? 'او پی ڈی اوقات:' : 'OPD Timings:'}</span>
                            {schedule.hasScheduleToday && schedule.todayTimingDisplay ? (
                              schedule.todaySlots && schedule.todaySlots.length > 1 ? (
                                <div className="inline-flex items-center gap-1.5 flex-wrap">
                                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                                    {isUrdu ? `${schedule.todaySlots.length} اوقات` : `${schedule.todaySlots.length} Sessions`}
                                  </span>
                                  <span className="font-normal text-neutral-300">
                                    {schedule.todaySlots.join(' | ')}
                                  </span>
                                </div>
                              ) : (
                                <span className="font-normal text-neutral-300">
                                  {schedule.todayTimingDisplay}
                                </span>
                              )
                            ) : schedule.fullScheduleSummary ? (
                              <div className="inline-flex items-center gap-2 flex-wrap">
                                <span className="font-normal text-neutral-300">
                                  {schedule.fullScheduleSummary}
                                </span>
                                <span className="text-[11px] text-amber-300 font-medium">
                                  {isUrdu ? '(آج کلینک نہیں ہے)' : '(No clinic scheduled today)'}
                                </span>
                              </div>
                            ) : (
                              <a
                                href={WHATSAPP_TIMINGS_CHANNEL_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300 underline text-xs"
                                title={isUrdu ? 'واٹس ایپ چینل پر اوقات کار دیکھیں' : 'View Timings on WhatsApp Channel'}
                              >
                                <span>{isUrdu ? 'واٹس ایپ چینل پر دیکھیں' : 'View on WhatsApp Channel'}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                          </div>
                          <p className="text-[11px] text-amber-300/90 italic pt-1">
                            {isUrdu 
                              ? 'کنسلٹنٹ کے روزانہ کے اوقات کار اور ایمرجنسی دستیابی ہمارے آفیشل واٹس ایپ چینل پر لائیو اپ ڈیٹ کی جاتی ہے۔'
                              : 'Daily consultant clinic rosters and live timings are published on our official WhatsApp Channel.'}
                          </p>
                        </div>

                        <div className="pt-2.5 flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                          <a
                            href="tel:051111122333"
                            className="btn-awwwards-crimson px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-2"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call UAN: 051-111-122-333</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}

export const DoctorCard = memo(DoctorCardComponent)
