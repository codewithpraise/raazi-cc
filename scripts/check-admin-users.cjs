const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function checkUsers(dbUrl, name) {
  console.log(`\n=== CHECKING USERS IN ${name} ===`);
  const pool = new Pool({ connectionString: dbUrl });
  try {
    const res = await pool.query("SELECT id, name, email, role, is_active FROM admin_users");
    console.log(`${name} users:`, res.rows);
  } catch (e) {
    console.error(`${name} error:`, e.message);
  } finally {
    await pool.end();
  }
}

async function run() {
  await checkUsers(prodDbUrl, 'PROD (neondb)');
  await checkUsers(stagingDbUrl, 'STAGING (raazi_staging)');
}

run();

