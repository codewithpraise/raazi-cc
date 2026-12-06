const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const table = process.argv[2] || 'doctors';
  const res = await pool.query(
    "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position",
    [table]
  );
  console.table(res.rows);
  await pool.end();
}

run().catch(console.error);

