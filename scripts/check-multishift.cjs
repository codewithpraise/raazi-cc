const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const res = await pool.query(`
    SELECT d.id, d.slug, count(s.id) as shifts
    FROM doctors d
    JOIN doctors_opd_schedule s ON s._parent_id = d.id
    GROUP BY d.id, d.slug
    HAVING count(s.id) > 1
  `);
  console.log('Doctors with multiple shifts:', res.rows.length);
  for (const r of res.rows) {
    console.log(r.slug, r.shifts);
  }
  await pool.end();
}
check();

