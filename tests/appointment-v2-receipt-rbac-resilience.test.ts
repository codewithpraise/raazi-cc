import fs from 'fs'
import path from 'path'
import { describe, it, expect } from 'vitest'
import {
  formatCnicInput,
  formatPakMobileInput,
  validateCnic,
  validatePakMobile,
  validateMrNumber,
  computeAgeYmd,
  validatePatientIntake,
  DEFAULT_VALIDATION_RULES,
  type PatientIntakeFields,
} from '@/lib/appointments/patient-validation'
import {
  DEFAULT_ROLE_DEFINITIONS,
  DEFAULT_ROLE_PERMISSIONS,
  getEffectivePermissions,
  hasPermission,
  validatePasswordStrength,
} from '@/lib/auth/rbac'
import {
  DEFAULT_APPOINTMENT_CONTROLS,
  normalizeAppointmentControls,
} from '@/lib/appointments/controls-types'
import {
  DEFAULT_BUILDINGS,
  DEFAULT_TOKEN_CONFIG,
  normalizeTokenConfig,
  formatTokenSample,
  resolveBuildingCodeForClient,
} from '@/lib/appointments/buildings-types'

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')

function validAdultForm(): PatientIntakeFields {
  return {
    title: 'Mr.',
    patientName: 'Sample Patient',
    guardianRelation: 'S/O',
    guardianName: 'Sample Guardian',
    ageMode: 'age',
    dob: '',
    ageYears: '35',
    ageMonths: '2',
    ageDays: '10',
    gender: 'Male',
    phone: '0300-1234567',
    email: '',
    cnic: '37405-1234567-1',
    isGuardianCnic: false,
    hasMrNumber: false,
    mrNumber: '',
    patientType: 'General',
    address: '',
    requestorName: '',
    consentGiven: true,
  }
}

describe('Patient Intake Validation & Official Hospital Receipt Parity', () => {
  it('auto-formats and strictly validates Pakistani CNIC & mobile numbers', () => {
    expect(formatCnicInput('3740512345671')).toBe('37405-1234567-1')
    expect(validateCnic('37405-1234567-1', 'Male').valid).toBe(true)
    expect(validateCnic('37405-1234567-2', 'Male').genderHintEn).toBeTruthy()
    expect(validateCnic('97405-1234567-1').valid).toBe(false) // invalid region prefix
    expect(validateCnic('11111-1111111-1').valid).toBe(false) // all identical

    expect(formatPakMobileInput('03001234567')).toBe('0300-1234567')
    expect(validatePakMobile('0300-1234567').e164).toBe('+923001234567')
    expect(validatePakMobile('+923215556677').valid).toBe(true)
    expect(validatePakMobile('0300-0000000').valid).toBe(false) // repeated digits
    expect(validatePakMobile('0399-1234567').valid).toBe(false) // invalid prefix
    expect(validatePakMobile('051-111122333').valid).toBe(false) // landline rejected

    expect(validateMrNumber('AKRH-000000-26').valid).toBe(true)
    expect(validateMrNumber('bad').valid).toBe(false)
  })

  it('computes exact Y M D age and detects minors under 18', () => {
    const a = computeAgeYmd({ ageMode: 'age', ageYears: '45', ageMonths: '0', ageDays: '11' })
    expect(a.valid).toBe(true)
    expect(a.display).toBe('45 Y 0 M 11 D')
    expect(a.isMinor).toBe(false)

    const minor = computeAgeYmd({ ageMode: 'age', ageYears: '10', ageMonths: '3', ageDays: '0' })
    expect(minor.valid).toBe(true)
    expect(minor.isMinor).toBe(true)

    expect(computeAgeYmd({ ageMode: 'age', ageYears: '150' }).valid).toBe(false)
    expect(computeAgeYmd({ ageMode: 'dob', dob: '2099-01-01' }).valid).toBe(false)
  })

  it('hard-gates intake progression until required fields pass and enforces minor guardian rules', () => {
    expect(validatePatientIntake(validAdultForm(), DEFAULT_VALIDATION_RULES).valid).toBe(true)

    const missingCnic = { ...validAdultForm(), cnic: '' }
    const res1 = validatePatientIntake(missingCnic, DEFAULT_VALIDATION_RULES)
    expect(res1.valid).toBe(false)
    expect(res1.errors.cnic).toBeTruthy()
    expect(res1.firstErrorFieldId).toBe('patient-cnic-input')

    const optionalCnic = validatePatientIntake(missingCnic, { ...DEFAULT_VALIDATION_RULES, requireCnicForAdults: false })
    expect(optionalCnic.valid).toBe(true)

    const minorNoGuardian = { ...validAdultForm(), ageYears: '8', guardianName: '' }
    expect(validatePatientIntake(minorNoGuardian, DEFAULT_VALIDATION_RULES).errors.guardianName).toBeTruthy()

    const addrReq = validatePatientIntake(validAdultForm(), { ...DEFAULT_VALIDATION_RULES, requireAddress: true })
    expect(addrReq.errors.address).toBeTruthy()

    const mrnMissing = { ...validAdultForm(), hasMrNumber: true, mrNumber: '' }
    expect(validatePatientIntake(mrnMissing, DEFAULT_VALIDATION_RULES).errors.mrNumber).toBeTruthy()
  })

  it('renders official Hospital Receipt layout with zero real sample PII', () => {
    const token = read('src/components/appointments/DigitalOpdToken.tsx')
    expect(token).toContain('Hospital Receipt')
    expect(token).toContain('alkhidmat-raazi-hospital-logo.png')
    expect(token).toContain('alkhidmat-foundation-logo.png')
    expect(token).toContain('For Home Sampling:')
    expect(token).toContain('For Medicine Home Delivery:')
    expect(token).toContain("Doctor&apos;s signature")
    expect(token).toContain('VCO')
    expect(token).toContain('Pulse')
    expect(token).toContain('Weight')
    // Privacy check: zero hardcoded real CNIC, MR#, or sample mobile numbers in receipt component
    expect(token).not.toMatch(/\b\d{5}-\d{7}-\d\b/)
    expect(token).not.toMatch(/\bAKRH-\d{6}-\d{2}\b/)
    expect(token).not.toMatch(/\b0328-\d{7}\b/)
  })
})

