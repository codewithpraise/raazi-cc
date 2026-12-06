const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

// Day abbreviations to integer for clinic_sessions (0 = Sun, 1 = Mon, ..., 6 = Sat)
const DAY_TO_INT = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6
};

// 12-hour format string (e.g. '09:00 AM') to 24-hour SQL time string (e.g. '09:00:00')
function to24h(time12) {
  if (!time12) return '09:00:00';
  const m = time12.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return '09:00:00';
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ampm = m[3].toUpperCase();
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}:00`;
}

async function applyRemainingSchedules() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const updates = [
      {
        docId: 155,
        slug: 'dr-zarqa-riaz',
        name: 'Dr Zarqa Riaz',
        department: 'Obstetrics & Gynaecology (Maternity Complex)',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri'],
            startTime: '08:00 AM',
            endTime: '02:00 PM',
            note: 'Consultant Sheet Verified (Mon to Fri 8am to 2pm)',
            room: 'Alkhidmat Raazi Gyne Block (R-5)'
          }
        ]
      },
      {
        docId: 90,
        slug: 'bushra-tariq-ali',
        name: 'Dr Bushra Tariq Ali',
        department: 'Neurosurgery & Spine Center',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '06:00 PM',
            endTime: '08:00 PM',
            note: 'Consultant Sheet Verified (Daily 6pm to 8pm)',
            room: 'R-9'
          }
        ]
      },
      {
        docId: 154,
        slug: 'dr-rehan-ullah',
        name: 'Dr Rehan Ullah',
        department: 'Nephrology & Dialysis Unit',
        shifts: [
          {
            days: ['mon', 'tue', 'fri', 'sat'],
            startTime: '09:00 AM',
            endTime: '12:00 PM',
            note: 'Consultant Sheet Verified (Mon, Tue, Fri, Sat 9am to 12pm)',
            room: 'R-9'
          }
        ]
      },
      {
        docId: 156,
        slug: 'ms-ruwaida-noor',
        name: 'Ms Ruwaida Noor',
        department: 'Psychiatry & Behavioural Sciences',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri'],
            startTime: '08:00 AM',
            endTime: '02:00 PM',
            note: 'Consultant Sheet Verified (Mon to Fri 8am to 2pm)',
            room: 'Alkhidmat Raazi Gyne Block (R-5)'
          }
        ]
      },
      {
        docId: 157,
        slug: 'ms-amna-naeem',
        name: 'Ms Amna Naeem',
        department: 'Psychiatry & Behavioural Sciences',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '08:00 AM',
            endTime: '02:00 PM',
            note: 'Consultant Sheet Verified (Mon to Sat 8am to 2pm)',
            room: 'Alkhidmat Raazi Gyne Block (R-5)'
          }
        ]
      },
      {
        docId: 158,
        slug: 'abdul-mateen-pt',
        name: 'Dr Abdul Mateen PT',
        department: 'Physiotherapy & Rehabilitation',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '04:00 PM',
            endTime: '06:00 PM',
            note: 'Consultant Sheet Verified (Mon to Sat 4pm to 6pm)',
            room: 'Physiotherapy Center (R-10)'
          }
        ]
      },
      {
        docId: 87,
        slug: 'naveed-sarwar',
        name: 'Dr Naveed Sarwar',
        department: 'Nephrology & Dialysis Unit',
        shifts: [
          {
            days: ['wed', 'fri'],
            startTime: 'Call Before Visit',
            endTime: 'Call Before Visit',
            note: 'call_before_visit',
            room: 'R-11'
          }
        ]
      },
      {
        docId: 103,
        slug: 'waqar-ahmad',
        name: 'Dr Waqar Ahmad',
        department: 'Ophthalmology (Eye Care)',
        shifts: [
          {
            days: ['tue', 'thu', 'sat'],
            startTime: 'OT Day',
            endTime: 'OT Day',
            note: 'ot_day',
            room: 'R-3'
          }
        ]
      }
    ];

    for (const item of updates) {
      console.log(`Processing [ID ${item.docId}] ${item.name} (${item.slug})...`);

      // 1. Fetch existing shift IDs for this doctor to delete from doctors_opd_schedule_days
      const existingShifts = await client.query(
        'SELECT id FROM doctors_opd_schedule WHERE _parent_id = $1',
        [item.docId]
      );
      for (const s of existingShifts.rows) {
        await client.query('DELETE FROM doctors_opd_schedule_days WHERE parent_id = $1', [s.id]);
      }
      await client.query('DELETE FROM doctors_opd_schedule WHERE _parent_id = $1', [item.docId]);

      // 2. Insert new shifts
      let order = 1;
      for (const shift of item.shifts) {
        const shiftId = `opd_${item.slug}_shift_${order}_${Date.now()}`;
        await client.query(
          `INSERT INTO doctors_opd_schedule (_order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified)
           VALUES ($1, $2, $3, $4, $5, $6, true)`,
          [order, item.docId, shiftId, shift.startTime, shift.endTime, shift.note]
        );

        let dayOrder = 1;
        for (const day of shift.days) {
          await client.query(
            `INSERT INTO doctors_opd_schedule_days ("order", parent_id, value)
             VALUES ($1, $2, $3::enum_doctors_opd_schedule_days)`,
            [dayOrder, shiftId, day]
          );
          dayOrder++;
        }
        order++;
      }

      // 3. Synchronize clinic_sessions
      await client.query(
        `UPDATE clinic_sessions SET status = 'cancelled' WHERE doctor_id = $1`,
        [item.docId]
      );

      for (const shift of item.shifts) {
        if (shift.startTime === 'Call Before Visit' || shift.note === 'call_before_visit' || shift.startTime === 'OT Day' || shift.note === 'ot_day') {
          continue;
        }
        const sTime24 = to24h(shift.startTime);
        const eTime24 = to24h(shift.endTime);

        for (const day of shift.days) {
          const dayInt = DAY_TO_INT[day];
          if (dayInt === undefined) continue;
          const sessionCode = `SCHED-DOC-${item.docId}-D${dayInt}-${Date.now().toString(36).slice(-4)}`;

          await client.query(
            `INSERT INTO clinic_sessions (
               session_code, doctor_id, doctor_name_snapshot, department_name_snapshot, facility_name_snapshot,
               day_of_week, start_time, end_time, slot_duration_minutes, capacity_per_slot,
               booking_mode, room_number, effective_from, status, approval_status, created_at, updated_at
             ) VALUES (
               $1, $2, $3, $4, 'Alkhidmat Raazi Hospital Rawalpindi',
               $5, $6, $7, 15, 1,
               'instant_confirm', $8, CURRENT_DATE, 'scheduled', 'APPROVED', NOW(), NOW()
             )`,
            [
              sessionCode,
              item.docId,
              item.name,
              item.department,
              dayInt,
              sTime24,
              eTime24,
              shift.room || 'Consultation Room'
            ]
          );
        }
      }
      console.log(`  ✓ Successfully updated [ID ${item.docId}] ${item.name}`);
    }

    await client.query('COMMIT');
    console.log('\nAll 8 doctors committed successfully to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Transaction rolled back due to error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applyRemainingSchedules();

