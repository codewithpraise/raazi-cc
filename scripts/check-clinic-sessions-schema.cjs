const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const cols = await pool.query("SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'clinic_sessions' ORDER BY ordinal_position");
  console.log('clinic_sessions columns:');
  console.table(cols.rows);

  const sample = await pool.query("SELECT * FROM clinic_sessions LIMIT 3");
  console.log('Sample rows:', JSON.stringify(sample.rows, null, 2));

  const totalSessions = await pool.query("SELECT COUNT(*) FROM clinic_sessions");
  console.log('Total clinic_sessions count:', totalSessions.rows[0].count);

  const slotCols = await pool.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'appointment_slots' ORDER BY ordinal_position");
  console.log('appointment_slots columns:');
  console.table(slotCols.rows);

  await pool.end();
}

run().catch(console.error);

