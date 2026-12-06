const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
async function checkKVCols() {
  const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'payload_kv'");
  console.log('payload_kv table columns:', res.rows.map(r => r.column_name));
  await pool.end();
}
checkKVCols().catch(console.error);

