/**
 * Al-Khidmat Raazi Hospital — Simple Hierarchical RBAC & Permissions Engine
 * Deny-by-default server & UI permission checks shared across Visual CMS and Appointment Portal.
 */

export type HospitalRole =
  | 'super_admin'
  | 'appointment_manager'
  | 'content_admin'
  | 'schedule_manager'
  | 'editor'
  | 'reception'
  | 'viewer'

export const ROLE_RANK: Record<HospitalRole, number> = {
  super_admin: 100,
  appointment_manager: 80,
  content_admin: 75,
  schedule_manager: 60,
  editor: 50,
  reception: 40,
  viewer: 10,
}

export const ROLE_LABELS: Record<HospitalRole, { label: string; short: string; description: string }> = {
  super_admin: {
    label: 'Super Administrator',
    short: 'Super Admin',
    description: 'Full access to all hospital controls, user accounts, passwords, permissions, and backups.',
  },
  appointment_manager: {
    label: 'Appointment Manager',
    short: 'Appt Manager',
    description: 'Manages OPD booking availability, pause toggle, department step, receipts, fees, PDFs, and backups.',
  },
  content_admin: {
    label: 'Content Administrator',
    short: 'Content Admin',
    description: 'Edits website pages, banners, announcements, headers, careers, and news inside Visual CMS.',
  },
  schedule_manager: {
    label: 'Schedule Manager',
    short: 'Schedule Mgr',
    description: 'Updates consultant OPD rosters, timings, rooms, leave tags, and daily roster PDFs.',
  },
  editor: {
    label: 'Content Editor',
    short: 'Editor',
    description: 'Updates routine text and galleries inside Visual CMS without changing system settings.',
  },
  reception: {
    label: 'Reception Desk',
    short: 'Reception',
    description: 'Books walk-ins, checks in patients, confirms/reschedules tokens, handles delays, and prints slips.',
  },
  viewer: {
    label: 'Read-Only Viewer',
    short: 'Viewer',
    description: 'View-only access for oversight or audits. Cannot modify appointments, schedules, or settings.',
  },
}

export type PermissionKey =
  | 'appointments.view'
  | 'appointments.book_walkin'
  | 'appointments.manage_status'
  | 'appointments.bulk_actions'
  | 'appointments.delay_broadcast'
  | 'appointments.export_pdf'
  | 'appointments.toggle_global_pause'
  | 'appointments.toggle_department_step'
  | 'appointments.hide_doctors'
  | 'appointments.hide_departments'
  | 'appointments.edit_sections'
  | 'appointments.edit_receipt_config'
  | 'appointments.edit_fees'
  | 'appointments.backup_download'
  | 'appointments.backup_restore'
  | 'schedule.edit'
  | 'cms.edit'
  | 'staff.manage_users'
  | 'staff.manage_permissions'
  | 'staff.reset_passwords'
  | 'security.view_audit'

export interface PermissionMeta {
  key: PermissionKey
  label: string
  group: 'Daily Operations' | 'Booking Controls' | 'Safety & Backups' | 'CMS & Staff Security'
  description: string
}

