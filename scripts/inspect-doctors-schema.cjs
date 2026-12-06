const { Pool } = require('pg');

const pool = new Pool({
  connectionString: (process.env.DATABASE_URI || '')
});

async function main() {
  const inactiveRes = await pool.query('SELECT id, title, slug, is_active, _status FROM doctors WHERE is_active = false');
  console.log('Inactive doctors in Neon DB:', inactiveRes.rows);
  await pool.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
