const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function checkEnum() {
  const r = await pool.query(`
    SELECT udt_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'doctors_opd_schedule_days' AND column_name = 'value'
  `);
  console.log(r.rows);
  await pool.end();
}
checkEnum();

