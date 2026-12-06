try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { runAppointmentMigrations } from '../src/lib/appointments/migrations'
import { getAppointmentDbPool } from '../src/lib/appointments/db'

async function main() {
  try {
    await runAppointmentMigrations()
    const pool = getAppointmentDbPool()
    const res = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN ('appointment_types', 'clinic_sessions', 'session_exceptions', 'appointment_slots', 'appointments', 'appointment_events', 'notification_outbox', 'booking_rate_limits')
      ORDER BY table_name;
    `)
    console.log('✅ Migrated tables in PostgreSQL:', res.rows.map((r: any) => r.table_name))
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

main()
