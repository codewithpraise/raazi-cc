const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
async function run() {
  const doc = await pool.query("SELECT id, slug, title FROM doctors WHERE slug LIKE '%haroon%'");
  console.log('Haroon doc:', doc.rows);

  const sessions = await pool.query("SELECT id, doctor_id, doctor_name_snapshot, day_of_week FROM clinic_sessions WHERE doctor_id = $1", [doc.rows[0]?.id]);
  console.log('Haroon sessions:', sessions.rows);

  await pool.end();
}
run().catch(console.error);

