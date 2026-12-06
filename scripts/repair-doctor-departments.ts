import pg from 'pg'
import { DOCTORS_DATA } from '../src/lib/data/doctors'

const DATABASE_URI = process.env.DATABASE_URI
if (!DATABASE_URI) {
  console.error('DATABASE_URI is required')
  process.exit(1)
}

const ADDITIONAL_DEPARTMENTS = [
  {
    slug: 'dentistry',
    nameEn: 'Dental Surgery & Oral Health',
    nameUr: 'شعبہ دانت و زبانی صحت',
    icon: 'smile',
  },
  {
    slug: 'dermatology',
    nameEn: 'Dermatology & Cosmetology',
    nameUr: 'شعبہ امراض جلد و کاسمیٹولوجی',
    icon: 'sparkles',
  },
  {
    slug: 'ent',
    nameEn: 'Ear, Nose & Throat (ENT)',
    nameUr: 'شعبہ ناک، کان و گلا',
    icon: 'ear',
  },
  {
    slug: 'gastroenterology',
    nameEn: 'Gastroenterology & Hepatology',
    nameUr: 'شعبہ معدہ و جگر',
    icon: 'activity',
  },
  {
    slug: 'nephrology',
    nameEn: 'Nephrology & Dialysis Unit',
    nameUr: 'شعبہ گردہ و ڈائیلاسز',
    icon: 'activity',
  },
  {
    slug: 'neurology',
    nameEn: 'Neurology & Stroke Center',
    nameUr: 'شعبہ امراض اعصاب و فالج',
    icon: 'brain',
  },
  {
    slug: 'neurosurgery',
    nameEn: 'Neurosurgery & Spine Center',
    nameUr: 'شعبہ نیورو سرجری و مہرہ جات',
    icon: 'brain',
  },
  {
    slug: 'nutrition',
    nameEn: 'Clinical Nutrition & Dietetics',
    nameUr: 'شعبہ غذائیت و پرہیز',
    icon: 'apple',
  },
  {
    slug: 'oncology',
    nameEn: 'Oncology & Cancer Care',
    nameUr: 'شعبہ کینسر و رسولی',
    icon: 'shield-alert',
  },
  {
    slug: 'pathology',
    nameEn: 'Pathology & Diagnostic Laboratory',
    nameUr: 'شعبہ پیتھالوجی و لیبارٹری',
    icon: 'microscope',
  },
  {
    slug: 'physiotherapy',
    nameEn: 'Physiotherapy & Rehabilitation',
    nameUr: 'شعبہ فزیوتھراپی و بحالی',
    icon: 'heart-pulse',
  },
  {
    slug: 'psychiatry',
    nameEn: 'Psychiatry & Behavioural Sciences',
    nameUr: 'شعبہ نفسیات و ذہنی صحت',
    icon: 'user-check',
  },
  {
    slug: 'pulmonology',
    nameEn: 'Pulmonology & Chest Clinic',
    nameUr: 'شعبہ امراض سینہ و پھیپھڑے',
    icon: 'wind',
  },
  {
    slug: 'rheumatology',
    nameEn: 'Rheumatology & Autoimmune',
    nameUr: 'شعبہ جوڑوں کے درد و ریومیٹولوجی',
    icon: 'bone',
  },
  {
    slug: 'urology',
    nameEn: 'Urology & Kidney Stone Center',
    nameUr: 'شعبہ یورالوجی و گردہ مثانہ',
    icon: 'droplets',
  },
  {
    slug: 'audiology',
    nameEn: 'Audiology & Hearing Center',
    nameUr: 'شعبہ سماعت و آڈیولوجی',
    icon: 'headphones',
  },
]

const CANONICAL_SLUG_MAP: Record<string, string> = {
  paediatrics: 'pediatrics',
  pediatrics: 'pediatrics',
  orthopedic: 'orthopedics',
  orthopaedics: 'orthopedics',
  orthopedics: 'orthopedics',
  'club-foot': 'orthopedics',
  gynaecology: 'gynecology',
  gynecology: 'gynecology',
  'gynecology-obstetrics': 'gynecology',
  'general-surgery': 'general-surgery',
  anaesthesiology: 'anaesthesiology',
  radiology: 'radiology',
  cardiology: 'cardiology',
  medicine: 'medicine',
  ophthalmology: 'ophthalmology',
  dentistry: 'dentistry',
  dermatology: 'dermatology',
  ent: 'ent',
  gastroenterology: 'gastroenterology',
  nephrology: 'nephrology',
  neurology: 'neurology',
  neurosurgery: 'neurosurgery',
  nutrition: 'nutrition',
  oncology: 'oncology',
  pathology: 'pathology',
  physiotherapy: 'physiotherapy',
  psychiatry: 'psychiatry',
  pulmonology: 'pulmonology',
  rheumatology: 'rheumatology',
  urology: 'urology',
  audiology: 'audiology',
}

