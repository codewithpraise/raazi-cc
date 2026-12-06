const { Pool } = require('pg');

const prodUri = (process.env.DATABASE_URI || '');
const pool = new Pool({ connectionString: prodUri, ssl: { rejectUnauthorized: false } });

async function main() {
  console.log('Inspecting PRODUCTION DATABASE (neondb)...');

  const docCount = await pool.query('SELECT COUNT(*) FROM doctors');
  console.log('Doctors count in neondb:', docCount.rows[0].count);

  const opdCount = await pool.query('SELECT COUNT(*) FROM doctors_opd_schedule');
  console.log('doctors_opd_schedule rows in neondb:', opdCount.rows[0].count);

  const csCount = await pool.query('SELECT COUNT(*) FROM clinic_sessions');
  console.log('clinic_sessions rows in neondb:', csCount.rows[0].count);

  const dbs = await pool.query('SELECT datname FROM pg_database WHERE datistemplate = false');
  console.log('Databases on Neon cluster:', dbs.rows.map(r => r.datname));

  await pool.end();
}

main().catch(console.error);
