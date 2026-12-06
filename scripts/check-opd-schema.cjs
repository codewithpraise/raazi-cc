const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const schedCols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'doctors_opd_schedule' ORDER BY ordinal_position");
  console.log('doctors_opd_schedule columns:', schedCols.rows);

  const daysCols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'doctors_opd_schedule_days' ORDER BY ordinal_position");
  console.log('doctors_opd_schedule_days columns:', daysCols.rows);

  const sampleShift = await pool.query("SELECT * FROM doctors_opd_schedule LIMIT 1");
  console.log('Sample shift:', sampleShift.rows[0]);

  const sampleDays = await pool.query("SELECT * FROM doctors_opd_schedule_days WHERE parent_id = $1", [sampleShift.rows[0]?.id]);
  console.log('Sample days:', sampleDays.rows);

  await pool.end();
}

run().catch(console.error);

