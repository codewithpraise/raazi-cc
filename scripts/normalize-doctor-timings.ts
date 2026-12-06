try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg'
const { Pool } = pg

export function normalizeTimeString(str: string | null | undefined): string {
  if (!str) return ''
  const trimmed = str.trim()
  if (!trimmed) return ''

  // Already standard formatted: e.g. "04:00 PM" or "11:30 AM" or "4:00 PM"
  const standardMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (standardMatch) {
    const h = parseInt(standardMatch[1], 10)
    const m = standardMatch[2]
    const period = standardMatch[3].toUpperCase()
    return `${h.toString().padStart(2, '0')}:${m} ${period}`
  }

  // Matches e.g. "6PM", "6 PM", "11AM", "11 AM"
  const hourPeriodMatch = trimmed.match(/^(\d{1,2})\s*(AM|PM)$/i)
  if (hourPeriodMatch) {
    const h = parseInt(hourPeriodMatch[1], 10)
    const period = hourPeriodMatch[2].toUpperCase()
    return `${h.toString().padStart(2, '0')}:00 ${period}`
  }

  // Matches e.g. "1:30PM", "10:30AM", "2.30PM"
  const colonPeriodMatch = trimmed.match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/i)
  if (colonPeriodMatch) {
    const h = parseInt(colonPeriodMatch[1], 10)
    const m = colonPeriodMatch[2]
    let period = (colonPeriodMatch[3] || '').toUpperCase()
    if (!period) {
      period = (h >= 7 && h <= 11) ? 'AM' : 'PM'
    }
    return `${h.toString().padStart(2, '0')}:${m} ${period}`
  }

  // Naked integer e.g. "4", "7", "2", "8", "9", "10", "11", "12"
  const nakedNumMatch = trimmed.match(/^(\d{1,2})$/)
  if (nakedNumMatch) {
    const h = parseInt(nakedNumMatch[1], 10)
    const period = (h >= 7 && h <= 11) ? 'AM' : 'PM'
    return `${h.toString().padStart(2, '0')}:00 ${period}`
  }

  // Malformed "30AM" or "30PM" from old corrupt strings
  if (/^30\s*AM$/i.test(trimmed)) {
    return '10:30 AM'
  }
  if (/^30\s*PM$/i.test(trimmed)) {
    return '01:30 PM'
  }

  return trimmed
}

async function runNormalization() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  })

  try {
    const res = await pool.query(`
      SELECT id, start_time, end_time 
      FROM doctors_opd_schedule
      WHERE start_time IS NOT NULL OR end_time IS NOT NULL
    `)

    console.log(`Analyzing ${res.rows.length} schedule rows in PostgreSQL...`)
    let updatedCount = 0

    for (const row of res.rows) {
      const normStart = normalizeTimeString(row.start_time)
      const normEnd = normalizeTimeString(row.end_time)

      if (normStart !== row.start_time || normEnd !== row.end_time) {
        await pool.query(
          `UPDATE doctors_opd_schedule 
           SET start_time = $1, end_time = $2 
           WHERE id = $3`,
          [normStart, normEnd, row.id]
        )
        updatedCount++
      }
    }

    console.log(`✅ Successfully normalized ${updatedCount} schedule rows with minutes (e.g. 04:00 PM - 07:00 PM)!`)

    // Verify distinct timings after normalization
    const after = await pool.query(`
      SELECT DISTINCT start_time, end_time, COUNT(*) as count
      FROM doctors_opd_schedule
      GROUP BY start_time, end_time
      ORDER BY count DESC
      LIMIT 20
    `)
    console.log('Sample normalized timings:', after.rows)
  } catch (err: any) {
    console.error('Error normalizing timings:', err.message)
  } finally {
    await pool.end()
  }
}

runNormalization()
