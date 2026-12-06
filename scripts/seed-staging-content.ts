import './preload-env'

// Explicitly point to raazi_staging
const prodUri = process.env.DATABASE_URI || ''
const u = new URL(prodUri)
u.pathname = '/raazi_staging'
process.env.DATABASE_URI = u.toString()

console.log('Seeding content to staging database:', process.env.DATABASE_URI.replace(/:[^:@]+@/, ':***@'))

import { getPayload } from 'payload'
import config from '../src/payload/payload.config'
import { DOCTORS_DATA } from '../src/lib/data/doctors'
import { DEPARTMENTS_DATA } from '../src/lib/data/departments'
import { SERVICES_DATA } from '../src/lib/data/services'
import { IMPACT_METRICS } from '../src/lib/data/impact'

async function run() {
  const payload = await getPayload({ config })
  console.log('✅ Connected to Payload on raazi_staging')

  // Check doctors count
  const existingDocs = await payload.find({ collection: 'doctors', limit: 200 })
  console.log(`Current doctors count in raazi_staging: ${existingDocs.totalDocs}`)

  if (existingDocs.totalDocs < 159) {
    console.log('Seeding doctors and departments from authoritative hospital dataset...')
    // Import facilities
    const defaultFacility = {
      name: 'Alkhidmat Raazi Hospital Rawalpindi',
      nameUrdu: 'الخدمت راضی ہسپتال راولپنڈی',
      shortName: 'Main Hospital',
      slug: 'main-hospital',
      facilityType: 'main_hospital',
      isActive: true,
    }
    const facRes = await payload.find({ collection: 'facilities', where: { slug: { equals: defaultFacility.slug } } })
    let facilityId = facRes.docs[0]?.id
    if (!facilityId) {
      const created = await payload.create({ collection: 'facilities', data: defaultFacility })
      facilityId = created.id
    }

    // Import departments
    const deptMap = new Map<string, any>()
    for (const d of DEPARTMENTS_DATA) {
      const existing = await payload.find({ collection: 'departments', where: { slug: { equals: d.slug } } })
      if (existing.docs[0]) {
        deptMap.set(d.slug, existing.docs[0].id)
      } else {
        const created = await payload.create({
          collection: 'departments',
          data: {
            name: d.name,
            nameUrdu: d.nameUrdu,
            slug: d.slug,
            description: d.description,
            descriptionUrdu: d.descriptionUrdu,
            facility: facilityId,
            isActive: true,
          },
        })
        deptMap.set(d.slug, created.id)
      }
    }
    console.log(`  ✅ Departments seeded: ${deptMap.size}`)

    // Import specialties
    const specMap = new Map<string, any>()
    for (const doc of DOCTORS_DATA) {
      if (doc.specialization && !specMap.has(doc.specialization)) {
        const specSlug = doc.specialization.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
        const existing = await payload.find({ collection: 'specialties', where: { slug: { equals: specSlug } } })
        if (existing.docs[0]) {
          specMap.set(doc.specialization, existing.docs[0].id)
        } else {
          const created = await payload.create({
            collection: 'specialties',
            data: {
              name: doc.specialization,
              nameUrdu: doc.specializationUrdu || doc.specialization,
              slug: specSlug,
              department: deptMap.get(doc.departmentSlug),
              isActive: true,
            },
          })
          specMap.set(doc.specialization, created.id)
        }
      }
    }
    console.log(`  ✅ Specialties seeded: ${specMap.size}`)

    // Import doctors
    let seededDocs = 0
    for (const doc of DOCTORS_DATA) {
      const existing = await payload.find({ collection: 'doctors', where: { slug: { equals: doc.slug } } })
      if (!existing.docs[0]) {
        await payload.create({
          collection: 'doctors',
          data: {
            name: doc.name,
            nameUrdu: doc.nameUrdu,
            slug: doc.slug,
            department: deptMap.get(doc.departmentSlug),
            specialty: specMap.get(doc.specialization),
            qualification: doc.qualification,
            qualificationUrdu: doc.qualificationUrdu,
            experience: doc.experience,
            opdTiming: doc.opdTiming,
            opdTimingUrdu: doc.opdTimingUrdu,
            roomNumber: doc.roomNumber,
            isHeadOfDepartment: doc.isHeadOfDepartment || false,
            isActive: doc.isActive !== false,
          },
        })
        seededDocs++
      }
    }
    console.log(`  ✅ Doctors seeded: ${seededDocs}`)

    // Import Services
    for (const s of SERVICES_DATA) {
      const existing = await payload.find({ collection: 'services', where: { slug: { equals: s.slug } } })
      if (!existing.docs[0]) {
        await payload.create({
          collection: 'services',
          data: {
            name: s.name,
            nameUrdu: s.nameUrdu,
            slug: s.slug,
            description: s.description,
            descriptionUrdu: s.descriptionUrdu,
            department: deptMap.get(s.departmentSlug),
            isActive: true,
          },
        })
      }
    }
    console.log(`  ✅ Services seeded`)

    // Import Impact
    const existingImpact = await payload.find({ collection: 'impact-reports', limit: 5 })
    if (existingImpact.totalDocs === 0) {
      await payload.create({
        collection: 'impact-reports',
        data: {
          periodLabel: 'Annual Cumulative Report 2025-2026',
          patientsTreated: IMPACT_METRICS.patientsTreated,
          surgeriesPerformed: IMPACT_METRICS.surgeriesPerformed,
          freeTreatmentAmount: IMPACT_METRICS.freeTreatmentAmount,
          freeTreatmentAmountUrdu: IMPACT_METRICS.freeTreatmentAmountUrdu,
          emergencyCases: IMPACT_METRICS.emergencyCases,
          labTestsConducted: IMPACT_METRICS.labTestsConducted,
          isPublished: true,
        },
      })
      console.log('  ✅ Impact report seeded')
    }
  }

  // Populate clinic sessions and slots in raazi_staging for Phase 2 testing
  const { Pool } = await import('pg')
  const stagingPool = new Pool({ connectionString: process.env.DATABASE_URI })

  // Check clinic_sessions
  const sessCount = await stagingPool.query(`SELECT COUNT(*) FROM clinic_sessions`)
  if (parseInt(sessCount.rows[0].count, 10) === 0) {
    console.log('Seeding clinic sessions into raazi_staging...')
    const prodPool = new Pool({ connectionString: prodUri })
    const prodSessions = await prodPool.query(`SELECT * FROM clinic_sessions`)
    for (const cs of prodSessions.rows) {
      await stagingPool.query(
        `INSERT INTO clinic_sessions (id, session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot, facility_id, facility_name_snapshot, day_of_week, start_time, end_time, slot_duration_minutes, capacity_per_slot, booking_mode, status, is_active, approval_status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19) ON CONFLICT (id) DO NOTHING`,
        [cs.id, cs.session_code, cs.doctor_id, cs.doctor_name_snapshot, cs.department_id, cs.department_name_snapshot, cs.facility_id, cs.facility_name_snapshot, cs.day_of_week, cs.start_time, cs.end_time, cs.slot_duration_minutes, cs.capacity_per_slot, cs.booking_mode, cs.status, cs.is_active, cs.approval_status, cs.created_at, cs.updated_at]
      )
    }
    const prodSlots = await prodPool.query(`SELECT * FROM appointment_slots`)
    for (const sl of prodSlots.rows) {
      await stagingPool.query(
        `INSERT INTO appointment_slots (id, session_id, slot_date, start_time, end_time, slot_capacity, booked_count, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
        [sl.id, sl.session_id, sl.slot_date, sl.start_time, sl.end_time, sl.slot_capacity, sl.booked_count, sl.status, sl.created_at, sl.updated_at]
      )
    }
    await prodPool.end()
    console.log(`  ✅ Seeded ${prodSessions.rows.length} clinic sessions and ${prodSlots.rows.length} slots`)
  }

  await stagingPool.end()
  console.log('🎉 Staging database raazi_staging is fully populated and ready!')
  process.exit(0)
}

run().catch(err => {
  console.error('Fatal seeding error:', err)
  process.exit(1)
})
