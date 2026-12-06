const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const table = process.argv[2] || 'appointment_slots';
  const res = await pool.query(
    "SELECT conname, contype, pg_get_constraintdef(c.oid) FROM pg_constraint c WHERE conrelid = $1::regclass",
    [table]
  );
  console.table(res.rows);
  const idx = await pool.query(
    "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = $1",
    [table]
  );
  console.table(idx.rows);
  await pool.end();
}

run().catch(console.error);

