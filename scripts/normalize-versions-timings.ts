try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg'
const { Pool } = pg
import { normalizeTimeString } from './normalize-doctor-timings'

async function normalizeVersions() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  })

  try {
    const res = await pool.query(`
      SELECT id, start_time, end_time 
      FROM _doctors_v_version_opd_schedule
      WHERE start_time IS NOT NULL OR end_time IS NOT NULL
    `)

    console.log(`Checking ${res.rows.length} version rows...`)
    for (const row of res.rows) {
      const normStart = normalizeTimeString(row.start_time)
      const normEnd = normalizeTimeString(row.end_time)
      if (normStart !== row.start_time || normEnd !== row.end_time) {
        await pool.query(
          `UPDATE _doctors_v_version_opd_schedule 
           SET start_time = $1, end_time = $2 
           WHERE id = $3`,
          [normStart, normEnd, row.id]
        )
      }
    }
    console.log('✅ Versions table checked and normalized.')
  } catch (err: any) {
    console.log('Notice on versions table:', err.message)
  } finally {
    await pool.end()
  }
}

normalizeVersions()
