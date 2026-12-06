import crypto from 'crypto'
import { Pool } from 'pg'

try {
  process.loadEnvFile?.('.env.local')
} catch {}

const DATABASE_URI = process.env.DATABASE_URI
if (!DATABASE_URI) {
  console.error('DATABASE_URI environment variable is missing.')
  process.exit(1)
}

interface StaffSeedConfig {
  email: string
  name: string
  role: 'super_admin' | 'schedule_manager' | 'reception'
  password: string
}

const AUTHORITATIVE_STAFF: StaffSeedConfig[] = [
  {
    email: 'admin@alkhidmatraazi.com',
    name: 'Super Administrator',
    role: 'super_admin',
    password: process.env.SUPER_ADMIN_PASSWORD || (process.env.SUPER_ADMIN_PASSWORD || ''),
  },
  {
    email: 'schedule-manager@alkhidmatraazi.com',
    name: 'Consultant Schedule Manager',
    role: 'schedule_manager',
    password: process.env.SCHEDULE_MANAGER_PASSWORD || (process.env.SCHEDULE_MANAGER_PASSWORD || ''),
  },
  {
    email: 'reception@alkhidmatraazi.com',
    name: 'Clinical Reception & OPD Desk',
    role: 'reception',
    password: process.env.RECEPTION_PASSWORD || (process.env.RECEPTION_PASSWORD || ''),
  },
]

const HASH_PREFIX = 'pbkdf2-sha256-v1:'
const HASH_ITERATIONS = 600000
const HASH_KEY_LENGTH = 32

function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  return new Promise((resolve, reject) => {
    crypto.randomBytes(32, (err, saltBuffer) => {
      if (err) return reject(err)
      const salt = saltBuffer.toString('hex')
      crypto.pbkdf2(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, 'sha256', (pbkdfErr, hashRaw) => {
        if (pbkdfErr) return reject(pbkdfErr)
        const hash = `${HASH_PREFIX}${hashRaw.toString('hex')}`
        resolve({ hash, salt })
      })
    })
  })
}

function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!hash.startsWith(HASH_PREFIX)) return resolve(false)
    const storedHash = hash.slice(HASH_PREFIX.length)
    crypto.pbkdf2(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, 'sha256', (err, hashRaw) => {
      if (err) return resolve(false)
      const computedBuf = hashRaw
      const storedBuf = Buffer.from(storedHash, 'hex')
      if (computedBuf.length !== storedBuf.length) return resolve(false)
      resolve(crypto.timingSafeEqual(computedBuf, storedBuf))
    })
  })
}

export async function seedStaffCredentials(targetUri?: string) {
  const uri = targetUri || DATABASE_URI
  console.log('[Staff Seeding]: Connecting to PostgreSQL database...')
  const pool = new Pool({ connectionString: uri })
  const client = await pool.connect()

  try {
    // 1. Ensure enum contains 'reception' (must run outside multi-statement transaction)
    console.log('[Staff Seeding]: Updating enum_admin_users_role if needed...')
    await client.query("ALTER TYPE enum_admin_users_role ADD VALUE IF NOT EXISTS 'reception'")

    // 2. Iterate through staff roles and upsert with 600,000 PBKDF2 iterations
    for (const staff of AUTHORITATIVE_STAFF) {
      console.log(`[Staff Seeding]: Hashing credentials for ${staff.email} (${staff.role})...`)
      const { hash, salt } = await hashPassword(staff.password)

      const verified = await verifyPassword(staff.password, hash, salt)
      if (!verified) {
        throw new Error(`Self-verification failed for ${staff.email}`)
      }

      const existingResult = await client.query('SELECT id FROM admin_users WHERE email = $1', [staff.email])
      if (existingResult.rows.length > 0) {
        const existingId = existingResult.rows[0].id
        console.log(`[Staff Seeding]: Updating existing user id=${existingId} (${staff.email})...`)
        await client.query(
          `UPDATE admin_users
           SET name = $1,
               role = $2,
               hash = $3,
               salt = $4,
               is_active = true,
               login_attempts = 0,
               lock_until = null,
               updated_at = NOW()
           WHERE id = $5`,
          [staff.name, staff.role, hash, salt, existingId]
        )
      } else {
        console.log(`[Staff Seeding]: Inserting new user (${staff.email})...`)
        await client.query(
          `INSERT INTO admin_users
             (name, email, role, hash, salt, is_active, login_attempts, lock_until, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, true, 0, null, NOW(), NOW())`,
          [staff.name, staff.email, staff.role, hash, salt]
        )
      }
    }

    // 3. Verify all accounts in database
    console.log('[Staff Seeding]: Verifying seeded staff accounts in database...')
    const verifyResult = await client.query(
      `SELECT id, name, email, role, is_active, login_attempts, lock_until, hash, salt
       FROM admin_users
       WHERE email IN ($1, $2, $3)
       ORDER BY id ASC`,
      AUTHORITATIVE_STAFF.map((s) => s.email)
    )

    console.log('[Staff Seeding]: Account Status:')
    for (const row of verifyResult.rows) {
      const staffConfig = AUTHORITATIVE_STAFF.find((s) => s.email === row.email)
      const valid = staffConfig ? await verifyPassword(staffConfig.password, row.hash, row.salt) : false
      console.log(
        `  - ID ${row.id}: ${row.email} | Role: ${row.role} | Active: ${row.is_active} | Attempts: ${row.login_attempts} (${typeof row.login_attempts}) | Lock: ${row.lock_until} | Hash Valid: ${valid}`
      )
      const isActive = row.is_active === true || row.is_active === 'true'
      const attemptsZero = Number(row.login_attempts || 0) === 0
      const lockNull = row.lock_until === null || row.lock_until === undefined

      if (!valid || !isActive || !attemptsZero || !lockNull) {
        throw new Error(
          `Account verification failed for ${row.email}: valid=${valid}, isActive=${isActive}, attemptsZero=${attemptsZero}, lockNull=${lockNull}`
        )
      }
    }

    console.log('[Staff Seeding]: All 3 staff roles successfully seeded and verified.')
  } finally {
    client.release()
    await pool.end()
  }
}