export const PERMISSION_CATALOG: PermissionMeta[] = [
  { key: 'appointments.view', label: 'View Appointment Queue & Roster', group: 'Daily Operations', description: 'See patient appointments, tokens, and live queue status.' },
  { key: 'appointments.book_walkin', label: 'Register Walk-In & Phone Bookings', group: 'Daily Operations', description: 'Create reception bookings and print hospital receipts.' },
  { key: 'appointments.manage_status', label: 'Confirm, Check-In, Cancel & No-Show', group: 'Daily Operations', description: 'Advance individual appointment statuses.' },
  { key: 'appointments.bulk_actions', label: 'Bulk Queue Actions', group: 'Daily Operations', description: 'Apply actions to multiple selected appointments at once.' },
  { key: 'appointments.delay_broadcast', label: 'Report Doctor Delays & Advisories', group: 'Daily Operations', description: 'Push delay notices to waiting patients.' },
  { key: 'appointments.export_pdf', label: 'Export PDF Manifests & CSV', group: 'Daily Operations', description: 'Download pending/confirmed roster PDFs and slip packs.' },

  { key: 'appointments.toggle_global_pause', label: 'Pause / Resume Online Booking', group: 'Booking Controls', description: 'Turn public online appointments off or on globally.' },
  { key: 'appointments.toggle_department_step', label: 'Show / Hide Department Step', group: 'Booking Controls', description: 'Switch between Doctor-first (4-step) and Department-first (5-step) flow.' },
  { key: 'appointments.hide_doctors', label: 'Hide / Show Individual Doctors', group: 'Booking Controls', description: 'Control which doctors accept online bookings.' },
  { key: 'appointments.hide_departments', label: 'Hide / Show Entire Departments', group: 'Booking Controls', description: 'Hide or enable entire departments independently of doctor switches.' },
  { key: 'appointments.edit_sections', label: 'Toggle Form Fields & Page Sections', group: 'Booking Controls', description: 'Show/hide booking tabs, CNIC/Address rules, and receipt options.' },
  { key: 'appointments.edit_receipt_config', label: 'Edit Receipt Header & Footer Copy', group: 'Booking Controls', description: 'Update receipt logos, address, hotlines, and Urdu 7-day note.' },
  { key: 'appointments.edit_fees', label: 'Edit Consultation Fees', group: 'Booking Controls', description: 'Set verified fee amounts shown on booking cards and receipts.' },

  { key: 'appointments.backup_download', label: 'Create & Download Backups', group: 'Safety & Backups', description: 'Create snapshots and download JSON backup files.' },
  { key: 'appointments.backup_restore', label: 'Restore from Backup Snapshot', group: 'Safety & Backups', description: 'Restore appointment data from a previous snapshot.' },

  { key: 'schedule.edit', label: 'Edit Consultant OPD Schedules', group: 'CMS & Staff Security', description: 'Manage doctor timings, rooms, and daily roster sheets.' },
  { key: 'cms.edit', label: 'Edit Website Content Studio', group: 'CMS & Staff Security', description: 'Manage public website pages, headers, careers, and news.' },
  { key: 'staff.manage_users', label: 'Create & Deactivate Staff Accounts', group: 'CMS & Staff Security', description: 'Add operators, assign roles, or disable accounts.' },
  { key: 'staff.manage_permissions', label: 'Edit Role Permissions Matrix', group: 'CMS & Staff Security', description: 'Customize hierarchical permission toggles.' },
  { key: 'staff.reset_passwords', label: 'Reset Other Staff Passwords', group: 'CMS & Staff Security', description: 'Reset passwords and revoke active sessions immediately.' },
  { key: 'security.view_audit', label: 'View Security & Change Audit Log', group: 'CMS & Staff Security', description: 'Inspect password resets, toggle changes, and restores.' },
]

export interface RoleDefinition {
  key: string
  label: string
  short: string
  rank: number
  description: string
  isBuiltIn?: boolean
}

export const ALL_ROLES: HospitalRole[] = [
  'super_admin',
  'appointment_manager',
  'content_admin',
  'schedule_manager',
  'editor',
  'reception',
  'viewer',
]

export const DEFAULT_ROLE_DEFINITIONS: RoleDefinition[] = ALL_ROLES.map((r) => ({
  key: r,
  label: ROLE_LABELS[r].label,
  short: ROLE_LABELS[r].short,
  rank: ROLE_RANK[r],
  description: ROLE_LABELS[r].description,
  isBuiltIn: true,
}))

export type RolePermissionsMatrix = Record<string, PermissionKey[]>

