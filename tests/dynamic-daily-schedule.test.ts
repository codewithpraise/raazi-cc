import { describe, it, expect } from 'vitest'
import {
  resolveDoctorScheduleForDate,
  parseDaysStringToDayKeys,
  resolveActiveStatusTags,
  getPakistanDateString,
} from '@/lib/business-logic/doctor-schedule-resolver'
import type { Doctor } from '@/lib/data/doctors'

describe('Dynamic Daily Schedule Resolver (Day-Aware OPD Timings)', () => {
  // Doctor 16 (Asif Rasheed Rana) configured with Saturday-only clinic
  const saturdayOnlyDoctor: Doctor = {
    id: '16',
    slug: 'asif-rasheed-rana',
    name: 'Asif Rasheed Rana',
    specialty: 'Audiology',
    opdSchedule: [
      {
        days: ['sat'],
        startTime: '10:00 AM',
        endTime: '01:00 PM',
        scheduleVerified: true,
      },
    ],
  } as unknown as Doctor

  it('maintains Saturday timings on the card throughout Saturday in PKT', () => {
    // 2026-10-31 is Saturday (12:00 PKT / 07:00 UTC)
    const saturdayDate = new Date('2026-10-31T07:00:00Z')
    const result = resolveDoctorScheduleForDate(saturdayOnlyDoctor, saturdayDate, false)

    expect(result.hasScheduleToday).toBe(true)
    expect(result.currentDayKey).toBe('sat')
    expect(result.todayTimingDisplay).toBe('Sat · 10:00 AM–01:00 PM')
    expect(result.fullScheduleSummary).toBe('Sat · 10:00 AM–01:00 PM')
    expect(result.hasAnyConfiguredSchedule).toBe(true)
  })

  it('automatically removes Saturday timings when day changes to Sunday (no clinic today -> WhatsApp fallback)', () => {
    // 2026-11-01 is Sunday (12:00 PKT / 07:00 UTC)
    const sundayDate = new Date('2026-11-01T07:00:00Z')
    const result = resolveDoctorScheduleForDate(saturdayOnlyDoctor, sundayDate, false)

    expect(result.hasScheduleToday).toBe(false)
    expect(result.currentDayKey).toBe('sun')
    expect(result.todayTimingDisplay).toBeNull()
    expect(result.fullScheduleSummary).toBe('Sat · 10:00 AM–01:00 PM')
    expect(result.hasAnyConfiguredSchedule).toBe(true)
  })

  it('automatically changes timings between consecutive days when doctor has different shifts', () => {
    const shiftingDoctor: Doctor = {
      id: 'doc-shift',
      name: 'Dr. Shift Consultant',
      specialty: 'Cardiology',
      opdSchedule: [
        {
          days: ['mon'],
          startTime: '09:00 AM',
          endTime: '12:00 PM',
        },
        {
          days: ['tue'],
          startTime: '03:00 PM',
          endTime: '06:00 PM',
        },
      ],
    } as unknown as Doctor

    // Monday (2026-11-02 07:00 UTC = 12:00 PKT)
    const mondayDate = new Date('2026-11-02T07:00:00Z')
    const monResult = resolveDoctorScheduleForDate(shiftingDoctor, mondayDate, false)
    expect(monResult.hasScheduleToday).toBe(true)
    expect(monResult.todayTimingDisplay).toBe('Mon · 09:00 AM–12:00 PM')

    // Tuesday (2026-11-03 07:00 UTC = 12:00 PKT)
    const tuesdayDate = new Date('2026-11-03T07:00:00Z')
    const tueResult = resolveDoctorScheduleForDate(shiftingDoctor, tuesdayDate, false)
    expect(tueResult.hasScheduleToday).toBe(true)
    expect(tueResult.todayTimingDisplay).toBe('Tue · 03:00 PM–06:00 PM')

    // Wednesday (2026-11-04 07:00 UTC = 12:00 PKT) - No clinic
    const wednesdayDate = new Date('2026-11-04T07:00:00Z')
    const wedResult = resolveDoctorScheduleForDate(shiftingDoctor, wednesdayDate, false)
    expect(wedResult.hasScheduleToday).toBe(false)
    expect(wedResult.todayTimingDisplay).toBeNull()
  })

  it('correctly handles multi-day clinic schedules (Mon-Fri active on weekdays, removed on weekend)', () => {
    const weekdayDoctor: Doctor = {
      id: 'doc-weekday',
      name: 'Dr. Weekday',
      specialty: 'Pediatrics',
      displayDays: 'Mon to Fri',
      displayTimings: '09:00 AM - 01:00 PM',
    } as unknown as Doctor

    // Friday
    const fridayDate = new Date('2026-10-30T07:00:00Z')
    const friRes = resolveDoctorScheduleForDate(weekdayDoctor, fridayDate, false)
    expect(friRes.hasScheduleToday).toBe(true)

    // Saturday - removed
    const satDate = new Date('2026-10-31T07:00:00Z')
    const satRes = resolveDoctorScheduleForDate(weekdayDoctor, satDate, false)
    expect(satRes.hasScheduleToday).toBe(false)
    expect(satRes.todayTimingDisplay).toBeNull()

    // Sunday - removed
    const sunDate = new Date('2026-11-01T07:00:00Z')
    const sunRes = resolveDoctorScheduleForDate(weekdayDoctor, sunDate, false)
    expect(sunRes.hasScheduleToday).toBe(false)
    expect(sunRes.todayTimingDisplay).toBeNull()
  })

  it('correctly handles unconfigured doctors by defaulting to removed/WhatsApp state on all days', () => {
    const unconfiguredDoc: Doctor = {
      id: 'doc-unconf',
      name: 'Dr. Pending',
      specialty: 'General Medicine',
      displayDays: 'Call Before Visit',
      displayTimings: 'Contact Hospital Desk',
    } as unknown as Doctor

    const mondayDate = new Date('2026-11-02T07:00:00Z')
    const res = resolveDoctorScheduleForDate(unconfiguredDoc, mondayDate, false)
    expect(res.hasScheduleToday).toBe(false)
    expect(res.todayTimingDisplay).toBeNull()
    expect(res.hasAnyConfiguredSchedule).toBe(false)
  })

  it('formats Urdu timings with Eastern Arabic-Indic numerals and day name', () => {
    const saturdayDate = new Date('2026-10-31T07:00:00Z')
    const urResult = resolveDoctorScheduleForDate(saturdayOnlyDoctor, saturdayDate, true)

    expect(urResult.hasScheduleToday).toBe(true)
    expect(urResult.todayTimingDisplay).toContain('ہفتہ')
    expect(urResult.todayTimingDisplay).toContain('۱۰:۰۰')
  })
})

