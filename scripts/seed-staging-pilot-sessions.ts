import './preload-env'

// Explicitly set staging URI before importing db
const stagingUri = process.env.STAGING_DATABASE_URI || process.env.DATABASE_URI?.replace('/neondb', '/raazi_staging')
if (!stagingUri || !stagingUri.includes('raazi_staging')) {
  console.error('FATAL: Could not resolve raazi_staging URI!')
  process.exit(1)
}
process.env.DATABASE_URI = stagingUri

import { seedPilotSessionsAndSlots } from '../src/lib/appointments/seed-pilot-sessions'
import { query } from '../src/lib/appointments/db'

async function main() {
  console.log('Target database:', stagingUri.replace(/:[^:@]+@/, ':***@'))
  await seedPilotSessionsAndSlots()
  
  // Verify sessions
  const res = await query(`
    SELECT session_code, approval_status, approved_at 
    FROM clinic_sessions 
    WHERE session_code IN ('PILOT-CARDIO-01', 'PILOT-PEDIA-01', 'PILOT-GYNAE-01')
  `)
  console.log('Seeded sessions in raazi_staging:', res.rows)

  // Verify discrete slots
  const slotsRes = await query(`SELECT COUNT(*)::int as count FROM appointment_slots`)
  console.log('Total discrete slots in raazi_staging:', slotsRes.rows[0].count)
  
  // Ensure runtime control is paused
  await query(`
    INSERT INTO app_runtime_controls (key, value, updated_by)
    VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'staging-init')
    ON CONFLICT (key) DO UPDATE SET value = 'paused', updated_at = NOW();
  `)
  console.log('Confirmed PUBLIC_BOOKING_RUNTIME_SWITCH = paused in raazi_staging')
}

main().catch(err => {
  console.error('Error seeding staging sessions:', err)
  process.exit(1)
})
