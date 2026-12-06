/**
 * Raazi Hospital Rawalpindi — Phase 2 Production Operational Roster & Appointments Seeder
 * 
 * Configures exactly 2 verified pilot doctors for live end-to-end testing:
 * 1. Dr. Haroon Rashid (Orthopaedics & Trauma Surgery) — Mon to Fri, 09:00 AM – 01:00 PM (Room 203)
 * 2. Dr. Raffia Shahid (Obstetrics & Gynaecology) — Mon to Fri, 11:00 AM – 02:00 PM (Room 201)
 * 
 * For all other 152+ consultants:
 * - Department mappings are strictly reconciled against src/lib/data/doctors.ts (zero mismatches).
 * - Schedules and clinic sessions are cleared (opd_schedule = '[]'), leaving them clean and ready
 *   for hospital administration / client to configure directly inside the CMS Schedule Manager.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const PROD_URL = process.env.DATABASE_URI || (process.env.DATABASE_URI || '');

// Load authoritative master catalog
function loadMasterDoctors() {
  const content = fs.readFileSync(path.resolve(__dirname, '../src/lib/data/doctors.ts'), 'utf8');
  const startIdx = content.indexOf('const RAW_DOCTORS: Doctor[] = [');
  const arrStart = content.indexOf('[', startIdx);
  const arrEnd = content.indexOf('];', arrStart);
  const jsonText = content.substring(arrStart, arrEnd + 1);
  return eval(jsonText);
}

const DEPARTMENTS = [
  { slug: 'medicine', nameEn: 'Internal Medicine & Diabetology', nameUr: 'شعبہ میڈیسن و ذیابیطس' },
  { slug: 'pediatrics', nameEn: 'Pediatrics & Neonatal Intensive Care (NICU)', nameUr: 'شعبہ امراض اطفال و این آئی سی یو' },
  { slug: 'orthopedics', nameEn: 'Orthopaedics & Trauma Surgery', nameUr: 'شعبہ آرتھوپیڈکس و ہڈی جوڑ' },
  { slug: 'gynecology', nameEn: 'Obstetrics & Gynaecology (Maternity Complex)', nameUr: 'شعبہ زچگی و امراض نسواں' },
  { slug: 'radiology', nameEn: 'Radiology & Diagnostic Imaging', nameUr: 'شعبہ ریڈیالوجی و الٹراساؤنڈ' },
  { slug: 'anaesthesiology', nameEn: 'Anaesthesiology & Pain Medicine', nameUr: 'شعبہ اینستھیزیالوجی و درد سے نجات' },
  { slug: 'cardiology', nameEn: 'Cardiology & Cardiac Care Unit (CCU)', nameUr: 'شعبہ امراض قلب و سی سی یو' },
  { slug: 'general-surgery', nameEn: 'General & Laparoscopic Surgery', nameUr: 'شعبہ جنرل و لیپروسکوپک سرجری' },
  { slug: 'ophthalmology', nameEn: 'Ophthalmology (Eye Care)', nameUr: 'شعبہ امراض چشم (آنکھ)' },
  { slug: 'dentistry', nameEn: 'Dental Surgery & Oral Health', nameUr: 'شعبہ دانت و زبانی صحت' },
  { slug: 'dermatology', nameEn: 'Dermatology & Cosmetology', nameUr: 'شعبہ امراض جلد و کاسمیٹولوجی' },
  { slug: 'ent', nameEn: 'Ear, Nose & Throat (ENT)', nameUr: 'شعبہ ناک، کان و گلا' },
  { slug: 'gastroenterology', nameEn: 'Gastroenterology & Hepatology', nameUr: 'شعبہ معدہ و جگر' },
  { slug: 'nephrology', nameEn: 'Nephrology & Dialysis Unit', nameUr: 'شعبہ گردہ و ڈائیلاسز' },
  { slug: 'neurology', nameEn: 'Neurology & Neuro Sciences', nameUr: 'شعبہ امراض اعصاب و فالج' },
  { slug: 'neurosurgery', nameEn: 'Neurosurgery & Spine Center', nameUr: 'شعبہ نیورو سرجری و مہرہ جات' },
  { slug: 'physiotherapy', nameEn: 'Physiotherapy & Rehabilitation', nameUr: 'شعبہ فزیوتھراپی و بحالی' },
  { slug: 'psychiatry', nameEn: 'Psychiatry & Behavioral Sciences', nameUr: 'شعبہ نفسیات و ذہنی صحت' },
  { slug: 'pulmonology', nameEn: 'Pulmonology & Chest Medicine', nameUr: 'شعبہ امراض سینہ و پھیپھڑے' },
  { slug: 'urology', nameEn: 'Urology & Kidney Care', nameUr: 'شعبہ یورالوجی و گردہ مثانہ' },
  { slug: 'nutrition', nameEn: 'Clinical Nutrition & Dietetics', nameUr: 'شعبہ غذائیت و پرہیز' },
  { slug: 'oncology', nameEn: 'Oncology & Cancer Care', nameUr: 'شعبہ کینسر و رسولی' },
  { slug: 'rheumatology', nameEn: 'Rheumatology & Autoimmune', nameUr: 'شعبہ جوڑوں کے درد و ریومیٹولوجی' }
];

async function seedPilotSchedule() {
  console.log('====================================================================');
  console.log('🏥 RAAZI HOSPITAL: 2-DOCTOR PILOT SCHEDULE & CLIENT CLEAN-SLATE SETUP');
  console.log('====================================================================\n');

  const pool = new Pool({
    connectionString: PROD_URL,
    ssl: { rejectUnauthorized: false }
  });

  const client = await pool.connect();
  try {
    const masterDoctors = loadMasterDoctors();
    console.log(`[1/5] Loaded ${masterDoctors.length} master doctors from authoritative catalog.`);

    // 1. Ensure all 23 clinical departments exist
    for (const d of DEPARTMENTS) {
      const existing = await client.query('SELECT id FROM departments WHERE slug = $1', [d.slug]);
      if (existing.rows.length === 0) {
        const ins = await client.query(
          `INSERT INTO departments (slug, name_urdu, is_active, sort_order, _status, created_at, updated_at)
           VALUES ($1, $2, true, 10, 'published', NOW(), NOW()) RETURNING id`,
          [d.slug, d.nameUr]
        );
        const newId = ins.rows[0].id;
        await client.query(
          `INSERT INTO departments_locales (_parent_id, _locale, name)
           VALUES ($1, 'en', $2), ($1, 'ur', $3)`,
          [newId, d.nameEn, d.nameUr]
        );
      } else {
        await client.query(
          `UPDATE departments_locales SET name = $1 WHERE _parent_id = $2 AND _locale = 'en'`,
          [d.nameEn, existing.rows[0].id]
        );
      }
    }

    // Map department slugs to IDs
    const deptRows = await client.query(`
      SELECT d.id, d.slug, dl.name 
      FROM departments d 
      JOIN departments_locales dl ON d.id = dl._parent_id AND dl._locale = 'en'
    `);
    const deptSlugToId = {};
    const deptIdToName = {};
    deptRows.rows.forEach(r => {
      deptSlugToId[r.slug] = r.id;
      deptIdToName[r.id] = r.name;
    });

    // 2. Reconcile all doctors to their authoritative department with 100% slug coverage
    console.log('\n[2/5] Reconciling all 154 doctors to authoritative departments...');
    let reconciledCount = 0;
    for (const md of masterDoctors) {
      let targetSlug = md.departmentSlug;
      if (targetSlug === 'paediatrics') targetSlug = 'pediatrics';
      if (targetSlug === 'gynaecology' || targetSlug === 'gynecology-obstetrics') targetSlug = 'gynecology';
      if (targetSlug === 'orthopedic' || targetSlug === 'club-foot' || targetSlug === 'orthopaedics') targetSlug = 'orthopedics';
      if (targetSlug === 'audiology') targetSlug = 'ent';
      if (targetSlug === 'pathology') targetSlug = 'radiology';

      const targetDeptId = deptSlugToId[targetSlug] || deptSlugToId['medicine'];
      if (!targetDeptId) continue;

      const res = await client.query(`
        UPDATE doctors 
        SET department_id = $1, updated_at = NOW() 
        WHERE slug = $2 
        RETURNING id;
      `, [targetDeptId, md.slug]);

      if (res.rows.length > 0) {
        reconciledCount++;
        await client.query(`
          UPDATE _doctors_v 
          SET version_department_id = $1, updated_at = NOW() 
          WHERE parent_id = $2;
        `, [targetDeptId, res.rows[0].id]);
      }
    }
    console.log(`✓ Successfully aligned ${reconciledCount} doctors to their verified clinical department.`);

    // 3. Clear old test appointments, old slots, and old sessions
    console.log('\n[3/5] Cleaning up old test bookings and clearing unconfigured schedules...');
    await client.query(`DELETE FROM appointments;`);
    await client.query(`DELETE FROM appointment_slots;`);
    await client.query(`DELETE FROM clinic_sessions;`);

    // Clear opd_schedule in doctors table for clean slate
    // (We also check if doctors_opd_schedule join table exists in Payload and clear it)
    const opdTableCheck = await client.query(`
      SELECT table_name FROM information_schema.tables WHERE table_name = 'doctors_opd_schedule'
    `);
    if (opdTableCheck.rows.length > 0) {
      await client.query(`DELETE FROM doctors_opd_schedule;`);
      await client.query(`DELETE FROM doctors_opd_schedule_days;`);
    }

    console.log('✓ Database appointments, slots, and sessions cleared.');

    // 4. Configure the 2 Pilot Test Doctors
    console.log('\n[4/5] Seeding exactly 2 Pilot Testing Doctors for live booking verification...');
    const pilotDoctors = [
      {
        slug: 'haroon-rashid',
        nameSnapshot: 'Dr. Haroon Rashid (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        room: 'Room 203 (Orthopaedics & Trauma Center)',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '09:00:00',
        end: '13:00:00',
        timingLabel: '09:00 AM – 01:00 PM',
        daysLabel: ['mon', 'tue', 'wed', 'thu', 'fri']
      },
      {
        slug: 'raffia-shahid',
        nameSnapshot: 'Dr. Raffia Shahid (Consultant Gynecologist & Obstetrician)',
        deptSlug: 'gynecology',
        room: 'Room 201 (Mother & Child Block)',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '11:00:00',
        end: '14:00:00',
        timingLabel: '11:00 AM – 02:00 PM',
        daysLabel: ['mon', 'tue', 'wed', 'thu', 'fri']
      }
    ];

    let totalSlots = 0;
    const now = new Date();

    for (const pilot of pilotDoctors) {
      const deptId = deptSlugToId[pilot.deptSlug];
      const deptName = deptIdToName[deptId];

      const docRes = await client.query('SELECT id FROM doctors WHERE slug = $1', [pilot.slug]);
      const doctorId = docRes.rows[0]?.id || null;

      if (!doctorId) {
        console.error(`Error: Could not find doctor with slug "${pilot.slug}" in database.`);
        continue;
      }

      // Populate Payload CMS opd_schedule table for this pilot doctor
      if (opdTableCheck.rows.length > 0) {
        const opdRowId = `opd_${pilot.slug}_${Date.now()}`;
        await client.query(`
          INSERT INTO doctors_opd_schedule (
            _order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified
          ) VALUES (
            1, $1, $2, $3, $4, $5, true
          );
        `, [doctorId, opdRowId, pilot.start, pilot.end, `${pilot.room} · Verified OPD`]);

        for (const [idx, dayStr] of pilot.daysLabel.entries()) {
          await client.query(`
            INSERT INTO doctors_opd_schedule_days (
              "order", "parent_id", value
            ) VALUES ($1, $2, $3);
          `, [idx + 1, opdRowId, dayStr]);
        }
      }

      // Create clinic sessions for each operating day
      for (const dayOfWeek of pilot.days) {
        const sessionCode = `PILOT-${pilot.deptSlug.toUpperCase().slice(0, 4)}-D${dayOfWeek}-${pilot.slug.slice(0, 8).toUpperCase()}`;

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
          )
          RETURNING id;
        `, [
          sessionCode, doctorId, pilot.nameSnapshot,
          deptId, deptName,
          pilot.room, dayOfWeek, pilot.start, pilot.end
        ]);

        const sessionId = sessRes.rows[0].id;

        // Generate discrete 15-minute slots for the next 21 days
        for (let dayOffset = 1; dayOffset <= 21; dayOffset++) {
          const targetDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
          if (targetDate.getDay() !== dayOfWeek) continue;

          const dateStr = targetDate.toISOString().split('T')[0];
          const [startH, startM] = pilot.start.split(':').map(Number);
          const [endH, endM] = pilot.end.split(':').map(Number);

          let slotStart = new Date(targetDate);
          slotStart.setHours(startH, startM, 0, 0);

          const sessionEnd = new Date(targetDate);
          sessionEnd.setHours(endH, endM, 0, 0);

          while (slotStart.getTime() + 15 * 60 * 1000 <= sessionEnd.getTime()) {
            const slotEnd = new Date(slotStart.getTime() + 15 * 60 * 1000);
            const genKey = `sess_${sessionId}_d_${dateStr}_t_${slotStart.toTimeString().slice(0, 8)}`;

            await client.query(`
              INSERT INTO appointment_slots (
                session_id, slot_date, start_time, end_time, capacity, booked_count, status, generation_key
              ) VALUES ($1, $2, $3, $4, 1, 0, 'available', $5);
            `, [sessionId, dateStr, slotStart.toISOString(), slotEnd.toISOString(), genKey]);

            totalSlots++;
            slotStart = slotEnd;
          }
        }
      }

      console.log(`✓ Configured Pilot: ${pilot.nameSnapshot}`);
      console.log(`  -> Department: ${deptName} (${pilot.deptSlug})`);
      console.log(`  -> Operating Days: Mon–Fri, Timings: ${pilot.start} – ${pilot.end}, Room: ${pilot.room}`);
    }

    // 5. Audit Database State
    console.log('\n[5/5] Final Database State Verification:');
    const sessionsAudit = await client.query(`
      SELECT 
        cs.id, cs.session_code, cs.doctor_name_snapshot,
        cs.department_name_snapshot, cs.room_number,
        COUNT(s.id) as slot_count
      FROM clinic_sessions cs
      LEFT JOIN appointment_slots s ON s.session_id = cs.id
      GROUP BY cs.id, cs.session_code, cs.doctor_name_snapshot, cs.department_name_snapshot, cs.room_number
      ORDER BY cs.id;
    `);
    console.table(sessionsAudit.rows);

    const activeDocCount = await client.query(`
      SELECT COUNT(DISTINCT doctor_id) as configured_doctors FROM clinic_sessions;
    `);
    console.log(`Total configured doctors with live slots: ${activeDocCount.rows[0].configured_doctors} (Expected: 2)`);

    const unconfiguredCount = await client.query(`
      SELECT COUNT(*) as unconfigured_doctors FROM doctors 
      WHERE id NOT IN (SELECT DISTINCT doctor_id FROM clinic_sessions WHERE doctor_id IS NOT NULL);
    `);
    console.log(`Total unconfigured consultants awaiting client setup: ${unconfiguredCount.rows[0].unconfigured_doctors}`);

    const mismatchCheck = await client.query(`
      SELECT COUNT(*) as mismatch_count
      FROM clinic_sessions cs
      JOIN doctors d ON cs.doctor_id = d.id
      WHERE cs.department_id != d.department_id;
    `);
    console.log(`Department mismatches: ${mismatchCheck.rows[0].mismatch_count} (Expected: 0)`);

    console.log('\n====================================================================');
    console.log(`✓ SUCCESS! Generated ${totalSlots} pilot slots for testing.`);
    console.log('All other consultants are clean and ready for hospital client configuration.');
    console.log('====================================================================\n');

  } finally {
    client.release();
    await pool.end();
  }
}

seedPilotSchedule().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
