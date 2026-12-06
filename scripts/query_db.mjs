import { query } from '../src/lib/appointments/db.js';

async function main() {
  try {
    const res = await query(`
      SELECT d.id, d.name, COUNT(s.id) as shift_count
      FROM doctors d
      LEFT JOIN doctors_opd_schedule s ON s._parent_id = d.id
      GROUP BY d.id, d.name
      HAVING COUNT(s.id) > 2
      ORDER BY shift_count DESC
      LIMIT 20;
    `);
    console.log("Doctors with more than 2 shifts:", res.rows);

    if (res.rows.length > 0) {
      const topId = res.rows[0].id;
      const shiftsRes = await query(`
        SELECT s.id, s.start_time, s.end_time, s.schedule_note, array_agg(days.value) as days
        FROM doctors_opd_schedule s
        LEFT JOIN doctors_opd_schedule_days days ON days.parent_id = s.id
        WHERE s._parent_id = $1
        GROUP BY s.id, s.start_time, s.end_time, s.schedule_note;
      `, [topId]);
      console.log(`Shifts for doctor ${res.rows[0].name}:`, shiftsRes.rows);
    }
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

main();
