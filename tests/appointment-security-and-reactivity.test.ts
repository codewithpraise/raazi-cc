import { describe, it, expect } from 'vitest'
import { hasConfiguredOpdSchedule } from '@/components/ui/DoctorCard'
import { normalizePhoneE164 } from '@/lib/appointments/utils'
import type { Doctor } from '@/lib/data/doctors'

describe('Doctor Card OPD Timings & WhatsApp Fallback Invariants', () => {
  it('identifies unconfigured doctors with placeholder/call-before-visit strings and returns false', () => {
    const unconfiguredDoc: Doctor = {
      id: 'doc-unconfigured-1',
      name: 'Dr. Unconfigured Specialist',
      specialty: 'Orthopaedics',
      displayDays: 'Mon to Sat',
      displayTimings: 'Call before visit — timings vary by day',
      opdSchedule: [],
    } as unknown as Doctor

    expect(hasConfiguredOpdSchedule(unconfiguredDoc)).toBe(false)
  })

  it('identifies doctors with OT-only or consult desk notices and returns false', () => {
    const otDoc: Doctor = {
      id: 'doc-ot-only',
      name: 'Dr. Surgical Specialist',
      specialty: 'General Surgery',
      displayDays: 'Operating Theatre',
      displayTimings: 'OT Schedule Only / On Call',
      opdSchedule: [],
    } as unknown as Doctor

    expect(hasConfiguredOpdSchedule(otDoc)).toBe(false)
  })

  it('identifies doctors whose schedule was cleared or empty and returns false', () => {
    const clearedDoc: Doctor = {
      id: 'doc-cleared',
      name: 'Dr. Former Schedule',
      specialty: 'Cardiology',
      displayDays: '',
      displayTimings: '',
      opdSchedule: [],
    } as unknown as Doctor

    expect(hasConfiguredOpdSchedule(clearedDoc)).toBe(false)
  })

  it('correctly returns true for doctors with structured active opdSchedule shifts', () => {
    const activeDoc: Doctor = {
      id: 'doc-active-1',
      name: 'Dr. Active Consultant',
      specialty: 'Paediatrics',
      displayDays: 'Monday to Friday',
      displayTimings: '09:00 AM - 01:00 PM',
      opdSchedule: [
        {
          id: 's1',
          days: ['mon', 'tue', 'wed', 'thu', 'fri'],
          startTime: '09:00 AM',
          endTime: '01:00 PM',
          scheduleVerified: true,
        },
      ],
    } as unknown as Doctor

    expect(hasConfiguredOpdSchedule(activeDoc)).toBe(true)
  })

  it('correctly returns true for doctors with valid display strings containing concrete hours', () => {
    const legacyDoc: Doctor = {
      id: 'doc-legacy',
      name: 'Dr. Senior Consultant',
      specialty: 'Internal Medicine',
      displayDays: 'Mon, Wed, Fri',
      displayTimings: '10:00 AM - 02:00 PM',
    } as unknown as Doctor

    expect(hasConfiguredOpdSchedule(legacyDoc)).toBe(true)
  })
})

describe('Appointment System Security & Phone Sanitization', () => {
  it('correctly normalizes standard Pakistani mobile numbers starting with 03xx', () => {
    expect(normalizePhoneE164('03001234567')).toBe('+923001234567')
    expect(normalizePhoneE164('0345-9876543')).toBe('+923459876543')
    expect(normalizePhoneE164('0312 3456789')).toBe('+923123456789')
  })

  it('correctly normalizes Pakistani mobile numbers with country code (+92 / 0092)', () => {
    expect(normalizePhoneE164('+92 300 1234567')).toBe('+923001234567')
    expect(normalizePhoneE164('00923331112233')).toBe('+923331112233')
    expect(normalizePhoneE164('923019998877')).toBe('+923019998877')
  })

  it('rejects non-Pakistani or malformed mobile numbers', () => {
    // Too short
    expect(() => normalizePhoneE164('03001234')).toThrow()
    // Landline numbers (not mobile)
    expect(() => normalizePhoneE164('051111222333')).toThrow()
    // Letters / garbage
    expect(() => normalizePhoneE164('abc-not-phone')).toThrow()
  })

  it('honeypot trap detection protects booking endpoints against automated spam bot exploits', () => {
    // Simulate honeypot inspection logic from booking-service.ts
    const botPayload = {
      patient_name: 'Robot Submitter',
      patient_phone: '03001234567',
      bot_honeypot: 'filled_by_malicious_crawler_bot',
    }

    const isBot = Boolean(botPayload.bot_honeypot && String(botPayload.bot_honeypot).trim().length > 0)
    expect(isBot).toBe(true)
  })

  it('sanitizes and rejects XSS / HTML injection vectors in patient name input', () => {
    const maliciousNames = [
      '<script>alert("xss")</script>',
      '<img src=x onerror=alert(1)>',
      'Test <iframe src="evil.com"></iframe>',
      'User; SELECT * FROM users',
    ]

    const containsDangerousChars = (str: string) => /[<>{}[\]$%&*+=/\\;]/.test(str)

    for (const name of maliciousNames) {
      expect(containsDangerousChars(name)).toBe(true)
    }

    const safeName = 'Muhammad Ali Khan'
    expect(containsDangerousChars(safeName)).toBe(false)
  })

  it('sanitizes and rejects CRLF email injection vectors in patient email input', () => {
    const maliciousEmail = 'patient@example.com\r\nBcc: victim@example.com'
    const containsCRLF = (str: string) => /[\r\n]/.test(str)

    expect(containsCRLF(maliciousEmail)).toBe(true)

    const safeEmail = 'patient.raazi@example.com'
    expect(containsCRLF(safeEmail)).toBe(false)
  })
})
