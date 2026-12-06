/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Public Live Clinic Queue & Real-Time Schedule Drift API
 */

import { NextRequest, NextResponse } from 'next/server'
import { getLiveQueueStatus } from '@/lib/appointments/booking-service'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const ref = searchParams.get('ref')?.trim()
  const sessionId = searchParams.get('session_id') ? Number(searchParams.get('session_id')) : undefined
  const doctorId = searchParams.get('doctor_id') ? Number(searchParams.get('doctor_id')) : undefined

  if (!ref && !sessionId && !doctorId) {
    return NextResponse.json(
      {
        success: false,
        error: 'Please provide either a patient appointment reference (?ref=RZ-...) or a clinic identifier (?session_id=... or ?doctor_id=...)',
      },
      { status: 400 }
    )
  }

  // Rate limiting by client IP
  const forwardedFor = request.headers.get('x-forwarded-for') || '127.0.0.1'
  const clientIp = (forwardedFor.split(',')[0] || '127.0.0.1').trim()
  const rateLimit = await checkRateLimit(`live_queue:${clientIp}`, 120, 60)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many live queue inquiries. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
    )
  }

  try {
    const queueData = await getLiveQueueStatus({
      reference: ref,
      sessionId,
      doctorId,
    })

    if (!queueData) {
      return NextResponse.json(
        {
          success: false,
          error: ref
            ? `No appointment found matching reference '${ref}'. Please verify your token reference.`
            : `No active clinic session found for the requested consultant today.`,
        },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: queueData,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (error: any) {
    console.error('[Live Queue API Error]:', error)
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to retrieve live queue telemetry',
      },
      { status: 500 }
    )
  }
}
