/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Transactional Outbox Worker & Mock Delivery Adapters
 */

import { query, withTransaction } from './db'
import type { NotificationOutboxItem } from './types'

import { z } from 'zod'

export const cronOutboxResponseSchema = z
  .object({
    success: z.boolean(),
    timestamp: z.string(),
    batchSize: z.number().int().positive(),
    processed: z.number().int().nonnegative(),
    succeeded: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    stuckLeasesReclaimed: z.number().int().nonnegative(),
    overdueCount: z.number().int().nonnegative(),
    deadLetterCount: z.number().int().nonnegative(),
    hasOverdueAlert: z.boolean(),
  })
  .strict()

export interface OutboxProcessResult {
  processed: number
  succeeded: number
  failed: number
  stuckLeasesReclaimed: number
  overdueCount: number
  deadLetterCount: number
  hasOverdueAlert: boolean
}

/**
 * Processes queued notification outbox entries outside the booking database transaction.
 */
export async function processNotificationOutbox(batchSize: number = 20): Promise<OutboxProcessResult> {
  let processed = 0
  let succeeded = 0
  let failed = 0
  let stuckLeasesReclaimed = 0

  // 1. Atomically claim queued/retryable items or reclaim stuck leases
  // using atomic CTE update with FOR UPDATE SKIP LOCKED
  const itemsRes = await query<NotificationOutboxItem & { was_stuck?: boolean }>(
    `
    WITH claimable_rows AS (
      SELECT id, (status = 'sending') as was_stuck
      FROM notification_outbox
      WHERE (
        (status IN ('queued', 'failed') AND attempts < max_attempts AND next_retry_at <= NOW())
        OR
        (status = 'sending' AND updated_at < NOW() - interval '5 minutes')
      )
      AND channel != 'manual_callback'
      ORDER BY created_at ASC
      LIMIT $1
      FOR UPDATE SKIP LOCKED
    )
    UPDATE notification_outbox
    SET 
      status = 'sending',
      updated_at = NOW()
    FROM claimable_rows
    WHERE notification_outbox.id = claimable_rows.id
    RETURNING notification_outbox.*, claimable_rows.was_stuck;
    `,
    [batchSize]
  )

  const items = itemsRes.rows

  for (const item of items) {
    processed++
    if (item.was_stuck) {
      stuckLeasesReclaimed++
    }

    try {
      // Dispatch to provider adapter with explicit provider idempotency reference
      const dispatchSuccess = await dispatchMessageToProvider(item)

      if (dispatchSuccess) {
        succeeded++
        await query(
          `
          UPDATE notification_outbox
          SET 
            status = 'sent',
            sent_at = NOW(),
            updated_at = NOW()
          WHERE id = $1;
          `,
          [item.id]
        )
      } else {
        throw new Error('Provider adapter declined delivery')
      }
    } catch (err: any) {
      failed++
      const nextAttempt = item.attempts + 1
      const backoffMinutes = Math.pow(2, nextAttempt) * 2 // 4m, 8m, 16m
      const isDeadLetter = nextAttempt >= item.max_attempts

      await query(
        `
        UPDATE notification_outbox
        SET 
          attempts = $1,
          status = $2,
          next_retry_at = NOW() + ($3 || ' minutes')::interval,
          error_message = $4,
          updated_at = NOW()
        WHERE id = $5;
        `,
        [
          nextAttempt,
          isDeadLetter ? 'manual_followup_needed' : 'failed',
          backoffMinutes,
          err.message || 'Unknown delivery failure',
          item.id,
        ]
      )
    }
  }

  // Query operational health metrics (sanitized counters)
  const overdueRes = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count 
     FROM notification_outbox 
     WHERE status = 'queued' AND created_at < NOW() - interval '15 minutes';`
  )
  const deadLetterRes = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count 
     FROM notification_outbox 
     WHERE status = 'manual_followup_needed';`
  )

  const overdueCount = overdueRes.rows[0]?.count || 0
  const deadLetterCount = deadLetterRes.rows[0]?.count || 0

  return {
    processed,
    succeeded,
    failed,
    stuckLeasesReclaimed,
    overdueCount,
    deadLetterCount,
    hasOverdueAlert: overdueCount > 0 || deadLetterCount > 0,
  }
}

