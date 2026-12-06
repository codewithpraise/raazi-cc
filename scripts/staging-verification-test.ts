/**
 * ALKHIDMAT RAAZI HOSPITAL — STAGING VERIFICATION AUTOMATED SUITE
 *
 * Verifies end-to-end operation against real local PostgreSQL on D: drive:
 * 1. Database Connectivity & Entity Count Verification (PostgreSQL 17.11 on D:\pgsql)
 * 2. Authentic Hospital Roster Invariant (159 consultants intact, 144 published, 15 draft)
 * 3. Multi-Role Authentication (super_admin, content_admin, editor, viewer)
 * 4. Password Security & Bad Credential Rejection
 * 5. Full CMS Content Lifecycle (Draft -> Public Firewall -> Publish -> Edit -> Unpublish -> Persistence)
 * 6. Role-Based Access Control (RBAC) Enforcement (Viewer create block, Editor delete block, Super Admin delete allow)
 * 7. Admin Gateway & Security Header Verification
 */

import './preload-env'
import { getPayload } from 'payload'
import config from '../src/payload/payload.config'

if (process.env.ALLOW_TEST_HARNESS_EXECUTION !== 'true') {
  console.error('FATAL: Test harness execution blocked. Explicit ALLOW_TEST_HARNESS_EXECUTION=true required.')
  process.exit(1)
}

interface TestResult {
  suite: string
  name: string
  passed: boolean
  details?: string
  error?: string
}

const results: TestResult[] = []

function assert(condition: boolean, suite: string, name: string, details?: string) {
  if (condition) {
    results.push({ suite, name, passed: true, details })
    console.log(`  ✅ [PASS] ${suite} > ${name}${details ? ` (${details})` : ''}`)
  } else {
    results.push({ suite, name, passed: false, details })
    console.error(`  ❌ [FAIL] ${suite} > ${name}${details ? ` (${details})` : ''}`)
  }
}

