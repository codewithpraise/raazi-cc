/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Authoritative PostgreSQL Connection & Transaction Management
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {}
try {
  process.loadEnvFile?.('.env')
} catch {}

import pg from 'pg'

const { Pool } = pg

let globalPool: pg.Pool | null = null

export function getAppointmentDbPool(): pg.Pool {
  if (globalPool) {
    return globalPool
  }

  const connectionString = process.env.DATABASE_URI
  if (!connectionString) {
    throw new Error('DATABASE_URI is not defined in environment variables')
  }

  const isNeon = connectionString.includes('neon.tech')
  const requiresSsl = isNeon || connectionString.includes('sslmode=require')

  globalPool = new Pool({
    connectionString,
    ssl: requiresSsl ? { rejectUnauthorized: false } : undefined,
    max: 20, // Bounded pool appropriate for serverless / multi-instance
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    statement_timeout: 10000, // 10s query timeout to prevent runaway locks
  })

  globalPool.on('error', () => {
    console.error('[Appointment DB Pool Error]: Pool client error encountered.')
  })

  return globalPool
}

/**
 * Execute a query with the singleton pool.
 */
export async function query<T extends pg.QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<pg.QueryResult<T>> {
  const pool = getAppointmentDbPool()
  return pool.query<T>(text, params)
}

/**
 * Execute a callback inside an atomic transaction.
 * Supports automatic retry on transient serialization failures (code 40001)
 * or deadlock detected (code 40P01).
 */
export async function withTransaction<T>(
  callback: (client: pg.PoolClient) => Promise<T>,
  options: { maxRetries?: number } = {}
): Promise<T> {
  const pool = getAppointmentDbPool()
  const maxRetries = options.maxRetries ?? 3
  let attempt = 0

  while (attempt < maxRetries) {
    attempt++
    const client = await pool.connect()

    try {
      await client.query('BEGIN')
      const result = await callback(client)
      await client.query('COMMIT')
      return result
    } catch (error: any) {
      await client.query('ROLLBACK').catch(() => {})

      // 40001 = serialization_failure, 40P01 = deadlock_detected
      const isRetryable =
        error.code === '40001' ||
        error.code === '40P01' ||
        error.message?.includes('could not serialize access')

      if (isRetryable && attempt < maxRetries) {
        const jitter = Math.floor(Math.random() * 50) + 25 * Math.pow(2, attempt)
        console.warn(
          `[Appointment DB] Transient transaction conflict (${error.code}). Retrying attempt ${attempt}/${maxRetries} after ${jitter}ms...`
        )
        await new Promise((resolve) => setTimeout(resolve, jitter))
        continue
      }

      throw error
    } finally {
      client.release()
    }
  }

  throw new Error('Transaction failed after maximum retries')
}
