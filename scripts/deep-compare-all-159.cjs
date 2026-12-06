const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const audit = require('./doctor_schedule_audit_results.json');

const CANONICAL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function resolveDayTokens(str) {
  if (!str) return [];
  const s = str.toLowerCase().trim();
  if (s.includes('daily')) return [...CANONICAL_DAYS];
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
  if (!s || s === 'n/a' || s === 'nil' || s === 'on call' || s === 'on-call') return null;

  // Replace dots in time like "9.30" -> "9:30"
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
  const needsUpdate = [];
  const missingSchedWithTiming = [];
  const correctlyMatched = [];

  for (const doc of audit) {
    if (!doc.match) continue;
    const rawDays = doc.match.days;
    const rawTiming = doc.match.timing;

    const sheetTiming = parseTiming(rawTiming);
    const sheetDays = resolveDayTokens(rawDays);

    const isRiaz = doc.slug === 'riaz-anwar-bashir';

    if (!sheetTiming && !sheetDays.length) {
      continue;
    }

    if (!doc.hasDbSched) {
      if (sheetTiming && sheetDays.length) {
        missingSchedWithTiming.push({
          docId: doc.docId,
          slug: doc.slug,
          name: doc.name,
          days: sheetDays,
          timing: sheetTiming,
          rawDays,
          rawTiming,
        });
      }
      continue;
    }

    // Doctor has DB schedule. Let's compare!
    const dbSched = doc.currentSched;
    const dbDaysAll = [...new Set(dbSched.flatMap(s => s.days))].sort().join(',');
    const sheetDaysStr = [...sheetDays].sort().join(',');

    let timingMatches = false;
    if (sheetTiming) {
      timingMatches = dbSched.some(s => s.start === sheetTiming.start && s.end === sheetTiming.end);
    }

    const daysMatch = dbDaysAll === sheetDaysStr;

    if (isRiaz || !daysMatch || !timingMatches) {
      needsUpdate.push({
        docId: doc.docId,
        slug: doc.slug,
        name: doc.name,
        sheetDays,
        sheetTiming,
        rawDays,
        rawTiming,
        dbSched,
        reason: isRiaz
          ? 'Brig Riaz has corrupted 3-shift DB entry (needs Sat 11am-1pm)'
          : `Days mismatch (DB: ${dbDaysAll} vs Sheet: ${sheetDaysStr}) or timing mismatch (DB: ${dbSched.map(s=>`${s.start}-${s.end}`).join(', ')} vs Sheet: ${sheetTiming ? `${sheetTiming.start}-${sheetTiming.end}` : 'null'})`
      });
    } else {
      correctlyMatched.push(doc.docId);
    }
  }

  console.log(`=== AUDIT SUMMARY ===`);
  console.log(`Correctly matched doctors: ${correctlyMatched.length}`);
  console.log(`Missing schedules that CAN be added from sheet: ${missingSchedWithTiming.length}`);
  console.log(`Mismatched / Corrupted schedules that NEED update: ${needsUpdate.length}`);

  console.log('\n--- MISSING SCHEDULES TO ADD ---');
  missingSchedWithTiming.forEach(m => console.log(`[ID ${m.docId}] ${m.name}: ${m.days.join(',')} @ ${m.timing.start} - ${m.timing.end}`));

  console.log('\n--- MISMATCHED / CORRUPTED SCHEDULES TO FIX ---');
  needsUpdate.forEach(u => console.log(`[ID ${u.docId}] ${u.name}:\n  Reason: ${u.reason}\n  Sheet Raw: "${u.rawDays}" | "${u.rawTiming}"\n  DB Sched: ${JSON.stringify(u.dbSched)}`));

  fs.writeFileSync('scripts/detailed_diff.json', JSON.stringify({ missingSchedWithTiming, needsUpdate }, null, 2));

  await pool.end();
}

run();