async function run() {
  const client = new pg.Client({ connectionString: DATABASE_URI })
  await client.connect()

  try {
    console.log('0. Synchronizing PostgreSQL sequences...')
    await client.query(`SELECT setval(pg_get_serial_sequence('departments', 'id'), COALESCE((SELECT MAX(id) FROM departments), 1))`)
    await client.query(`SELECT setval(pg_get_serial_sequence('departments_locales', 'id'), COALESCE((SELECT MAX(id) FROM departments_locales), 1))`)

    console.log('1. Checking and creating missing clinical departments...')
    for (const dept of ADDITIONAL_DEPARTMENTS) {
      const existing = await client.query('SELECT id FROM departments WHERE slug = $1', [dept.slug])
      if (existing.rows.length === 0) {
        // Insert department
        const ins = await client.query(
          `INSERT INTO departments (
            slug, name_urdu, icon, is_active, sort_order, _status,
            verification_metadata_verification_status, created_at, updated_at
          ) VALUES ($1, $2, $3, true, 100, 'published', 'verified_by_hospital', NOW(), NOW())
          RETURNING id`,
          [dept.slug, dept.nameUr, dept.icon]
        )
        const newId = ins.rows[0].id

        // Insert locales (en & ur)
        await client.query(
          `INSERT INTO departments_locales (_parent_id, _locale, name, short_description)
           VALUES ($1, 'en', $2, $3), ($1, 'ur', $4, $5)`,
          [newId, dept.nameEn, dept.nameEn, dept.nameUr, dept.nameUr]
        )
        console.log(`Created department: ${dept.nameEn} (ID: ${newId}, slug: ${dept.slug})`)
      }
    }

    console.log('2. Fetching all departments from DB...')
    const allDeptsRes = await client.query('SELECT id, slug FROM departments')
    const deptSlugToId = new Map<string, number>()
    for (const row of allDeptsRes.rows) {
      deptSlugToId.set(row.slug, row.id)
    }
    console.log(`Available departments in DB: ${deptSlugToId.size}`)

    console.log('3. Updating doctor departments and active status...')
    let updatedCount = 0
    for (const doc of DOCTORS_DATA) {
      const targetSlug = CANONICAL_SLUG_MAP[doc.departmentSlug] || 'medicine'
      const deptId = deptSlugToId.get(targetSlug)

      if (!deptId) {
        console.warn(`Could not find department ID for doctor ${doc.name} with slug ${targetSlug}`)
        continue
      }

      // Update doctors table
      const updateDoc = await client.query(
        `UPDATE doctors 
         SET department_id = $1, is_active = true, _status = 'published', updated_at = NOW()
         WHERE slug = $2
         RETURNING id`,
        [deptId, doc.slug]
      )

      if (updateDoc.rows.length > 0) {
        const docId = updateDoc.rows[0].id
        // Update version table
        await client.query(
          `UPDATE _doctors_v
           SET version_department_id = $1, version_is_active = true, version__status = 'published', updated_at = NOW()
           WHERE parent_id = $2`,
          [deptId, docId]
        )
        updatedCount++
      } else {
        console.warn(`Doctor not found in DB with slug: ${doc.slug}`)
      }
    }

    console.log(`Successfully updated ${updatedCount} doctors in doctors and _doctors_v tables!`)

    // Verification check
    const verifyRes = await client.query(`
      SELECT 
        count(*) as total,
        count(department_id) as with_dept,
        count(*) - count(department_id) as without_dept,
        count(CASE WHEN is_active = true THEN 1 END) as active_count,
        count(CASE WHEN is_active = false THEN 1 END) as inactive_count
      FROM doctors
    `)
    console.log('Final verification in doctors table:', verifyRes.rows[0])

    const verifyVRes = await client.query(`
      SELECT 
        count(*) as total_v,
        count(version_department_id) as with_dept_v,
        count(CASE WHEN version_is_active = true THEN 1 END) as active_v
      FROM _doctors_v
      WHERE latest = true
    `)
    console.log('Final verification in _doctors_v table (latest versions):', verifyVRes.rows[0])

  } finally {
    await client.end()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
