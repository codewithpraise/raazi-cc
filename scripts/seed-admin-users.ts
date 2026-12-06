try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { getPayload } from 'payload'
import config from '../src/payload/payload.config'
import { seedStaffCredentials } from './seed-staff-credentials'

async function seedUsers() {
  console.log('Seeding authoritative staff credentials (Super Admin, Schedule Manager, Reception)...')
  await seedStaffCredentials()

  console.log('Connecting to Payload CMS to seed admin users on Neon...')
  const payload = await getPayload({ config })

  const testStaffEmail = process.env.TEST_STAFF_EMAIL
  const testStaffPassword = process.env.TEST_STAFF_PASSWORD
  if (!testStaffEmail || !testStaffPassword) {
    throw new Error('TEST_STAFF_EMAIL and TEST_STAFF_PASSWORD must be provided in environment.')
  }

  const users = [
    {
      email: testStaffEmail,
      password: testStaffPassword,
      name: 'IT Director',
      role: 'super_admin',
    },
    {
      email: 'content-admin@alkhidmatraazi.com',
      password: testStaffPassword,
      name: 'Clinical Content Lead',
      role: 'content_admin',
    },
    {
      email: 'editor@alkhidmatraazi.com',
      password: testStaffPassword,
      name: 'Media Editor',
      role: 'editor',
    },
    {
      email: 'viewer@alkhidmatraazi.com',
      password: testStaffPassword,
      name: 'Compliance Auditor',
      role: 'viewer',
    },
  ]

  for (const u of users) {
    const existing = await payload.find({
      collection: 'admin-users',
      where: { email: { equals: u.email } },
      limit: 1,
    })

    if (existing.docs[0]) {
      console.log(`Updating existing user: ${u.email} (${u.role})`)
      await payload.update({
        collection: 'admin-users',
        id: existing.docs[0].id,
        data: {
          name: u.name,
          role: u.role as any,
          password: u.password,
          isActive: true,
        },
      })
    } else {
      console.log(`Creating user: ${u.email} (${u.role})`)
      await payload.create({
        collection: 'admin-users',
        data: {
          email: u.email,
          name: u.name,
          role: u.role as any,
          password: u.password,
          isActive: true,
        },
      })
    }
  }

  console.log('All 4 admin users seeded successfully on Neon!')
  process.exit(0)
}

seedUsers().catch((err) => {
  console.error('Failed to seed admin users:', err)
  process.exit(1)
})