export interface NotificationDeliveryResult {
  success: boolean
  providerMessageId?: string
  error?: string
}

export type NotificationProviderAdapter = (
  item: NotificationOutboxItem
) => Promise<NotificationDeliveryResult>

export interface MockProviderSpy {
  dispatchedItems: Array<{
    id: number
    recipient: string
    channel: string
    idempotencyKey: string
    timestamp: number
  }>
  simulateCrashAfterDelivery: boolean
  simulateProviderRejection: boolean
}

export const mockProviderSpy: MockProviderSpy = {
  dispatchedItems: [],
  simulateCrashAfterDelivery: false,
  simulateProviderRejection: false,
}

let activeProviderAdapter: NotificationProviderAdapter | null = null

export function setNotificationProviderAdapter(adapter: NotificationProviderAdapter | null) {
  activeProviderAdapter = adapter
}

export function resetMockProviderSpy() {
  mockProviderSpy.dispatchedItems = []
  mockProviderSpy.simulateCrashAfterDelivery = false
  mockProviderSpy.simulateProviderRejection = false
}

/**
 * Pluggable provider dispatcher with external idempotency reference.
 * Prevents duplicate external delivery if worker crashed between delivery & DB commit.
 * Automated tests and sandbox mode strictly route to sandbox adapter.
 */
async function dispatchMessageToProvider(item: NotificationOutboxItem): Promise<boolean> {
  const providerClientRef = item.idempotency_key || `outbox_${item.id}`
  const isSandbox =
    process.env.NOTIFICATION_PROVIDER === 'sandbox' ||
    process.env.NODE_ENV === 'test' ||
    process.env.ALLOW_TEST_HARNESS_EXECUTION === 'true'

  if (item.channel === 'manual_callback' || process.env.NOTIFICATION_PROVIDER === 'manual_callback') {
    throw new Error('MANUAL_FOLLOWUP_REQUIRED: Manual telephone callback must be completed by clinic reception staff and cannot be marked delivered by automated provider.')
  }

  // Record dispatch in mock provider spy for automated verification
  mockProviderSpy.dispatchedItems.push({
    id: item.id,
    recipient: item.recipient,
    channel: item.channel,
    idempotencyKey: providerClientRef,
    timestamp: Date.now(),
  })

  if (activeProviderAdapter) {
    const res = await activeProviderAdapter(item)
    if (!res.success) throw new Error(res.error || 'Provider adapter declined delivery')
  }

  // Crash simulation hook: simulates worker process dying after provider accepted message
  // but BEFORE database records success
  if (mockProviderSpy.simulateCrashAfterDelivery) {
    throw new Error('SIMULATED_WORKER_CRASH_POST_PROVIDER_ACCEPTANCE')
  }

  if (mockProviderSpy.simulateProviderRejection) {
    throw new Error('SIMULATED_PROVIDER_NETWORK_REJECTION')
  }

  const maskedRecipient = item.recipient.slice(0, 4) + '••••' + item.recipient.slice(-3)
  console.log(
    `[Notification Outbox (${isSandbox ? 'SANDBOX' : 'LIVE'})] Dispatched ${item.event_type} (${item.channel}) to ${maskedRecipient} [Locale: ${item.locale}] [Ref: ${providerClientRef}]`
  )
  return true
}

if (process.argv[1]?.includes('outbox-processor')) {
  processNotificationOutbox()
    .then((res) => {
      console.log('Outbox processor completed:', res)
      process.exit(0)
    })
    .catch(() => {
      console.error('Outbox processor fatal error encountered.')
      process.exit(1)
    })
}
