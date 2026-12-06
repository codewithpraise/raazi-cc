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

  // Compare each doctor
  const discrepancies = [];
  for (const doc of docsRes.rows) {
    const sList = schedMap.get(doc.id) || [];
    if (sList.length === 0) continue; // we already analyzed unscheduled

    const norm = normalize(doc.name);

    // find in cons_sheet_raw
    let cMatch = null;
    for (const item of consRaw) {
      if (!item.values || item.values.length < 2) continue;
      const cName = clean(item.values[1]);
      const cNorm = normalize(cName);
      if (cNorm && (cNorm === norm || cNorm.includes(norm) || (norm.length > 5 && norm.includes(cNorm)))) {
        cMatch = {
          row: item.row,
          name: cName,
          days: clean(item.values[5]),
          timing: clean(item.values[6]),
          room: clean(item.values[7])
        };
        break;
      }
    }

    // find in datasheet_1_1
    let dMatch = null;
    for (const [sheet, rows] of Object.entries(datasheet11)) {
      for (const r of rows) {
        const dName = clean(r['Name'] || r['col_2']);
        const dNorm = normalize(dName);
        if (dNorm && (dNorm === norm || dNorm.includes(norm) || (norm.length > 5 && norm.includes(dNorm)))) {
          if (clean(r['Days OPD'] || r['col_13'] || r['col_7']) || clean(r['OPD Timing'] || r['col_14'] || r['col_8'])) {
            dMatch = {
              sheet,
              name: dName,
              days: clean(r['Days OPD'] || r['col_13'] || r['col_7']),
              timing: clean(r['OPD Timing'] || r['col_14'] || r['col_8'])
            };
            break;
          }
        }
      }
      if (dMatch) break;
    }

    // Check if db schedule has any weird things (like start_time > end_time or PM > AM backwards)
    for (const s of sList) {
      if (s.start_time && s.end_time && s.start_time !== 'Call Before Visit') {
        const sP = s.start_time.split(' ');
        const eP = s.end_time.split(' ');
        if (sP[1] === 'PM' && eP[1] === 'PM') {
          const sH = parseInt(sP[0].split(':')[0], 10);
          const eH = parseInt(eP[0].split(':')[0], 10);
          if (sH < 12 && eH < 12 && sH > eH) {
            discrepancies.push({
              doc: doc.name,
              id: doc.id,
              issue: `Inverted PM time: ${s.start_time} - ${s.end_time}`,
              cMatch,
              dMatch
            });
          }
        }
      }
    }
  }

  console.log(`Discrepancies found in currently scheduled doctors: ${discrepancies.length}`);
  for (const disc of discrepancies) {
    console.log(JSON.stringify(disc, null, 2));
  }

  await pool.end();
}

run().catch(console.error);

