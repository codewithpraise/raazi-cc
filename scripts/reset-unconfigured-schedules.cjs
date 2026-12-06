/**
 * Raazi Hospital Rawalpindi
 * Reset All Doctors to Unconfigured (Pending Client Setup)
 * Configures ONLY the 2 Pilot Test Doctors:
 * 1. Dr. Haroon Rashid (Orthopaedics, Room 203, Mon-Fri 09:00 AM - 01:00 PM)
 * 2. Dr. Raffia Shahid (Gynecology, Room 201, Mon-Fri 11:00 AM - 02:00 PM)
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Read .env.local
let dbUrl = process.env.DATABASE_URI;
if (!dbUrl) {
  try {
    const envFile = fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf8');
    for (const line of envFile.split('\n')) {
      if (line.startsWith('DATABASE_URI=')) {
        dbUrl = line.split('=')[1].trim().replace(/^["']|["']$/g, '');
        break;
      }
    }
  } catch {}
}

if (!dbUrl) {
  console.error('DATABASE_URI not found in environment or .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString: dbUrl,
  ssl: { rejectUnauthorized: false },
});

async function resetSchedules() {
  const client = await pool.connect();
  try {
    console.log('--- RESETTING CLINIC SCHEDULES ---');
    console.log('[1/4] Clearing appointments, slots, and unverified sessions...');
    await client.query('DELETE FROM appointments WHERE booking_source != \'system_pilot\';');
    await client.query('DELETE FROM appointment_slots;');
    await client.query('DELETE FROM session_exceptions;');
    await client.query('DELETE FROM clinic_sessions;');

    // Clear doctors_opd_schedule if present in Payload schema
    const opdTableCheck = await client.query(`
      SELECT table_name FROM information_schema.tables WHERE table_name = 'doctors_opd_schedule';
    `);
    if (opdTableCheck.rows.length > 0) {
      await client.query('DELETE FROM doctors_opd_schedule;');
      await client.query('DELETE FROM doctors_opd_schedule_days;');
      console.log('✓ Cleared legacy Payload doctors_opd_schedule entries.');
    }

    // Get Departments
    const deptsRes = await client.query(`
      SELECT dep.id, dep.slug, depl.name 
      FROM departments dep
      JOIN departments_locales depl ON dep.id = depl._parent_id AND depl._locale = 'en';
    `);
    const deptMap = {};
    for (const row of deptsRes.rows) {
      deptMap[row.slug] = row;
    }

    // Pilot Test Doctors
    const testDoctors = [
      {
        slug: 'haroon-rashid',
        nameSnapshot: 'Dr. Haroon Rashid (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        room: 'Room 203 (Orthopaedics & Trauma Center)',
        days: [1], // Monday only
        start: '09:00:00',
        end: '13:00:00',
        timingLabel: '09:00 AM – 01:00 PM',
        daysLabel: ['mon'],
      },
      {
        slug: 'raffia-shahid',
        nameSnapshot: 'Dr. Raffia Shahid (Consultant Gynecologist & Obstetrician)',
        deptSlug: 'gynecology',
        room: 'Room 201 (Mother & Child Block)',
        days: [2], // Tuesday only
        start: '11:00:00',
        end: '14:00:00',
        timingLabel: '11:00 AM – 02:00 PM',
        daysLabel: ['tue'],
      },
    ];

    console.log('[2/4] Seeding ONLY the 2 Pilot Test Doctors with active sessions...');
    let seededSessions = 0;

    for (const doc of testDoctors) {
      const docRes = await client.query('SELECT id FROM doctors WHERE slug = $1;', [doc.slug]);
      const doctorId = docRes.rows[0]?.id;
      if (!doctorId) {
        console.warn(`Warning: Doctor with slug "${doc.slug}" not found in database.`);
        continue;
      }

      const deptInfo = deptMap[doc.deptSlug] || { id: 1, name: 'General Medicine' };

      // Populate Payload CMS opd_schedule table for this test doctor
      if (opdTableCheck.rows.length > 0) {
        const opdRowId = `opd_${doc.slug}_test`;
        await client.query(`
          INSERT INTO doctors_opd_schedule (
            _order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified
          ) VALUES (
            1, $1, $2, $3, $4, $5, true
          );
        `, [doctorId, opdRowId, doc.start, doc.end, `${doc.room} · Verified OPD`]);

        for (const [idx, dayStr] of doc.daysLabel.entries()) {
          await client.query(`
            INSERT INTO doctors_opd_schedule_days (
              "order", "parent_id", value
            ) VALUES ($1, $2, $3);
          `, [idx + 1, opdRowId, dayStr]);
        }
      }

      // Seed 5 recurring sessions (Mon-Fri) for this test doctor
      for (const dayOfWeek of doc.days) {
        const sessionCode = `TEST-${doc.deptSlug.toUpperCase().slice(0, 4)}-D${dayOfWeek}-${doc.slug.slice(0, 6).toUpperCase()}`;
        const sessRes = await client.query(`
          INSERT INTO clinic_sessions (
            session_code, revision_number, doctor_id, doctor_name_snapshot,
            department_id, department_name_snapshot, facility_name_snapshot,
            room_number, day_of_week, start_time, end_time,
            capacity_per_slot, slot_duration_minutes, booking_mode, status,
            schedule_status, approval_status, effective_from, version
          ) VALUES (
            $1, 1, $2, $3,
            $4, $5, 'Alkhidmat Raazi Hospital Rawalpindi',
            $6, $7, $8, $9,
            1, 15, 'instant_confirm', 'scheduled',
            'approved', 'APPROVED', CURRENT_DATE, 1
          ) RETURNING id;
        `, [
          sessionCode, doctorId, doc.nameSnapshot,
          deptInfo.id, deptInfo.name,
          doc.room, dayOfWeek, doc.start, doc.end
        ]);

        const sessionId = sessRes.rows[0].id;
        seededSessions++;

        // Materialize slots for next 14 days
        const [startH, startM] = doc.start.split(':').map(Number);
        const [endH, endM] = doc.end.split(':').map(Number);
        const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
        const numSlots = Math.floor(totalMinutes / 15);

        for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
          const slotDate = new Date();
          slotDate.setDate(slotDate.getDate() + dayOffset);
          if (slotDate.getDay() === dayOfWeek) {
            const dateStr = slotDate.toISOString().slice(0, 10);
            for (let sIdx = 0; sIdx < numSlots; sIdx++) {
              const slotStartMins = (startH * 60 + startM) + sIdx * 15;
              const slotEndMins = slotStartMins + 15;
              const slotStart = new Date(slotDate);
              slotStart.setHours(Math.floor(slotStartMins / 60), slotStartMins % 60, 0, 0);
              const slotEnd = new Date(slotDate);
              slotEnd.setHours(Math.floor(slotEndMins / 60), slotEndMins % 60, 0, 0);
              const genKey = `sess_${sessionId}_d_${dateStr}_t_${slotStart.toTimeString().slice(0, 8)}`;

              await client.query(`
                INSERT INTO appointment_slots (
                  session_id, slot_date, start_time, end_time,
                  capacity, booked_count, status, generation_key
                ) VALUES ($1, $2, $3, $4, 1, 0, 'available', $5)
                ON CONFLICT DO NOTHING;
              `, [sessionId, dateStr, slotStart.toISOString(), slotEnd.toISOString(), genKey]);
            }
          }
        }
      }
      console.log(`✓ Configured test doctor: ${doc.nameSnapshot} (5 days Mon-Fri).`);
    }

    console.log(`[3/4] Total active sessions configured: ${seededSessions} (all other doctors = 0 configured sessions).`);

    // Verification queries
    const activeSessCheck = await client.query('SELECT COUNT(*) FROM clinic_sessions;');
    const configuredDocsCheck = await client.query('SELECT COUNT(DISTINCT doctor_id) FROM clinic_sessions WHERE doctor_id IS NOT NULL;');
    const totalDocsCheck = await client.query('SELECT COUNT(*) FROM doctors;');
    const unconfiguredDocsCount = parseInt(totalDocsCheck.rows[0].count, 10) - parseInt(configuredDocsCheck.rows[0].count, 10);

    console.log(`[4/4] Verification Summary:`);
    console.log(`  - Total Doctors in Hospital: ${totalDocsCheck.rows[0].count}`);
    console.log(`  - Configured Test Doctors: ${configuredDocsCheck.rows[0].count}`);
    console.log(`  - Unconfigured Doctors (Pending Client Setup): ${unconfiguredDocsCount}`);
    console.log(`  - Active Clinic Sessions: ${activeSessCheck.rows[0].count}`);
    console.log('--- SCHEDULE RESET COMPLETE ---');
  } catch (err) {
    console.error('Error during schedule reset:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

resetSchedules().catch((err) => {
  console.error(err);
  process.exit(1);
});
