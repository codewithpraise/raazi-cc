try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { query } from '../src/lib/appointments/db'

async function inspect() {
  try {
    const sampleDocs = await query('SELECT id, title, slug, is_active, department_id, facility_id FROM doctors WHERE is_active = true LIMIT 3')
    console.log('Sample Doctors:', sampleDocs.rows)

    const sampleDepts = await query('SELECT * FROM departments LIMIT 3')
    console.log('Sample Departments:', sampleDepts.rows)

    process.exit(0)
  } catch (err) {
    console.error('Error querying:', err)
    process.exit(1)
  }
}

inspect()
