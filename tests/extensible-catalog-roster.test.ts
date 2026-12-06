import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { matchRosterDepartment, resolveRosterLocation } from '@/components/admin/DailyRosterPdfModal'
import {
  getSpecialtyFilterDropdownList,
  matchesSpecialtyFilter,
} from '@/lib/data/specialty-filter'
import { mergeMasterCatalogIntoLists } from '@/lib/appointments/local-schedule-store'

const ROOT = process.cwd()

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8')
}

describe('Extensible Master Catalog, On-the-Fly Departments & Daily Roster PDF Integrity (a-v14)', () => {
  it('routes custom departments (e.g. Hepatobiliary Surgery + General Surgery specialty) to their own Daily Roster PDF section without hijacking', () => {
    // Must NEVER be swallowed into G.SURGEON MALE or GASTROENTEROLOGIST even when specialty is General Surgery
    expect(
      matchRosterDepartment('G.SURGEON MALE', 'Hepatobiliary Surgery', 'General Surgery', 'DR SIKADAR IQBAL', 'male')
    ).toBe(false)
    expect(
      matchRosterDepartment('G.SURGEON FEMALE', 'Hepatobiliary Surgery', 'General Surgery', 'DR SIKADAR IQBAL', 'male')
    ).toBe(false)
    expect(
      matchRosterDepartment('GASTROENTEROLOGIST', 'Hepatobiliary Surgery', 'General Surgery', 'DR SIKADAR IQBAL', 'male')
    ).toBe(false)
    expect(
      matchRosterDepartment('GASTROENTEROLOGIST', 'Hepatology & Hepatobiliary', 'General Surgery', 'DR SIKADAR IQBAL', 'male')
    ).toBe(false)

    // Matches when template section matches the custom department explicitly
    expect(
      matchRosterDepartment('HEPATOBILIARY SURGERY', 'Hepatobiliary Surgery', 'General Surgery', 'DR SIKADAR IQBAL', 'male')
    ).toBe(true)

    // Standard parent-department routing still works cleanly without regressions
    expect(
      matchRosterDepartment('G.SURGEON MALE', 'General & Laparoscopic Surgery', 'General Surgery', 'Dr Ahmed Khan', 'male')
    ).toBe(true)
    expect(
      matchRosterDepartment('GASTROENTEROLOGIST', 'Gastroenterology & Hepatology', 'Gastroenterology', 'Dr Test Gastro', 'male')
    ).toBe(true)
    expect(
      matchRosterDepartment('MEDICAL SPECIALIST', 'General Medicine & Allied', 'Medicine', 'Dr Test Med', 'male')
    ).toBe(true)
    expect(
      matchRosterDepartment('ORTHOPEDIC SURGEON', 'Orthopaedics & Trauma Surgery', 'Orthopedic', 'Dr Test Ortho', 'male')
    ).toBe(true)
  })

  it('resolves newly added doctor locations cleanly without Room: prefixes or OPD fallback', () => {
    expect(resolveRosterLocation('Block-9', 'OPD')).toBe('Block-9')
    expect(resolveRosterLocation('Room: Block-9', 'OPD')).toBe('Block-9')
    expect(resolveRosterLocation('Block-9 — Room 204', 'OPD')).toBe('Block-9')
    expect(resolveRosterLocation('R-9', 'OPD')).toBe('R-9')
    expect(resolveRosterLocation('Room: R-14', 'OPD')).toBe('R-14')
  })

  it('dynamically exposes newly created departments in public Consultants filter dropdown and matches filtered doctors', () => {
    const customDoctor: any = {
      id: 'doc-sikadar-iqbal',
      numericId: 185,
      slug: 'sikadar-iqbal',
      name: 'Dr. Sikadar Iqbal',
      department: 'Hepatobiliary Surgery',
      departmentEn: 'Hepatobiliary Surgery',
      departmentSlug: 'hepatobiliary-surgery',
      specialty: 'General Surgery',
      specialtyEn: 'General Surgery',
      displaySpecialtyEn: 'General Surgery',
      designation: 'HEPATOBILIARY SURGEON',
      displayLocationCode: 'Block-9',
      isActive: true,
    }

    const dropdown = getSpecialtyFilterDropdownList('en', [customDoctor], [
      { name: 'Hepatobiliary Surgery', slug: 'hepatobiliary-surgery' },
    ])
    const foundOption = dropdown.find((opt) => opt.id === 'hepatobiliary-surgery')
    expect(foundOption).toBeDefined()
    expect(foundOption?.label).toBe('Hepatobiliary Surgery')

    expect(matchesSpecialtyFilter(customDoctor, 'hepatobiliary-surgery')).toBe(true)
    expect(
      matchesSpecialtyFilter(
        {
          id: 'doc-ortho',
          slug: 'ortho-doc',
          department: 'Orthopaedics & Trauma Surgery',
          departmentSlug: 'orthopedics',
          specialty: 'Orthopedic',
          displaySpecialtyEn: 'Orthopedic',
        } as any,
        'hepatobiliary-surgery'
      )
    ).toBe(false)
  })

  it('merges custom departments, specialties, and locations cleanly without duplicates', () => {
    const merged = mergeMasterCatalogIntoLists(
      [{ id: 4, name: 'General & Laparoscopic Surgery', slug: 'general-surgery' }],
      [{ id: 51, name: 'General Surgery', slug: 'general-surgery' }],
      {
        departments: [{ id: 100, name: 'Hepatobiliary Surgery', slug: 'hepatobiliary-surgery', rosterBlock: 7, isCustom: true }],
        specialties: [{ id: 200, name: 'Hepatobiliary Surgeon', slug: 'hepatobiliary-surgeon', isCustom: true }],
        locations: [{ value: 'R-14', label: 'R-14 (Hepatobiliary Unit)', shortCode: 'R-14', isCustom: true }],
      },
      []
    )
    expect(merged.departments.map((d) => d.name)).toContain('Hepatobiliary Surgery')
    expect(merged.specialties.map((s) => s.name)).toContain('Hepatobiliary Surgeon')
    expect(merged.locations.map((l) => l.value)).toContain('R-14')
  })

  it('wires persistent master catalog endpoints, UI quick-creators, and cPanel ZIP protections', () => {
    const proxy = readProjectFile('public/api/proxy.php')
    const catalogApi = readProjectFile('src/app/api/admin/schedule/catalog/route.ts')
    const createDocApi = readProjectFile('src/app/api/admin/schedule/create-doctor/route.ts')
    const mgrUi = readProjectFile('src/components/admin/DoctorScheduleManager.tsx')
    const zipPacker = readProjectFile('scripts/pack_production_zip.py')

    expect(proxy).toContain("if ($routeNoQuery === 'admin/schedule/catalog')")
    expect(proxy).toContain('master_catalog.json')
    expect(proxy).toContain('raazi_master_catalog_v1')
    expect(proxy).toContain('newDepartmentName')

    expect(catalogApi).toContain('upsertMasterCatalogEntry')
    expect(createDocApi).toContain('newDepartmentName')
    expect(createDocApi).toContain('newSpecialtyName')
    expect(createDocApi).toContain('newLocationValue')

    expect(mgrUi).toContain('MasterCatalogModal')
    expect(mgrUi).toContain('+ New Department')
    expect(mgrUi).toContain('+ New Specialty')
    expect(mgrUi).toContain('catalogDepartments={departments}')

    expect(zipPacker).toContain('master_catalog.json')
    expect(zipPacker).toContain('.permanent_vault_master_catalog.json')
  })
})
