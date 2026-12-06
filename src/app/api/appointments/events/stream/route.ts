/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Server-Sent Events (SSE) Stream Endpoint
 * 
 * Provides an event-driven push channel directly to authenticated reception desk dashboards.
 * Replaces expensive 15-second polling with zero-latency push notifications.
 */

import { NextRequest } from 'next/server'
import { subscribeAppointmentEvents, getRecentEvents, getCurrentEventSeq } from '@/lib/appointments/event-bus'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  // Validate staff authentication if requested from dashboard
  const staff = await getAuthenticatedStaff(request)
  const isStaff = Boolean(staff)

  // Client can send Last-Event-ID or query param sinceSeq to receive missed events
  const { searchParams } = new URL(request.url)
  const lastEventId = request.headers.get('last-event-id')
  const sinceSeqParam = searchParams.get('sinceSeq')
  const sinceSeq = sinceSeqParam ? parseInt(sinceSeqParam, 10) : lastEventId ? parseInt(lastEventId, 10) : undefined

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      // 1. Initial connection greeting & synchronization
      const initPayload = {
        type: 'CONNECTED',
        currentSeq: getCurrentEventSeq(),
        authenticated: isStaff,
        message: 'Raazi Hospital Real-Time Appointment Stream Active',
        timestamp: new Date().toISOString(),
      }
      controller.enqueue(encoder.encode(`event: ready\ndata: ${JSON.stringify(initPayload)}\n\n`))

      // 2. Catch up on any recent events if client reconnected
      if (typeof sinceSeq === 'number' && !isNaN(sinceSeq)) {
        const missedEvents = getRecentEvents(sinceSeq)
        for (const evt of missedEvents) {
          controller.enqueue(
            encoder.encode(`id: ${evt.seq}\nevent: appointment\ndata: ${JSON.stringify(evt)}\n\n`)
          )
        }
      }

      // 3. Subscribe to real-time events
      const unsubscribe = subscribeAppointmentEvents((event) => {
        try {
          // If unauthenticated patient client, mask confidential phone numbers
          const payload = isStaff
            ? event
            : {
                id: event.id,
                seq: event.seq,
                type: event.type,
                publicReference: event.publicReference,
                appointmentDate: event.appointmentDate,
                timestamp: event.timestamp,
              }

          controller.enqueue(
            encoder.encode(`id: ${event.seq}\nevent: appointment\ndata: ${JSON.stringify(payload)}\n\n`)
          )
        } catch {
          // Controller might be closed
        }
      })

      // 4. Send 25-second heartbeat ping to prevent connection drop through proxy/CDN
      const heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat ${new Date().toISOString()}\n\n`))
        } catch {
          clearInterval(heartbeatInterval)
        }
      }, 25000)

      // Clean up when request closes or terminates
      request.signal.addEventListener('abort', () => {
        clearInterval(heartbeatInterval)
        unsubscribe()
        try {
          controller.close()
        } catch {}
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform, no-store',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable buffering in Nginx / Cloudflare
    },
  })
}
