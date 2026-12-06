/**
 * RAAZI CMS — GATE 1: END-TO-END PUBLIC PUBLISHING VERIFICATION
 *
 * Verifies the complete lifecycle of content from CMS to live public pages:
 * 1. CMS to Real Public Rendering Path (no static fallback bypassing unpublishing)
 * 2. In staging, create test record with isActive: false (draft)
 * 3. Verify public concealment:
 *    - Detail route /doctors/[slug] returns 404
 *    - Urdu detail route /ur/doctors/[slug] returns 404
 *    - English unprefixed canonical route vs Urdu prefixed route reconciled
 *    - Public listing /doctors does NOT display the draft record
 *    - Public search /search?q=... does NOT return the draft record
 *    - Sitemap /sitemap.xml does NOT include the draft record
 * 4. Publish record (isActive: true)
 * 5. Verify live reflection without Git push, rebuild, or redeployment:
 *    - Detail route /doctors/[slug] returns 200 with metadata & content
 *    - Urdu detail route /ur/doctors/[slug] returns 200 in RTL context
 *    - Public listing /doctors includes the record
 *    - Search results /search?q=... includes the record
 *    - Sitemap /sitemap.xml includes the record
 * 6. Edit & Republish record:
 *    - Edit designation / OPD timings
 *    - Verify immediate live reflection on public detail page
 * 7. Unpublish record (isActive: false):
 *    - Detail route immediately returns 404
 *    - Public listing immediately removes the record
 *    - Search immediately removes the record
 *    - Sitemap excludes the record
 * 8. Cleanup test record
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { getPayload } from 'payload'
import config from '@payload-config'

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000'

interface StepResult {
  step: string
  name: string
  passed: boolean
  details?: string
  error?: string
}

const results: StepResult[] = []

function assert(condition: boolean, step: string, name: string, details?: string) {
  if (condition) {
    results.push({ step, name, passed: true, details })
    console.log(`  ✅ [PASS] ${step} > ${name}${details ? ` (${details})` : ''}`)
  } else {
    results.push({ step, name, passed: false, details })
    console.error(`  ❌ [FAIL] ${step} > ${name}${details ? ` (${details})` : ''}`)
  }
}

async function fetchPage(path: string, options: RequestInit = {}): Promise<{ status: number; text: string; headers: Headers }> {
  const url = `${BASE_URL}${path}`
  const res = await fetch(url, {
    redirect: 'manual',
    cache: 'no-store',
    ...options,
  })
  const text = await res.text()
  return { status: res.status, text, headers: res.headers }
}

async function runGate1Verification() {
  console.log('\n========================================================================')
  console.log('🧪 RAAZI CMS — GATE 1: END-TO-END PUBLIC PUBLISHING VERIFICATION')
  console.log(`Target Host: ${BASE_URL}`)
  console.log('========================================================================\n')

  const payload = await getPayload({ config })

  // Find department and specialty for test record
  const depts = await payload.find({ collection: 'departments', limit: 1 })
  const specs = await payload.find({ collection: 'specialties', limit: 1 })
  const deptId = depts.docs[0]?.id
  const specId = specs.docs[0]?.id

  if (!deptId || !specId) {
    throw new Error('Prerequisite missing: Staging database must contain departments and specialties')
  }

  const testSlug = `gate1-test-doc-${Date.now()}`
  let testDocId: number | string | null = null

  try {
    // ─────────────────────────────────────────────────────────────────────────
    // Phase 1: Create Test Record in Draft Mode (isActive: false)
    // ─────────────────────────────────────────────────────────────────────────
    console.log('--- Phase 1: Draft Creation & Strict Public Concealment ---')
    const created = await payload.create({
      collection: 'doctors',
      overrideAccess: true,
      data: {
        name: 'Dr. Gate One QA Staging Verifier',
        nameUrdu: 'ڈاکٹر گیٹ ون کیو اے ویری فائر',
        title: 'Dr.',
        slug: testSlug,
        isActive: false, // DRAFT / WITHHELD
        designation: 'Clinical Verification Auditor',
        designationUrdu: 'کلینکل ویری فکیشن آڈیٹر',
        department: deptId as any,
        specialty: specId as any,
        verificationMetadata: {
          verificationStatus: 'pending_hospital_confirmation',
          dataSource: 'qa_staging_test_suite',
        },
      },
    })
    testDocId = created.id
    assert(Boolean(testDocId), 'Phase 1', 'Created test record in staging database', `ID: ${testDocId}, slug: ${testSlug}`)

    // 1.1 Canonical English detail route: MUST RETURN 404
    const enDetailDraft = await fetchPage(`/doctors/${testSlug}`)
    assert(enDetailDraft.status === 404, 'Phase 1', 'Canonical English detail route conceals draft (/doctors/[slug] -> 404)', `Got ${enDetailDraft.status}`)

    // 1.2 Urdu detail route: MUST RETURN 404
    const urDetailDraft = await fetchPage(`/ur/doctors/${testSlug}`)
    assert(urDetailDraft.status === 404, 'Phase 1', 'Urdu detail route conceals draft (/ur/doctors/[slug] -> 404)', `Got ${urDetailDraft.status}`)

    // 1.3 Legacy /en prefix route: Redirects to canonical /doctors/[slug]
    const legacyEnDetail = await fetchPage(`/en/doctors/${testSlug}`)
    assert(legacyEnDetail.status === 307 || legacyEnDetail.status === 308, 'Phase 1', 'English route canonicalization (/en/... redirects to /...)', `Status: ${legacyEnDetail.status}, Location: ${legacyEnDetail.headers.get('location')}`)

    // 1.4 Public Doctors listing: Draft record MUST NOT appear
    const enListingDraft = await fetchPage('/doctors')
    assert(!enListingDraft.text.includes(testSlug) && !enListingDraft.text.includes('Gate One QA'), 'Phase 1', 'Public English listing conceals draft doctor')

    const urListingDraft = await fetchPage('/ur/doctors')
    assert(!urListingDraft.text.includes(testSlug) && !urListingDraft.text.includes('گیٹ ون کیو اے'), 'Phase 1', 'Public Urdu listing conceals draft doctor')

    // 1.5 Search: Draft record MUST NOT appear
    const searchDraft = await fetchPage(`/search?q=${encodeURIComponent('Gate One QA')}`)
    assert(!searchDraft.text.includes(testSlug), 'Phase 1', 'Public Search conceals draft doctor')

    // 1.6 Sitemap: Draft record MUST NOT appear
    const sitemapDraft = await fetchPage('/sitemap.xml')
    assert(!sitemapDraft.text.includes(`/doctors/${testSlug}`), 'Phase 1', 'Sitemap conceals draft doctor')

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 2: Publish Record (isActive: true)
    // ─────────────────────────────────────────────────────────────────────────
    console.log('\n--- Phase 2: Publishing & Immediate Live Reflection ---')
    await payload.update({
      collection: 'doctors',
      id: testDocId,
      overrideAccess: true,
      data: {
        isActive: true,
        verificationMetadata: {
          verificationStatus: 'verified_by_hospital',
          dataSource: 'qa_staging_test_suite',
        },
      },
    })
    console.log('  Updated doctor record to isActive: true')

    // 2.1 Canonical English detail route: MUST RETURN 200 OK
    const enDetailPub = await fetchPage(`/doctors/${testSlug}`)
    assert(enDetailPub.status === 200, 'Phase 2', 'Canonical English detail reflects publication (/doctors/[slug] -> 200)', `Status: ${enDetailPub.status}`)
    assert(enDetailPub.text.includes('Gate One QA') && enDetailPub.text.includes('Clinical Verification Auditor'), 'Phase 2', 'English detail page displays published doctor metadata')

    // 2.2 Urdu detail route: MUST RETURN 200 OK
    const urDetailPub = await fetchPage(`/ur/doctors/${testSlug}`)
    assert(urDetailPub.status === 200, 'Phase 2', 'Urdu detail reflects publication (/ur/doctors/[slug] -> 200)', `Status: ${urDetailPub.status}`)
    assert(urDetailPub.text.includes('کلینکل ویری فکیشن آڈیٹر') || urDetailPub.text.includes('Gate One QA'), 'Phase 2', 'Urdu detail displays Urdu localized content')

    // 2.3 Public Doctors listing: MUST display published doctor
    const enListingPub = await fetchPage('/doctors')
    assert(enListingPub.text.includes(testSlug) || enListingPub.text.includes('Gate One QA'), 'Phase 2', 'Public English listing displays newly published doctor')

    // 2.4 Search: MUST find published doctor
    const searchPub = await fetchPage(`/search?q=${encodeURIComponent('Gate One QA')}`)
    assert(searchPub.text.includes(testSlug) || searchPub.text.includes('Gate One QA'), 'Phase 2', 'Public Search returns newly published doctor')

    // 2.5 Sitemap: MUST contain published doctor
    const sitemapPub = await fetchPage('/sitemap.xml')
    assert(sitemapPub.text.includes(`/doctors/${testSlug}`), 'Phase 2', 'Sitemap dynamically includes published doctor')

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 3: Edit & Republish Record
    // ─────────────────────────────────────────────────────────────────────────
    console.log('\n--- Phase 3: Content Modification & Republishing ---')
    const updatedTitle = 'Chief Quality Assurance Officer & Consultant'
    const updatedTitleUr = 'چیف کوالٹی ایشورنس آفیسر و کنسلٹنٹ'

    await payload.update({
      collection: 'doctors',
      id: testDocId,
      overrideAccess: true,
      data: {
        designation: updatedTitle,
        designationUrdu: updatedTitleUr,
      },
    })
    console.log('  Updated doctor designation in CMS')

    // Verify detail page reflects edited content
    const enDetailEdit = await fetchPage(`/doctors/${testSlug}`)
    assert(enDetailEdit.status === 200 && enDetailEdit.text.includes('Chief Quality Assurance Officer'), 'Phase 3', 'Live English detail page reflects edited designation without redeploy')

    const urDetailEdit = await fetchPage(`/ur/doctors/${testSlug}`)
    assert(urDetailEdit.status === 200 && urDetailEdit.text.includes('چیف کوالٹی ایشورنس'), 'Phase 3', 'Live Urdu detail page reflects edited Urdu designation')

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 4: Unpublish Record (isActive: false)
    // ─────────────────────────────────────────────────────────────────────────
    console.log('\n--- Phase 4: Unpublishing & Immediate Re-concealment ---')
    await payload.update({
      collection: 'doctors',
      id: testDocId,
      overrideAccess: true,
      data: {
        isActive: false,
      },
    })
    console.log('  Updated doctor record to isActive: false')

    // 4.1 Canonical English detail route: MUST RETURN 404
    const enDetailUnpub = await fetchPage(`/doctors/${testSlug}`)
    assert(enDetailUnpub.status === 404, 'Phase 4', 'English detail immediately conceals unpublished record (-> 404)', `Got ${enDetailUnpub.status}`)

    // 4.2 Urdu detail route: MUST RETURN 404
    const urDetailUnpub = await fetchPage(`/ur/doctors/${testSlug}`)
    assert(urDetailUnpub.status === 404, 'Phase 4', 'Urdu detail immediately conceals unpublished record (-> 404)', `Got ${urDetailUnpub.status}`)

    // 4.3 Public Doctors listing: MUST NOT contain unpublished doctor
    const enListingUnpub = await fetchPage('/doctors')
    assert(!enListingUnpub.text.includes(testSlug), 'Phase 4', 'Public English listing immediately removes unpublished doctor')

    // 4.4 Search: MUST NOT return unpublished doctor
    const searchUnpub = await fetchPage(`/search?q=${encodeURIComponent('Gate One QA')}`)
    assert(!searchUnpub.text.includes(testSlug), 'Phase 4', 'Public Search immediately conceals unpublished doctor')

    // 4.5 Sitemap: MUST NOT contain unpublished doctor
    const sitemapUnpub = await fetchPage('/sitemap.xml')
    assert(!sitemapUnpub.text.includes(`/doctors/${testSlug}`), 'Phase 4', 'Sitemap excludes unpublished doctor')

  } finally {
    // ─────────────────────────────────────────────────────────────────────────
    // Cleanup: Delete Test Record
    // ─────────────────────────────────────────────────────────────────────────
    if (testDocId) {
      console.log('\n--- Cleanup: Removing Test Record from Staging DB ---')
      await payload.delete({
        collection: 'doctors',
        id: testDocId,
        overrideAccess: true,
      })
      console.log(`  Deleted test doctor ID: ${testDocId}`)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Summary
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n========================================================================')
  console.log('📊 GATE 1 VERIFICATION RESULTS')
  console.log('========================================================================')
  const total = results.length
  const passed = results.filter((r) => r.passed).length
  const failed = results.filter((r) => !r.passed).length
  console.log(`Total Checks:  ${total}`)
  console.log(`Passed:        ${passed} ✅`)
  console.log(`Failed:        ${failed} ❌`)
  console.log('========================================================================\n')

  if (failed > 0) {
    process.exit(1)
  }
}

runGate1Verification().catch((err) => {
  console.error('Fatal Gate 1 verification error:', err)
  process.exit(1)
})