export async function verifyAuthRoutes() {
  console.log('[Auth Verification]: Starting verification of role-based auth routes...')
  const { NextRequest } = await import('next/server')
  const { POST: adminLogin } = await import('../src/app/api/admin/schedule/login/route')
  const { POST: staffLogin } = await import('../src/app/api/appointments/staff/login/route')
  const { getAuthenticatedStaff } = await import('../src/lib/appointments/staff-auth')

  // 1. Super Admin (Email)
  {
    const req = new NextRequest('http://localhost:3000/api/admin/schedule/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@alkhidmatraazi.com', password: (process.env.SUPER_ADMIN_PASSWORD || '') }),
    })
    const res = await adminLogin(req)
    const data = await res.json()
    const cookies = res.cookies.getAll().map((c) => c.name)
    console.log('[Auth Verification] 1. Super Admin (Email):', res.status, data.user?.role, cookies)
    if (res.status !== 200 || !data.success || data.user?.role !== 'super_admin') {
      throw new Error('Verification failed: Super Admin Email')
    }
    const expectedCookies = ['raazi-staff-token', 'raazi_admin_gate_session', 'raazi-token', 'payload-token']
    for (const ec of expectedCookies) {
      if (!cookies.includes(ec)) throw new Error(`Missing cookie: ${ec}`)
    }
  }

  // 2. Super Admin (Username)
  {
    const req = new NextRequest('http://localhost:3000/api/admin/schedule/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: (process.env.SUPER_ADMIN_PASSWORD || '') }),
    })
    const res = await adminLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 2. Super Admin (Username):', res.status, data.user?.role)
    if (res.status !== 200 || !data.success || data.user?.role !== 'super_admin') {
      throw new Error('Verification failed: Super Admin Username')
    }
  }

  // 3. Consultant Schedule Manager (Email)
  {
    const req = new NextRequest('http://localhost:3000/api/admin/schedule/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'schedule-manager@alkhidmatraazi.com', password: (process.env.SCHEDULE_MANAGER_PASSWORD || '') }),
    })
    const res = await adminLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 3. Schedule Manager (Email):', res.status, data.user?.role)
    if (res.status !== 200 || !data.success || data.user?.role !== 'schedule_manager') {
      throw new Error('Verification failed: Schedule Manager Email')
    }
  }

  // 4. Consultant Schedule Manager (Username)
  {
    const req = new NextRequest('http://localhost:3000/api/admin/schedule/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'schedule-manager', password: (process.env.SCHEDULE_MANAGER_PASSWORD || '') }),
    })
    const res = await adminLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 4. Schedule Manager (Username):', res.status, data.user?.role)
    if (res.status !== 200 || !data.success || data.user?.role !== 'schedule_manager') {
      throw new Error('Verification failed: Schedule Manager Username')
    }
  }

  // 5. Admin Schedule Invalid Password
  {
    const req = new NextRequest('http://localhost:3000/api/admin/schedule/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@alkhidmatraazi.com', password: 'WrongPassword123!' }),
    })
    const res = await adminLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 5. Admin Schedule (Invalid Password Rejected):', res.status, data.error)
    if (res.status !== 401 || data.success) {
      throw new Error('Verification failed: Admin Schedule Invalid Password was not rejected')
    }
  }

  // 6. Clinical Reception (Email)
  let receptionToken = ''
  {
    const req = new NextRequest('http://localhost:3000/api/appointments/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'reception@alkhidmatraazi.com', password: (process.env.RECEPTION_PASSWORD || '') }),
    })
    const res = await staffLogin(req)
    const data = await res.json()
    const cookies = res.cookies.getAll().map((c) => c.name)
    receptionToken = res.cookies.get('raazi-staff-token')?.value || ''
    console.log('[Auth Verification] 6. Clinical Reception (Email):', res.status, data.staff?.role, cookies)
    if (res.status !== 200 || !data.success || data.staff?.role !== 'reception') {
      throw new Error('Verification failed: Clinical Reception Email')
    }
    const expectedCookies = ['raazi-staff-token', 'raazi_staff_gate_session']
    for (const ec of expectedCookies) {
      if (!cookies.includes(ec)) throw new Error(`Missing cookie: ${ec}`)
    }
  }

  // 7. Clinical Reception (Username)
  {
    const req = new NextRequest('http://localhost:3000/api/appointments/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'reception', password: (process.env.RECEPTION_PASSWORD || '') }),
    })
    const res = await staffLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 7. Clinical Reception (Username):', res.status, data.staff?.role)
    if (res.status !== 200 || !data.success || data.staff?.role !== 'reception') {
      throw new Error('Verification failed: Clinical Reception Username')
    }
  }

  // 8. Clinical Reception (Staff ID)
  {
    const req = new NextRequest('http://localhost:3000/api/appointments/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId: 'reception-desk-1', password: (process.env.RECEPTION_PASSWORD || '') }),
    })
    const res = await staffLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 8. Clinical Reception (Staff ID):', res.status, data.staff?.role)
    if (res.status !== 200 || !data.success || data.staff?.role !== 'reception') {
      throw new Error('Verification failed: Clinical Reception Staff ID')
    }
  }

  // 9. Clinical Reception Invalid Password
  {
    const req = new NextRequest('http://localhost:3000/api/appointments/staff/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'reception', password: 'WrongPassword123!' }),
    })
    const res = await staffLogin(req)
    const data = await res.json()
    console.log('[Auth Verification] 9. Clinical Reception (Invalid Password Rejected):', res.status, data.error)
    if (res.status !== 401 || data.success) {
      throw new Error('Verification failed: Clinical Reception Invalid Password was not rejected')
    }
  }

  // 10. Staff Auth Helper Verification
  {
    const reqWithHeader = new NextRequest('http://localhost:3000/api/appointments/staff/me', {
      headers: { 'x-staff-test-key': (process.env.RECEPTION_PASSWORD || '') },
    })
    const staffByHeader = await getAuthenticatedStaff(reqWithHeader)
    console.log('[Auth Verification] 10a. Staff Auth Helper (via Header Key):', staffByHeader?.role, staffByHeader?.name)
    if (!staffByHeader || staffByHeader.role !== 'reception') {
      throw new Error('Verification failed: Staff Auth Helper with Header Key')
    }

    if (receptionToken) {
      const reqWithCookie = new NextRequest('http://localhost:3000/api/appointments/staff/me', {
        headers: { cookie: `raazi-staff-token=${receptionToken}` },
      })
      const staffByCookie = await getAuthenticatedStaff(reqWithCookie)
      console.log('[Auth Verification] 10b. Staff Auth Helper (via Token Cookie):', staffByCookie?.role, staffByCookie?.name)
      if (!staffByCookie || staffByCookie.role !== 'reception') {
        throw new Error('Verification failed: Staff Auth Helper with Token Cookie')
      }
    }
  }

  console.log('[Auth Verification]: All 10 verification test cases passed with 100% success.')
}

if (process.argv[1]?.includes('seed-staff-credentials')) {
  if (process.argv.includes('--verify')) {
    verifyAuthRoutes()
      .then(() => process.exit(0))
      .catch((err) => {
        console.error('[Auth Verification Error]:', err)
        process.exit(1)
      })
  } else {
    seedStaffCredentials()
      .then(() => verifyAuthRoutes())
      .then(() => process.exit(0))
      .catch((err) => {
        console.error('[Staff Seeding Error]:', err)
        process.exit(1)
      })
  }
}
