const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const slugs = [
    'malik-abdul-rehman',
    'naila-haseeb',
    'zahoor-muhammad-khan',
    'hidayat-ullah',
    'ikram-ullah-khan',
    'noshaba-akram',
    'saima-zaman',
    'syed-ahmed-hussain-shah-shirazi'
  ];
  for (const slug of slugs) {
    const res = await pool.query(`
      SELECT d.id, d.slug, s.start_time, s.end_time, s.schedule_note, array_agg(sd.value ORDER BY sd.id) as days
      FROM doctors d
      JOIN doctors_opd_schedule s ON s._parent_id = d.id
      LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
      WHERE d.slug = $1
      GROUP BY d.id, d.slug, s.id, s.start_time, s.end_time, s.schedule_note
    `, [slug]);
    console.log('Doctor:', slug);
    console.log(res.rows);
  }
  await pool.end();
}
check();

