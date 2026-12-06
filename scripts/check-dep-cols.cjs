const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
async function run() {
  const depCols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'departments'");
  console.log('departments cols:', depCols.rows.map(x => x.column_name));
  await pool.end();
}
run().catch(console.error);

