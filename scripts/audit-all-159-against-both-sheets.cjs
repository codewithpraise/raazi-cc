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

const CANONICAL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function resolveDayTokens(str) {
  if (!str) return [];
  const s = str.toLowerCase().trim();
  if (s.includes('daily')) return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if (s.includes('mon to sat') || s.includes('mon - sat') || s.includes('mon to st')) return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if (s.includes('mon to fri') || s.includes('mon - fri')) return ['mon', 'tue', 'wed', 'thu', 'fri'];
  if (s.includes('mon to thu') || s.includes('mon to thur')) return ['mon', 'tue', 'wed', 'thu'];
  if (s.includes('wed to fri')) return ['wed', 'thu', 'fri'];
  if (s.includes('wed to sat')) return ['wed', 'thu', 'fri', 'sat'];
  if (s.includes('thu to sat') || s.includes('thur to sat')) return ['thu', 'fri', 'sat'];

  const tokens = [];
  const parts = s.split(/[,/&+\s]+/);
  for (const p of parts) {
    if (p.startsWith('mon')) tokens.push('mon');
    else if (p.startsWith('tue')) tokens.push('tue');
    else if (p.startsWith('wed')) tokens.push('wed');
    else if (p.startsWith('thu')) tokens.push('thu');
    else if (p.startsWith('fri')) tokens.push('fri');
    else if (p.startsWith('sat')) tokens.push('sat');
    else if (p.startsWith('sun')) tokens.push('sun');
  }
  return [...new Set(tokens)];
}

function parseTiming(str) {
  if (!str) return null;
  let s = str.trim().toLowerCase();
  if (!s || s === 'n/a' || s === 'nil' || s === 'on call' || s === 'on-call' || s === 'ot only') return null;

  s = s.replace(/(\d{1,2})\.(\d{2})/g, '$1:$2');
  const m = s.match(/(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*(?:to|-|–)\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)/i);
  if (m) {
    let start = m[1];
    let startAmpm = m[2];
    let end = m[3];
    let endAmpm = m[4];

    if (!startAmpm) {
      const startH = parseInt(start.split(':')[0], 10);
      const endH = parseInt(end.split(':')[0], 10);
      if (endAmpm.toLowerCase() === 'pm') {
        if (startH === 12 || startH <= 7 || (startH < endH && startH >= 1 && startH <= 11 && endH <= 11 && startH >= 4)) {
          startAmpm = 'pm';
        } else if (startH >= 8 && startH <= 11) {
          startAmpm = 'am';
        } else {
          startAmpm = 'pm';
        }
      } else {
        startAmpm = 'am';
      }
    }

    const fmt = (t, ap) => {
      let [h, min] = t.split(':');
      min = min || '00';
      h = parseInt(h, 10);
      return `${String(h).padStart(2, '0')}:${min} ${ap.toUpperCase()}`;
    };

    return {
      start: fmt(start, startAmpm),
      end: fmt(end, endAmpm),
    };
  }
  return null;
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

  // Build combined source lookup
  const combinedSources = [];

  // 1. From cons_sheet_raw
  for (const item of consRaw) {
    if (!item.values || item.values.length < 2) continue;
    const name = clean(item.values[1]);
    if (!name || name.toLowerCase() === 'name') continue;
    combinedSources.push({
      source: 'cons_sheet_raw',
      name,
      spec: clean(item.values[2]),
      days: clean(item.values[5]),
      timing: clean(item.values[6]),
      location: clean(item.values[7]),
      norm: normalize(name),
    });
  }

  // 2. From data sheet 1.1
  for (const [sheetName, rows] of Object.entries(datasheet11)) {
    for (const r of rows) {
      const name = clean(r['Name'] || r['col_2']);
      if (!name || name.toLowerCase().includes('name') || name.toLowerCase().includes('sr.')) continue;
      combinedSources.push({
        source: `datasheet11_${sheetName}`,
        name,
        spec: clean(r['SPECALITY'] || r['col_4']),
        days: clean(r['Days OPD'] || r['col_13'] || r['col_7']),
        timing: clean(r['OPD Timing'] || r['col_14'] || r['col_8']),
        location: '',
        norm: normalize(name),
      });
    }
  }

  const results = [];

  for (const doc of docsRes.rows) {
    const norm = normalize(doc.name);
    // Find matching sources
    const matches = combinedSources.filter(c => c.norm === norm || c.norm.includes(norm) || (norm.length > 5 && norm.includes(c.norm)));
    
    // Pick the best match that has timings/days
    let bestMatch = matches.find(m => m.timing && m.days);
    if (!bestMatch) {
      bestMatch = matches.find(m => m.timing || m.days);
    }
    if (!bestMatch && matches.length > 0) {
      bestMatch = matches[0];
    }

    const currentSched = schedMap.get(doc.id) || [];

    results.push({
      docId: doc.id,
      slug: doc.slug,
      name: doc.name,
      hasDbSched: currentSched.length > 0,
      currentSched,
      bestMatch: bestMatch ? {
        source: bestMatch.source,
        name: bestMatch.name,
        spec: bestMatch.spec,
        days: bestMatch.days,
        timing: bestMatch.timing,
        location: bestMatch.location,
      } : null,
    });
  }

  console.log('=== AUDIT REPORT FOR ALL 159 DOCTORS ===');
  const needsSched = results.filter(r => !r.hasDbSched && r.bestMatch && (r.bestMatch.timing || r.bestMatch.days));
  console.log(`Doctors missing DB schedule BUT have timing/days in source: ${needsSched.length}`);
  for (const d of needsSched) {
    console.log(`[ID ${d.docId}] ${d.name} (${d.slug}):`);
    console.log(`  Source: ${d.bestMatch.source} | Days: "${d.bestMatch.days}" | Timing: "${d.bestMatch.timing}" | Loc: "${d.bestMatch.location}"`);
  }

  fs.writeFileSync('scripts/audit_all_159_both_sources.json', JSON.stringify(results, null, 2));

  await pool.end();
}

run().catch(console.error);

