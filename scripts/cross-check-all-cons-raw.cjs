const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const consRaw = JSON.parse(fs.readFileSync('d:/raazi/cons_sheet_raw.json', 'utf8'));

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

  const matchesFound = [];

  for (const item of consRaw) {
    if (!item.values || item.values.length < 2) continue;
    const rawName = clean(item.values[1]);
    if (!rawName || rawName.toLowerCase() === 'name') continue;
    const norm = normalize(rawName);

    // Find in DB doctors
    let doc = docsRes.rows.find(d => normalize(d.name) === norm);
    if (!doc) {
      doc = docsRes.rows.find(d => {
        const dNorm = normalize(d.name);
        return dNorm.includes(norm) || (norm.length > 5 && norm.includes(dNorm));
      });
    }

    const days = clean(item.values[5]);
    const timing = clean(item.values[6]);
    const loc = clean(item.values[7]);
    const spec = clean(item.values[2]);

    if (doc) {
      const current = schedMap.get(doc.id) || [];
      matchesFound.push({
        docId: doc.id,
        slug: doc.slug,
        dbName: doc.name,
        sheetName: rawName,
        spec,
        days,
        timing,
        loc,
        hasSched: current.length > 0,
        currentSched: current,
      });
    } else {
      console.log(`Unmatched in DB from cons_sheet_raw: [${item.values[0]}] "${rawName}" (${spec}) - Days: "${days}" Timing: "${timing}"`);
    }
  }

  console.log(`\nMatched ${matchesFound.length} doctors from cons_sheet_raw with DB!`);
  const missingInDb = matchesFound.filter(m => !m.hasSched && (m.days || m.timing));
  console.log(`\nDoctors with days/timings in cons_sheet_raw but NO schedule in DB (${missingInDb.length}):`);
  for (const m of missingInDb) {
    console.log(`[ID ${m.docId}] ${m.dbName} (${m.slug}): Days="${m.days}", Timing="${m.timing}", Loc="${m.loc}"`);
  }

  await pool.end();
}

run().catch(console.error);

