const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
async function run() {
  const res = await pool.query("SELECT COUNT(*) FROM clinic_sessions");
  console.log('Current clinic_sessions count:', res.rows[0].count);
  await pool.end();
}
run().catch(console.error);

