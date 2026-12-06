const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const res = await pool.query(`
    SELECT d.id, d.slug, s.start_time, s.end_time, s.schedule_note, array_agg(sd.value ORDER BY sd.id) as days
    FROM doctors d
    JOIN doctors_opd_schedule s ON s._parent_id = d.id
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    GROUP BY d.id, d.slug, s.id, s.start_time, s.end_time, s.schedule_note
    LIMIT 15
  `);
  console.table(res.rows);

  const multipleShifts = await pool.query(`
    SELECT d.id, d.slug, count(s.id) as shift_count
    FROM doctors d
    JOIN doctors_opd_schedule s ON s._parent_id = d.id
    GROUP BY d.id, d.slug
    HAVING count(s.id) > 1
  `);
  console.log('Doctors with multiple shifts:');
  console.table(multipleShifts.rows);

  if (multipleShifts.rows.length > 0) {
    const multiDocId = multipleShifts.rows[0].id;
    const detail = await pool.query(`
      SELECT d.slug, s.start_time, s.end_time, s.schedule_note, array_agg(sd.value ORDER BY sd.id) as days
      FROM doctors d
      JOIN doctors_opd_schedule s ON s._parent_id = d.id
      LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
      WHERE d.id = $1
      GROUP BY d.slug, s.id, s.start_time, s.end_time, s.schedule_note
    `, [multiDocId]);
    console.log('Details for multi-shift doctor:', detail.rows);
  }

  await pool.end();
}

run().catch(console.error);
