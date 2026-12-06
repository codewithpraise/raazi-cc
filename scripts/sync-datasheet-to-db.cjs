const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

// Normalize name for matching
function norm(str) {
  if (!str) return '';
  let s = str.toLowerCase();
  for (const prefix of ['asso prof', 'prof', 'h.o.d', 'hod', 'dr.', 'dr', 'brig', 'mr.', 'ms.']) {
    s = s.replace(new RegExp('\\b' + prefix + '\\b', 'g'), '');
  }
  return s.replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function main() {
  console.log('=== STARTING AUTHORITATIVE DATA SHEET 1.1 DATABASE SYNC ===\n');

  const rawJson = fs.readFileSync('scratch/parsed_datasheet_schedules.json', 'utf8');
  const excelDoctors = JSON.parse(rawJson);
  console.log(`Loaded ${excelDoctors.length} doctors from scratch/parsed_datasheet_schedules.json`);

  // 1. Fetch current doctors from DB
  const resDocs = await pool.query(`
    SELECT d.id, d.slug, d.pmdc, dl.name 
    FROM doctors d
    LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    ORDER BY d.id ASC;
  `);
  let dbDocs = resDocs.rows;
  console.log(`Current doctors in DB: ${dbDocs.length}`);

  // Check if Dr Misbah Parvez exists
  let misbah = dbDocs.find(d => d.slug === 'misbah-parvez' || (d.name && d.name.includes('Misbah Parvez')));
  if (!misbah) {
    console.log('Inserting Dr Misbah Parvez into DB...');
    const insertDoc = await pool.query(`
      INSERT INTO doctors (
        title, slug, is_active, specialty_id, department_id, designation, pmdc, show_pmdc, _status, created_at, updated_at
      ) VALUES (
        'Dr.', 'misbah-parvez', true, 13, 12, 'Consultant', '83415-P', true, 'published', NOW(), NOW()
      ) RETURNING id, slug, pmdc;
    `);
    const newId = insertDoc.rows[0].id;
    await pool.query(`
      INSERT INTO doctors_locales (_parent_id, _locale, name)
      VALUES 
        ($1, 'en', 'Dr Misbah Parvez'),
        ($1, 'ur', 'ڈاکٹر مصباح پرویز');
    `, [newId]);
    console.log(`Dr Misbah Parvez inserted with ID: ${newId}`);
    misbah = { id: newId, slug: 'misbah-parvez', pmdc: '83415-P', name: 'Dr Misbah Parvez' };
    dbDocs.push(misbah);
  }

  // Build lookup maps
  const bySlug = new Map();
  const byPmdc = new Map();
  const byNormName = new Map();

  for (const d of dbDocs) {
    bySlug.set(d.slug, d);
    if (d.pmdc && d.pmdc.toUpperCase() !== 'N/A') {
      byPmdc.set(d.pmdc.toUpperCase().trim(), d);
    }
    if (d.name) {
      byNormName.set(norm(d.name), d);
    }
  }

  // Alias dictionary for verified name variants
  const ALIAS_MAP = {
    'saba maqsood': 'saba-ahtesham',
    'asif rashid rana': 'asif-rasheed-rana',
    'misbah parvez': 'misbah-parvez',
    'abdul manan': 'abdul-manan', // Medicine
    'naveed': 'naveed-ahmad',
    'breg riaz': 'riaz-anwar-bashir',
    'dr brig riaz anwar bashir': 'riaz-anwar-bashir'
  };

  // Match each Excel doctor
  let matched = [];
  let unmatched = [];

  for (const ed of excelDoctors) {
    const eNorm = norm(ed.name);
    let targetDoc = null;

    // Check alias map
    if (ALIAS_MAP[eNorm]) {
      targetDoc = bySlug.get(ALIAS_MAP[eNorm]);
    }
    // Check PMDC
    if (!targetDoc && ed.pmdc && ed.pmdc.toUpperCase() !== 'N/A') {
      targetDoc = byPmdc.get(ed.pmdc.toUpperCase().trim());
    }
    // Check normalized name
    if (!targetDoc) {
      targetDoc = byNormName.get(eNorm);
    }
    // Fuzzy search
    if (!targetDoc) {
      for (const [nName, d] of byNormName.entries()) {
        if (nName.includes(eNorm) || eNorm.includes(nName)) {
          targetDoc = d;
          break;
        }
      }
    }

    if (targetDoc) {
      matched.push({ excel: ed, db: targetDoc });
    } else {
      unmatched.push(ed);
    }
  }

  console.log(`Matched Excel Doctors: ${matched.length} / ${excelDoctors.length}`);
  if (unmatched.length > 0) {
    console.warn(`Unmatched Excel Doctors (${unmatched.length}):`);
    unmatched.forEach(u => console.warn(`  - Row ${u.excel_row}: ${u.name} | PMDC: ${u.pmdc}`));
  }

  // Clear existing schedules for matched doctors
  const matchedParentIds = Array.from(new Set(matched.map(m => m.db.id)));
  console.log(`\nClearing existing schedules for ${matchedParentIds.length} doctors...`);
  
  await pool.query(`
    DELETE FROM doctors_opd_schedule_days 
    WHERE parent_id IN (
      SELECT id FROM doctors_opd_schedule WHERE _parent_id = ANY($1::int[])
    );
  `, [matchedParentIds]);

  await pool.query(`
    DELETE FROM doctors_opd_schedule WHERE _parent_id = ANY($1::int[]);
  `, [matchedParentIds]);

  console.log('Cleared existing schedules.');

  // Insert authoritative schedules
  let totalShiftsInserted = 0;
  let totalDaysInserted = 0;
  let zeroScheduleCount = 0;

  for (const item of matched) {
    const { excel, db } = item;
    const { parsed_days, parsed_timings } = excel;

    // If no timings in data sheet 1.1 -> strictly 0 shifts added
    if (!parsed_timings || parsed_timings.length === 0) {
      zeroScheduleCount++;
      continue;
    }

    let shiftOrder = 1;
    for (const shift of parsed_timings) {
      const scheduleId = `opd_${db.slug}_shift_${shiftOrder}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      await pool.query(`
        INSERT INTO doctors_opd_schedule (
          _order, _parent_id, id, start_time, end_time, schedule_note, schedule_verified
        ) VALUES ($1, $2, $3, $4, $5, $6, $7);
      `, [
        shiftOrder,
        db.id,
        scheduleId,
        shift.start_24,
        shift.end_24,
        `Data Sheet 1.1 Verified (${excel.spec || 'OPD'})`,
        true
      ]);
      totalShiftsInserted++;

      // Insert days
      let dayOrder = 1;
      for (const day of parsed_days) {
        await pool.query(`
          INSERT INTO doctors_opd_schedule_days (
            "order", parent_id, value
          ) VALUES ($1, $2, $3);
        `, [dayOrder, scheduleId, day]);
        totalDaysInserted++;
        dayOrder++;
      }

      shiftOrder++;
    }
  }

  console.log('\n=== INGESTION SUMMARY ===');
  console.log(`Total Shifts Inserted: ${totalShiftsInserted}`);
  console.log(`Total Schedule Days Inserted: ${totalDaysInserted}`);
  console.log(`Doctors with strictly 0 schedules (no timings in data sheet): ${zeroScheduleCount}`);

  // Verification audit
  const auditSchedCount = await pool.query(`SELECT COUNT(*) FROM doctors_opd_schedule;`);
  const auditDaysCount = await pool.query(`SELECT COUNT(*) FROM doctors_opd_schedule_days;`);
  console.log(`Verified DB Row Counts -> Schedule Shifts: ${auditSchedCount.rows[0].count}, Days: ${auditDaysCount.rows[0].count}`);

  // Query doctors with 0 schedules in DB
  const zeroSchedQuery = await pool.query(`
    SELECT d.id, d.slug, dl.name, d.pmdc 
    FROM doctors d 
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.id NOT IN (SELECT DISTINCT _parent_id FROM doctors_opd_schedule)
    ORDER BY dl.name ASC;
  `);
  console.log(`\nDoctors with NO schedule in DB (Count: ${zeroSchedQuery.rows.length}):`);
  zeroSchedQuery.rows.forEach(r => console.log(`  - ${r.name} (${r.slug}) | PMDC: ${r.pmdc || 'N/A'}`));

  await pool.end();
  console.log('\n=== DATABASE SYNC FINISHED SUCCESSFULLY ===');
}

main().catch(e => {
  console.error('Fatal DB Sync Error:', e);
  process.exit(1);
});

