import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

describe('Zero-Trust Admin Security & Domain Migration Verification', () => {
  it('enforces HMAC-SHA256 edge tokens and blocks /admin in middleware.ts', () => {
    const mw = read('src/middleware.ts')
    expect(mw).toContain('verifyAdminEdgeToken')
    expect(mw).toContain('crypto.subtle.verify')
    expect(mw).not.toContain("cookies.set('raazi_admin_gate_session'")
    expect(mw).toContain("status: 404")
  })

  it('cloaks /admin with 404 and secures /raazi-operations in cPanel .htaccess scripts', () => {
    const fix = read('scripts/fix-cpanel-export.cjs')
    expect(fix).toContain('RewriteRule ^admin(/.*)?$ - [R=404,L]')
    expect(fix).toContain("const liveHost = 'https://alkhidmatraazi.com'")
    expect(fix).not.toContain('alkhidmat-raazi.vercel.app')
  })

  it('removes Vercel runtime fallback and weak backdoors from proxy.php while providing native appointments', () => {
    const php = read('public/api/proxy.php')
    expect(php).not.toContain('raazi-iota.vercel.app')
    expect(php).not.toContain('alkhidmat-raazi.vercel.app')
    expect(php).not.toContain("$_COOKIE['raazi_admin_gate_session']")
    expect(php).not.toContain("'raazi-test-key'")
    expect(php).not.toContain("'test-staff-key'")
    expect(php).toContain('appointments/availability')
    expect(php).toContain('appointments/book')
    expect(php).toContain('appointments/track')
    expect(php).toContain('appointments/manage')
    expect(php).toContain('appointments/live-channel')
    expect(php).toContain('appointments/live-queue')
    expect(php).toContain('appointments/signal')
    expect(php).toContain('appointments/staff/roster')
    expect(php).toContain('appointments/staff/action')
    expect(php).toContain('appointments/staff/runtime-control')
    expect(php).toContain('appointments/staff/consultants')
  })

  it('protects all live JSON & vault stores during ZIP packaging', () => {
    const zipPy = read('scripts/pack_production_zip.py')
    for (const fname of [
      'doctor_overrides.json',
      '.permanent_vault_overrides.json',
      'studio_content.json',
      '.permanent_vault_studio.json',
      'appointments_store.json',
      '.permanent_vault_appointments.json',
      'appointment_controls.json',
      '.permanent_vault_appointment_controls.json',
      'appointment_consultants_cfg.json',
      '.permanent_vault_consultants_cfg.json',
    ]) {
      expect(zipPy).toContain(fname)
    }
  })

  it('points all SEO, API client, and security endpoints to alkhidmatraazi.com without Vercel', () => {
    for (const f of [
      'src/lib/api-client.ts',
      'src/app/sitemap.ts',
      'src/app/robots.ts',
      'public/robots.txt',
      'src/app/.well-known/security.txt/route.ts',
      'public/.well-known/security.txt',
    ]) {
      const content = read(f)
      expect(content).not.toContain('vercel.app')
      expect(content).toContain('alkhidmatraazi.com')
    }
  })
})

