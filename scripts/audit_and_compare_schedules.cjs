const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const datasheet = require('./datasheet_1_1_extracted.json');

function normalizeName(name) {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/^(dr|prof|dr\.|prof\.|asso\s*prof|asst\s*prof|h\.o\.d|hod|brig|col)\b/gi, '')
    .replace(/^(dr|prof|dr\.|prof\.|asso\s*prof|asst\s*prof|h\.o\.d|hod|brig|col)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function audit() {
  // 1. Fetch all doctors from database
  const docsRes = await pool.query(`
    SELECT d.id, d.slug, dl.name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    ORDER BY d.id ASC
  `);
  console.log(`Total database doctors: ${docsRes.rows.length}`);

  // 2. Fetch all existing schedules in doctors_opd_schedule
  const schedRes = await pool.query(`
    SELECT s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note,
           array_agg(sd.value ORDER BY sd.id) as days
    FROM doctors_opd_schedule s
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    GROUP BY s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note
    ORDER BY s._parent_id ASC, s.id ASC
  `);

  const schedByDoctorId = new Map();
  for (const s of schedRes.rows) {
    if (!schedByDoctorId.has(s._parent_id)) {
      schedByDoctorId.set(s._parent_id, []);
    }
    schedByDoctorId.get(s._parent_id).push(s);
  }

  // 3. Flatten datasheet records
  const sheetDoctors = [];
  // Sheet 1: Cons. Sheet
  for (const r of datasheet['Cons. Sheet']) {
    const name = r['Name'] || '';
    if (!name.trim()) continue;
    sheetDoctors.push({
      sheet: 'Cons. Sheet',
      name: name.trim(),
      spec: r['SPECALITY'] || '',
      days: r['Days OPD'] || '',
      timing: r['OPD Timing'] || '',
      normName: normalizeName(name),
    });
  }

  // Other sheets: FCPS, MRCP, MCPS, OTHERS, Urologist
  for (const sname of ['FCPS', 'MRCP', 'MCPS', 'OTHERS', 'Urologist']) {
    for (const r of datasheet[sname] || []) {
      const name = r['Name'] || r['col_2'] || '';
      if (!name.trim()) continue;
      sheetDoctors.push({
        sheet: sname,
        name: name.trim(),
        spec: r['SPECALITY'] || r['col_9'] || r['Department'] || '',
        days: r['Days OPD'] || r['col_13'] || '',
        timing: r['OPD Timing'] || r['col_14'] || '',
        normName: normalizeName(name),
      });
    }
  }

  console.log(`Total doctors collected across sheets: ${sheetDoctors.length}`);

  // 4. Compare every database doctor
  const noScheduleDocs = [];
  const matchedDocs = [];

  for (const doc of docsRes.rows) {
    const schedules = schedByDoctorId.get(doc.id) || [];
    const docNorm = normalizeName(doc.name);

    // Find in datasheet
    let matches = sheetDoctors.filter(s => s.normName === docNorm);
    if (matches.length === 0) {
      // Partial matching
      matches = sheetDoctors.filter(s => {
        if (!s.normName || !docNorm) return false;
        return s.normName.includes(docNorm) || docNorm.includes(s.normName);
      });
    }

    if (schedules.length === 0) {
      noScheduleDocs.push({ doc, matches });
    } else {
      matchedDocs.push({ doc, schedules, matches });
    }
  }

  console.log(`\nDoctors with NO schedule configured in DB: ${noScheduleDocs.length}`);
  for (const item of noScheduleDocs) {
    const m = item.matches[0];
    console.log(`- [ID ${item.doc.id}] ${item.doc.name} (${item.doc.slug})`);
    if (m) {
      console.log(`   -> Found in DataSheet (${m.sheet}): Days="${m.days}", Timing="${m.timing}"`);
    } else {
      console.log(`   -> Not matched in datasheet`);
    }
  }

  console.log(`\nSample doctors with schedule configured:`);
  for (const item of matchedDocs.slice(0, 10)) {
    const m = item.matches[0];
    console.log(`- [ID ${item.doc.id}] ${item.doc.name} (${item.doc.slug})`);
    console.log(`   DB Schedules:`, item.schedules.map(s => `${s.days?.join(',')} ${s.start_time}-${s.end_time}`));
    if (m) {
      console.log(`   DataSheet: Days="${m.days}", Timing="${m.timing}"`);
    }
  }

  // Specifically check Dr Brig Riaz Anwar Bashir
  const riaz = docsRes.rows.find(d => normalizeName(d.name).includes('riazanwar') || d.slug.includes('riaz-anwar'));
  if (riaz) {
    console.log('\n=== DR BRIG RIAZ ANWAR BASHIR ===');
    console.log('Doc:', riaz);
    console.log('DB Schedules:', schedByDoctorId.get(riaz.id));
    const riazMatches = sheetDoctors.filter(s => s.normName.includes('riaz'));
    console.log('Datasheet matches:', riazMatches);
  }

  await pool.end();
}

audit();
