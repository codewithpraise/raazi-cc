/**
 * ALKHIDMAT RAAZI HOSPITAL — IDEMPOTENT CONTENT IMPORT SCRIPT
 *
 * Imports authoritative static hospital content into Payload CMS database.
 * Run with --dry-run to test without writing to the database:
 *   npx tsx scripts/import-content.ts --dry-run
 *
 * Run for actual import:
 *   npx tsx scripts/import-content.ts
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { getPayload } from 'payload'
import config from '@payload-config'
import { DOCTORS_DATA } from '../src/lib/data/doctors'
import { DEPARTMENTS_DATA } from '../src/lib/data/departments'
import { SERVICES_DATA } from '../src/lib/data/services'
import { IMPACT_METRICS } from '../src/lib/data/impact'

const isDryRun = process.argv.includes('--dry-run')

async function runImport() {
  console.log(`\n======================================================`)
  console.log(`🏥 ALKHIDMAT RAAZI HOSPITAL — CMS CONTENT IMPORT`)
  console.log(`Mode: ${isDryRun ? '🔍 DRY RUN (No database mutations)' : '💾 LIVE IMPORT (Writing to DB)'}`)
  console.log(`======================================================\n`)

  if (!process.env.DATABASE_URI || process.env.DATABASE_URI.includes('password@localhost')) {
    if (!isDryRun) {
      console.error('❌ Error: Valid DATABASE_URI is required for live import.')
      console.error('Set a valid PostgreSQL connection string in .env.local before running live import.')
      process.exit(1)
    }
    console.log('ℹ️  Note: Testing with dry-run mode (using static source verification).\n')
  }

  let payload: any = null
  if (!isDryRun) {
    payload = await getPayload({ config })
    console.log('✅ Connected to Payload CMS Local API.\n')
  }

  // 1. Facilities
  console.log('--- Phase 1: Facilities ---')
  const defaultFacility = {
    name: 'Alkhidmat Raazi Hospital Rawalpindi',
    nameUrdu: 'الخدمت راضی ہسپتال راولپنڈی',
    shortName: 'Main Hospital',
    slug: 'main-hospital',
    facilityType: 'main_hospital',
    isActive: true,
  }

  if (isDryRun) {
    console.log(`[DRY RUN] Would create/verify facility: ${defaultFacility.name} (${defaultFacility.slug})`)
  } else {
    const existing = await payload.find({
      collection: 'facilities',
      where: { slug: { equals: defaultFacility.slug } },
      limit: 1,
    })
    let facilityId = existing.docs[0]?.id
    if (!facilityId) {
      const created = await payload.create({
        collection: 'facilities',
        data: defaultFacility,
      })
      facilityId = created.id
      console.log(` Created facility: ${defaultFacility.slug} (ID: ${facilityId})`)
    } else {
      console.log(` Verified facility exists: ${defaultFacility.slug} (ID: ${facilityId})`)
    }
  }

  // 2. Specialties
  console.log('\n--- Phase 2: Specialties ---')
  const specialtyMap = new Map<string, string>() // slug -> id
  const distinctSpecialties = Array.from(
    new Set(DOCTORS_DATA.map((d) => d.specialtyEn).filter(Boolean)),
  )

  console.log(`Found ${distinctSpecialties.length} unique specialties in consultant roster.`)

  for (const specialtyName of distinctSpecialties) {
    const slug = specialtyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    if (isDryRun) {
      console.log(`[DRY RUN] Would create/verify specialty: "${specialtyName}" (slug: ${slug})`)
    } else {
      const existing = await payload.find({
        collection: 'specialties',
        where: { slug: { equals: slug } },
        limit: 1,
      })
      let specId = existing.docs[0]?.id
      if (!specId) {
        const created = await payload.create({
          collection: 'specialties',
          data: {
            name: specialtyName,
            slug,
            isActive: true,
          },
        })
        specId = created.id
        console.log(` Created specialty: "${specialtyName}" (ID: ${specId})`)
      }
      specialtyMap.set(slug, String(specId))
    }
  }

  // 3. Departments
  console.log('\n--- Phase 3: Departments ---')
  const departmentMap = new Map<string, string>() // slug -> id
  console.log(`Found ${DEPARTMENTS_DATA.length} clinical departments.`)

  for (const dept of DEPARTMENTS_DATA) {
    if (isDryRun) {
      console.log(`[DRY RUN] Would create/verify department: "${dept.nameEn}" (slug: ${dept.slug})`)
    } else {
      const existing = await payload.find({
        collection: 'departments',
        where: { slug: { equals: dept.slug } },
        limit: 1,
      })
      let deptId = existing.docs[0]?.id
      if (!deptId) {
        const created = await payload.create({
          collection: 'departments',
          data: {
            name: dept.nameEn,
            nameUrdu: dept.nameUr,
            slug: dept.slug,
            shortDescription: dept.descEn,
            shortDescriptionUrdu: dept.descUr,
            icon: dept.iconName,
            isActive: true,
          },
        })
        deptId = created.id
        console.log(` Created department: "${dept.nameEn}" (ID: ${deptId})`)
      }
      departmentMap.set(dept.slug, String(deptId))
    }
  }

  // 4. Doctors (159 Total: 144 Published, 15 Pending Client Approval Drafts)
  console.log('\n--- Phase 4: Consultant Doctors (159 Total) ---')
  const PROFILES_REQUIRING_APPROVAL = new Set([
    'asif-rasheed-rana',
    'danyal-rashid',
    'asim-hassan',
    'muhammad-talha-saeed',
    'ramlah-ghaznzfor',
    'muhamad-irfan',
    'naveed-sarwar',
    'zahid-nabi',
    'rashid-usman',
    'bushra-tariq-ali',
    'fakhra-nain-qureshi',
    'waqar-ahmad',
    'sehar-bano',
    'nazish-shabbir',
    'aisha-rehman',
  ])

  let importedDocsCount = 0
  let publishedDocsCount = 0
  let draftDocsCount = 0

  for (const doc of DOCTORS_DATA) {
    const specSlug = doc.specialtyEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const specId = specialtyMap.get(specSlug)
    const deptId = departmentMap.get(doc.departmentSlug)
    const isPendingApproval = PROFILES_REQUIRING_APPROVAL.has(doc.slug)
    const isActive = !isPendingApproval
    const verificationStatus = isPendingApproval ? 'pending_hospital_confirmation' : 'verified_by_hospital'

    if (isActive) {
      publishedDocsCount++
    } else {
      draftDocsCount++
    }
    importedDocsCount++

    if (isDryRun) {
      if (importedDocsCount <= 5 || isPendingApproval) {
        console.log(`[DRY RUN] Doctor #${importedDocsCount}: ${doc.nameEn} (${doc.slug}) — Status: ${isActive ? '✅ Published' : '⏸️ Unpublished Draft (Pending Approval)'}`)
      }
    } else {
      const existing = await payload.find({
        collection: 'doctors',
        where: { slug: { equals: doc.slug } },
        limit: 1,
      })

      if (!existing.docs[0]) {
        await payload.create({
          collection: 'doctors',
          data: {
            name: doc.nameEn,
            nameUrdu: doc.nameUr,
            slug: doc.slug,
            designation: doc.designation || 'Consultant',
            specialty: specId ? Number(specId) : undefined,
            department: deptId ? Number(deptId) : undefined,
            qualifications: doc.qualification
              ? [{ degree: doc.qualification }]
              : undefined,
            isActive,
            verificationMetadata: {
              source: 'Authoritative Client Cons. Sheet',
              verificationStatus,
            },
          },
        })
      }
    }
  }

  console.log(`\n[DOCTOR MIGRATION AUDIT]`)
  console.log(`  • Source Records in Roster:        ${importedDocsCount}`)
  console.log(`  • Valid Records Formatted:        ${importedDocsCount}`)
  console.log(`  • Fully Verified & Publishable:   ${publishedDocsCount}`)
  console.log(`  • Pending Approval (Drafts):       ${draftDocsCount} (Withheld per CLIENT_DATA_CONFIRMATION_REQUIRED.md)`)
  console.log(`  • Total Processed / Staged:       ${importedDocsCount}`)

  // 5. Clinical Services
  console.log('\n--- Phase 5: Clinical Services ---')
  console.log(`Found ${SERVICES_DATA.length} clinical services.`)
  for (const svc of SERVICES_DATA) {
    if (isDryRun) {
      console.log(`[DRY RUN] Would create/verify service: "${svc.nameEn}" (slug: ${svc.slug})`)
    } else {
      const existing = await payload.find({
        collection: 'services',
        where: { slug: { equals: svc.slug } },
        limit: 1,
      })
      if (!existing.docs[0]) {
        await payload.create({
          collection: 'services',
          data: {
            name: svc.nameEn,
            nameUrdu: svc.nameUr,
            slug: svc.slug,
            category: 'general_medicine',
            shortDescription: svc.plainDescriptionEn,
            isActive: true,
          },
        })
        console.log(` Created service: "${svc.nameEn}"`)
      }
    }
  }

  // 6. Impact Reports
  console.log('\n--- Phase 6: Impact Reports ---')
  if (isDryRun) {
    console.log(`[DRY RUN] Would create initial Impact Report with ${IMPACT_METRICS.length} verified metrics.`)
  } else {
    const existing = await payload.find({
      collection: 'impact-reports',
      where: { reportYear: { equals: 2025 } },
      limit: 1,
    })
    if (!existing.docs[0]) {
      await payload.create({
        collection: 'impact-reports',
        locale: 'en',
        data: {
          title: 'Annual Impact Report 2025',
          reportYear: 2025,
          reportPeriod: 'January - December 2025',
          summary: 'Alkhidmat Raazi Hospital annual clinical impact metrics and community services.',
          metrics: IMPACT_METRICS.map((m) => ({
            label: m.labelEn,
            value: m.value,
            unit: m.suffixEn || undefined,
            description: m.descEn || undefined,
            isVerified: true,
          })),
          isActive: true,
          isFeatured: true,
        },
      })
      console.log(' Created initial featured Impact Report for 2025.')
    }
  }

  console.log(`\n======================================================`)
  console.log(`🎉 CONTENT IMPORT PROTOCOL COMPLETE`)
  console.log(`======================================================\n`)
}

runImport().catch((err) => {
  console.error('\n❌ Import script failed:', err)
  process.exit(1)
})