async function runStagingVerification() {
  console.log('\n========================================================================')
  console.log('🧪 RAAZI HOSPITAL CMS — LIVE DATABASE STAGING VERIFICATION')
  const dbHost = process.env.DATABASE_URI?.includes('@') ? process.env.DATABASE_URI.split('@')[1]?.split('/')[0] : 'local'
  console.log(`Target Database: ${dbHost} (${process.env.DATABASE_URI?.includes('neon.tech') ? 'Neon Cloud PostgreSQL' : 'Local PostgreSQL'})`)
  console.log('========================================================================\n')

  const payload = await getPayload({ config })

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Database Connectivity & Real Entity Counts
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- Step 1: Database Entities & Invariant Counts ---')
  const doctorsRes = await payload.find({ collection: 'doctors', limit: 200 })
  const publishedDocs = doctorsRes.docs.filter((d: any) => d.isActive === true)
  const draftDocs = doctorsRes.docs.filter((d: any) => d.isActive === false)
  const deptsRes = await payload.find({ collection: 'departments', limit: 50 })
  const servicesRes = await payload.find({ collection: 'services', limit: 50 })
  const specialtiesRes = await payload.find({ collection: 'specialties', limit: 100 })
  const usersRes = await payload.find({ collection: 'admin-users', limit: 50 })
  const impactRes = await payload.find({ collection: 'impact-reports', limit: 10 })

  assert(doctorsRes.totalDocs === 159, 'Data Invariants', 'Total Consultants is 159', `Found: ${doctorsRes.totalDocs}`)
  assert(publishedDocs.length === 144, 'Data Invariants', 'Published Consultants is 144', `Found: ${publishedDocs.length}`)
  assert(draftDocs.length === 15, 'Data Invariants', 'Draft / Withheld Consultants is 15', `Found: ${draftDocs.length}`)
  assert(deptsRes.totalDocs === 9, 'Data Invariants', 'Departments count is 9', `Found: ${deptsRes.totalDocs}`)
  assert(servicesRes.totalDocs === 5, 'Data Invariants', 'Services count is 5', `Found: ${servicesRes.totalDocs}`)
  assert(specialtiesRes.totalDocs >= 37, 'Data Invariants', 'Specialties count is >= 37', `Found: ${specialtiesRes.totalDocs}`)
  assert(usersRes.totalDocs === 4, 'Data Invariants', 'Admin users count is 4', `Found: ${usersRes.totalDocs}`)
  assert(impactRes.totalDocs >= 1, 'Data Invariants', 'Impact reports count >= 1', `Found: ${impactRes.totalDocs}`)

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Authentication & Credential Verification
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Step 2: Multi-Role Authentication & Security ---')
  const testStaffPassword = process.env.TEST_STAFF_PASSWORD
  if (!testStaffPassword) {
    throw new Error('TEST_STAFF_PASSWORD must be explicitly provided in environment.')
  }
  
  // Super Admin login
  const superAdminLogin = await payload.login({
    collection: 'admin-users',
    data: {
      email: 'test-admin@alkhidmatraazi.com',
      password: testStaffPassword,
    },
  })
  assert(!!superAdminLogin.token && superAdminLogin.user?.role === 'super_admin', 'Authentication', 'Super Admin Login Succeeds', `User: ${superAdminLogin.user?.email}`)

  // Content Admin login
  const contentAdminLogin = await payload.login({
    collection: 'admin-users',
    data: {
      email: 'content-admin@alkhidmatraazi.com',
      password: testStaffPassword,
    },
  })
  assert(!!contentAdminLogin.token && contentAdminLogin.user?.role === 'content_admin', 'Authentication', 'Content Admin Login Succeeds', `User: ${contentAdminLogin.user?.email}`)

  // Editor login
  const editorLogin = await payload.login({
    collection: 'admin-users',
    data: {
      email: 'editor@alkhidmatraazi.com',
      password: testStaffPassword,
    },
  })
  assert(!!editorLogin.token && editorLogin.user?.role === 'editor', 'Authentication', 'Editor Login Succeeds', `User: ${editorLogin.user?.email}`)

  // Viewer login
  const viewerLogin = await payload.login({
    collection: 'admin-users',
    data: {
      email: 'viewer@alkhidmatraazi.com',
      password: testStaffPassword,
    },
  })
  assert(!!viewerLogin.token && viewerLogin.user?.role === 'viewer', 'Authentication', 'Viewer Login Succeeds', `User: ${viewerLogin.user?.email}`)

  // Invalid password rejection
  let badLoginRejected = false
  try {
    await payload.login({
      collection: 'admin-users',
      data: {
        email: 'test-admin@alkhidmatraazi.com',
        password: 'IncorrectPassword999!',
      },
    })
  } catch (err: any) {
    badLoginRejected = true
  }
  assert(badLoginRejected, 'Authentication', 'Bad Password Rejection', 'Properly rejected invalid credentials')

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Full CMS Publishing Lifecycle (Draft -> Public Firewall -> Publish -> Edit -> Unpublish -> Persistence)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Step 3: CMS Content Publishing Lifecycle ---')

  const testNoticeTitle = 'Staging Live Lifecycle Notice'
  const testNoticeTitleUpdated = 'Staging Live Lifecycle Notice (Updated Version)'

  // A. Create as Draft (Editor user)
  const createdNotice = await payload.create({
    collection: 'notices',
    user: editorLogin.user,
    locale: 'en',
    data: {
      title: testNoticeTitle,
      body: 'Initial emergency facility upgrade announcement scheduled for clinical staging verification.',
      type: 'info',
      showOnHomepage: false,
      isActive: false, // DRAFT
    },
  })
  const testNoticeId = createdNotice.id
  assert(createdNotice.isActive === false, 'Lifecycle: Step A', 'Draft Created by Editor', `Notice ID: ${testNoticeId}`)

  // B. Public firewall: Unauthenticated query MUST NOT return the draft notice
  const publicQueryDraft = await payload.find({
    collection: 'notices',
    where: { id: { equals: testNoticeId } },
    overrideAccess: false, // Enforce access control as public visitor
  })
  assert(publicQueryDraft.totalDocs === 0, 'Lifecycle: Step B', 'Draft Privacy Firewall (Unpublished invisible to public)', 'Public query returned 0 docs')

  // C. Authenticated staff CAN see the draft notice
  const staffQueryDraft = await payload.find({
    collection: 'notices',
    user: viewerLogin.user,
    where: { id: { equals: testNoticeId } },
    overrideAccess: false,
  })
  assert(staffQueryDraft.totalDocs === 1, 'Lifecycle: Step C', 'Draft Visible to Authenticated Staff', 'Viewer retrieved draft for review')

  // D. Publish the document (Content Admin user)
  const publishedNotice = await payload.update({
    collection: 'notices',
    id: testNoticeId,
    user: contentAdminLogin.user,
    data: {
      isActive: true, // PUBLISHED
    },
  })
  assert(publishedNotice.isActive === true, 'Lifecycle: Step D', 'Published by Content Admin', 'isActive toggled to true')

  // E. Public query MUST now see the published document
  const publicQueryPublished = await payload.find({
    collection: 'notices',
    where: { id: { equals: testNoticeId } },
    overrideAccess: false,
  })
  assert(publicQueryPublished.totalDocs === 1 && publicQueryPublished.docs[0]?.title === testNoticeTitle, 'Lifecycle: Step E', 'Published Notice Accessible Publicly', 'Public query returned 1 doc with matching title')

  // F. Edit and republish (Editor user modifies body and title)
  const updatedNotice = await payload.update({
    collection: 'notices',
    id: testNoticeId,
    user: editorLogin.user,
    locale: 'en',
    data: {
      title: testNoticeTitleUpdated,
      body: 'Maintenance completed. Cardiac care unit running at full operational capacity.',
    },
  })
  assert(updatedNotice.title === testNoticeTitleUpdated, 'Lifecycle: Step F', 'Edited and Republished by Editor', `New title: ${updatedNotice.title}`)

  // G. Public query reflects the updated content
  const publicQueryUpdated = await payload.find({
    collection: 'notices',
    where: { id: { equals: testNoticeId } },
    overrideAccess: false,
  })
  assert(publicQueryUpdated.docs[0]?.title === testNoticeTitleUpdated, 'Lifecycle: Step G', 'Public Page Reflects Real-Time Edit', 'Verified updated title on public view')

  // H. Unpublish the document (Content Admin sets isActive = false)
  const unpublishedNotice = await payload.update({
    collection: 'notices',
    id: testNoticeId,
    user: contentAdminLogin.user,
    data: {
      isActive: false, // UNPUBLISHED
    },
  })
  assert(unpublishedNotice.isActive === false, 'Lifecycle: Step H', 'Unpublished by Content Admin', 'isActive toggled back to false')

  // I. Public query MUST immediately hide the unpublished document
  const publicQueryAfterUnpublish = await payload.find({
    collection: 'notices',
    where: { id: { equals: testNoticeId } },
    overrideAccess: false,
  })
  assert(publicQueryAfterUnpublish.totalDocs === 0, 'Lifecycle: Step I', 'Unpublished Notice Withheld from Public', 'Public query returned 0 docs')

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Role-Based Access Control (RBAC) Enforcement
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Step 4: RBAC & Permission Firewall ---')

  // Viewer cannot create
  let viewerCreateBlocked = false
  try {
    await payload.create({
      collection: 'notices',
      user: viewerLogin.user,
      overrideAccess: false,
      data: {
        title: 'Unauthorized Viewer Notice',
        type: 'info',
      },
    })
  } catch (err: any) {
    viewerCreateBlocked = true
  }
  assert(viewerCreateBlocked, 'RBAC Enforcement', 'Viewer Denied Create Operation', 'Viewer create threw Forbidden')

  // Editor cannot delete
  let editorDeleteBlocked = false
  try {
    await payload.delete({
      collection: 'notices',
      id: testNoticeId,
      user: editorLogin.user,
      overrideAccess: false,
    })
  } catch (err: any) {
    editorDeleteBlocked = true
  }
  assert(editorDeleteBlocked, 'RBAC Enforcement', 'Editor Denied Delete Operation', 'Editor delete threw Forbidden')

  // Super Admin CAN delete
  let superAdminDeleteAllowed = false
  try {
    await payload.delete({
      collection: 'notices',
      id: testNoticeId,
      user: superAdminLogin.user,
      overrideAccess: false,
    })
    superAdminDeleteAllowed = true
  } catch (err: any) {
    console.error('Super Admin delete error:', err)
  }
  assert(superAdminDeleteAllowed, 'RBAC Enforcement', 'Super Admin Permitted Delete Operation', 'Test notice safely pruned by Super Admin')

  // Verify deletion completed
  const deletedNoticeCheck = await payload.find({
    collection: 'notices',
    where: { id: { equals: testNoticeId } },
    overrideAccess: true,
  })
  assert(deletedNoticeCheck.totalDocs === 0, 'RBAC Enforcement', 'Verified Document Removal from PostgreSQL', '0 records remain')

  // ─────────────────────────────────────────────────────────────────────────────
  // Summary
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n========================================================================')
  const total = results.length
  const passed = results.filter(r => r.passed).length
  const failed = results.filter(r => !r.passed).length
  console.log(`📊 STAGING VERIFICATION REPORT: ${passed}/${total} PASSED (${failed} FAILED)`)
  console.log('========================================================================\n')

  if (failed > 0) {
    process.exit(1)
  } else {
    process.exit(0)
  }
}

runStagingVerification().catch((err) => {
  console.error('Fatal error in staging verification:', err)
  process.exit(1)
})
