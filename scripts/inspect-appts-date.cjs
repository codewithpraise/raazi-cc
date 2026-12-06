const { Pool } = require('pg');
const pool = new Pool({ connectionString: (process.env.DATABASE_URI || ''), ssl: { rejectUnauthorized: false } });

async function run() {
  const cols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'appointments' AND column_name IN ('appointment_date', 'start_time')");
  console.log('Cols:', cols.rows);

  const appts = await pool.query("SELECT id, public_reference, appointment_date, start_time, status, TO_CHAR(appointment_date, 'YYYY-MM-DD') as formatted_date FROM appointments ORDER BY created_at DESC LIMIT 5");
  console.log('Recent appointments:');
  for (const a of appts.rows) {
    console.log(a);
  }

  // Check how a.appointment_date = '2026-11-04'::date evaluates!
  if (appts.rows.length > 0) {
    const testDate = appts.rows[0].formatted_date;
    console.log('Testing query with testDate:', testDate);
    const match = await pool.query("SELECT id, public_reference, appointment_date FROM appointments WHERE appointment_date = $1::date", [testDate]);
    console.log('Direct query match count:', match.rows.length);
    const matchTrunc = await pool.query("SELECT id, public_reference, appointment_date FROM appointments WHERE DATE(appointment_date) = $1::date", [testDate]);
    console.log('DATE(appointment_date) match count:', matchTrunc.rows.length);
    const matchToChar = await pool.query("SELECT id, public_reference, appointment_date FROM appointments WHERE TO_CHAR(appointment_date, 'YYYY-MM-DD') = $1", [testDate]);
    console.log('TO_CHAR match count:', matchToChar.rows.length);
  }

  await pool.end();
}

run().catch(console.error);

