const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
env.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) process.env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, '');
});

const { query } = require('../src/lib/appointments/db.ts');

async function insertAzaz() {
  try {
    const existing = await query("SELECT id FROM doctors WHERE slug = 'dr-azaz-ayubi' OR slug = 'azaz-ayubi'");
    if (existing.rows.length > 0) {
      console.log('Azaz Ayubi already exists in doctors with ID:', existing.rows[0].id);
      const newId = existing.rows[0].id;
      // ensure schedule exists
      const sched = await query("SELECT id FROM doctors_opd_schedule WHERE _parent_id = $1", [newId]);
      if (sched.rows.length === 0) {
        const schedId = 'sched_' + Date.now().toString(36);
        await query(`
          INSERT INTO doctors_opd_schedule (_order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified)
          VALUES (1, $1, $2, '08:00 AM', '02:00 PM', 'ot_day', true)
        `, [newId, schedId]);

        for (let i = 0; i < 3; i++) {
          const day = ['mon', 'tue', 'wed'][i];
          await query(`
            INSERT INTO doctors_opd_schedule_days (parent_id, value, "order", id)
            VALUES ($1, $2, $3, (SELECT COALESCE(MAX(id), 0) + 1 FROM doctors_opd_schedule_days))
          `, [schedId, day, i + 1]);
        }
        console.log('Added schedule for Azaz Ayubi!');
      }
      return;
    }

    const nextIdRes = await query("SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM doctors");
    const newId = nextIdRes.rows[0].next_id;
    console.log('Inserting Dr Azaz Ayubi with ID:', newId);

    await query(`
      INSERT INTO doctors (id, title, slug, is_active, designation, department_id, _status, created_at, updated_at)
      VALUES ($1, 'Dr.', 'dr-azaz-ayubi', true, 'Consultant General Surgeon', 8, 'published', NOW(), NOW())
    `, [newId]);

    await query(`
      INSERT INTO doctors_locales (id, _locale, _parent_id, name, appointment_note)
      VALUES (
        (SELECT COALESCE(MAX(id), 0) + 1 FROM doctors_locales),
        'en',
        $1,
        'Dr Azaz Ayubi',
        'R-6'
      )
    `, [newId]);

    const schedId = 'sched_' + Date.now().toString(36);
    await query(`
      INSERT INTO doctors_opd_schedule (_order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified)
      VALUES (1, $1, $2, '08:00 AM', '02:00 PM', 'ot_day', true)
    `, [newId, schedId]);

    for (let i = 0; i < 3; i++) {
      const day = ['mon', 'tue', 'wed'][i];
      await query(`
        INSERT INTO doctors_opd_schedule_days (parent_id, value, "order", id)
        VALUES ($1, $2, $3, (SELECT COALESCE(MAX(id), 0) + 1 FROM doctors_opd_schedule_days))
      `, [schedId, day, i + 1]);
    }

    console.log('Successfully inserted Dr Azaz Ayubi into Postgres!');
  } catch(err) {
    console.error('Error inserting Azaz:', err);
  }
  process.exit(0);
}

insertAzaz();
