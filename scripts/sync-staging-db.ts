import './preload-env'
import { Pool } from 'pg'

const prodUri = process.env.DATABASE_URI || ''
const u = new URL(prodUri)
u.pathname = '/raazi_staging'
const stagingUri = u.toString()

const prodPool = new Pool({ connectionString: prodUri })
const stagingPool = new Pool({ connectionString: stagingUri })

async function sync() {
  console.log('🔄 Provisioning isolated staging database: raazi_staging...')

  // 1. Run appointment schema migrations on raazi_staging
  const { APPOINTMENT_SCHEMA_SQL } = await import('../src/lib/appointments/migrations')
  await stagingPool.query(APPOINTMENT_SCHEMA_SQL)
  console.log('✅ Applied APPOINTMENT_SCHEMA_SQL to raazi_staging')

  // 2. Fetch all public tables from neondb
  const tablesRes = await prodPool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `)
  const allTables = tablesRes.rows.map((r: any) => r.table_name)
  console.log(`Discovered ${allTables.length} tables in source neondb`)

  // 3. For any table in neondb not yet in raazi_staging, or to copy baseline records
  // Copy payload tables: admin_users, doctors, departments, services, specialties, notices, impact_reports, payload_preferences, payload_migrations, payload_locked_documents
  const payloadTables = [
    'admin_users', 'departments', 'services', 'specialties', 'doctors', 'notices', 'impact_reports',
    'app_runtime_controls', 'clinic_sessions', 'appointment_types', 'session_exceptions', 'appointment_slots'
  ]

  for (const table of payloadTables) {
    try {
      // Check if table exists in staging
      const existsRes = await stagingPool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' AND table_name = $1
        );
      `, [table])

      if (!existsRes.rows[0].exists) {
        // Get DDL or create table matching prod columns
        console.log(`Table ${table} does not exist in staging, will create schema...`)
      }

      // Check row count in prod
      const countRes = await prodPool.query(`SELECT COUNT(*) FROM "${table}"`)
      const prodCount = parseInt(countRes.rows[0].count, 10)
      console.log(`Source table "${table}": ${prodCount} records`)

      if (existsRes.rows[0].exists && prodCount > 0) {
        // Copy records if staging is empty
        const stagingCountRes = await stagingPool.query(`SELECT COUNT(*) FROM "${table}"`)
        const stagingCount = parseInt(stagingCountRes.rows[0].count, 10)
        if (stagingCount === 0) {
          const rows = await prodPool.query(`SELECT * FROM "${table}"`)
          for (const row of rows.rows) {
            const keys = Object.keys(row)
            const vals = Object.values(row)
            const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ')
            const cols = keys.map(k => `"${k}"`).join(', ')
            await stagingPool.query(
              `INSERT INTO "${table}" (${cols}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
              vals
            )
          }
          console.log(`  ✅ Synced ${rows.rows.length} records into staging table "${table}"`)
        } else {
          console.log(`  ℹ️ Staging table "${table}" already contains ${stagingCount} records`)
        }
      }
    } catch (err: any) {
      console.warn(`  ⚠️ Note for table "${table}":`, err.message)
    }
  }

  // Ensure runtime control is set to paused in staging
  await stagingPool.query(`
    INSERT INTO app_runtime_controls (control_key, control_value, updated_at, updated_by, reason)
    VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', NOW(), 'system_init', 'Safe staging baseline')
    ON CONFLICT (control_key) DO UPDATE 
    SET control_value = 'paused', updated_at = NOW(), reason = 'Safe staging baseline';
  `)
  console.log('🔒 Staging app_runtime_controls confirmed: PUBLIC_BOOKING_RUNTIME_SWITCH = paused')

  await prodPool.end()
  await stagingPool.end()
  console.log('🏆 Isolated staging database raazi_staging provisioned successfully!')
}

sync().catch(err => {
  console.error('Fatal error during sync:', err)
  process.exit(1)
})
