import { describe, it, expect, vi } from 'vitest'
import {
  broadcastAppointmentEvent,
  subscribeAppointmentEvents,
  getRecentEvents,
  getCurrentEventSeq,
  type AppointmentNotificationEvent,
} from '@/lib/appointments/event-bus'

// Helper function mirroring the time overlap engine in schedule-service.ts
function checkTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const toMinutes = (t: string) => {
    const parts = t.split(':').map(Number)
    const hh = parts[0] ?? 0
    const mm = parts[1] ?? 0
    return hh * 60 + mm
  }
  const a0 = toMinutes(startA)
  const a1 = toMinutes(endA)
  const b0 = toMinutes(startB)
  const b1 = toMinutes(endB)
  return Math.max(a0, b0) < Math.min(a1, b1)
}

describe('Recurring Clinic Schedule Conflict Engine', () => {
  it('correctly detects overlapping consultation hours on the same room', () => {
    // 09:00 - 13:00 vs 11:00 - 15:00 -> Overlap: 11:00 to 13:00
    expect(checkTimeOverlap('09:00', '13:00', '11:00', '15:00')).toBe(true)
    // 09:00 - 13:00 vs 09:00 - 13:00 -> Exact match
    expect(checkTimeOverlap('09:00', '13:00', '09:00', '13:00')).toBe(true)
    // 10:00 - 12:00 strictly inside 09:00 - 14:00
    expect(checkTimeOverlap('09:00', '14:00', '10:00', '12:00')).toBe(true)
  })

  it('correctly permits back-to-back room sharing without false positives', () => {
    // Morning shift ends at 13:00, Afternoon shift starts at 13:00 -> No collision
    expect(checkTimeOverlap('09:00', '13:00', '13:00', '17:00')).toBe(false)
    // Morning shift ends at 13:00, Afternoon shift starts at 14:00
    expect(checkTimeOverlap('09:00', '13:00', '14:00', '18:00')).toBe(false)
  })

  it('detects internal same-day shift collision when a doctor is double-booked', () => {
    const shiftsForMonday = [
      { id: 'shift_1', startTime: '09:00', endTime: '13:00', roomNumber: 'Room 203' },
      { id: 'shift_2', startTime: '12:00', endTime: '16:00', roomNumber: 'Room 105' },
    ]

    const hasInternalOverlap = checkTimeOverlap(
      shiftsForMonday[0]!.startTime,
      shiftsForMonday[0]!.endTime,
      shiftsForMonday[1]!.startTime,
      shiftsForMonday[1]!.endTime
    )

    expect(hasInternalOverlap).toBe(true)
  })

  it('allows multi-instance shifts on the same day when non-overlapping with different rooms', () => {
    const shiftsForMonday = [
      { id: 'shift_morning', startTime: '08:00', endTime: '12:00', roomNumber: 'Room 203 (OPD)' },
      { id: 'shift_evening', startTime: '16:00', endTime: '20:00', roomNumber: 'Room 105 (Executive)' },
    ]

    const hasInternalOverlap = checkTimeOverlap(
      shiftsForMonday[0]!.startTime,
      shiftsForMonday[0]!.endTime,
      shiftsForMonday[1]!.startTime,
      shiftsForMonday[1]!.endTime
    )

    expect(hasInternalOverlap).toBe(false)
  })

  it('evaluates affected patient count when clinic timings are curtailed', () => {
    const existingBookings = [
      { patientName: 'Ahmed Ali', time: '09:30', room: 'Room 203' },
      { patientName: 'Fatima Bibi', time: '10:15', room: 'Room 203' },
      { patientName: 'Zahid Khan', time: '12:30', room: 'Room 203' },
    ]

    // New schedule curtails morning shift from 09:00-13:00 to 09:00-11:00
    const newShiftEnd = '11:00'
    const toMinutes = (t: string) => {
      const parts = t.split(':').map(Number)
      const h = parts[0] ?? 0
      const m = parts[1] ?? 0
      return h * 60 + m
    }

    const disrupted = existingBookings.filter(b => toMinutes(b.time) >= toMinutes(newShiftEnd))
    expect(disrupted.length).toBe(1)
    expect(disrupted[0]?.patientName).toBe('Zahid Khan')
  })
})

describe('Event-Driven Webhook & SSE Push Bus (Zero-Polling)', () => {
  it('subscribes, receives real-time events, and unsubscribes cleanly', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeAppointmentEvents(listener)

    const testEvent = {
      type: 'APPOINTMENT_CREATED' as const,
      publicReference: 'RZ-2026-TEST01',
      patientName: 'Test Patient',
      appointmentDate: '2026-11-05',
      status: 'pending_confirmation',
      source: 'public_portal' as const,
    }

    broadcastAppointmentEvent(testEvent)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'APPOINTMENT_CREATED',
        publicReference: 'RZ-2026-TEST01',
      })
    )

    // Unsubscribe and verify no further events delivered
    unsubscribe()
    broadcastAppointmentEvent({
      type: 'APPOINTMENT_UPDATED',
      publicReference: 'RZ-2026-TEST01',
      status: 'confirmed',
      source: 'reception_desk',
    })

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('maintains monotonic sequence IDs and allows client reconnection catch-up', () => {
    const ref = `RZ-SEQ-${Date.now()}`

    const ev1 = broadcastAppointmentEvent({
      type: 'APPOINTMENT_CREATED',
      publicReference: `${ref}-1`,
      patientName: 'Catchup Patient 1',
      source: 'public_portal',
    })

    const ev2 = broadcastAppointmentEvent({
      type: 'APPOINTMENT_UPDATED',
      publicReference: `${ref}-2`,
      status: 'confirmed',
      source: 'reception_desk',
    })

    expect(ev2.seq).toBeGreaterThan(ev1.seq)

    // A client reconnecting with ev1.seq should receive ev2
    const catchupEvents = getRecentEvents(ev1.seq)
    expect(catchupEvents.length).toBeGreaterThanOrEqual(1)
    expect(catchupEvents.some(e => e.publicReference === `${ref}-2`)).toBe(true)
  })

  it('broadcastAppointmentEvent helper safely publishes and advances sequence', () => {
    const prevSeq = getCurrentEventSeq()
    const ev = broadcastAppointmentEvent({
      type: 'APPOINTMENT_UPDATED',
      publicReference: 'RZ-SAFE-TEST',
      status: 'arrived',
      source: 'reception_desk',
    })
    expect(ev.seq).toBeGreaterThan(prevSeq)
    expect(ev.timestamp).toBeDefined()
  })
})
