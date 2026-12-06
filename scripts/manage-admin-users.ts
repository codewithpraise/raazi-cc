/**
 * ALKHIDMAT RAAZI HOSPITAL — SECURE ADMIN USER MANAGEMENT & FIRST BOOTSTRAP CLI
 *
 * Provides restricted, auditable administrator management:
 * 1. First-Administrator Bootstrap (no hardcoded credentials, no public registration)
 * 2. Role Assignment & Delegation (Super Admin, Content Admin, Editor, Viewer)
 * 3. Immediate Password Reset & Recovery (zero external SMTP dependency)
 * 4. Staff Departure Deactivation (instant revocation, audit log preservation)
 * 5. Administrator Auditing & Listing
 *
 * Usage:
 *   npx tsx scripts/manage-admin-users.ts bootstrap <email> <password> <name>
 *   npx tsx scripts/manage-admin-users.ts create <email> <role> <name> <password>
 *   npx tsx scripts/manage-admin-users.ts reset-password <email> <newPassword>
 *   npx tsx scripts/manage-admin-users.ts set-role <email> <role>
 *   npx tsx scripts/manage-admin-users.ts deactivate <email>
 *   npx tsx scripts/manage-admin-users.ts activate <email>
 *   npx tsx scripts/manage-admin-users.ts list
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { getPayload } from 'payload'
import config from '@payload-config'

const VALID_ROLES = ['super_admin', 'content_admin', 'editor', 'viewer'] as const
type UserRole = typeof VALID_ROLES[number]

async function main() {
  const [,, command, ...args] = process.argv

  if (!command || command === '--help' || command === '-h') {
    printHelp()
    process.exit(0)
  }

  if (!process.env.DATABASE_URI || process.env.DATABASE_URI.includes('password@localhost')) {
    console.warn('\n⚠️  WARNING: DATABASE_URI appears to be the default local placeholder.')
    console.warn('Set a live PostgreSQL connection string in .env.local to persist changes.\n')
  }

  console.log(`Connecting to Payload CMS...`)
  const payload = await getPayload({ config })

  try {
    switch (command) {
      case 'bootstrap':
        await handleBootstrap(payload, args)
        break
      case 'create':
        await handleCreate(payload, args)
        break
      case 'reset-password':
        await handleResetPassword(payload, args)
        break
      case 'set-role':
        await handleSetRole(payload, args)
        break
      case 'deactivate':
        await handleDeactivate(payload, args, false)
        break
      case 'activate':
        await handleDeactivate(payload, args, true)
        break
      case 'list':
        await handleList(payload)
        break
      default:
        console.error(`❌ Unknown command: "${command}"`)
        printHelp()
        process.exit(1)
    }
  } catch (error: any) {
    console.error(`\n❌ Error:`, error.message || error)
    process.exit(1)
  }

  process.exit(0)
}

function printHelp() {
  console.log(`
========================================================================
🏥 ALKHIDMAT RAAZI HOSPITAL — SECURE ADMIN USER MANAGEMENT CLI
========================================================================

Commands:
  bootstrap <email> <password> <name>
    Bootstrap the initial Super Administrator. Refuses if super_admin already exists.

  create <email> <role> <name> <password>
    Provision a new staff account.
    Roles: super_admin | content_admin | editor | viewer

  reset-password <email> <newPassword>
    Reset an account password instantly without requiring external email delivery.

  set-role <email> <role>
    Update permissions for a staff member.

  deactivate <email>
    Revoke CMS access for departing staff while preserving historical audit logs.

  activate <email>
    Re-enable CMS access for an inactive account.

  list
    Display all administrator accounts, roles, and status.
========================================================================
`)
}

async function handleBootstrap(payload: any, args: string[]) {
  const [email, password, ...nameParts] = args
  const name = nameParts.join(' ') || 'Super Administrator'

  if (!email || !password) {
    console.error('❌ Usage: bootstrap <email> <password> [fullName]')
    process.exit(1)
  }

  if (password.length < 12) {
    console.error('❌ Error: Password must be at least 12 characters for healthcare administrative compliance.')
    process.exit(1)
  }

  // Check if any super_admin already exists
  const existingSuperAdmins = await payload.find({
    collection: 'admin-users',
    where: { role: { equals: 'super_admin' } },
    limit: 1,
  })

  if (existingSuperAdmins.totalDocs > 0 && !process.argv.includes('--force')) {
    console.error('❌ Refusing to bootstrap: A Super Administrator already exists in the system.')
    console.error('To add additional administrators, use: npx tsx scripts/manage-admin-users.ts create ...')
    process.exit(1)
  }

  const user = await payload.create({
    collection: 'admin-users',
    data: {
      email,
      password,
      name,
      role: 'super_admin',
      isActive: true,
      department: 'Hospital Digital Administration',
    },
  })

  console.log(`\n✅ First Super Administrator bootstrapped successfully!`)
  console.log(`   ID:    ${user.id}`)
  console.log(`   Email: ${user.email}`)
  console.log(`   Name:  ${user.name}`)
  console.log(`   Role:  ${user.role}`)
  console.log(`\n🔒 Admin access is shielded. Access URL: /portal-gateway?key=<ADMIN_ACCESS_SECRET>\n`)
}

async function handleCreate(payload: any, args: string[]) {
  const [email, role, name, password] = args

  if (!email || !role || !name || !password) {
    console.error('❌ Usage: create <email> <role> <name> <password>')
    console.error(`Valid roles: ${VALID_ROLES.join(', ')}`)
    process.exit(1)
  }

  if (!VALID_ROLES.includes(role as UserRole)) {
    console.error(`❌ Invalid role "${role}". Must be one of: ${VALID_ROLES.join(', ')}`)
    process.exit(1)
  }

  if (password.length < 10) {
    console.error('❌ Error: Password must be at least 10 characters.')
    process.exit(1)
  }

  const user = await payload.create({
    collection: 'admin-users',
    data: {
      email,
      password,
      name,
      role,
      isActive: true,
    },
  })

  console.log(`\n✅ Administrator created successfully!`)
  console.log(`   ID:    ${user.id}`)
  console.log(`   Email: ${user.email}`)
  console.log(`   Name:  ${user.name}`)
  console.log(`   Role:  ${user.role}\n`)
}

async function handleResetPassword(payload: any, args: string[]) {
  const [email, newPassword] = args

  if (!email || !newPassword) {
    console.error('❌ Usage: reset-password <email> <newPassword>')
    process.exit(1)
  }

  if (newPassword.length < 10) {
    console.error('❌ Error: Password must be at least 10 characters.')
    process.exit(1)
  }

  const existing = await payload.find({
    collection: 'admin-users',
    where: { email: { equals: email.toLowerCase().trim() } },
    limit: 1,
  })

  if (existing.totalDocs === 0) {
    console.error(`❌ User not found with email: "${email}"`)
    process.exit(1)
  }

  const targetUser = existing.docs[0]
  await payload.update({
    collection: 'admin-users',
    id: targetUser.id,
    data: {
      password: newPassword,
    },
  })

  console.log(`\n✅ Password reset successfully for ${email}.`)
  console.log(`   The user can now log in with the new password immediately.\n`)
}

async function handleSetRole(payload: any, args: string[]) {
  const [email, newRole] = args

  if (!email || !newRole) {
    console.error('❌ Usage: set-role <email> <role>')
    console.error(`Valid roles: ${VALID_ROLES.join(', ')}`)
    process.exit(1)
  }

  if (!VALID_ROLES.includes(newRole as UserRole)) {
    console.error(`❌ Invalid role "${newRole}". Must be one of: ${VALID_ROLES.join(', ')}`)
    process.exit(1)
  }

  const existing = await payload.find({
    collection: 'admin-users',
    where: { email: { equals: email.toLowerCase().trim() } },
    limit: 1,
  })

  if (existing.totalDocs === 0) {
    console.error(`❌ User not found with email: "${email}"`)
    process.exit(1)
  }

  const targetUser = existing.docs[0]
  await payload.update({
    collection: 'admin-users',
    id: targetUser.id,
    data: {
      role: newRole,
    },
  })

  console.log(`\n✅ Role updated for ${email}: ${targetUser.role} → ${newRole}\n`)
}

async function handleDeactivate(payload: any, args: string[], activate: boolean) {
  const [email] = args

  if (!email) {
    console.error(`❌ Usage: ${activate ? 'activate' : 'deactivate'} <email>`)
    process.exit(1)
  }

  const existing = await payload.find({
    collection: 'admin-users',
    where: { email: { equals: email.toLowerCase().trim() } },
    limit: 1,
  })

  if (existing.totalDocs === 0) {
    console.error(`❌ User not found with email: "${email}"`)
    process.exit(1)
  }

  const targetUser = existing.docs[0]
  await payload.update({
    collection: 'admin-users',
    id: targetUser.id,
    data: {
      isActive: activate,
    },
  })

  console.log(`\n✅ Account for ${email} is now ${activate ? 'ACTIVE (access granted)' : 'DEACTIVATED (access revoked)'}.\n`)
}

async function handleList(payload: any) {
  const result = await payload.find({
    collection: 'admin-users',
    limit: 100,
    sort: '-createdAt',
  })

  console.log(`\n========================================================================`)
  console.log(`📋 RAAZI HOSPITAL CMS — AUTHORIZED ADMINISTRATORS (${result.totalDocs} accounts)`)
  console.log(`========================================================================\n`)

  if (result.totalDocs === 0) {
    console.log(`No administrator accounts found. Run "bootstrap" to create the first Super Admin.`)
    return
  }

  for (const doc of result.docs) {
    const status = doc.isActive !== false ? '🟢 Active' : '🔴 Deactivated'
    console.log(`• ${doc.name} (${doc.email})`)
    console.log(`  Role:       ${doc.role}`)
    console.log(`  Status:     ${status}`)
    console.log(`  Department: ${doc.department || 'Not specified'}`)
    console.log(`  Created:    ${doc.createdAt}`)
    console.log(``)
  }
}

main()
