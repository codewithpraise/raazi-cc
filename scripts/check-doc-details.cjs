const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const r = await pool.query(`
    SELECT d.id, d.slug, dl.name, d.designation
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.id IN (86, 87, 103, 124, 153)
  `);
  console.log(r.rows);
  await pool.end();
}
check();

