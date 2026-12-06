const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const consRaw = JSON.parse(fs.readFileSync('d:/raazi/cons_sheet_raw.json', 'utf8'));
const datasheet11 = require('./datasheet_1_1_extracted.json');

function clean(str) {
  return String(str || '').trim();
}

function normalize(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/\b(dr|prof|dr\.|prof\.|asso|asst|hod|h\.o\.d|brig|col|gen|colonel|brigadier|ms|pt|consultant)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function run() {
  const docsRes = await pool.query(`
    SELECT d.id, d.slug, dl.name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    ORDER BY d.id
  `);

  const schedRes = await pool.query(`
    SELECT s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note,
           array_agg(sd.value) as days
    FROM doctors_opd_schedule s
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    GROUP BY s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note
  `);

  const schedMap = new Map();
  for (const s of schedRes.rows) {
    if (!schedMap.has(s._parent_id)) schedMap.set(s._parent_id, []);
    schedMap.get(s._parent_id).push(s);
  }

  console.log(`Total doctors in DB: ${docsRes.rows.length}`);
  const noSched = docsRes.rows.filter(d => !schedMap.has(d.id));
  console.log(`Doctors without schedule in DB: ${noSched.length}`);

  for (const doc of noSched) {
    const norm = normalize(doc.name);
    // search in cons_sheet_raw
    const consMatches = [];
    for (const item of consRaw) {
      if (!item.values || item.values.length < 2) continue;
      const cName = clean(item.values[1]);
      const cNorm = normalize(cName);
      if (cNorm && (cNorm === norm || cNorm.includes(norm) || (norm.length > 5 && norm.includes(cNorm)))) {
        consMatches.push({
          row: item.row,
          name: cName,
          dept: clean(item.values[2]),
          days: clean(item.values[5]),
          timing: clean(item.values[6]),
          room: clean(item.values[7])
        });
      }
    }

    // search in datasheet_1_1
    const dsMatches = [];
    for (const [sheet, rows] of Object.entries(datasheet11)) {
      for (const r of rows) {
        const dName = clean(r['Name'] || r['col_2']);
        const dNorm = normalize(dName);
        if (dNorm && (dNorm === norm || dNorm.includes(norm) || (norm.length > 5 && norm.includes(dNorm)))) {
          dsMatches.push({
            sheet,
            name: dName,
            dept: clean(r['SPECALITY'] || r['col_4']),
            days: clean(r['Days OPD'] || r['col_13'] || r['col_7']),
            timing: clean(r['OPD Timing'] || r['col_14'] || r['col_8'])
          });
        }
      }
    }

    console.log(`\n-----------------------------------------`);
    console.log(`[ID ${doc.id}] ${doc.name} (slug: ${doc.slug})`);
    console.log(`  Dept: ${doc.department} | Specialty: ${doc.specialty}`);
    if (consMatches.length > 0) {
      console.log(`  cons_sheet_raw matches:`, JSON.stringify(consMatches, null, 2));
    } else {
      console.log(`  cons_sheet_raw matches: NONE`);
    }
    if (dsMatches.length > 0) {
      console.log(`  datasheet_1_1 matches:`, JSON.stringify(dsMatches, null, 2));
    } else {
      console.log(`  datasheet_1_1 matches: NONE`);
    }
  }

  await pool.end();
}

run().catch(console.error);