describe('Hierarchical RBAC, Password Security & Visual CMS Controls', () => {
  it('enforces deny-by-default hierarchy and Separation of Duties', () => {
    expect(hasPermission({ role: 'super_admin' }, 'staff.manage_permissions')).toBe(true)
    expect(hasPermission({ role: 'reception' }, 'appointments.book_walkin')).toBe(true)
    expect(hasPermission({ role: 'reception' }, 'appointments.toggle_global_pause')).toBe(false)
    expect(hasPermission({ role: 'reception' }, 'staff.reset_passwords')).toBe(false)
    expect(hasPermission({ role: 'viewer' }, 'appointments.view')).toBe(true)
    expect(hasPermission({ role: 'viewer' }, 'appointments.book_walkin')).toBe(false)
    // Viewer cannot gain mutating permissions via custom overrides
    expect(
      getEffectivePermissions(
        { role: 'viewer', customPermissions: { grant: ['appointments.book_walkin', 'staff.manage_users'] } },
        DEFAULT_ROLE_PERMISSIONS
      )
    ).toEqual(['appointments.view'])
  })

  it('enforces NIST-aligned 12+ char strong passwords', () => {
    expect(validatePasswordStrength('short1!A').valid).toBe(false)
    expect(validatePasswordStrength('alllowercase1234!').valid).toBe(false)
    expect(validatePasswordStrength('Raazi@Hospital2026!').valid).toBe(true)
  })

  it('defaults to Online ON, Hide Department Step ON, Payable at Counter, and 24 B-1 Satellite Town receipt address', () => {
    const c = normalizeAppointmentControls({})
    expect(c.publicBookingState).toBe('enabled')
    expect(c.hideDepartmentStep).toBe(true)
    expect(c.receiptConfig.address).toBe('24 B-1, Satellite Town, Rawalpindi')
    expect(c.receiptConfig.defaultFeeLabel).toBe('Payable at Counter')
    expect(c.receiptConfig.urduNote).toContain('پرچی')
    expect(c.sectionToggles.requireCnicForAdults).toBe(true)
    expect(c.sectionToggles.requireAddress).toBe(false)
    expect(DEFAULT_APPOINTMENT_CONTROLS.allowStaffWalkinWhenPaused).toBe(true)
  })

  it('wires quick-hide logo buttons, RBAC Tab 27, Tab 18 toggles, and unified staff walk-in portal', () => {
    const studio = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studio).toContain('Hide Logo')
    expect(studio).toContain('Hide Icon')
    expect(studio).toContain("id: 'staff_security'")
    expect(studio).toContain('<StaffSecurityManager />')
    expect(studio).toContain('<AppointmentsContentEditor')
    expect(studio).toContain('<StudioCommandPalette')
    expect(studio).toContain("useState('Learn More')")
    expect(studio).toContain("useState('Our Management')")
    expect(studio).toContain('{navItems.length} TABS')
    expect(studio).not.toContain('9 TABS')

    const apptEditor = read('src/components/admin/AppointmentsContentEditor.tsx')
    expect(apptEditor).toContain('<AppointmentSettingsPanel theme="dark" />')
    expect(apptEditor).toContain('<AppointmentBackupBar />')

    const receptionLayout = read('src/app/clinical-reception-portal/layout.tsx')
    expect(receptionLayout).toContain('ReceptionProviders')
    const receptionProviders = read('src/app/clinical-reception-portal/ReceptionProviders.tsx')
    expect(receptionProviders).toContain('NextIntlClientProvider')
    expect(receptionProviders).toContain('ConfirmationProvider')

    const hero = read('src/components/sections/HeroSection.tsx')
    expect(hero).toContain('heroCtaRestoredV1')
    expect(hero).toContain('/management')
    expect(hero).toContain('/about')

    const portal = read('src/app/[locale]/portal/appointments/page.tsx')
    expect(portal).toContain('<StaffWalkInBookingClient')
    expect(portal).toContain("'walkin_desk'")
    expect(portal).toContain('Walk-In &amp; Phone Desk')

    const walkinClient = read('src/components/appointments/StaffWalkInBookingClient.tsx')
    expect(walkinClient).not.toContain('includeHidden=true')
    expect(walkinClient).toContain('is_department_hidden')
    expect(walkinClient).toContain('is_doctor_hidden')

    const walkinPage = read('src/app/raazi-operations/walkin-booking/page.tsx')
    expect(walkinPage).toContain('AdminAuthGuard')
    expect(walkinPage).toContain('index: false, follow: false')

    const rbacUi = read('src/components/admin/StaffSecurityManager.tsx')
    expect(rbacUi).toContain('+ Add Role Tier')
    expect(rbacUi).toContain("'create_role'")
    expect(rbacUi).toContain("'update_role'")
    expect(rbacUi).toContain("'delete_role'")
    expect(DEFAULT_ROLE_DEFINITIONS.length).toBeGreaterThanOrEqual(7)
    expect(DEFAULT_ROLE_DEFINITIONS.find((r) => r.key === 'super_admin')?.rank).toBe(100)

    const php = read('public/api/proxy.php')
    expect(php).toContain("'admin/staff-rbac'")
    expect(php).toContain("'create_role'")
    expect(php).toContain("'update_role'")
    expect(php).toContain("'delete_role'")
    expect(php).toContain("'appointments/controls'")
    expect(php).toContain("'appointments/hold-slot'")
    expect(php).toContain("'appointments/lookup-patient'")
    expect(php).toContain("'appointments/staff/departments/toggle-visibility'")
    expect(php).toContain("'appointments/staff/backups'")
    expect(php).toContain("'appointments/staff/health'")
    expect(php).toContain('queue_seq')
    expect(php).toContain('password_verify')
    expect(php).toContain('tokenVersion')

    const zipPy = read('scripts/pack_production_zip.py')
    expect(zipPy).toContain('.appointment_backups')
    expect(zipPy).toContain('staff_accounts.json')
    expect(zipPy).toContain('role_permissions.json')
    expect(zipPy).toContain('security_audit_log.json')

    const robots = read('public/robots.txt')
    expect(robots).toContain('Disallow: /raazi-operations/')
    expect(robots).toContain('Disallow: /clinical-reception-portal')
  })
})

