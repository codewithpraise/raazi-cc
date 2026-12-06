/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Real-Time Appointment Event Bus & Push Notification System
 * 
 * Replaces expensive interval database polling with an event-driven push architecture.
 * Distributes instant push notifications to connected staff dashboards and webhooks
 * whenever appointments are submitted, confirmed, cancelled, or rescheduled.
 */

import { EventEmitter } from 'events'

export type AppointmentEventType =
  | 'APPOINTMENT_CREATED'
  | 'APPOINTMENT_UPDATED'
  | 'APPOINTMENT_CANCELLED'
  | 'APPOINTMENT_CALLED'
  | 'ROSTER_INVALIDATED'

export interface AppointmentNotificationEvent {
  id: string
  seq: number
  type: AppointmentEventType
  publicReference?: string
  patientName?: string
  doctorName?: string
  departmentName?: string
  appointmentDate?: string
  status?: string
  timestamp: string
  source: 'public_portal' | 'reception_desk' | 'webhook' | 'system'
  metadata?: Record<string, any>
}

// Global persistent emitter across Next.js module reloads in development
declare global {
  // eslint-disable-next-line no-var
  var __raaziAppointmentEmitter: EventEmitter | undefined
  // eslint-disable-next-line no-var
  var __raaziEventSeq: number | undefined
  // eslint-disable-next-line no-var
  var __raaziEventBuffer: AppointmentNotificationEvent[] | undefined
}

const emitter: EventEmitter = global.__raaziAppointmentEmitter || new EventEmitter()
emitter.setMaxListeners(200)

if (!global.__raaziAppointmentEmitter) {
  global.__raaziAppointmentEmitter = emitter
}

if (typeof global.__raaziEventSeq !== 'number') {
  global.__raaziEventSeq = 0
}

if (!global.__raaziEventBuffer) {
  global.__raaziEventBuffer = []
}

const BUFFER_MAX_SIZE = 100

/**
 * Broadcast an appointment change event to all active SSE subscribers and listeners.
 */
export function broadcastAppointmentEvent(
  event: Omit<AppointmentNotificationEvent, 'id' | 'seq' | 'timestamp'>
): AppointmentNotificationEvent {
  global.__raaziEventSeq = (global.__raaziEventSeq || 0) + 1
  const seq = global.__raaziEventSeq
  const now = new Date().toISOString()
  const eventId = `evt_${seq}_${Date.now()}`

  const fullEvent: AppointmentNotificationEvent = {
    ...event,
    id: eventId,
    seq,
    timestamp: now,
  }

  // Add to rolling buffer
  const buffer = global.__raaziEventBuffer || []
  buffer.push(fullEvent)
  if (buffer.length > BUFFER_MAX_SIZE) {
    buffer.shift()
  }
  global.__raaziEventBuffer = buffer

  // Emit event
  emitter.emit('appointment_event', fullEvent)

  return fullEvent
}

/**
 * Subscribe a callback to the appointment event bus.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeAppointmentEvents(
  listener: (event: AppointmentNotificationEvent) => void
): () => void {
  emitter.on('appointment_event', listener)
  return () => {
    emitter.off('appointment_event', listener)
  }
}

/**
 * Retrieve recent events since a given sequence ID or timestamp for reconnection catch-up.
 */
export function getRecentEvents(sinceSeq?: number): AppointmentNotificationEvent[] {
  const buffer = global.__raaziEventBuffer || []
  if (typeof sinceSeq === 'number') {
    return buffer.filter((e) => e.seq > sinceSeq)
  }
  return buffer.slice(-20)
}

/**
 * Get current event sequence number.
 */
export function getCurrentEventSeq(): number {
  return global.__raaziEventSeq || 0
}
