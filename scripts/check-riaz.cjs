const { Pool } = require('pg');
const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const pool = new Pool({ connectionString: env.match(/^DATABASE_URI=(.*)/m)[1].trim(), ssl: { rejectUnauthorized: false } });

async function check() {
  const doc = await pool.query(`
    SELECT d.id, d.slug, dl.name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.slug = 'riaz-anwar-bashir'
  `);
  console.log('Doc:', doc.rows[0]);
  const s = await pool.query(`
    SELECT s.id, s.start_time, s.end_time, s.schedule_note, array_agg(sd.value) as days
    FROM doctors_opd_schedule s
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    WHERE s._parent_id = $1
    GROUP BY s.id, s.start_time, s.end_time, s.schedule_note
  `, [doc.rows[0].id]);
  console.log('doctors_opd_schedule:', s.rows);

  const cs = await pool.query(`
    SELECT id, day_of_week, start_time, end_time, room_number, status, approval_status
    FROM clinic_sessions
    WHERE doctor_id = $1
  `, [doc.rows[0].id]);
  console.log('clinic_sessions:', cs.rows);

  await pool.end();
}
check();

