const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const datasheet = require('./datasheet_1_1_extracted.json');

function cleanText(str) {
  if (!str) return '';
  return str.trim();
}

function normalize(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/\b(dr|prof|dr\.|prof\.|asso|asst|hod|h\.o\.d|brig|col|gen|colonel|brigadier|ms|pt)\b/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

async function run() {
  const docsRes = await pool.query(`
    SELECT d.id, d.slug, dl.name
    FROM doctors d
    JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    ORDER BY d.id ASC
  `);

  const schedRes = await pool.query(`
    SELECT s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note,
           array_agg(sd.value ORDER BY sd.id) as days
    FROM doctors_opd_schedule s
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    GROUP BY s.id, s._parent_id, s.start_time, s.end_time, s.schedule_note
    ORDER BY s._parent_id ASC, s.id ASC
  `);

  const schedMap = new Map();
  for (const s of schedRes.rows) {
    if (!schedMap.has(s._parent_id)) schedMap.set(s._parent_id, []);
    schedMap.get(s._parent_id).push(s);
  }

  // Build lookup map from Cons. Sheet
  const consList = [];
  for (const r of datasheet['Cons. Sheet']) {
    const name = cleanText(r['Name']);
    if (!name) continue;
    consList.push({
      sr: r['Sr.No'],
      name,
      spec: cleanText(r['SPECALITY']),
      qual: cleanText(r['Qualification']),
      pmc: cleanText(r['PNC / PMC #']),
      days: cleanText(r['Days OPD']),
      timing: cleanText(r['OPD Timing']),
      norm: normalize(name),
    });
  }

  // Also build lookup from other sheets
  const otherList = [];
  for (const sname of ['FCPS', 'MRCP', 'MCPS', 'OTHERS', 'Urologist']) {
    for (const r of datasheet[sname] || []) {
      const name = cleanText(r['Name'] || r['col_2']);
      if (!name) continue;
      otherList.push({
        sheet: sname,
        name,
        days: cleanText(r['Days OPD'] || r['col_13']),
        timing: cleanText(r['OPD Timing'] || r['col_14']),
        norm: normalize(name),
      });
    }
  }

  const results = [];

  for (const doc of docsRes.rows) {
    const norm = normalize(doc.name);
    // 1. Check exact match in Cons. Sheet
    let match = consList.find(c => c.norm === norm);
    // 2. Check contains match in Cons. Sheet
    if (!match) {
      match = consList.find(c => c.norm.includes(norm) || (norm.length > 5 && norm.includes(c.norm)));
    }
    // 3. Check other sheets
    let otherMatch = null;
    if (!match || (!match.days && !match.timing)) {
      otherMatch = otherList.find(c => c.norm === norm || c.norm.includes(norm) || (norm.length > 5 && norm.includes(c.norm)));
    }

    const currentSched = schedMap.get(doc.id) || [];
    results.push({
      docId: doc.id,
      slug: doc.slug,
      name: doc.name,
      match: match || otherMatch,
      hasDbSched: currentSched.length > 0,
      currentSched: currentSched.map(s => ({
        days: Array.isArray(s.days) ? s.days : String(s.days || '').replace(/[{}]/g, '').split(','),
        start: s.start_time,
        end: s.end_time,
        note: s.schedule_note
      }))
    });
  }

  fs.writeFileSync('scripts/doctor_schedule_audit_results.json', JSON.stringify(results, null, 2));
  console.log(`Saved audit results for all ${results.length} doctors to scripts/doctor_schedule_audit_results.json`);

  let missingCount = 0;
  let hasTimingInSheet = 0;
  for (const r of results) {
    if (!r.hasDbSched) {
      missingCount++;
      if (r.match && (r.match.timing || r.match.days)) {
        hasTimingInSheet++;
        console.log(`[ID ${r.docId}] ${r.name} has NO DB schedule, but sheet has: "${r.match.days}" | "${r.match.timing}"`);
      }
    }
  }
  console.log(`\nTotal DB doctors with no schedule: ${missingCount}`);
  console.log(`Total DB doctors with no schedule BUT have timing in sheet: ${hasTimingInSheet}`);

  await pool.end();
}

run();

