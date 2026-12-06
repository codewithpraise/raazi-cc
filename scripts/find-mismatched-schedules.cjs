const fs = require('fs');

const audit = require('./doctor_schedule_audit_results.json');

const CANONICAL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function resolveDayTokens(str) {
  if (!str) return [];
  const s = str.toLowerCase();
  if (s.includes('daily')) return [...CANONICAL_DAYS];
  if (s.includes('mon to sat') || s.includes('mon - sat')) return ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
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
  const s = str.trim().toLowerCase();
  if (!s || s === 'n/a' || s === 'nil' || s === 'on call') return null;

  // e.g. "11am to 1pm", "4pm to 7pm", "9am to 1pm", "7:30 to 10:00pm", "5pm-8pm", "8am to 2pm"
  const m = s.match(/(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*(?:to|-)\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)/i);
  if (m) {
    let start = m[1];
    let startAmpm = m[2];
    let end = m[3];
    let endAmpm = m[4];

    if (!startAmpm) {
      // infer am/pm
      const startH = parseInt(start.split(':')[0], 10);
      const endH = parseInt(end.split(':')[0], 10);
      if (endAmpm.toLowerCase() === 'pm') {
        if (startH >= 12 || startH < endH || startH <= 7) {
          startAmpm = 'pm';
        } else {
          startAmpm = 'am';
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

const mismatches = [];

for (const doc of audit) {
  if (!doc.match || !doc.match.timing) continue;
  const sheetTiming = parseTiming(doc.match.timing);
  const sheetDays = resolveDayTokens(doc.match.days);

  if (!sheetTiming && !sheetDays.length) continue;

  const dbSched = doc.currentSched || [];
  // Compare with DB schedules
  let isMismatch = false;
  let reason = '';

  if (dbSched.length === 0) {
    isMismatch = true;
    reason = 'No DB schedule';
  } else {
    // Check if any DB schedule matches the sheet days and timing
    const dbDaysAll = [...new Set(dbSched.flatMap(s => s.days))];
    const dbTimes = dbSched.map(s => `${s.start}-${s.end}`);

    // If Dr Brig Riaz Anwar Bashir
    if (doc.slug === 'riaz-anwar-bashir') {
      isMismatch = true;
      reason = 'Known wrong shifts in DB (has Wed 4-6, Sat 9-1, Thu 4-1 instead of Sat 11am-1pm)';
    } else if (sheetTiming) {
      // Check if DB times match sheetTiming
      const expectedTimeStr = `${sheetTiming.start}-${sheetTiming.end}`;
      const hasExpectedTime = dbSched.some(s => {
        return s.start === sheetTiming.start && s.end === sheetTiming.end;
      });

      // Check if days roughly match
      const sheetDaySet = new Set(sheetDays);
      const daysMatch = sheetDays.length > 0 && sheetDays.every(d => dbDaysAll.includes(d));

      if (!hasExpectedTime || !daysMatch) {
        isMismatch = true;
        reason = `Expected ${sheetDays.join(',')} ${expectedTimeStr}, but DB has: ${dbSched.map(s => `${s.days?.join(',')} ${s.start}-${s.end}`).join(' | ')}`;
      }
    }
  }

  if (isMismatch) {
    mismatches.push({
      docId: doc.docId,
      slug: doc.slug,
      name: doc.name,
      sheet: doc.match.sheet,
      rawDays: doc.match.days,
      rawTiming: doc.match.timing,
      sheetDays,
      sheetTiming,
      currentSched: doc.currentSched,
      reason,
    });
  }
}

fs.writeFileSync('scripts/mismatched_schedules.json', JSON.stringify(mismatches, null, 2));
console.log(`Found ${mismatches.length} doctors with potential timing mismatches vs Data Sheet 1.1`);
for (const m of mismatches) {
  console.log(`- [ID ${m.docId}] ${m.name} (${m.slug}):`);
  console.log(`   Sheet: "${m.rawDays}" | "${m.rawTiming}" -> ${m.sheetDays.join(',')} ${m.sheetTiming ? `${m.sheetTiming.start} to ${m.sheetTiming.end}` : 'N/A'}`);
  console.log(`   DB: ${m.currentSched.map(s => `${s.days.join(',')} ${s.start}-${s.end}`).join(' | ')}`);
  console.log(`   Reason: ${m.reason}\n`);
}

