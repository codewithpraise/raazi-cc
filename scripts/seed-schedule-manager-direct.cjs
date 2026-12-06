const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

const userData = {
  name: 'Consultant Schedule Manager',
  email: 'schedule-manager@alkhidmatraazi.com',
  role: 'schedule_manager',
  isActive: true,
  hash: 'pbkdf2-sha256-v1:ca43af4913ab920b6250d7cbd94304f2a2cb2f943ed41154aae9afc36990d83d',
  salt: 'e98df2337675195ce10fc2359f78200d3c94d054e4d0e4abc81977a48f215d80',
};

async function seedToDb(dbUrl, dbName) {
  console.log(`\n=== Provisioning in ${dbName} ===`);
  const pool = new Pool({ connectionString: dbUrl });
  try {
    // 1. Ensure enum type has 'schedule_manager'
    try {
      await pool.query("ALTER TYPE enum_admin_users_role ADD VALUE IF NOT EXISTS 'schedule_manager';");
      console.log(`✓ Added 'schedule_manager' to enum_admin_users_role in ${dbName}`);
    } catch (enumErr) {
      console.log(`Note on enum in ${dbName}:`, enumErr.message);
    }

    // 2. Insert or update user
    const res = await pool.query(
      `INSERT INTO admin_users (name, email, role, is_active, hash, salt, updated_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET
         name = EXCLUDED.name,
         role = EXCLUDED.role,
         is_active = EXCLUDED.is_active,
         hash = EXCLUDED.hash,
         salt = EXCLUDED.salt,
         updated_at = NOW()
       RETURNING id, name, email, role, is_active;`,
      [
        userData.name,
        userData.email,
        userData.role,
        userData.isActive,
        userData.hash,
        userData.salt,
      ]
    );
    console.log(`✓ Successfully provisioned in ${dbName}:`, res.rows[0]);
  } catch (err) {
    console.error(`✗ Error in ${dbName}:`, err.message);
  } finally {
    await pool.end();
  }
}

async function run() {
  await seedToDb(prodDbUrl, 'PROD (neondb)');
  await seedToDb(stagingDbUrl, 'STAGING (raazi_staging)');
}

run();
