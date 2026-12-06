const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const r = await pool.query('SELECT _parent_id, start_time, end_time, schedule_note FROM doctors_opd_schedule LIMIT 10');
  console.log(r.rows);
  await pool.end();
}
check();