const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_CATALOG.map((p) => p.key)

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMatrix = {
  super_admin: [...ALL_PERMISSIONS],
  appointment_manager: [
    'appointments.view',
    'appointments.book_walkin',
    'appointments.manage_status',
    'appointments.bulk_actions',
    'appointments.delay_broadcast',
    'appointments.export_pdf',
    'appointments.toggle_global_pause',
    'appointments.toggle_department_step',
    'appointments.hide_doctors',
    'appointments.hide_departments',
    'appointments.edit_sections',
    'appointments.edit_receipt_config',
    'appointments.edit_fees',
    'appointments.backup_download',
    'appointments.backup_restore',
    'schedule.edit',
  ],
  content_admin: [
    'cms.edit',
    'appointments.view',
    'appointments.edit_sections',
    'appointments.edit_receipt_config',
  ],
  schedule_manager: [
    'schedule.edit',
    'appointments.view',
    'appointments.hide_doctors',
    'appointments.hide_departments',
    'appointments.delay_broadcast',
    'appointments.export_pdf',
  ],
  editor: ['cms.edit'],
  reception: [
    'appointments.view',
    'appointments.book_walkin',
    'appointments.manage_status',
    'appointments.bulk_actions',
    'appointments.delay_broadcast',
    'appointments.export_pdf',
  ],
  viewer: ['appointments.view'],
}

export function normalizeHospitalRole(raw: unknown): HospitalRole {
  if (typeof raw === 'string' && raw in ROLE_RANK) return raw as HospitalRole
  if (raw === 'admin') return 'super_admin'
  return 'viewer'
}

export interface PermissionSubject {
  role?: string | null
  permissions?: string[] | null
  customPermissions?: {
    grant?: string[]
    revoke?: string[]
  } | null
}

export function getEffectivePermissions(
  subject: PermissionSubject | null | undefined,
  matrix: Partial<RolePermissionsMatrix> = DEFAULT_ROLE_PERMISSIONS
): PermissionKey[] {
  if (!subject) return []
  const role = normalizeHospitalRole(subject.role)
  if (role === 'super_admin') return [...ALL_PERMISSIONS]

  const baseList = Array.isArray(subject.permissions)
    ? subject.permissions
    : matrix[role] ?? DEFAULT_ROLE_PERMISSIONS[role] ?? []
  const set = new Set<PermissionKey>(
    baseList.filter((k): k is PermissionKey => ALL_PERMISSIONS.includes(k as PermissionKey))
  )

  if (subject.customPermissions) {
    for (const g of subject.customPermissions.grant || []) {
      if (ALL_PERMISSIONS.includes(g as PermissionKey)) {
        // Separation of Duties: viewer can never hold mutating perms; non-super_admin cannot grant staff.* via override
        if (role === 'viewer' && g !== 'appointments.view' && g !== 'security.view_audit') continue
        if (g.startsWith('staff.')) continue
        set.add(g as PermissionKey)
      }
    }
    for (const r of subject.customPermissions.revoke || []) {
      set.delete(r as PermissionKey)
    }
  }

  return Array.from(set)
}

export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: PermissionKey,
  matrix: Partial<RolePermissionsMatrix> = DEFAULT_ROLE_PERMISSIONS
): boolean {
  if (!subject) return false
  const role = normalizeHospitalRole(subject.role)
  if (role === 'super_admin') return true
  if (role === 'viewer' && permission !== 'appointments.view' && permission !== 'security.view_audit') {
    return false
  }
  return getEffectivePermissions(subject, matrix).includes(permission)
}

export function validatePasswordStrength(password: string): { valid: boolean; score: number; errors: string[] } {
  const errors: string[] = []
  const p = String(password || '')
  if (p.length < 12) errors.push('Minimum 12 characters required.')
  if (!/[a-z]/.test(p)) errors.push('Add at least one lowercase letter.')
  if (!/[A-Z]/.test(p)) errors.push('Add at least one uppercase letter.')
  if (!/\d/.test(p)) errors.push('Add at least one number.')
  if (!/[^A-Za-z0-9]/.test(p)) errors.push('Add at least one symbol (e.g. !@#$%).')
  const common = ['password1234', 'admin1234567', 'raazi1234567', '123456789012', 'qwerty123456']
  if (common.includes(p.toLowerCase())) errors.push('Password is too common.')
  let score = 0
  if (p.length >= 12) score++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++
  if (/\d/.test(p)) score++
  if (/[^A-Za-z0-9]/.test(p)) score++
  return { valid: errors.length === 0, score, errors }
}
