import './preload-env'
import { Pool } from 'pg'

// Point to raazi_staging
const prodUri = process.env.DATABASE_URI || ''
const u = new URL(prodUri)
u.pathname = '/raazi_staging'
const stagingUri = u.toString()

process.env.DATABASE_URI = stagingUri

async function setup() {
  console.log('🚀 Setting up dedicated staging database: raazi_staging...')
  console.log('Staging URI:', stagingUri.replace(/:[^:@]+@/, ':***@'))

  // 1. Initialize Payload to push/create CMS schema on raazi_staging
  console.log('--- Step 1: Initializing Payload CMS & Migrating Schema on raazi_staging ---')
  const { getPayload } = await import('payload')
  const config = (await import('../src/payload/payload.config')).default
  const payload = await getPayload({ config })
  if (typeof (payload.db as any).migrate === 'function') {
    console.log('  Executing Payload CMS migrations...')
    await (payload.db as any).migrate()
    console.log('  ✅ Payload CMS migrations executed successfully!')
  }

  // 2. Run appointment schema migrations on raazi_staging
  console.log('--- Step 2: Applying Phase 2 Appointment Schema ---')
  const pool = new Pool({ connectionString: stagingUri })
  const { APPOINTMENT_SCHEMA_SQL } = await import('../src/lib/appointments/migrations')
  await pool.query(APPOINTMENT_SCHEMA_SQL)
  console.log('✅ Applied APPOINTMENT_SCHEMA_SQL to raazi_staging')

  // 3. Ensure runtime control baseline
  await pool.query(`
    INSERT INTO app_runtime_controls (key, value, description, updated_by, updated_at)
    VALUES ('PUBLIC_BOOKING_RUNTIME_SWITCH', 'paused', 'Sub-second dynamic emergency pause switch for public appointment booking', 'system_init', NOW())
    ON CONFLICT (key) DO UPDATE 
    SET value = 'paused', updated_at = NOW();
  `)
  console.log('🔒 Staging app_runtime_controls: PUBLIC_BOOKING_RUNTIME_SWITCH = paused')

  // 4. Seed 4 admin users into raazi_staging
  console.log('--- Step 3: Seeding Admin Users into raazi_staging ---')
  const testStaffEmail = process.env.TEST_STAFF_EMAIL
  const testStaffPassword = process.env.TEST_STAFF_PASSWORD
  if (!testStaffEmail || !testStaffPassword) {
    throw new Error('TEST_STAFF_EMAIL and TEST_STAFF_PASSWORD required')
  }

  const users = [
    { email: testStaffEmail, password: testStaffPassword, name: 'IT Director', role: 'super_admin' },
    { email: 'content-admin@alkhidmatraazi.com', password: testStaffPassword, name: 'Clinical Content Lead', role: 'content_admin' },
    { email: 'editor@alkhidmatraazi.com', password: testStaffPassword, name: 'Media Editor', role: 'editor' },
    { email: 'viewer@alkhidmatraazi.com', password: testStaffPassword, name: 'Compliance Auditor', role: 'viewer' },
  ]

  for (const usr of users) {
    const existing = await payload.find({
      collection: 'admin-users',
      where: { email: { equals: usr.email } },
      limit: 1,
    })
    if (!existing.docs[0]) {
      await payload.create({
        collection: 'admin-users',
        data: {
          email: usr.email,
          name: usr.name,
          role: usr.role as any,
          password: usr.password,
          isActive: true,
        },
      })
      console.log(`  ✅ Created admin user: ${usr.email} (${usr.role})`)
    } else {
      console.log(`  ℹ️ Admin user already exists: ${usr.email}`)
    }
  }

  // 5. Seed clinical entities (departments, services, specialties, doctors) from import-content if empty
  const docCheck = await payload.find({ collection: 'doctors', limit: 5 })
  if (docCheck.totalDocs === 0) {
    console.log('--- Step 4: Importing Hospital Roster & Clinical Entities into raazi_staging ---')
    // We can copy from neondb or import
    const prodPool = new Pool({ connectionString: prodUri })
    
    // Copy departments
    const depts = await prodPool.query(`SELECT * FROM "departments"`)
    for (const d of depts.rows) {
      await pool.query(
        `INSERT INTO "departments" (id, name_en, name_ur, slug, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
        [d.id, d.name_en, d.name_ur, d.slug, d.is_active, d.created_at, d.updated_at]
      )
    }
    console.log(`  ✅ Copied ${depts.rows.length} departments`)

    // Copy services
    const svcs = await prodPool.query(`SELECT * FROM "services"`)
    for (const s of svcs.rows) {
      await pool.query(
        `INSERT INTO "services" (id, name_en, name_ur, slug, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
        [s.id, s.name_en, s.name_ur, s.slug, s.is_active, s.created_at, s.updated_at]
      )
    }
    console.log(`  ✅ Copied ${svcs.rows.length} services`)

    // Copy specialties
    const specs = await prodPool.query(`SELECT * FROM "specialties"`)
    for (const sp of specs.rows) {
      await pool.query(
        `INSERT INTO "specialties" (id, name_en, name_ur, slug, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
        [sp.id, sp.name_en, sp.name_ur, sp.slug, sp.is_active, sp.created_at, sp.updated_at]
      )
    }
    console.log(`  ✅ Copied ${specs.rows.length} specialties`)

    // Copy doctors
    const docs = await prodPool.query(`SELECT * FROM "doctors"`)
    for (const doc of docs.rows) {
      await pool.query(
        `INSERT INTO "doctors" (id, name_en, name_ur, slug, is_active, is_head_of_department, qualification, experience, opd_timing, room_number, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (id) DO NOTHING`,
        [doc.id, doc.name_en, doc.name_ur, doc.slug, doc.is_active, doc.is_head_of_department, doc.qualification, doc.experience, doc.opd_timing, doc.room_number, doc.created_at, doc.updated_at]
      )
    }
    console.log(`  ✅ Copied ${docs.rows.length} doctors`)

    // Copy clinic_sessions
    const sessions = await prodPool.query(`SELECT * FROM "clinic_sessions"`)
    for (const cs of sessions.rows) {
      await pool.query(
        `INSERT INTO "clinic_sessions" (id, session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot, facility_id, facility_name_snapshot, day_of_week, start_time, end_time, slot_duration_minutes, capacity_per_slot, booking_mode, status, is_active, approval_status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) ON CONFLICT (id) DO NOTHING`,
        [cs.id, cs.session_code, cs.doctor_id, cs.doctor_name_snapshot, cs.department_id, cs.department_name_snapshot, cs.facility_id, cs.facility_name_snapshot, cs.day_of_week, cs.start_time, cs.end_time, cs.slot_duration_minutes, cs.capacity_per_slot, cs.booking_mode, cs.status, cs.is_active, cs.approval_status, cs.created_at, cs.updated_at]
      )
    }
    console.log(`  ✅ Copied ${sessions.rows.length} clinic sessions`)

    // Copy appointment_slots
    const slots = await prodPool.query(`SELECT * FROM "appointment_slots"`)
    for (const sl of slots.rows) {
      await pool.query(
        `INSERT INTO "appointment_slots" (id, session_id, slot_date, start_time, end_time, slot_capacity, booked_count, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
        [sl.id, sl.session_id, sl.slot_date, sl.start_time, sl.end_time, sl.slot_capacity, sl.booked_count, sl.status, sl.created_at, sl.updated_at]
      )
    }
    console.log(`  ✅ Copied ${slots.rows.length} appointment slots`)

    await prodPool.end()
  } else {
    console.log(`ℹ️ Staging doctors already populated (${docCheck.totalDocs} consultants)`)
  }

  await pool.end()
  console.log('🎉 Staging database raazi_staging is fully provisioned and isolated!')
  process.exit(0)
}

setup().catch(err => {
  console.error('Fatal error during setup:', err)
  process.exit(1)
})