describe('Patient Feedback Auto-Scroll, Footer & Roster PDF Propagation', () => {
  it('auto-scrolls and focuses the first invalid required field on PatientFeedbackForm', () => {
    const form = read('src/components/forms/PatientFeedbackForm.tsx')
    expect(form).toContain('scrollToField')
    expect(form).toContain("scrollIntoView({ behavior: 'smooth', block: 'center' })")
    expect(form).toContain('focus({ preventScroll: true })')
    expect(form).toContain('scroll-mt-28')
  })

  it('places Feedback below Appointments and removes Complaints from For Patients column in Footer', () => {
    const footer = read('src/components/navigation/Footer.tsx')
    const colStart = footer.indexOf("t('patients')")
    const colEnd = footer.indexOf("t('connect')", colStart)
    expect(colStart).toBeGreaterThan(-1)
    expect(colEnd).toBeGreaterThan(colStart)
    const patientsCol = footer.slice(colStart, colEnd)
    expect(patientsCol).toContain('/appointments')
    expect(patientsCol).toContain('/feedback')
    expect(patientsCol.indexOf('/appointments')).toBeLessThan(patientsCol.indexOf('/feedback'))
    expect(patientsCol).not.toContain('/complaints')
  })

  it('renders live edited doctor names, locations, and sorted daily timings in DailyRosterPdfModal', () => {
    const pdfModal = read('src/components/admin/DailyRosterPdfModal.tsx')
    expect(pdfModal).toContain('const displayName = (liveDoc?.name && liveDoc.name.trim()) ? liveDoc.name.trim() : doc.name')
    expect(pdfModal).toContain('{displayName}')
    expect(pdfModal).toContain('const resolvedLiveLoc = liveDoc?.appointmentNote?.trim()')
    expect(pdfModal).toContain('sortedShifts')
  })

  it('exports generateStaticParams for all dynamic page routes to compile 400+ pages', () => {
    for (const f of [
      'src/app/[locale]/doctors/[slug]/page.tsx',
      'src/app/[locale]/departments/[slug]/page.tsx',
      'src/app/[locale]/services/[slug]/page.tsx',
      'src/app/[locale]/locations/[slug]/page.tsx',
    ]) {
      expect(read(f)).toContain('export async function generateStaticParams')
    }
  })
})

describe('Cross-Device Schedule Manager, CMS & Roster PDF Sync', () => {
  it('prunes stale local vault overrides by timestamp and persists name, qualifications & description in DoctorScheduleManager', () => {
    const mgr = read('src/components/admin/DoctorScheduleManager.tsx')
    expect(mgr).toContain('loadedFromServer && serverTs > 0 && vaultTs <= serverTs')
    expect(mgr).toContain('delete vault.overrides[doc.id]')
    expect(mgr).toContain('bioEn?: string')
    expect(mgr).toContain('qualifications?: string')
    expect(mgr).toContain('(d.nameUrdu || \'\') !== (orig.nameUrdu || \'\')')
    expect(mgr).toContain('Doctor Description / Clinical Profile Summary')
  })

  it('surfaces CMS server sync failures instead of faking local success and uses no-store Bearer auth', () => {
    const cms = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(cms).toContain('getStaffAuthBearerHeaders')
    expect(cms).toContain("cache: 'no-store'")
    expect(cms).toContain("setToastType('error')")
    expect(cms).toContain('Other devices will NOT see this change until saved successfully')
    expect(cms).toContain('await persistDoctorImmediate(newDoc, true)')
  })

  it('synchronizes Schedule Manager, Content Studio, Public APIs, and Homepage banner bidirectionally in proxy.php', () => {
    const php = read('public/api/proxy.php')
    expect(php).toContain('applyStudioDoctorFieldsToAdmin')
    expect(php).toContain('applyStudioDoctorFieldsToPublic')
    expect(php).toContain('applyOverrideFieldsToStudioDoctor')
    expect(php).toContain('$neonSavedTs > $diskSavedTs')
    expect(php).toContain("routeNoQuery === 'public/homepage'")
  })

  it('forwards Authorization headers and disables PHP/JSON caching in .htaccess', () => {
    const fix = read('scripts/fix-cpanel-export.cjs')
    expect(fix).toContain('HTTP_AUTHORIZATION:%1')
    expect(fix).toContain('<FilesMatch "\\.(php|json)$">')
    expect(fix).toContain('ExpiresActive Off')
  })

  it('fetches public/content-studio cleanly for public CMS sections across devices', () => {
    expect(read('src/components/management/ManagementView.tsx')).toContain('/api/public/content-studio')
    expect(read('src/components/sections/ImpactSection.tsx')).toContain('/api/public/content-studio')
  })

  it('pins editing/dirty rows so searching & renaming a doctor never vanishes mid-edit or blanks names', () => {
    const mgr = read('src/components/admin/DoctorScheduleManager.tsx')
    expect(mgr).toContain('ROSTER_BASELINE_NAME_BY_KEY')
    expect(mgr).toContain('doesDoctorMatchFilters')
    expect(mgr).toContain('recentlyEditedIds.has(doc.id)')
    expect(mgr).toContain('pinnedFilterKeyByDocId.get(doc.id) === currentFilterKey')
    expect(mgr).toContain('handleClearAllFilters')
    expect(mgr).toContain('editedDoctorDiffs')
    expect(mgr).toContain('revertDoctorRow')
    expect(mgr).toContain('if (page > totalPages)')
    expect(mgr).toContain('Doctor name cannot be empty')

    const cms = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(cms).toContain('cmsDoctorDepartments')
    expect(cms).toContain('if (editingDoctor && editingDoctor.id === doc.id) return true')

    const php = read('public/api/proxy.php')
    expect(php).toContain("isset($item['name']) && trim((string)$item['name']) !== ''")
    expect(php).toContain("foreach ($pubInit as $pubDoc)")
  })
})

