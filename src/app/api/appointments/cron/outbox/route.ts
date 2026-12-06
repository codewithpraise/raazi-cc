/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Hosting-Aware Notification Outbox Dispatcher (Cron / Webhook)
 * 
 * Invoked by cloud cron schedulers (Vercel Cron, AWS EventBridge, Linux crontab)
 * to process queued notifications and reclaim stalled worker leases.
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  processNotificationOutbox,
  cronOutboxResponseSchema,
} from '@/lib/appointments/outbox-processor'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

function isAuthorized(request: NextRequest): boolean {
  const configuredSecret = process.env.CRON_SECRET
  if (!configuredSecret) {
    // If no secret configured, disallow external HTTP cron invocation for safety
    return false
  }

  const authHeader = request.headers.get('authorization')
  let providedSecret = ''

  if (authHeader?.startsWith('Bearer ')) {
    providedSecret = authHeader.slice(7).trim()
  } else {
    providedSecret = request.headers.get('x-cron-secret') || ''
  }

  if (!providedSecret || providedSecret.length !== configuredSecret.length) {
    return false
  }

  try {
    return crypto.timingSafeEqual(Buffer.from(providedSecret), Buffer.from(configuredSecret))
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  return handleCronDispatch(request)
}

export async function GET(request: NextRequest) {
  return handleCronDispatch(request)
}

async function handleCronDispatch(request: NextRequest) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized cron dispatch request.' },
        {
          status: 401,
          headers: { 'Cache-Control': 'no-store, max-age=0' },
        }
      )
    }

    const { searchParams } = new URL(request.url)
    const rawBatchSize = searchParams.get('batchSize')
    let batchSize = 20
    if (rawBatchSize) {
      const parsed = parseInt(rawBatchSize, 10)
      if (!isNaN(parsed) && parsed > 0 && parsed <= 100) {
        batchSize = parsed
      }
    }

    const result = await processNotificationOutbox(batchSize)

    const responsePayload = cronOutboxResponseSchema.parse({
      success: true,
      timestamp: new Date().toISOString(),
      batchSize,
      ...result,
    })

    return NextResponse.json(responsePayload, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
      },
    })
  } catch {
    console.error('[Cron Outbox Error]: Failed to process notification outbox.')
    return NextResponse.json(
      { success: false, error: 'Failed to process notification outbox' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
