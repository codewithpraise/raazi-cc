import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { reconcileBackupBundlePayload } from '@/lib/business-logic/schedule-status-and-labels'

const ROOT = process.cwd()

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8')
}

describe('Schedule Permanence & Zero-Reversion Architecture', () => {
  it('enforces Asia/Karachi timezone, atomic locking, external webroot vault, and Neon cloud recovery in proxy.php', () => {
    const proxy = readProjectFile('public/api/proxy.php')

    // 1. Canonical hospital timezone & PKT helper
    expect(proxy).toContain("date_default_timezone_set('Asia/Karachi')")
    expect(proxy).toContain('function pktTodayYmd()')
    expect(proxy).toContain("new DateTimeZone('Asia/Karachi')")

    // 2. Atomic locked IO + multi-tier mirror + external vault above webroot
    expect(proxy).toContain('function resolveExternalVaultDir()')
    expect(proxy).toContain('.raazi_persistent_vault')
    expect(proxy).toContain('function withScheduleDataLock(')
    expect(proxy).toContain('function atomicWriteJsonFile(')
    expect(proxy).toContain('function mirrorProtectedJson(')
    expect(proxy).toContain('LOCK_EX')

    // 3. Canonical alias sync across id, slug, bareSlug, and dr-bareSlug
    expect(proxy).toContain('function writeAllOverrideAliases(')

    // 4. Neon secondary cloud overrides vault
    expect(proxy).toContain('function syncOverridesVaultToNeon(')
    expect(proxy).toContain('function recoverOverridesFromNeonIfNeeded(')
    expect(proxy).toContain('raazi_schedule_overrides_vault_v1')

    // 5. ROUTE 5 non-destructive GET & deduplicated ordered keys + LiteSpeed headers
    expect(proxy).toContain('$seenOrderedMap')
    expect(proxy).toContain("header('X-LiteSpeed-Cache-Control: no-cache, no-esi')")
  })

  it('prevents Content Studio (CMS) writes from overwriting Schedule Manager timings in both PHP & Next.js APIs', () => {
    const proxy = readProjectFile('public/api/proxy.php')
    const cmsRoute = readProjectFile('src/app/api/admin/content-studio/route.ts')
    const cmsUi = readProjectFile('src/components/admin/WebsiteContentStudio.tsx')

    // PHP ROUTE 7 enforces Schedule Manager ownership on both POST and GET
    expect(proxy).toContain('Schedule Manager is supreme owner of opdSchedule & statusTags')
    // Next.js Node route isolates schedule fields from body.doctorsList before writing payload_kv
    expect(cmsRoute).toContain('Authoritative Schedule Isolation')
    expect(cmsRoute).toContain('opd_schedule')
    // Content Studio frontend syncs live /api/public/doctors timings on initial mount
    expect(cmsUi).toContain('/api/public/doctors?t=')
  })

  it('extends staff session TTL to 24h and preserves unsaved local drafts across server polls, 401 expiry, and scoped JSON imports', () => {
    const loginRoute = readProjectFile('src/app/api/admin/schedule/login/route.ts')
    const mgrUi = readProjectFile('src/components/admin/DoctorScheduleManager.tsx')

    expect(loginRoute).toContain('86400')
    expect(loginRoute).not.toContain('+ 7200')

    // Active device edits stamp > orig.updatedAt to survive clock skew while stale cross-device drafts are pruned
    expect(mgrUi).toContain('Math.max(nowMs, origUpdatedMs + 60_000)')
    expect(mgrUi).toContain('loadedFromServer && serverTs > 0 && vaultTs <= serverTs')

    // 401 session expiration syncs edits into local vault before throwing
    expect(mgrUi).toContain('syncDoctorsToLocalVault(doctors, targetDoctors.map(d => Number(d.id)))')

    // Scoped batch import only removes touchedIds from VAULT_STORAGE_KEY, never wiping untouched doctors
    expect(mgrUi).toContain('for (const tid of touchedIds)')
    expect(mgrUi).toContain('delete parsedVault.overrides[String(tid)]')
  })

  it('reconcileBackupBundlePayload propagates canonical alias keys and respects newer override timestamps', () => {
    const editedSnapshotBundle = {
      overrides: {
        '107': {
          id: 107,
          slug: 'dr-shafaq-salim',
          updatedAt: '2026-12-03T10:00:00.000Z',
          opdSchedule: [
            { days: ['mon'], startTime: '09:00 AM', endTime: '01:00 PM', location: 'R-5' },
          ],
          statusTags: [],
        },
        'dr-shafaq-salim': {
          id: 107,
          slug: 'dr-shafaq-salim',
          updatedAt: '2026-12-03T10:00:00.000Z',
          opdSchedule: [
            { days: ['mon'], startTime: '09:00 AM', endTime: '01:00 PM', location: 'R-5' },
          ],
          statusTags: [],
        },
        'shafaq-salim': {
          id: 107,
          slug: 'dr-shafaq-salim',
          updatedAt: '2026-12-03T10:00:00.000Z',
          opdSchedule: [
            { days: ['mon'], startTime: '09:00 AM', endTime: '01:00 PM', location: 'R-5' },
          ],
          statusTags: [],
        },
      },
      snapshot: {
        doctors: [
          {
            id: 107,
            slug: 'dr-shafaq-salim',
            updatedAt: '2026-12-03T10:00:00.000Z',
            opdSchedule: [
              { days: ['mon'], startTime: '02:00 PM', endTime: '05:00 PM', location: 'R-9' },
            ],
            statusTags: [],
          },
        ],
      },
    }

    const reconciledA = reconcileBackupBundlePayload(editedSnapshotBundle)
    // Manual JSON edit in snapshot.doctors must update ALL canonical aliases so stale dr-/bare keys cannot win on reload
    for (const aliasKey of ['107', 'dr-shafaq-salim', 'shafaq-salim']) {
      expect(reconciledA.overrides[aliasKey].opdSchedule[0].startTime).toBe('02:00 PM')
      expect(reconciledA.overrides[aliasKey].opdSchedule[0].endTime).toBe('05:00 PM')
      expect(reconciledA.overrides[aliasKey].opdSchedule[0].location).toBe('R-9')
    }

    // Conversely, if overrides has a strictly newer updatedAt timestamp than snapshot.doctors, overrides must NOT revert
    const newerOverrideBundle = {
      overrides: {
        '107': {
          id: 107,
          slug: 'dr-shafaq-salim',
          updatedAt: '2026-12-04T09:00:00.000Z',
          opdSchedule: [
            { days: ['tue'], startTime: '10:00 AM', endTime: '02:00 PM', location: 'R-9' },
          ],
          statusTags: [],
        },
      },
      snapshot: {
        doctors: [
          {
            id: 107,
            slug: 'dr-shafaq-salim',
            updatedAt: '2026-12-01T09:00:00.000Z',
            opdSchedule: [
              { days: ['tue'], startTime: '09:00 AM', endTime: '12:00 PM', location: 'R-5' },
            ],
            statusTags: [],
          },
        ],
      },
    }

    const reconciledB = reconcileBackupBundlePayload(newerOverrideBundle)
    expect(reconciledB.overrides['107'].opdSchedule[0].startTime).toBe('10:00 AM')
    expect(reconciledB.overrides['dr-shafaq-salim'].opdSchedule[0].startTime).toBe('10:00 AM')
    expect(reconciledB.overrides['shafaq-salim'].opdSchedule[0].startTime).toBe('10:00 AM')
    expect(reconciledB.snapshot.doctors[0].opdSchedule[0].startTime).toBe('10:00 AM')
  })

  it('hardens LiteSpeed .htaccess rules and excludes runtime backup/lock vaults from cPanel ZIP', () => {
    const pubHtaccess = readProjectFile('public/.htaccess')
    const fixExport = readProjectFile('scripts/fix-cpanel-export.cjs')
    const zipPacker = readProjectFile('scripts/pack_production_zip.py')

    for (const ht of [pubHtaccess, fixExport]) {
      expect(ht).toContain('RewriteRule ^api/ - [E=Cache-Control:no-cache,E=no-cache:1]')
      expect(ht).toContain('<IfModule LiteSpeed>')
      expect(ht).toContain('CacheLookup off')
      expect(ht).toContain('Header set X-LiteSpeed-Cache-Control "no-cache, no-esi"')
    }

    expect(zipPacker).toContain('.schedule_backups')
    expect(zipPacker).toContain('.raazi_persistent_vault')
    expect(zipPacker).toContain('.schedule_io.lock')
    expect(zipPacker).toContain('.neon_vault_checked.flag')
    expect(zipPacker).toContain('doctor_overrides.json')
    expect(zipPacker).toContain('authoritative_schedule_snapshot.json')
    expect(zipPacker).toContain('studio_content.json')
  })

  it('hardens proxy.php against PostgreSQL PDO cast errors, unlocked create/delete races, and slug collisions', () => {
    const proxyPhp = readProjectFile('public/api/proxy.php')

    // Zero raw PDO :param::type casts anywhere in SQL queries
    expect(proxyPhp).not.toMatch(/:[a-zA-Z_][a-zA-Z0-9_]*::(?:jsonb|boolean|enum_[a-z_]+)/)
    expect(proxyPhp).toContain('CAST(:data AS jsonb)')
    expect(proxyPhp).toContain('CAST(:is_active AS boolean)')
    expect(proxyPhp).toContain('CAST(:ver AS boolean)')

    // Create & delete doctor routes must acquire exclusive schedule lock & deduplicate slugs
    const createBlockStart = proxyPhp.indexOf("// ROUTE 7.5: Create Doctor")
    const deleteBlockStart = proxyPhp.indexOf("// ROUTE 8: Delete / Deactivate Doctor")
    const uploadBlockStart = proxyPhp.indexOf("// ROUTE 8.5: Admin Image Upload")
    const createBlock = proxyPhp.slice(createBlockStart, deleteBlockStart)
    const deleteBlock = proxyPhp.slice(deleteBlockStart, uploadBlockStart)

    expect(createBlock).toContain('withScheduleDataLock($dataDir,')
    expect(createBlock).toContain('$usedSlugs[strtolower($slug)]')
    expect(deleteBlock).toContain('withScheduleDataLock($dataDir,')
    expect(proxyPhp).toContain('.appointments_io.lock')

    // Batch-save closure must capture $masterCatalogFile & $masterCatalogVaultFile
    const batchStart = proxyPhp.indexOf("// ROUTE 6: Batch Save Doctor Schedules")
    const batchBlock = proxyPhp.slice(batchStart, batchStart + 3000)
    expect(batchBlock).toContain('$masterCatalogFile, $masterCatalogVaultFile')
  })
})