describe('Static Export Route & .htaccess 404 Prevention', () => {
  it('forces static generation on /services without server searchParams and suspends client useSearchParams', () => {
    const servicesPage = read('src/app/[locale]/services/page.tsx')
    expect(servicesPage).toContain("export const dynamic = 'force-static'")
    expect(servicesPage).toContain('export async function generateStaticParams')
    expect(servicesPage).not.toContain('searchParams')
    expect(servicesPage).toContain('<ServicesDirectoryClient')

    const servicesClient = read('src/components/sections/ServicesDirectoryClient.tsx')
    expect(servicesClient).toContain("'use client'")
    expect(servicesClient).toContain('useSearchParams')
    expect(servicesClient).toContain('<Suspense')
  })

  it('prevents MultiViews/directory-shadowing 404s and invalid Urdu portal targets in .htaccess generators', () => {
    const fix = read('scripts/fix-cpanel-export.cjs')
    const pubHt = read('public/.htaccess')
    for (const src of [fix, pubHt]) {
      expect(src).toContain('Options -MultiViews')
      expect(src).toContain('RewriteCond %{REQUEST_FILENAME}.html -f')
      expect(src).toContain('RewriteRule ^(.+?)/?$ $1.html [L]')
      expect(src).not.toContain('ur/clinical-reception-portal.html')
      expect(src).toContain('RewriteRule ^ur/portal/appointments/?$ ur/portal/appointments.html [L]')
    }

    const syncPy = read('scripts/sync_fresh_build_to_out.py')
    expect(syncPy).toContain('pruned_dirs')
    expect(syncPy).toContain('os.rmdir(root_dir_walk)')
  })

  it('uses canonical built routes in navigation, footer, quick actions, and legal pages (zero broken internal links)', () => {
    const header = read('src/components/navigation/Header.tsx')
    expect(header).not.toContain("localizedHref('/complaints')")
    expect(header).not.toContain("localizedHref('/patient-rights')")
    expect(header).not.toContain("localizedHref('/donation-policy')")
    expect(header).toContain("localizedHref('/legal/complaints')")
    expect(header).toContain("localizedHref('/legal/patient-rights')")
    expect(header).toContain("localizedHref('/legal/donation-policy')")

    const footer = read('src/components/navigation/Footer.tsx')
    expect(footer).not.toContain("href: '/patient-rights'")
    expect(footer).toContain("href: '/legal/patient-rights'")

    const modal = read('src/components/navigation/AllPagesModal.tsx')
    expect(modal).not.toContain("href: '/faq'")
    expect(modal).not.toContain("href: '/locations/main-campus'")
    expect(modal).not.toContain("href: '/locations/childrens-hospital'")
    expect(modal).not.toContain("href: '/locations/raazi-medical-centre'")

    const quick = read('src/components/sections/QuickActionsSection.tsx')
    expect(quick).not.toContain("href: '/departments/surgery'")
    expect(quick).not.toContain("href: '/departments/diagnostic-centre'")
    expect(quick).toContain("href: '/departments/general-surgery'")
    expect(quick).toContain("href: '/services/diagnostic-centre'")

    const rights = read('src/app/[locale]/legal/patient-rights/page.tsx')
    expect(rights).not.toContain("lHref('/complaints')")
    expect(rights).toContain("lHref('/legal/complaints')")
  })
})
