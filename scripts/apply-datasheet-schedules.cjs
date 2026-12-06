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

async function applySchedules() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Doctors to update or insert:
    const updates = [
      {
        docId: 3,
        slug: 'riaz-anwar-bashir',
        name: 'Dr Brig Riaz Anwar Bashir',
        specialty: 'General Surgery',
        shifts: [
          {
            days: ['sat'],
            startTime: '11:00 AM',
            endTime: '01:00 PM',
            note: 'Data Sheet 1.1 Verified (Only Sat 11am to 1pm)',
            room: 'Al-Khidmat Raazi Hospital Surgical Block'
          }
        ]
      },
      {
        docId: 1,
        slug: 'haroon-rashid',
        name: 'Dr Haroon Rashid',
        specialty: 'Pediatrics',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri'],
            startTime: '09:00 AM',
            endTime: '01:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Fri 9am to 1pm)',
            room: 'Room 101'
          }
        ]
      },
      {
        docId: 74,
        slug: 'abdul-manan-medicine',
        name: 'Dr Abdul Manan',
        specialty: 'Medicine',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '05:00 PM',
            endTime: '08:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Sat 5pm to 8pm)',
            room: 'Consultation Room'
          }
        ]
      },
      {
        docId: 141,
        slug: 'qurat-ul-ain',
        name: 'Dr Qurat Ul Ain',
        specialty: 'Gynecology',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '01:30 PM',
            endTime: '04:30 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Sat 1:30pm to 4:30pm)',
            room: 'Alkhidmat Raazi Gyne Block'
          }
        ]
      },
      {
        docId: 13,
        slug: 'saima-naqib',
        name: 'Dr Saima Naqib',
        specialty: 'Gynecology',
        shifts: [
          {
            days: ['mon', 'tue', 'fri'],
            startTime: '07:00 AM',
            endTime: '07:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon, Tue & Fri 7am to 7pm)',
            room: 'Consultation Room'
          }
        ]
      },
      {
        docId: 59,
        slug: 'zohra-jabeen-akram',
        name: 'Dr Zohra Jabeen Akram',
        specialty: 'Gynecology',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '09:00 AM',
            endTime: '02:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Sat 9am to 2pm)',
            room: 'Consultation Room'
          }
        ]
      },
      {
        docId: 115,
        slug: 'madeeha-saleem',
        name: 'Dr Madeeha Saleem',
        specialty: 'Dermatology',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '09:30 AM',
            endTime: '01:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Sat 9:30am to 1pm)',
            room: 'Consultation Room'
          }
        ]
      },
      {
        docId: 148,
        slug: 'monib-ahmed',
        name: 'Dr Monib Ahmed',
        specialty: 'Ophthalmology',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: '03:00 PM',
            endTime: '06:00 PM',
            note: 'Data Sheet 1.1 Verified (Mon to Sat 3pm to 6pm)',
            room: 'Consultation Room'
          }
        ]
      },
      {
        docId: 159,
        slug: 'abdul-rehman-pt',
        name: 'Dr Abdul Rehman PT',
        specialty: 'Physiotherapy',
        shifts: [
          {
            days: ['sun'],
            startTime: '03:00 PM',
            endTime: '08:00 PM',
            note: 'Data Sheet 1.1 Verified (Only Sunday 3pm to 8pm)',
            room: 'Physiotherapy Center'
          }
        ]
      },
      {
        docId: 132,
        slug: 'nazish-shabbir',
        name: 'Dr Nazish Shabbir',
        specialty: 'Gynecology',
        shifts: [
          {
            days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
            startTime: 'Call Before Visit',
            endTime: 'Call Before Visit',
            note: 'call_before_visit',
            room: 'Consultation Room'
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
      // Delete existing shifts in doctors_opd_schedule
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

      // 3. Synchronize clinic_sessions for this doctor
      // Mark old sessions as cancelled
      await client.query(
        `UPDATE clinic_sessions SET status = 'cancelled' WHERE doctor_id = $1`,
        [item.docId]
      );

      // Insert active approved clinic sessions for valid regular shifts
      for (const shift of item.shifts) {
        if (shift.startTime === 'Call Before Visit' || shift.note === 'call_before_visit' || shift.startTime === 'OT Day') {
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
              item.specialty,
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
    console.log('\nAll schedule updates committed successfully to PostgreSQL!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Transaction rolled back due to error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

applySchedules();
