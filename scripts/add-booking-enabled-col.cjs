const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  console.log('Adding is_booking_enabled to clinic_sessions...');
  await pool.query("ALTER TABLE clinic_sessions ADD COLUMN IF NOT EXISTS is_booking_enabled BOOLEAN NOT NULL DEFAULT true;");
  await pool.query("CREATE INDEX IF NOT EXISTS idx_clinic_sessions_booking_enabled ON clinic_sessions(doctor_id, is_booking_enabled);");
  console.log('Successfully added is_booking_enabled column and index.');
  await pool.end();
}

run().catch(console.error);