describe('Urdu Spelling Correction (راض' + 'ی -> رازی) Without Corrupting اراضی', () => {
  it('contains zero standalone legacy spelling in key files while preserving اراضی', () => {
    const oldWord = 'راض' + 'ی'
    const urLetter = '[\\u0621-\\u063A\\u0641-\\u064A\\u066E-\\u06D3\\u06D5\\u06FA-\\u06FC]'
    const standalone = new RegExp(`(?<!${urLetter})${oldWord}(?!${urLetter})`)

    for (const rel of [
      'src/i18n/messages/ur.json',
      'src/lib/business-logic/hospital-config.ts',
      'src/lib/data/doctors.ts',
      'src/components/appointments/BookingWizard.tsx',
      'src/app/[locale]/appointments/page.tsx',
      'public/api/proxy.php',
    ]) {
      const content = read(rel)
      expect(standalone.test(content), `Found standalone ${oldWord} in ${rel}`).toBe(false)
    }

    const impact = read('src/lib/data/impact.ts')
    expect(impact).toContain('اراضی')
    expect(impact).toContain('رازی')
  })
})

describe('Multi-Building Token Engine & Multi-PC Sync', () => {
  it('loads all 9 official Raazi buildings and formats Option A & Option B samples accurately', () => {
    expect(DEFAULT_BUILDINGS.map((b) => b.code)).toEqual(['R-1', 'R-2', 'R-3', 'R-4', 'R-5', 'R-6', 'R-9', 'R-10', 'R-11'])
    expect(DEFAULT_BUILDINGS.find((b) => b.code === 'R-11')?.isConfirmed).toBe(false)

    const optA = normalizeTokenConfig({ mode: 'combined', combinedPrefix: 'RH', padDigits: 3, startNumber: 1, separator: '-' })
    expect(formatTokenSample(optA, { seq: 1 })).toBe('RH-001')

    const optB = normalizeTokenConfig({ mode: 'per_building', padDigits: 3, separator: '-', includeDeptCode: true, includeShiftCode: true })
    expect(formatTokenSample(optB, { buildingCode: 'R-5', seq: 7, deptName: 'Obstetrics & Gynaecology', shift: 'M' })).toBe('R5-GYN-M-007')
    expect(formatTokenSample(optB, { buildingCode: 'R-10', seq: 12, deptName: 'Pediatrics', shift: 'E' })).toBe('R10-PED-E-012')

    expect(resolveBuildingCodeForClient(DEFAULT_TOKEN_CONFIG, { roomNumber: 'R-5 Gynae' })).toBe('R-5')
    expect(resolveBuildingCodeForClient({ ...DEFAULT_TOKEN_CONFIG, departmentBuildingOverrides: { 'Pediatrics': 'R-10' } }, { departmentName: 'Pediatrics' })).toBe('R-10')
    expect(resolveBuildingCodeForClient({ ...DEFAULT_TOKEN_CONFIG, doctorBuildingOverrides: { '42': 'R-10' } }, { doctorId: 42, roomNumber: 'R-6' })).toBe('R-10')
  })

  it('wires Queue TV Board, multi-PC heartbeat, optimistic concurrency, and protected terminal files', () => {
    const php = read('public/api/proxy.php')
    expect(php).toContain('allocateTokenNumberPhp')
    expect(php).toContain('resolveBuildingMetaPhp')
    expect(php).toContain("'appointments/queue-board'")
    expect(php).toContain("'appointments/staff/terminal-heartbeat'")
    expect(php).toContain('VERSION_CONFLICT')

    const zipPy = read('scripts/pack_production_zip.py')
    expect(zipPy).toContain('active_terminals.json')

    const portal = read('src/app/[locale]/portal/appointments/page.tsx')
    expect(portal).toContain('<BuildingTokenSettingsPanel')
    expect(portal).toContain('BroadcastChannel')
    expect(portal).toContain('terminal-heartbeat')
    expect(portal).toContain('expected_version')
    expect(portal).toContain('/queue-display')

    const board = read('src/components/appointments/QueueBoardClient.tsx')
    expect(board).not.toContain('patient_name')
    expect(board).not.toContain('cnic')
  })

  it('supports self-service building/dept customization, .ics/WhatsApp helpers, 3-2-1 encrypted R2 backups, and staff desk ops', () => {
    const php = read('public/api/proxy.php')
    expect(php).toContain('uploadEncryptedBackupToR2Php')
    expect(php).toContain('aes-256-gcm')
    expect(php).toContain("appointments/staff/clinic-delay")
    expect(php).toContain("restore_neon")
    expect(php).toContain('skip_requeue')
    expect(php).toContain('priority_flag')
    expect(php).toContain('BUILDING_BOOKING_PAUSED')
    expect(php).toContain('DEPARTMENT_DAILY_CAP_REACHED')

    const bPanel = read('src/components/appointments/BuildingTokenSettingsPanel.tsx')
    expect(bPanel).toContain('Add Building')
    expect(bPanel).toContain('Add Dept')
    expect(bPanel).toContain('Move to Block')
    expect(bPanel).toContain('Private TV')

    const helpers = read('src/lib/appointments/patient-helpers.ts')
    expect(helpers).toContain('BEGIN:VCALENDAR')
    expect(helpers).toContain('wa.me')
    expect(helpers).toContain('getVerifiedBuildingWayfinding')

    const bBar = read('src/components/admin/AppointmentBackupBar.tsx')
    expect(bBar).toContain('R2 AES-256')
    expect(bBar).toContain('Verify SHA-256')
    expect(bBar).toContain('Restore from Neon Cloud DB')

    const zipPy = read('scripts/pack_production_zip.py')
    expect(zipPy).toContain('.last_backup_meta.json')
    expect(zipPy).toContain('S3_ENDPOINT')
  })
})
