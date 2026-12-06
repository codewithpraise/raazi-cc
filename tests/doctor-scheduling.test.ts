import { describe, it, expect } from 'vitest'
import {
  formatDoctorSchedule,
  formatDays,
  formatTimeUrdu,
  type FormattedDoctorSchedule,
  type OpdScheduleRow,
} from '@/lib/utils/schedule-formatter'
import { z } from 'zod'

describe('Doctor Schedule Formatter (schedule-formatter.ts)', () => {
  it('formats consecutive days as Mon – Sat in English', () => {
    const rawDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    const formatted = formatDays(rawDays, false)
    expect(formatted).toBe('Mon – Sat')
  })

  it('formats consecutive days as پیر تا ہفتہ in Urdu', () => {
    const rawDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    const formatted = formatDays(rawDays, true)
    expect(formatted).toBe('پیر تا ہفتہ')
  })

  it('formats alternate days as Mon, Wed, Fri in English', () => {
    const rawDays = ['mon', 'wed', 'fri']
    const formatted = formatDays(rawDays, false)
    expect(formatted).toBe('Mon, Wed, Fri')
  })

  it('formats alternate days as پیر، بدھ، جمعہ in Urdu', () => {
    const rawDays = ['mon', 'wed', 'fri']
    const formatted = formatDays(rawDays, true)
    expect(formatted).toBe('پیر، بدھ، جمعہ')
  })

  it('formats 12-hour AM/PM times into Urdu numerals and suffixes', () => {
    expect(formatTimeUrdu('08:00 AM')).toContain('صبح')
    expect(formatTimeUrdu('08:00 AM')).toContain('۰۸:۰۰')
    expect(formatTimeUrdu('02:00 PM')).toContain('شام')
  })

  it('formats full schedule array for verified OPD schedule in English', () => {
    const schedule: OpdScheduleRow[] = [
      {
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
        startTime: '08:00 AM',
        endTime: '02:00 PM',
        scheduleVerified: true,
      },
    ]
    const result: FormattedDoctorSchedule = formatDoctorSchedule(schedule, 'en')
    expect(result.hasSchedule).toBe(true)
    expect(result.isVerified).toBe(true)
    expect(result.summaryDays).toBe('Mon – Sat')
    expect(result.summaryTimings).toBe('08:00 AM–02:00 PM')
    expect(result.displaySchedule).toBe('Mon – Sat · 08:00 AM–02:00 PM')
  })

  it('formats full schedule array for verified OPD schedule in Urdu', () => {
    const schedule: OpdScheduleRow[] = [
      {
        days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
        startTime: '08:00 AM',
        endTime: '02:00 PM',
        scheduleVerified: true,
      },
    ]
    const result: FormattedDoctorSchedule = formatDoctorSchedule(schedule, 'ur')
    expect(result.hasSchedule).toBe(true)
    expect(result.isVerified).toBe(true)
    expect(result.summaryDays).toBe('پیر تا ہفتہ')
    expect(result.displaySchedule).toContain('پیر تا ہفتہ')
  })

  it('falls back safely when schedule is missing or empty', () => {
    const emptyResultEn = formatDoctorSchedule(null, 'en')
    expect(emptyResultEn.hasSchedule).toBe(false)
    expect(emptyResultEn.displaySchedule).toBe('Consult Hospital Desk')

    const emptyResultUr = formatDoctorSchedule(undefined, 'ur')
    expect(emptyResultUr.hasSchedule).toBe(false)
    expect(emptyResultUr.displaySchedule).toBe('ہسپتال ڈیسک سے رابطہ کریں')
  })
})

describe('Schedule Batch Save Zod Schema Validation', () => {
  const scheduleUpdateSchema = z.object({
    id: z.number().int().positive(),
    name: z.string().min(1).optional(),
    nameUrdu: z.string().optional(),
    isActive: z.boolean().optional(),
    opdSchedule: z
      .object({
        days: z.array(
          z.enum([
            'monday',
            'tuesday',
            'wednesday',
            'thursday',
            'friday',
            'saturday',
            'sunday',
          ])
        ),
        startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]\s?(AM|PM|am|pm)?$/i, 'Invalid start time format'),
        endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]\s?(AM|PM|am|pm)?$/i, 'Invalid end time format'),
        scheduleNote: z.string().optional(),
        scheduleVerified: z.boolean().default(true),
      })
      .optional(),
    expectedUpdatedAt: z.string().datetime().optional(),
  })

  const batchSaveSchema = z.object({
    updates: z.array(scheduleUpdateSchema).min(1, 'At least one update is required').max(200, 'Batch limit exceeded'),
  })

  it('validates a valid batch payload with multiple doctors', () => {
    const validPayload = {
      updates: [
        {
          id: 1,
          name: 'Prof. Dr. Muhammad Tahir',
          isActive: true,
          opdSchedule: {
            days: ['monday', 'wednesday', 'friday'] as const,
            startTime: '09:00 AM',
            endTime: '01:00 PM',
            scheduleNote: 'Room 12, First Floor OPD',
            scheduleVerified: true,
          },
          expectedUpdatedAt: '2026-10-27T10:00:00.000Z',
        },
        {
          id: 2,
          isActive: true,
          opdSchedule: {
            days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const,
            startTime: '02:00 PM',
            endTime: '09:00 PM',
            scheduleVerified: true,
          },
        },
      ],
    }

    const parsed = batchSaveSchema.safeParse(validPayload)
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.updates.length).toBe(2)
      expect(parsed.data.updates[0]?.opdSchedule?.days).toEqual(['monday', 'wednesday', 'friday'])
    }
  })

  it('rejects invalid day names in schedule', () => {
    const invalidPayload = {
      updates: [
        {
          id: 1,
          opdSchedule: {
            days: ['someday', 'friday'] as any,
            startTime: '09:00 AM',
            endTime: '01:00 PM',
          },
        },
      ],
    }

    const parsed = batchSaveSchema.safeParse(invalidPayload)
    expect(parsed.success).toBe(false)
  })

  it('rejects invalid time formats', () => {
    const invalidPayload = {
      updates: [
        {
          id: 1,
          opdSchedule: {
            days: ['monday'] as const,
            startTime: 'twenty past nine',
            endTime: '01:00 PM',
          },
        },
      ],
    }

    const parsed = batchSaveSchema.safeParse(invalidPayload)
    expect(parsed.success).toBe(false)
  })

  it('rejects empty batch requests', () => {
    const emptyPayload = { updates: [] }
    const parsed = batchSaveSchema.safeParse(emptyPayload)
    expect(parsed.success).toBe(false)
  })
})

describe('Appointment Booking Safety Firewall Invariants', () => {
  it('strictly preserves runtime booking disabled invariants', () => {
    const PUBLIC_APPOINTMENT_BOOKING_ENABLED = process.env.PUBLIC_APPOINTMENT_BOOKING_ENABLED || 'false'
    const PUBLIC_BOOKING_RUNTIME_SWITCH = process.env.PUBLIC_BOOKING_RUNTIME_SWITCH || 'paused'

    // The booking engine must remain gated off
    expect(PUBLIC_APPOINTMENT_BOOKING_ENABLED).toBe('false')
    expect(PUBLIC_BOOKING_RUNTIME_SWITCH).toBe('paused')
  })
})
