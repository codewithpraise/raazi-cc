const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const ids = [155, 90, 154, 156, 157, 158, 87, 103];
  const res = await pool.query(`
    SELECT d.id, d.slug, dl.name,
           dep_loc.name as dep_name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    LEFT JOIN departments_locales dep_loc ON dep_loc._parent_id = d.department_id AND dep_loc._locale = 'en'
    WHERE d.id = ANY($1)
  `, [ids]);
  console.log('Doctors with Dept:', res.rows);
  await pool.end();
}
check().catch(console.error);
