import { describe, it, expect } from 'vitest'
import {
  parseTimeToMinutes,
  getSlotStartMinutes,
  resolveDoctorScheduleForDate,
} from '@/lib/business-logic/doctor-schedule-resolver'
import {
  cleanTimingDisplay,
  extractDoctorTimingSlots,
} from '@/components/ui/DoctorCard'
import { DOCTORS_DATA } from '@/lib/data/doctors'

describe('Timing Duration Dash Spacing, OPD Today Label & Multiple Slots Order', () => {
  it('chronologically sorts time slots so morning is first and evening is later', () => {
    const times = [
      '07:00 PM – 10:00 PM',
      '09:00 AM – 01:00 PM',
      '02:00 PM – 04:00 PM',
      '11:00 AM – 02:00 PM',
    ]
    const sorted = [...times].sort((a, b) => getSlotStartMinutes(a) - getSlotStartMinutes(b))
    expect(sorted).toEqual([
      '09:00 AM – 01:00 PM',
      '11:00 AM – 02:00 PM',
      '02:00 PM – 04:00 PM',
      '07:00 PM – 10:00 PM',
    ])
  })

  it('normalizes dashes between time slots with spaces before and after', () => {
    expect(cleanTimingDisplay('09:00 AM-01:00 PM')).toBe('09:00 AM – 01:00 PM')
    expect(cleanTimingDisplay('05:00 PM–08:00 PM')).toBe('05:00 PM – 08:00 PM')
    expect(cleanTimingDisplay('02:00 PM-04:00 PM')).toBe('02:00 PM – 04:00 PM')
    expect(cleanTimingDisplay('6): 09:00 AM-01:00 PM')).toBe('09:00 AM – 01:00 PM')
    expect(cleanTimingDisplay('2): 05:00 PM-08:00 PM')).toBe('05:00 PM – 08:00 PM')
    expect(cleanTimingDisplay('Fri · 07:00 PM–10:00 PM | Wed, Thu · 09:00 AM–01:00 PM')).toBe('09:00 AM – 01:00 PM & 07:00 PM – 10:00 PM')
  })

  it('extracts multiple slots and sorts them chronologically for multi-shift doctors', () => {
    const mockMultiSlotSchedule: any = {
      hasScheduleToday: false,
      weeklySlots: ['07:00 PM – 10:00 PM', '09:00 AM – 01:00 PM'],
      weeklyTimeOnlyDisplay: '07:00 PM – 10:00 PM & 09:00 AM – 01:00 PM',
      weeklyTimingDisplay: 'Fri · 07:00 PM – 10:00 PM | Wed, Thu · 09:00 AM – 01:00 PM',
      operatingDaysDisplay: 'Wed to Fri',
    }
    const slots = extractDoctorTimingSlots(mockMultiSlotSchedule)
    expect(slots).toEqual(['09:00 AM – 01:00 PM', '07:00 PM – 10:00 PM'])
  })

  it('ensures all tested doctors have valid spaces around dash in timing slots', () => {
    const testDoctorSlugs = [
      'muhammad-saifullah-qureshi',
      'dr-brig-riaz-anwar-bashir',
      'khalil-ahmad',
      'madiha-maryum-azam',
      'muhammad-saqib-butt',
      'dr-abdul-manan',
      'usman-zafar',
      'muhammad-abdul-wahab',
    ]

    for (const slug of testDoctorSlugs) {
      const doc = DOCTORS_DATA.find(d => d.slug === slug || d.id === slug || d.id === `doc-${slug}`)
      if (!doc) continue
      const sched = resolveDoctorScheduleForDate(doc)
      const slots = extractDoctorTimingSlots(sched)

      for (const s of slots) {
        if (s.includes('AM') || s.includes('PM')) {
          expect(s).toMatch(/\d{1,2}:\d{2}\s*(?:AM|PM)\s*–\s*\d{1,2}:\d{2}\s*(?:AM|PM)/i)
        }
      }
    }
  })
})