describe('Dynamic Daily Status Tags Resolution (Auto-Removal Next Day)', () => {
  it('keeps status tags active on the card and admin throughout the day they were set', () => {
    // Tag set on Saturday (2026-10-31)
    const tagData = JSON.stringify({ tags: ['ot_day'], date: '2026-10-31' })
    const saturdayDate = new Date('2026-10-31T07:00:00Z') // 12:00 PKT Sat

    const activeTags = resolveActiveStatusTags(tagData, null, saturdayDate)
    expect(activeTags).toEqual(['ot_day'])
  })

  it('automatically removes status tags when the day changes to the next day', () => {
    // Tag set on Saturday (2026-10-31)
    const tagData = JSON.stringify({ tags: ['ot_day'], date: '2026-10-31' })
    const sundayDate = new Date('2026-11-01T07:00:00Z') // 12:00 PKT Sun (Next Day)

    const activeTags = resolveActiveStatusTags(tagData, null, sundayDate)
    expect(activeTags).toEqual([]) // Automatically removed!
  })

  it('automatically removes status tags set via raw array if updatedAt was yesterday', () => {
    const rawTags = '["on_leave"]'
    const saturdayUpdatedAt = '2026-10-31T10:00:00Z'
    const saturdayDate = new Date('2026-10-31T07:00:00Z')
    const sundayDate = new Date('2026-11-01T07:00:00Z')

    // On Saturday, it is active
    expect(resolveActiveStatusTags(rawTags, saturdayUpdatedAt, saturdayDate)).toEqual(['on_leave'])

    // On Sunday (next day), it is automatically removed
    expect(resolveActiveStatusTags(rawTags, saturdayUpdatedAt, sundayDate)).toEqual([])
  })

  it('keeps newly set tags active today and expires them tomorrow', () => {
    const todayTags = JSON.stringify({ tags: ['by_appointment', 'call_before_visit'], date: '2026-11-01' })
    const sundayDate = new Date('2026-11-01T12:00:00Z')
    const mondayDate = new Date('2026-11-02T07:00:00Z')

    // Active today (Sunday)
    expect(resolveActiveStatusTags(todayTags, null, sundayDate)).toEqual(['by_appointment', 'call_before_visit'])

    // Automatically removed on Monday
    expect(resolveActiveStatusTags(todayTags, null, mondayDate)).toEqual([])
  })

  it('safely handles empty or null status tags without error', () => {
    expect(resolveActiveStatusTags(null)).toEqual([])
    expect(resolveActiveStatusTags('')).toEqual([])
    expect(resolveActiveStatusTags([])).toEqual([])
    expect(resolveActiveStatusTags('[]')).toEqual([])
  })
})
