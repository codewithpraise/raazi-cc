const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const DAY_CODE_TO_INT = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
};

function timeTo24h(timeStr) {
  if (!timeStr) return null;
  const clean = timeStr.trim().toLowerCase();
  if (!clean) return null;

  const m24 = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m24) {
    const h = parseInt(m24[1], 10);
    const m = m24[2];
    const s = m24[3] || '00';
    return `${String(h).padStart(2, '0')}:${m}:${s}`;
  }

  const m12 = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const m = m12[2] || '00';
    const isPm = m12[3] === 'pm';
    if (isPm && h < 12) h += 12;
    if (!isPm && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}:00`;
  }

  return null;
}

async function run() {
  console.log('--- Starting CMS -> clinic_sessions Full Synchronization ---');

  const doctorsRes = await pool.query(`
    SELECT DISTINCT d.id, d.title, d.slug, d.clinic_location_location_note, d.department_id,
           COALESCE(dl.name, dep.slug, 'Consultant OPD') as department_name
    FROM doctors d
    JOIN doctors_opd_schedule s ON s._parent_id = d.id
    LEFT JOIN departments dep ON dep.id = d.department_id
    LEFT JOIN departments_locales dl ON dl._parent_id = dep.id AND dl._locale = 'en'
    WHERE d.is_active = true
    ORDER BY d.id ASC
  `);

  console.log(`Found ${doctorsRes.rows.length} active doctors with schedules in CMS.`);

  let totalSessionsCreated = 0;
  let totalSessionsUpdated = 0;

  for (const doc of doctorsRes.rows) {
    const doctorId = doc.id;
    const doctorNameSnapshot = doc.title || doc.slug || `Doctor #${doc.id}`;
    const departmentId = doc.department_id || null;
    const departmentNameSnapshot = doc.department_name || 'Consultant OPD';
    const roomNumber = doc.clinic_location_location_note || 'Consultation Room';

    const shiftsRes = await pool.query(`
      SELECT s.id as shift_id, s.start_time, s.end_time, s.schedule_note,
             array_agg(sd.value ORDER BY sd.id) as days
      FROM doctors_opd_schedule s
      LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
      WHERE s._parent_id = $1
      GROUP BY s.id, s.start_time, s.end_time, s.schedule_note
    `, [doctorId]);

    for (const shift of shiftsRes.rows) {
      const note = (shift.schedule_note || '').toLowerCase();
      const startRaw = (shift.start_time || '').toLowerCase();

      // Skip non-clinic statuses from generating booking sessions
      if (
        note === 'ot_day' ||
        startRaw === 'ot day' ||
        note.includes('ot day') ||
        note.includes('operation theater') ||
        note === 'on_leave' ||
        startRaw === 'on leave' ||
        note.includes('on leave')
      ) {
        continue;
      }

      const start24 = timeTo24h(shift.start_time);
      const end24 = timeTo24h(shift.end_time);
      if (!start24 || !end24) continue;

      let dayCodes = [];
      if (Array.isArray(shift.days)) {
        dayCodes = shift.days;
      } else if (typeof shift.days === 'string') {
        dayCodes = shift.days.replace(/[{}"'[\]]/g, '').split(',').map(s => s.trim().toLowerCase());
      }

      for (const dCode of dayCodes) {
        const dayOfWeek = DAY_CODE_TO_INT[dCode];
        if (dayOfWeek === undefined) continue;

        const cleanStart = start24.slice(0, 5).replace(':', '');
        const sessionCode = `SESS-D${doctorId}-W${dayOfWeek}-${cleanStart}`;

        const upsertRes = await pool.query(`
          INSERT INTO clinic_sessions (
            session_code,
            doctor_id,
            doctor_name_snapshot,
            department_id,
            department_name_snapshot,
            facility_id,
            facility_name_snapshot,
            day_of_week,
            start_time,
            end_time,
            slot_duration_minutes,
            capacity_per_slot,
            booking_mode,
            status,
            is_active,
            approval_status,
            schedule_status,
            room_number,
            effective_from,
            iana_timezone,
            buffer_minutes,
            booking_lead_time_hours,
            booking_horizon_days,
            revision_number,
            version,
            updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, 1, 'Alkhidmat Raazi Hospital Rawalpindi',
            $6, $7, $8, 15, 1, 'request_to_confirm', 'scheduled',
            true, 'APPROVED', 'approved', $9, CURRENT_DATE,
            'Asia/Karachi', 0, 2, 14, 1, 1, NOW()
          )
          ON CONFLICT (session_code) DO UPDATE SET
            doctor_id = EXCLUDED.doctor_id,
            doctor_name_snapshot = EXCLUDED.doctor_name_snapshot,
            department_id = EXCLUDED.department_id,
            department_name_snapshot = EXCLUDED.department_name_snapshot,
            day_of_week = EXCLUDED.day_of_week,
            start_time = EXCLUDED.start_time,
            end_time = EXCLUDED.end_time,
            room_number = EXCLUDED.room_number,
            is_active = true,
            approval_status = 'APPROVED',
            schedule_status = 'approved',
            status = 'scheduled',
            updated_at = NOW()
          RETURNING (xmax = 0) AS is_inserted
        `, [
          sessionCode,
          doctorId,
          doctorNameSnapshot,
          departmentId,
          departmentNameSnapshot,
          dayOfWeek,
          start24,
          end24,
          roomNumber,
        ]);

        if (upsertRes.rows[0]?.is_inserted) totalSessionsCreated++;
        else totalSessionsUpdated++;
      }
    }
  }

  const finalCount = await pool.query("SELECT COUNT(*) FROM clinic_sessions WHERE is_active = true");
  console.log(`--- Sync Completed ---`);
  console.log(`Created: ${totalSessionsCreated}, Updated: ${totalSessionsUpdated}`);
  console.log(`Total active clinic_sessions: ${finalCount.rows[0].count}`);

  await pool.end();
}

run().catch(console.error);
