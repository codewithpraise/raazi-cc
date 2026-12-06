const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');

async function inspect() {
  const pool = new Pool({ connectionString: prodDbUrl });
  try {
    const res = await pool.query("SELECT id, name, email, role, is_active, hash, salt FROM admin_users LIMIT 2");
    console.log("Users:", res.rows);
  } catch (e) {
    console.error("Error:", e.message);
  } finally {
    await pool.end();
  }
}

inspect();

