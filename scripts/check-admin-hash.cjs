const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');

async function check() {
  const pool = new Pool({ connectionString: prodDbUrl });
  try {
    const res = await pool.query("SELECT id, name, email, role, hash, salt FROM admin_users WHERE email = 'test-admin@alkhidmatraazi.com'");
    console.log("test-admin:", res.rows[0]);
  } catch (e) {
    console.error("Error:", e.message);
  } finally {
    await pool.end();
  }
}

check();

