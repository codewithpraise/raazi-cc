const { Pool } = require('pg');
const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const connStr = env.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

async function main() {
  // Query 1: What does /api/appointments/staff/schedule return?
  // Let's check getClinicSessions SQL:
  const sessions = await pool.query(`
    SELECT cs.id, cs.doctor_id, cs.doctor_name_snapshot, cs.day_of_week, cs.start_time, cs.end_time, cs.is_active, cs.schedule_status, cs.approval_status
    FROM clinic_sessions cs
    WHERE cs.schedule_status != 'superseded' AND cs.approval_status = 'APPROVED'
  `);
  console.log('Total sessions returned:', sessions.rows.length);

  const sessionDocIds = new Set(sessions.rows.map(s => Number(s.doctor_id)));
  console.log('Unique doctor IDs in sessions:', sessionDocIds.size);
  console.log('Sample session doctor_ids:', Array.from(sessionDocIds).slice(0, 10));

  // Query 2: What does /api/appointments/doctors return?
  const docsRes = await pool.query(`
    SELECT d.id, d.slug, dl.name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.is_active = true
  `);
  console.log('Total active doctors in DB:', docsRes.rows.length);

  const allDoctorIds = docsRes.rows.map(d => Number(d.id));
  console.log('Sample allDoctorIds:', allDoctorIds.slice(0, 10));

  // Let's check intersection:
  const unconfigured = docsRes.rows.filter(d => !sessionDocIds.has(Number(d.id)));
  console.log('Number of unconfigured doctors according to DB comparison:', unconfigured.length);
  if (unconfigured.length > 0) {
    console.log('Sample unconfigured doctors:', unconfigured.slice(0, 5).map(u => ({ id: u.id, name: u.name, slug: u.slug })));
  }

  // How many doctors have schedule in doctors_opd_schedule?
  const opdDocs = await pool.query(`
    SELECT DISTINCT _parent_id as doctor_id FROM doctors_opd_schedule
  `);
  console.log('Distinct doctors with shifts in doctors_opd_schedule:', opdDocs.rows.length);

  await pool.end();
}

main().catch(console.error);

