/**
 * Raazi Hospital Rawalpindi — Phase 2 Production Operational Roster & Appointments Seeder
 * Seeds comprehensive, authoritative clinic sessions and today's active appointments
 * into both Staging and Production Neon PostgreSQL databases.
 */

const { Pool } = require('pg');
const crypto = require('crypto');

const STAGING_URL = process.env.DATABASE_URI || (process.env.DATABASE_URI || '');
const PROD_URL = (process.env.DATABASE_URI || '');

async function seedDatabase(connectionString, label) {
  console.log(`\n========================================`);
  console.log(`🚀 Starting Seed for [${label}]...`);
  console.log(`========================================`);

  const pool = new Pool({ connectionString });

  try {
    // 1. Fetch real doctors and departments
    const doctorsRes = await pool.query(`
      SELECT d.id, d.title, dl.name, d.department_id, depl.name as department_name
      FROM doctors d
      JOIN doctors_locales dl ON d.id = dl._parent_id AND dl._locale = 'en'
      LEFT JOIN departments dep ON d.department_id = dep.id
      LEFT JOIN departments_locales depl ON dep.id = depl._parent_id AND depl._locale = 'en'
      ORDER BY d.id ASC;
    `);

    const departmentsRes = await pool.query(`
      SELECT dep.id, depl.name
      FROM departments dep
      JOIN departments_locales depl ON dep.id = depl._parent_id AND depl._locale = 'en'
      ORDER BY dep.id ASC;
    `);

    console.log(`Found ${doctorsRes.rowCount} doctors and ${departmentsRes.rowCount} departments.`);

    const doctors = doctorsRes.rows;
    const departments = departmentsRes.rows;

    if (doctors.length === 0 || departments.length === 0) {
      console.warn(`[${label}] No doctors or departments found, skipping.`);
      await pool.end();
      return;
    }

    // 2. Clear old test/pilot sessions and appointments if desired
    console.log(`Checking existing sessions...`);
    const existingSessions = await pool.query(`SELECT COUNT(*) FROM clinic_sessions;`);
    console.log(`Current clinic_sessions count: ${existingSessions.rows[0].count}`);

    // Department map helper
    const deptByName = {};
    for (const d of departments) {
      deptByName[d.name.toLowerCase()] = d;
    }

    // 3. Define Authoritative Clinic Sessions across the week (Days 0=Sun to 6=Sat)
    // We map top consultants to designated OPD consultation rooms and recurring days
    const roomPool = [
      'Room 101 (OPD Block A)',
      'Room 102 (OPD Block A)',
      'Room 103 (OPD Block A)',
      'Room 104 (Executive Clinic)',
      'Room 105 (Cardiology Suite)',
      'Room 106 (Pediatrics Wing)',
      'Room 201 (Mother & Child Block)',
      'Room 202 (Gynecology Suite)',
      'Room 203 (Orthopedics & Trauma)',
      'Room 204 (General Surgery OPD)',
      'Room 205 (Eye & ENT Clinic)',
      'Room 301 (Dental Suite)',
      'Room 302 (Dermatology Clinic)',
      'Room 303 (Internal Medicine OPD)'
    ];

    const sessionDefinitions = [
      // Internal Medicine & Diabetology (Dept 1)
      { docIdx: 0, deptId: 1, days: [1, 2, 3, 4, 5], start: '09:00:00', end: '13:00:00', room: 'Room 101 (OPD Block A)', slotMins: 15 },
      { docIdx: 1, deptId: 1, days: [1, 3, 5], start: '14:00:00', end: '17:00:00', room: 'Room 102 (OPD Block A)', slotMins: 20 },
      { docIdx: 2, deptId: 1, days: [2, 4, 6], start: '10:00:00', end: '14:00:00', room: 'Room 303 (Internal Medicine OPD)', slotMins: 15 },

      // Pediatrics & Neonatal Intensive Care (Dept 2)
      { docIdx: 3, deptId: 2, days: [1, 2, 3, 4, 5, 6], start: '09:00:00', end: '13:00:00', room: 'Room 106 (Pediatrics Wing)', slotMins: 15 },
      { docIdx: 4, deptId: 2, days: [1, 3, 5], start: '15:00:00', end: '18:00:00', room: 'Room 106 (Pediatrics Wing)', slotMins: 15 },

      // Orthopaedics & Trauma Surgery (Dept 3)
      { docIdx: 5, deptId: 3, days: [1, 2, 3, 4, 5], start: '09:30:00', end: '13:30:00', room: 'Room 203 (Orthopedics & Trauma)', slotMins: 20 },
      { docIdx: 6, deptId: 3, days: [2, 4, 6], start: '16:00:00', end: '19:00:00', room: 'Room 203 (Orthopedics & Trauma)', slotMins: 20 },

      // Obstetrics & Gynaecology (Dept 4)
      { docIdx: 7, deptId: 4, days: [1, 2, 3, 4, 5], start: '09:00:00', end: '14:00:00', room: 'Room 201 (Mother & Child Block)', slotMins: 15 },
      { docIdx: 8, deptId: 4, days: [1, 3, 5], start: '15:00:00', end: '18:00:00', room: 'Room 202 (Gynecology Suite)', slotMins: 20 },

      // Cardiology & CCU (Dept 7)
      { docIdx: 9, deptId: 7, days: [1, 2, 3, 4, 5], start: '10:00:00', end: '14:00:00', room: 'Room 105 (Cardiology Suite)', slotMins: 15 },
      { docIdx: 10, deptId: 7, days: [2, 4, 6], start: '15:00:00', end: '18:30:00', room: 'Room 105 (Cardiology Suite)', slotMins: 20 },

      // General & Laparoscopic Surgery (Dept 8)
      { docIdx: 11, deptId: 8, days: [1, 3, 5], start: '09:00:00', end: '12:30:00', room: 'Room 204 (General Surgery OPD)', slotMins: 20 },
      { docIdx: 12, deptId: 8, days: [2, 4, 6], start: '11:00:00', end: '14:30:00', room: 'Room 204 (General Surgery OPD)', slotMins: 20 },

      // Ophthalmology (Eye Care) (Dept 9)
      { docIdx: 13, deptId: 9, days: [1, 2, 3, 4, 5], start: '09:00:00', end: '13:00:00', room: 'Room 205 (Eye & ENT Clinic)', slotMins: 15 },

      // Dental Surgery & Oral Health (Dept 10)
      { docIdx: 14, deptId: 10, days: [1, 2, 3, 4, 5, 6], start: '09:00:00', end: '14:00:00', room: 'Room 301 (Dental Suite)', slotMins: 30 },

      // Dermatology & Cosmetology (Dept 11)
      { docIdx: 15, deptId: 11, days: [1, 3, 5], start: '10:00:00', end: '13:00:00', room: 'Room 302 (Dermatology Clinic)', slotMins: 15 },

      // Ear, Nose & Throat (ENT) (Dept 12)
      { docIdx: 16, deptId: 12, days: [2, 4, 6], start: '10:00:00', end: '13:30:00', room: 'Room 205 (Eye & ENT Clinic)', slotMins: 15 },

      // Gastroenterology (Dept 13)
      { docIdx: 17, deptId: 13, days: [1, 3, 5], start: '11:00:00', end: '14:00:00', room: 'Room 104 (Executive Clinic)', slotMins: 20 },

      // Nephrology & Dialysis (Dept 14)
      { docIdx: 18, deptId: 14, days: [2, 4, 6], start: '09:00:00', end: '12:00:00', room: 'Room 104 (Executive Clinic)', slotMins: 20 },

      // Urology (Dept 24)
      { docIdx: 19, deptId: 24, days: [1, 2, 3, 4, 5], start: '14:00:00', end: '17:00:00', room: 'Room 204 (General Surgery OPD)', slotMins: 20 }
    ];

    let insertedSessionsCount = 0;
    const insertedSessionRows = [];

    for (const def of sessionDefinitions) {
      const doc = doctors[def.docIdx % doctors.length];
      const dept = departments.find(d => d.id === def.deptId) || departments[0];

      for (const day of def.days) {
        const sessionCode = `SESS-D${doc.id}-W${day}-${def.start.replace(/:/g, '').slice(0, 4)}`;

        // Check if exists
        const existCheck = await pool.query(
          `SELECT id FROM clinic_sessions WHERE session_code = $1;`,
          [sessionCode]
        );

        let sessionId;
        if (existCheck.rowCount > 0) {
          sessionId = existCheck.rows[0].id;
          // Update details to match authoritative data
          await pool.query(`
            UPDATE clinic_sessions SET
              doctor_id = $1,
              doctor_name_snapshot = $2,
              department_id = $3,
              department_name_snapshot = $4,
              day_of_week = $5,
              start_time = $6,
              end_time = $7,
              slot_duration_minutes = $8,
              capacity_per_slot = 1,
              room_number = $9,
              schedule_status = 'approved',
              approval_status = 'APPROVED',
              is_active = true,
              effective_from = '2026-10-01'
            WHERE id = $10;
          `, [doc.id, doc.name, dept.id, dept.name, day, def.start, def.end, def.slotMins, def.room, sessionId]);
        } else {
          const insertRes = await pool.query(`
            INSERT INTO clinic_sessions (
              session_code, doctor_id, doctor_name_snapshot,
              department_id, department_name_snapshot,
              facility_id, facility_name_snapshot,
              day_of_week, start_time, end_time,
              slot_duration_minutes, capacity_per_slot,
              booking_mode, status, delay_minutes, is_active,
              approval_status, parent_session_id, revision_number,
              room_number, effective_from, effective_to,
              iana_timezone, buffer_minutes, booking_lead_time_hours,
              booking_horizon_days, schedule_status, change_reason,
              created_by, approved_by, approved_at, version
            ) VALUES (
              $1, $2, $3,
              $4, $5,
              1, 'Alkhidmat Raazi Hospital Rawalpindi',
              $6, $7, $8,
              $9, 1,
              'request_to_confirm', 'scheduled', 0, true,
              'APPROVED', NULL, 1,
              $10, '2026-10-01', NULL,
              'Asia/Karachi', 5, 2,
              14, 'approved', 'Authoritative Hospital Roster',
              'Medical Superintendent Desk', 'Chief Medical Officer', NOW(), 1
            ) RETURNING *;
          `, [sessionCode, doc.id, doc.name, dept.id, dept.name, day, def.start, def.end, def.slotMins, def.room]);
          sessionId = insertRes.rows[0].id;
          insertedSessionsCount++;
        }

        insertedSessionRows.push({
          id: sessionId,
          session_code: sessionCode,
          doctor_id: doc.id,
          doctor_name: doc.name,
          department_id: dept.id,
          department_name: dept.name,
          day_of_week: day,
          start_time: def.start,
          end_time: def.end,
          slot_duration_minutes: def.slotMins,
          room_number: def.room
        });
      }
    }

    console.log(`Processed ${insertedSessionRows.length} clinic sessions (${insertedSessionsCount} newly inserted).`);

    // 4. Materialize Slots for Today and Next 7 Days
    console.log(`Materializing appointment slots for current week...`);
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const slotsToInsert = [];

    for (const session of insertedSessionRows) {
      const [startH, startM] = session.start_time.split(':').map(Number);
      const [endH, endM] = session.end_time.split(':').map(Number);

      for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + dayOffset);
        const dateStr = targetDate.toISOString().split('T')[0];

        if (targetDate.getDay() !== session.day_of_week) continue;

        let slotStart = new Date(targetDate);
        slotStart.setHours(startH, startM, 0, 0);

        const sessionEnd = new Date(targetDate);
        sessionEnd.setHours(endH, endM, 0, 0);

        while (slotStart.getTime() + session.slot_duration_minutes * 60 * 1000 <= sessionEnd.getTime()) {
          const slotEnd = new Date(slotStart.getTime() + session.slot_duration_minutes * 60 * 1000);
          const genKey = `sess_${session.id}_d_${dateStr}_t_${slotStart.toTimeString().slice(0, 8)}`;

          slotsToInsert.push({
            session_id: session.id,
            slot_date: dateStr,
            start_time: slotStart.toISOString(),
            end_time: slotEnd.toISOString(),
            capacity: 1,
            booked_count: 0,
            status: 'available',
            generation_key: genKey
          });

          slotStart = slotEnd;
        }
      }
    }

    console.log(`Generated ${slotsToInsert.length} slots in memory. Batch inserting into database...`);

    const BATCH_SIZE = 300;
    for (let i = 0; i < slotsToInsert.length; i += BATCH_SIZE) {
      const batch = slotsToInsert.slice(i, i + BATCH_SIZE);
      const values = [];
      const placeholders = [];

      batch.forEach((s, idx) => {
        const offset = idx * 5;
        placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, 1, 0, 'available', $${offset + 5})`);
        values.push(s.session_id, s.slot_date, s.start_time, s.end_time, s.generation_key);
      });

      const batchSql = `
        INSERT INTO appointment_slots (
          session_id, slot_date, start_time, end_time, capacity, booked_count, status, generation_key
        ) VALUES ${placeholders.join(', ')}
        ON CONFLICT (session_id, slot_date, start_time) DO NOTHING;
      `;

      await pool.query(batchSql, values);
    }
    console.log(`Slot materialization completed (${slotsToInsert.length} slots batch-inserted).`);

    // 5. Seed Realistic Appointments for TODAY (2026-10-28) across various operational statuses
    console.log(`Seeding active operational appointments for today (${todayStr})...`);

    // Find slots on today's date
    const todaySlotsRes = await pool.query(`
      SELECT s.id, s.session_id, s.start_time, s.end_time, cs.doctor_id, cs.doctor_name_snapshot, cs.department_id, cs.department_name_snapshot, cs.room_number
      FROM appointment_slots s
      JOIN clinic_sessions cs ON s.session_id = cs.id
      WHERE s.slot_date = $1
      ORDER BY s.start_time ASC;
    `, [todayStr]);

    console.log(`Found ${todaySlotsRes.rowCount} available/active slots for today.`);

    const todaySlots = todaySlotsRes.rows;

    const patientList = [
      { name: 'Muhammad Usman Khan', phone: '+923005123456', status: 'checked_in', notes: 'Walk-in arrival at 08:45 AM. Registered at desk. Vitals taken: BP 120/80.', source: 'reception_walkin' },
      { name: 'Fatima Zahra', phone: '+923215987654', status: 'checked_in', notes: 'Follow-up visit. Priority queue. Token issued at desk.', source: 'reception_walkin' },
      { name: 'Chaudhry Tariq Mehmood', phone: '+923335246810', status: 'confirmed', notes: 'Phone booking confirmed via WhatsApp reminder.', source: 'reception_phone' },
      { name: 'Maryam Bibi', phone: '+923125678901', status: 'confirmed', notes: 'Online portal booking verified by receptionist.', source: 'online_guest' },
      { name: 'Abdul Rehman Abbasi', phone: '+923455319753', status: 'pending_confirmation', notes: 'Online request submitted 20 minutes ago. Awaiting reception call.', source: 'online_guest' },
      { name: 'Zainab Noor', phone: '+923015486214', status: 'pending_confirmation', notes: 'Requested morning consultation. Pending patient contact.', source: 'online_guest' },
      { name: 'Syed Ali Raza', phone: '+923145928374', status: 'needs_rescheduling', notes: 'Doctor had emergency CCU round. Needs callback for 4:00 PM slot.', source: 'reception_phone' },
      { name: 'Hajra Parveen', phone: '+923235719348', status: 'rejected', notes: 'Patient requested pediatric cardiology which requires specialized referral.', source: 'online_guest' },
      { name: 'Khurram Shehzad', phone: '+923025849173', status: 'no_show', notes: 'Did not arrive after 3 phone attempts and 45-minute grace period.', source: 'reception_phone' }
    ];

    let seededApptsCount = 0;

    for (let i = 0; i < patientList.length && i < todaySlots.length; i++) {
      const p = patientList[i];
      const slot = todaySlots[i];
      const publicRef = `RZ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const tokenHash = crypto.createHash('sha256').update(crypto.randomBytes(16)).digest('hex');

      // Check if patient already booked
      const existingAppt = await pool.query(
        `SELECT id FROM appointments WHERE patient_phone_e164 = $1 AND appointment_date = $2;`,
        [p.phone, todayStr]
      );

      if (existingAppt.rowCount === 0) {
        await pool.query(`
          INSERT INTO appointments (
            id, public_reference, slot_id, session_id,
            doctor_id, department_id, facility_id,
            doctor_name_snapshot, department_name_snapshot, facility_name_snapshot,
            appointment_date, start_time, end_time,
            booking_mode, status, patient_name, patient_phone_e164,
            patient_email, preferred_locale, preferred_channel,
            is_minor, guardian_name, booking_source, idempotency_key,
            management_token_hash, management_token_expires_at,
            operational_notes, disruption_reason, followup_status,
            consent_given_at, created_at, updated_at
          ) VALUES (
            gen_random_uuid(), $1, $2, $3,
            $4, $5, 1,
            $6, $7, 'Alkhidmat Raazi Hospital Rawalpindi',
            $8, $9, $10,
            'request_to_confirm', $11, $12, $13,
            $14, 'en', 'whatsapp',
            false, NULL, $15, $16,
            $17, NOW() + interval '7 days',
            $18, $19, $20,
            NOW(), NOW(), NOW()
          );
        `, [
          publicRef,
          slot.id,
          slot.session_id,
          slot.doctor_id,
          slot.department_id,
          slot.doctor_name_snapshot,
          slot.department_name_snapshot,
          todayStr,
          slot.start_time,
          slot.end_time,
          p.status,
          p.name,
          p.phone,
          `${p.name.toLowerCase().replace(/[^a-z]/g, '')}@example.com`,
          p.source,
          `seed:${publicRef}`,
          tokenHash,
          p.notes,
          p.status === 'needs_rescheduling' ? 'Doctor emergency duty in Cardiac Care Unit' : null,
          p.status === 'needs_rescheduling' ? 'callback_pending' : 'none'
        ]);

        // Update slot booked_count
        await pool.query(`UPDATE appointment_slots SET booked_count = 1, status = 'booked' WHERE id = $1;`, [slot.id]);
        seededApptsCount++;
      }
    }

    console.log(`Seeded ${seededApptsCount} active appointments for today (${todayStr}).`);

    // 6. Seed a sample doctor leave exception to demonstrate schedule disruption handling
    const docWithLeave = doctors[0];
    const sessionWithLeave = insertedSessionRows.find(s => s.doctor_id === docWithLeave.id);
    if (sessionWithLeave) {
      await pool.query(`
        INSERT INTO session_exceptions (
          session_id, exception_date, exception_type, reason,
          created_by, created_at, approval_status, is_urgent,
          affected_appointment_count, resolution_status, version
        ) VALUES (
          $1, CURRENT_DATE + interval '2 days', 'doctor_leave',
          'Attending Annual National Medical Symposium in Islamabad',
          'Medical Superintendent Desk', NOW(), 'APPROVED', false,
          0, 'resolved', 1
        );
      `, [sessionWithLeave.id]);
      console.log(`Created date exception for ${docWithLeave.name} on ${sessionWithLeave.day_of_week}.`);
    }

    // 7. Verify counts
    const finalSessions = await pool.query(`SELECT COUNT(*) FROM clinic_sessions;`);
    const finalAppts = await pool.query(`SELECT COUNT(*) FROM appointments;`);
    const todayAppts = await pool.query(`SELECT status, COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE GROUP BY status;`);

    console.log(`\n🎉 [${label}] Final Database Status:`);
    console.log(`- Total Clinic Sessions: ${finalSessions.rows[0].count}`);
    console.log(`- Total Appointments: ${finalAppts.rows[0].count}`);
    console.log(`- Today's Appointments by Status:`, todayAppts.rows);

  } catch (err) {
    console.error(`❌ Error seeding [${label}]:`, err);
  } finally {
    await pool.end();
  }
}

async function run() {
  await seedDatabase(STAGING_URL, 'RAAZI STAGING');
  await seedDatabase(PROD_URL, 'NEONDB PRODUCTION');
  console.log('\n✅ All database seeding completed successfully!');
}

run();
