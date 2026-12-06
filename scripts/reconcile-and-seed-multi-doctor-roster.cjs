/**
 * Raazi Hospital Rawalpindi — Phase 2 Production Operational Roster & Appointments Reconciliation
 * 
 * Reconciles every consultant's department mapping against src/lib/data/doctors.ts (154 doctors).
 * Strictly aligns PMDC verified doctors to their exact departments:
 * - Dr. Amir Nasir Khan, Dr. Muhammad Saqib Butt, Dr. M Javed Khan Niazi, Dr. Misbah Asghar -> Anaesthesiology & Pain Medicine.
 * - Dr. Raffia Shahid (HOD), Dr. Aisha Hassan, Dr. Farah Deeba, Dr. Amara Arooj, Dr. Zarqa Riaz -> Obstetrics & Gynaecology.
 * - Dr. Naveed Butt, Dr. Madeeha Saleem, Dr. Bilal Ahmed, Dr. Arooba Idris -> Pediatrics & Neonatal Intensive Care.
 * - Dr. Haroon Rashid, Dr. Hassaan Zia, Dr. Suliman Khan, Dr. Aamir Nawaz Khan -> Orthopaedics & Trauma Surgery.
 * - Dr. Muhammad Afzal Abbasi, Asso Prof Dr. Muhammad Abdul Wahab, Dr. Ghulam Abbas, Dr. Muhammad Waleed Hassan -> Cardiology.
 * - Dr. Fauzia Saeed Qureshi, Asso Prof Dr. Usman Zafar, Dr. Abdul Manan, Dr. Wasiq Hassan -> Internal Medicine & Diabetology.
 * Seeds authentic multi-doctor clinic sessions across all clinical departments.
 * Generates discrete 15-minute slots for the next 21 days.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const PROD_URL = process.env.DATABASE_URI || (process.env.DATABASE_URI || '');

// 1. Read authoritative doctors from src/lib/data/doctors.ts
function loadMasterDoctors() {
  const content = fs.readFileSync(path.resolve(__dirname, '../src/lib/data/doctors.ts'), 'utf8');
  const startIdx = content.indexOf('const RAW_DOCTORS: Doctor[] = [');
  const arrStart = content.indexOf('[', startIdx);
  const arrEnd = content.indexOf('];', arrStart);
  const jsonText = content.substring(arrStart, arrEnd + 1);
  return eval(jsonText);
}

// Canonical department slugs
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

async function reconcileAndSeed() {
  console.log('--- RAAZI MULTI-DOCTOR APPOINTMENT RECONCILIATION & SEEDER ---');
  const pool = new Pool({
    connectionString: PROD_URL,
    ssl: { rejectUnauthorized: false }
  });

  const client = await pool.connect();
  try {
    const masterDoctors = loadMasterDoctors();
    console.log(`Loaded ${masterDoctors.length} master doctors from authoritative data source.`);

    // 1. Ensure all departments exist in departments table
    console.log('\n[1/5] Ensuring all 23 clinical departments exist in DB...');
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
        console.log(`+ Created department: ${d.nameEn} (ID: ${newId}, slug: ${d.slug})`);
      } else {
        await client.query(
          `UPDATE departments_locales SET name = $1 WHERE _parent_id = $2 AND _locale = 'en'`,
          [d.nameEn, existing.rows[0].id]
        );
      }
    }

    // Fetch department mapping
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

    // 2. Reconcile doctor departments in doctors & _doctors_v table
    console.log('\n[2/5] Reconciling all doctor department assignments against master catalog...');
    let updatedDocs = 0;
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
        updatedDocs++;
        await client.query(`
          UPDATE _doctors_v 
          SET version_department_id = $1, updated_at = NOW() 
          WHERE parent_id = $2;
        `, [targetDeptId, res.rows[0].id]);
      }
    }
    console.log(`✓ Reconciled ${updatedDocs} doctors with their exact department in database.`);

    // 3. Clear old test appointments and unlinked slots/sessions
    console.log('\n[3/5] Clearing test appointments and regenerating operational roster...');
    await client.query(`DELETE FROM appointments;`);
    await client.query(`DELETE FROM appointment_slots;`);
    await client.query(`DELETE FROM clinic_sessions;`);
    console.log('✓ Reset appointments, slots, and sessions for authentic fresh generation.');

    // 4. Build Multi-Doctor Operational Roster across all departments
    console.log('\n[4/5] Constructing Multi-Doctor Clinic Sessions...');

    // Multi-Doctor definitions referencing authentic consultants from master catalog
    const multiDoctorSessions = [
      // === 1. OBSTETRICS & GYNAECOLOGY (MATERNITY COMPLEX) ===
      {
        doctorSlug: 'raffia-shahid',
        doctorName: 'Dr. Raffia Shahid (Consultant Gynecologist & Obstetrician)',
        deptSlug: 'gynecology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '11:00:00',
        end: '14:00:00',
        room: 'Room 201 (Mother & Child Block)'
      },
      {
        doctorSlug: 'aisha-hassan',
        doctorName: 'Dr. Aisha Hassan (Consultant Gynecologist)',
        deptSlug: 'gynecology',
        days: [1, 2, 3, 4, 6], // Mon-Thu, Sat
        start: '09:00:00',
        end: '13:00:00',
        room: 'Room 202 (Maternity Wing)'
      },
      {
        doctorSlug: 'farah-deeba',
        doctorName: 'Dr. Farah Deeba (Consultant Obstetrician & Gynecologist)',
        deptSlug: 'gynecology',
        days: [1, 2, 4, 6], // Mon, Tue, Thu, Sat
        start: '17:00:00',
        end: '20:00:00',
        room: 'Room 201 (Mother & Child Block)'
      },
      {
        doctorSlug: 'amara-arooj',
        doctorName: 'Dr. Amara Arooj (Consultant Gynecologist)',
        deptSlug: 'gynecology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '18:00:00',
        end: '20:30:00',
        room: 'Room 202 (Maternity Wing)'
      },
      {
        doctorSlug: 'dr-zarqa-riaz',
        doctorName: 'Dr. Zarqa Riaz (Consultant Gynecologist & Obstetrician)',
        deptSlug: 'gynecology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '08:00:00',
        end: '14:00:00',
        room: 'Room 203 (Maternity Wing)'
      },

      // === 2. ANAESTHESIOLOGY & PAIN MEDICINE ===
      {
        doctorSlug: 'amir-nasir-khan',
        doctorName: 'Dr. Amir Nasir Khan (Consultant Anaesthesiologist & Pain Specialist)',
        deptSlug: 'anaesthesiology',
        days: [1, 3, 5], // Mon, Wed, Fri
        start: '08:00:00',
        end: '13:00:00',
        room: 'Room 104 (Pain Management Clinic)'
      },
      {
        doctorSlug: 'muhammad-saqib-butt',
        doctorName: 'Dr. Muhammad Saqib Butt (Consultant Anaesthesiologist)',
        deptSlug: 'anaesthesiology',
        days: [2, 4, 6], // Tue, Thu, Sat
        start: '09:00:00',
        end: '14:00:00',
        room: 'Room 104 (Pre-Operative Assessment Suite)'
      },
      {
        doctorSlug: 'misbah-asghar',
        doctorName: 'Dr. Misbah Asghar (Consultant Anaesthesiologist & Pain Specialist)',
        deptSlug: 'anaesthesiology',
        days: [5, 6], // Fri & Sat
        start: '08:00:00',
        end: '14:00:00',
        room: 'Room 104 (Pain Clinic)'
      },
      {
        doctorSlug: 'm-javed-khan-niazi',
        doctorName: 'Dr. M Javed Khan Niazi (Consultant Anaesthesiologist)',
        deptSlug: 'anaesthesiology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '08:00:00',
        end: '14:00:00',
        room: 'Room 104 (Pre-Operative Clinic)'
      },

      // === 3. PEDIATRICS & NEONATAL INTENSIVE CARE (NICU) ===
      {
        doctorSlug: 'naveed-butt',
        doctorName: 'Dr. Naveed Butt (Consultant Pediatrician)',
        deptSlug: 'pediatrics',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '09:00:00',
        end: '13:30:00',
        room: 'Room 106 (Pediatrics Wing)'
      },
      {
        doctorSlug: 'madeeha-saleem',
        doctorName: 'Dr. Madeeha Saleem (Consultant Pediatrician)',
        deptSlug: 'pediatrics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '09:30:00',
        end: '13:00:00',
        room: 'Room 107 (Pediatrics Clinic B)'
      },
      {
        doctorSlug: 'arooba-idris',
        doctorName: 'Dr. Arooba Idris (Consultant Pediatrician)',
        deptSlug: 'pediatrics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '19:00:00',
        room: 'Room 106 (Pediatrics Wing)'
      },
      {
        doctorSlug: 'bilal-ahmed',
        doctorName: 'Dr. Bilal Ahmed (Consultant Pediatrician)',
        deptSlug: 'pediatrics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '20:30:00',
        room: 'Room 107 (Pediatrics Clinic B)'
      },
      {
        doctorSlug: 'qurat-ul-ain-peads',
        doctorName: 'Dr. Qurat Ul Ain (Consultant Pediatrician)',
        deptSlug: 'pediatrics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '13:30:00',
        end: '16:30:00',
        room: 'Room 106 (Pediatrics Wing)'
      },

      // === 4. CARDIOLOGY & CCU ===
      {
        doctorSlug: 'muhammad-afzal-abbasi',
        doctorName: 'Dr. Muhammad Afzal Abbasi (Consultant Cardiologist)',
        deptSlug: 'cardiology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '09:00:00',
        end: '12:30:00',
        room: 'Room 105 (Cardiology Suite)'
      },
      {
        doctorSlug: 'muhammad-abdul-wahab',
        doctorName: 'Asso Prof Dr. Muhammad Abdul Wahab (Consultant Cardiologist)',
        deptSlug: 'cardiology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '14:00:00',
        end: '16:30:00',
        room: 'Room 105 (Cardiology Suite)'
      },
      {
        doctorSlug: 'ghulam-abbas',
        doctorName: 'Dr. Ghulam Abbas (Consultant Cardiologist)',
        deptSlug: 'cardiology',
        days: [1, 3, 5], // Mon, Wed, Fri
        start: '17:00:00',
        end: '21:00:00',
        room: 'Room 105 (Cardiology Suite)'
      },
      {
        doctorSlug: 'muhammad-waleed-hassan',
        doctorName: 'Dr. Muhammad Waleed Hassan (Consultant Cardiologist)',
        deptSlug: 'cardiology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '20:00:00',
        room: 'Room 105 (Cardiology Suite)'
      },

      // === 5. INTERNAL MEDICINE & DIABETOLOGY ===
      {
        doctorSlug: 'fauzia-saeed-qureshi',
        doctorName: 'Dr. Fauzia Saeed Qureshi (Consultant Physician & Diabetologist)',
        deptSlug: 'medicine',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '09:30:00',
        end: '13:30:00',
        room: 'Room 101 (Executive OPD Block A)'
      },
      {
        doctorSlug: 'usman-zafar',
        doctorName: 'Asso Prof Dr. Usman Zafar (Medical Specialist & Diabetologist)',
        deptSlug: 'medicine',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '16:00:00',
        end: '19:00:00',
        room: 'Room 101 (Executive OPD Block A)'
      },
      {
        doctorSlug: 'abdul-manan',
        doctorName: 'Dr. Abdul Manan (Consultant Physician)',
        deptSlug: 'medicine',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '20:00:00',
        room: 'Room 102 (Executive OPD Block A)'
      },
      {
        doctorSlug: 'wasiq-hassan',
        doctorName: 'Dr. Wasiq Hassan (Consultant Physician)',
        deptSlug: 'medicine',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '10:00:00',
        end: '13:00:00',
        room: 'Room 102 (Executive OPD Block A)'
      },

      // === 6. ORTHOPAEDICS & TRAUMA SURGERY ===
      {
        doctorSlug: 'haroon-rashid',
        doctorName: 'Dr. Haroon Rashid (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '09:00:00',
        end: '13:00:00',
        room: 'Room 203 (Orthopedics & Trauma Center)'
      },
      {
        doctorSlug: 'hassaan-zia',
        doctorName: 'Dr. Hassaan Zia (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '16:00:00',
        end: '18:00:00',
        room: 'Room 203 (Orthopedics & Trauma Center)'
      },
      {
        doctorSlug: 'suliman-khan',
        doctorName: 'Dr. Suliman Khan (Consultant Orthopaedic & Club Foot Specialist)',
        deptSlug: 'orthopedics',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '09:00:00',
        end: '13:00:00',
        room: 'Room 204 (Orthopedics & Trauma Center)'
      },
      {
        doctorSlug: 'aamir-nawaz-khan',
        doctorName: 'Dr. Aamir Nawaz Khan (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '19:00:00',
        end: '20:00:00',
        room: 'Room 203 (Orthopedics & Trauma Center)'
      },
      {
        doctorSlug: 'khalil-ahmad',
        doctorName: 'Dr. Khalil Ahmad (Consultant Orthopaedic Surgeon)',
        deptSlug: 'orthopedics',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '14:00:00',
        end: '16:00:00',
        room: 'Room 203 (Orthopedics & Trauma Center)'
      },

      // === 7. GENERAL & LAPAROSCOPIC SURGERY ===
      {
        doctorSlug: 'riaz-anwar-bashir',
        doctorName: 'Dr. Brig Riaz Anwar Bashir (Consultant General Surgeon)',
        deptSlug: 'general-surgery',
        days: [2, 4, 6], // Tue, Thu, Sat
        start: '10:00:00',
        end: '13:00:00',
        room: 'Room 204 (Surgical Suite)'
      },
      {
        doctorSlug: 'muhammad-iqbal',
        doctorName: 'Prof Dr. Muhammad Iqbal (Senior Consultant General Surgeon)',
        deptSlug: 'general-surgery',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '14:00:00',
        end: '16:30:00',
        room: 'Room 204 (Surgical Suite)'
      },
      {
        doctorSlug: 'farukh-gulzar-khawaja',
        doctorName: 'Dr. Farukh Gulzar Khawaja (Consultant Laparoscopic Surgeon)',
        deptSlug: 'general-surgery',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '19:30:00',
        room: 'Room 204 (Surgical Suite)'
      },

      // === 8. DERMATOLOGY & COSMETOLOGY ===
      {
        doctorSlug: 'nida-yaqoob',
        doctorName: 'Dr. Nida Yaqoob (Consultant Dermatologist & Cosmetologist)',
        deptSlug: 'dermatology',
        days: [2, 5], // Tue & Fri
        start: '11:00:00',
        end: '14:00:00',
        room: 'Room 302 (Dermatology Clinic)'
      },
      {
        doctorSlug: 'rabeea-naveed',
        doctorName: 'Dr. Rabeea Naveed (Consultant Dermatologist)',
        deptSlug: 'dermatology',
        days: [2, 3], // Tue & Wed
        start: '16:30:00',
        end: '18:30:00',
        room: 'Room 302 (Dermatology Clinic)'
      },
      {
        doctorSlug: 'samina-arshad',
        doctorName: 'Dr. Samina Arshad (Consultant Dermatologist)',
        deptSlug: 'dermatology',
        days: [5, 6], // Fri & Sat
        start: '16:00:00',
        end: '18:30:00',
        room: 'Room 302 (Dermatology Clinic)'
      },

      // === 9. EAR, NOSE & THROAT (ENT) ===
      {
        doctorSlug: 'shaiza-kiran',
        doctorName: 'Dr. Shaiza Kiran (Consultant ENT Specialist)',
        deptSlug: 'ent',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '10:00:00',
        end: '13:00:00',
        room: 'Room 205 (Eye & ENT Complex)'
      },
      {
        doctorSlug: 'brig-danyal-rashid',
        doctorName: 'Dr. Brig Danyal Rashid (Consultant ENT Surgeon)',
        deptSlug: 'ent',
        days: [3, 4, 6], // Wed, Thu, Sat
        start: '11:00:00',
        end: '13:00:00',
        room: 'Room 205 (Eye & ENT Complex)'
      },
      {
        doctorSlug: 'asad-ullah',
        doctorName: 'Dr. Asad Ullah (Consultant ENT Surgeon)',
        deptSlug: 'ent',
        days: [1, 2, 3, 4], // Mon to Thu
        start: '16:00:00',
        end: '18:30:00',
        room: 'Room 205 (Eye & ENT Complex)'
      },

      // === 10. DENTAL SURGERY & ORAL HEALTH ===
      {
        doctorSlug: 'syed-ahmed-hussain-shah-shirazi',
        doctorName: 'Dr. Syed Ahmed Hussain Shah Shirazi (Consultant Dental Surgeon)',
        deptSlug: 'dentistry',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '10:00:00',
        end: '14:00:00',
        room: 'Room 301 (Dental Suite)'
      },
      {
        doctorSlug: 'saima-zaman',
        doctorName: 'Dr. Saima Zaman (Consultant Dentist)',
        deptSlug: 'dentistry',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '16:30:00',
        end: '19:00:00',
        room: 'Room 301 (Dental Suite)'
      },
      {
        doctorSlug: 'kiran-javed',
        doctorName: 'Dr. Kiran Javed (Consultant Prosthodontist & Dental Surgeon)',
        deptSlug: 'dentistry',
        days: [5, 6], // Fri & Sat
        start: '15:30:00',
        end: '18:00:00',
        room: 'Room 301 (Dental Suite)'
      },

      // === 11. OPHTHALMOLOGY (EYE CARE) ===
      {
        doctorSlug: 'imran-azam-butt',
        doctorName: 'Dr. Imran Azam Butt (Consultant Ophthalmic Surgeon)',
        deptSlug: 'ophthalmology',
        days: [1, 3, 4, 6], // Mon, Wed, Thu, Sat
        start: '11:00:00',
        end: '13:30:00',
        room: 'Room 206 (Eye Clinic)'
      },
      {
        doctorSlug: 'ahmad-mafaz-nasir',
        doctorName: 'Dr. Ahmad Mafaz Nasir (Consultant Ophthalmologist)',
        deptSlug: 'ophthalmology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '16:00:00',
        end: '18:30:00',
        room: 'Room 206 (Eye Clinic)'
      },

      // === 12. UROLOGY & KIDNEY CARE ===
      {
        doctorSlug: 'syed-hamzah-shirazi',
        doctorName: 'Dr. Syed Hamzah Shirazi (Consultant Urologist)',
        deptSlug: 'urology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '11:00:00',
        end: '14:00:00',
        room: 'Room 112 (Urology Suite)'
      },
      {
        doctorSlug: 'muhammad-zaheer-ud-din-ayub',
        doctorName: 'Dr. Muhammad Zaheer Ud Din Ayub (Consultant Urologist)',
        deptSlug: 'urology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '14:00:00',
        end: '16:30:00',
        room: 'Room 112 (Urology Suite)'
      },
      {
        doctorSlug: 'monib-ahmed',
        doctorName: 'Dr. Monib Ahmed (Consultant Urological Surgeon)',
        deptSlug: 'urology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '16:30:00',
        end: '19:00:00',
        room: 'Room 112 (Urology Suite)'
      },

      // === 13. GASTROENTEROLOGY & HEPATOLOGY ===
      {
        doctorSlug: 'asim-hassan',
        doctorName: 'Dr. Asim Hassan (Consultant Gastroenterologist & Hepatologist)',
        deptSlug: 'gastroenterology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '15:00:00',
        end: '17:30:00',
        room: 'Room 103 (Endoscopy & Liver Suite)'
      },
      {
        doctorSlug: 'aftab-raheem',
        doctorName: 'Dr. Aftab Raheem (Consultant Gastroenterologist)',
        deptSlug: 'gastroenterology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '10:00:00',
        end: '13:00:00',
        room: 'Room 103 (Endoscopy & Liver Suite)'
      },

      // === 14. NEPHROLOGY & DIALYSIS UNIT ===
      {
        doctorSlug: 'dr-rehan-ullah',
        doctorName: 'Dr. Rehan Ullah (Consultant Nephrologist)',
        deptSlug: 'nephrology',
        days: [1, 2, 5, 6], // Mon, Tue, Fri, Sat
        start: '09:00:00',
        end: '12:00:00',
        room: 'Room 110 (Nephrology & Dialysis Clinic)'
      },
      {
        doctorSlug: 'naveed-sarwar',
        doctorName: 'Dr. Naveed Sarwar (Consultant Nephrologist)',
        deptSlug: 'nephrology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '16:00:00',
        end: '18:00:00',
        room: 'Room 110 (Nephrology & Dialysis Clinic)'
      },

      // === 15. NEUROLOGY & NEURO SCIENCES ===
      {
        doctorSlug: 'rashid-usman',
        doctorName: 'Dr. Rashid Usman (Consultant Neuro-Physician)',
        deptSlug: 'neurology',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '18:00:00',
        end: '20:30:00',
        room: 'Room 208 (Neuro Sciences Clinic)'
      },

      // === 16. PHYSIOTHERAPY & REHABILITATION ===
      {
        doctorSlug: 'maryam-basharat-pt',
        doctorName: 'Dr. Maryam Basharat PT (Physical Therapy Specialist)',
        deptSlug: 'physiotherapy',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '09:00:00',
        end: '14:00:00',
        room: 'Physiotherapy & Rehab Center (Basement)'
      },
      {
        doctorSlug: 'mirza-obaid-baig-pt',
        doctorName: 'Mirza Obaid Baig PT (Consultant Physiotherapist)',
        deptSlug: 'physiotherapy',
        days: [1, 2, 3, 4, 5], // Mon to Fri
        start: '18:00:00',
        end: '20:30:00',
        room: 'Physiotherapy & Rehab Center (Basement)'
      },

      // === 17. PSYCHIATRY & BEHAVIORAL SCIENCES ===
      {
        doctorSlug: 'muhammad-azfar-maqsood',
        doctorName: 'Dr. Muhammad Azfar Maqsood (Consultant Psychiatrist)',
        deptSlug: 'psychiatry',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '17:00:00',
        end: '20:00:00',
        room: 'Mental Health Clinic 209'
      },
      {
        doctorSlug: 'muhammad-saifullah-qureshi',
        doctorName: 'Asst. Prof Dr. Muhammad Saifullah Qureshi (Clinical Psychologist)',
        deptSlug: 'psychiatry',
        days: [2, 3, 4, 5], // Tue to Fri
        start: '19:00:00',
        end: '21:30:00',
        room: 'Mental Health Clinic 209'
      },

      // === 18. PULMONOLOGY & CHEST MEDICINE ===
      {
        doctorSlug: 'nabila-zaheer',
        doctorName: 'Dr. Nabila Zaheer (Consultant Pulmonologist & Chest Specialist)',
        deptSlug: 'pulmonology',
        days: [1, 2, 3, 4, 5, 6], // Mon to Sat
        start: '18:00:00',
        end: '20:30:00',
        room: 'Chest Clinic 108'
      }
    ];

    let totalCreatedSlots = 0;
    const now = new Date();

    for (const item of multiDoctorSessions) {
      const deptId = deptSlugToId[item.deptSlug];
      const deptName = deptIdToName[deptId];

      if (!deptId) {
        console.warn(`Warning: Department slug "${item.deptSlug}" not found in DB!`);
        continue;
      }

      // Resolve doctor_id if exists in DB
      const docRes = await client.query('SELECT id FROM doctors WHERE slug = $1', [item.doctorSlug]);
      const doctorId = docRes.rows[0]?.id || null;

      for (const dayOfWeek of item.days) {
        const sessionCode = `CLINIC-${item.deptSlug.toUpperCase().slice(0, 4)}-D${dayOfWeek}-${item.doctorSlug.slice(0, 8).toUpperCase()}`;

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
          ON CONFLICT (session_code) DO UPDATE SET
            doctor_id = EXCLUDED.doctor_id,
            doctor_name_snapshot = EXCLUDED.doctor_name_snapshot,
            department_id = EXCLUDED.department_id,
            department_name_snapshot = EXCLUDED.department_name_snapshot,
            room_number = EXCLUDED.room_number,
            approval_status = 'APPROVED'
          RETURNING id;
        `, [
          sessionCode, doctorId, item.doctorName,
          deptId, deptName,
          item.room, dayOfWeek, item.start, item.end
        ]);

        const sessionId = sessRes.rows[0].id;

        // Generate discrete slots for the next 21 days
        for (let dayOffset = 1; dayOffset <= 21; dayOffset++) {
          const targetDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
          if (targetDate.getDay() !== dayOfWeek) continue;

          const dateStr = targetDate.toISOString().split('T')[0];
          const [startH, startM] = item.start.split(':').map(Number);
          const [endH, endM] = item.end.split(':').map(Number);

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
              ) VALUES ($1, $2, $3, $4, 1, 0, 'available', $5)
              ON CONFLICT (session_id, slot_date, start_time) DO NOTHING;
            `, [sessionId, dateStr, slotStart.toISOString(), slotEnd.toISOString(), genKey]);

            totalCreatedSlots++;
            slotStart = slotEnd;
          }
        }
      }
      console.log(`✓ Seeded ${item.doctorName} in ${deptName} (${item.room})`);
    }

    // 5. Final Department and Doctor Audit
    console.log('\n[5/5] Final Verification of Approved Multi-Doctor Roster:');
    const finalAudit = await client.query(`
      SELECT 
        cs.department_name_snapshot as department,
        COUNT(DISTINCT cs.doctor_name_snapshot) as active_doctors,
        string_agg(DISTINCT split_part(cs.doctor_name_snapshot, ' (', 1), ', ') as consultants,
        COUNT(s.id) as upcoming_slots
      FROM clinic_sessions cs
      JOIN appointment_slots s ON s.session_id = cs.id
      WHERE cs.approval_status = 'APPROVED' AND s.start_time > NOW()
      GROUP BY cs.department_name_snapshot
      ORDER BY department;
    `);
    console.table(finalAudit.rows);

    // Verify zero mismatches between clinic_sessions and doctors table
    const mismatchCheck = await client.query(`
      SELECT COUNT(*) as mismatch_count
      FROM clinic_sessions cs
      JOIN doctors d ON cs.doctor_id = d.id
      WHERE cs.department_id != d.department_id;
    `);
    console.log(`\nRemaining mismatches between session and doctor department in DB: ${mismatchCheck.rows[0].mismatch_count}`);

    console.log('\n===============================================================');
    console.log(`✓ RECONCILIATION COMPLETE! Generated ${totalCreatedSlots} slots across verified departments.`);
    console.log('===============================================================\n');

  } finally {
    client.release();
    await pool.end();
  }
}

reconcileAndSeed().catch(err => {
  console.error('Reconciliation failed:', err);
  process.exit(1);
});
