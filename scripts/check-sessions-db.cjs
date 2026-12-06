const { Pool } = require('pg');
const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const connStr = env.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

async function main() {
  const res = await pool.query('SELECT COUNT(*) as count FROM clinic_sessions WHERE is_active = true');
  console.log('Active clinic_sessions in DB:', res.rows[0].count);

  const docRes = await pool.query('SELECT DISTINCT doctor_id FROM clinic_sessions WHERE is_active = true');
  console.log('Distinct active doctor_ids in clinic_sessions:', docRes.rows.length);

  const totalDoctors = await pool.query('SELECT COUNT(*) FROM doctors');
  console.log('Total doctors in doctors table:', totalDoctors.rows[0].count);

  // Check what getClinicSessions query in src/lib/appointments/schedule-service.ts actually does!
  const schedRes = await pool.query(`
    SELECT cs.id, cs.session_code, cs.doctor_id, cs.is_active, cs.approval_status
    FROM clinic_sessions cs
    WHERE cs.is_active = true
  `);
  console.log('Total is_active=true sessions:', schedRes.rows.length);

  const sampleCs = await pool.query('SELECT id, doctor_id, doctor_name_snapshot FROM clinic_sessions LIMIT 5');
  console.log('Sample clinic_sessions:', sampleCs.rows);
  console.log('doctor_id typeof:', typeof sampleCs.rows[0].doctor_id);

  const sampleDoc = await pool.query('SELECT id, slug FROM doctors LIMIT 5');
  console.log('Sample doctors:', sampleDoc.rows);
  console.log('doctor id typeof:', typeof sampleDoc.rows[0].id);

  await pool.end();
}

main().catch(console.error);
