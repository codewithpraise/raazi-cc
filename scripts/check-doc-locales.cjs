const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
async function run() {
  const doc = await pool.query(`
    SELECT d.id, d.title, d.slug, dl.name
    FROM doctors d
    LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.id = 1
  `);
  console.log('Haroon with locale name:', doc.rows);
  await pool.end();
}
run().catch(console.error);

