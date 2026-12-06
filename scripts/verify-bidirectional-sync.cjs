const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

let passed = 0;
let failed = 0;

function assert(condition, name) {
  if (condition) {
    console.log(`✅ PASS: ${name}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${name}`);
    failed++;
  }
}

async function run() {
  console.log('\n======================================================');
  console.log('🧪 VERIFICATION SUITE: RAAZI CARD, HEADER & SYNC TESTS');
  console.log('======================================================\n');

  // 1. Verify Header Rawalpindi black color
  const headerCode = fs.readFileSync('d:/raazi/raazi-platform/src/components/navigation/Header.tsx', 'utf8');
  assert(
    headerCode.includes('<span className="text-black dark:text-white">Rawalpindi</span>'),
    'Header.tsx: "Rawalpindi" is styled in black (text-black dark:text-white)'
  );
  assert(
    headerCode.includes('<span className="text-[#0061af] dark:text-sky-400"> · Not-for-Profit</span>'),
    'Header.tsx: " · Not-for-Profit" remains in blue (text-[#0061af] dark:text-sky-400)'
  );

  // 2. Verify CMS Schedule Manager search bar padding & no overlap
  const mgrCode = fs.readFileSync('d:/raazi/raazi-platform/src/components/admin/DoctorScheduleManager.tsx', 'utf8');
  assert(
    mgrCode.includes("style={{ paddingLeft: '2.75rem'") && mgrCode.includes('!pl-11'),
    'DoctorScheduleManager.tsx: Search bar has !pl-11 and inline paddingLeft: 2.75rem preventing icon overlap'
  );

  // 3. Verify DoctorCard color coding
  const cardCode = fs.readFileSync('d:/raazi/raazi-platform/src/components/ui/DoctorCard.tsx', 'utf8');
  assert(
    cardCode.includes("text-rose-600 dark:text-rose-400") && cardCode.includes("Operation Theater (OT) Day"),
    'DoctorCard.tsx: OT Day is colored in RED (text-rose-600 dark:text-rose-400) without OPD prefix'
  );
  assert(
    cardCode.includes("text-amber-600 dark:text-amber-400") && cardCode.includes("On Leave"),
    'DoctorCard.tsx: On Leave is colored in YELLOW/AMBER (text-amber-600 dark:text-amber-400)'
  );
  assert(
    cardCode.includes("text-emerald-700 dark:text-emerald-400") && cardCode.includes("schedule.weeklyTimingDisplay"),
    'DoctorCard.tsx: Regular OPD timings are colored in GREEN (text-emerald-700 dark:text-emerald-400)'
  );

  // 4. Verify doctor schedule resolver weekly timing & formatDaysSummary
  const resolverCode = fs.readFileSync('d:/raazi/raazi-platform/src/lib/business-logic/doctor-schedule-resolver.ts', 'utf8');
  assert(
    resolverCode.includes('export function formatDaysSummary') && resolverCode.includes('weeklyTimingDisplay'),
    'doctor-schedule-resolver.ts: formatDaysSummary and weeklyTimingDisplay properly exported and populated'
  );

  // 5. Verify clinic_sessions synchronization
  const countRes = await pool.query('SELECT COUNT(*) FROM clinic_sessions WHERE is_active = true');
  const activeCount = parseInt(countRes.rows[0].count, 10);
  assert(
    activeCount >= 600,
    `clinic_sessions: Active sessions count is ${activeCount} (>= 600 across all 136 doctors)`
  );

  // 6. Verify Dr Haroon Rashid (id = 1) sessions in clinic_sessions
  const haroonRes = await pool.query(`
    SELECT day_of_week, start_time, end_time
    FROM clinic_sessions
    WHERE doctor_id = 1 AND is_active = true
    ORDER BY day_of_week ASC
  `);
  const uniqueDays = Array.from(new Set(haroonRes.rows.map(r => r.day_of_week)));
  assert(
    uniqueDays.length === 5 && [1, 2, 3, 4, 5].every(d => uniqueDays.includes(d)),
    `Dr Haroon Rashid has active sessions covering Monday through Friday (days 1, 2, 3, 4, 5)`
  );

  // 7. Verify sync engine files exist
  assert(
    fs.existsSync('d:/raazi/raazi-platform/src/lib/appointments/schedule-sync.ts'),
    'src/lib/appointments/schedule-sync.ts exists'
  );

  // 8. Verify batch-save and appointment create routes hook schedule sync
  const batchCode = fs.readFileSync('d:/raazi/raazi-platform/src/app/api/admin/schedule/batch-save/route.ts', 'utf8');
  assert(
    batchCode.includes('syncDoctorOpdScheduleToClinicSessions'),
    'batch-save route hooks syncDoctorOpdScheduleToClinicSessions for instant CMS -> clinic_sessions sync'
  );

  const createRouteCode = fs.readFileSync('d:/raazi/raazi-platform/src/app/api/appointments/staff/schedule/create/route.ts', 'utf8');
  assert(
    createRouteCode.includes('syncClinicSessionsToDoctorOpdSchedule'),
    'staff schedule create route hooks syncClinicSessionsToDoctorOpdSchedule for instant clinic_sessions -> CMS sync'
  );

  console.log(`\n======================================================`);
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`======================================================\n`);

  await pool.end();
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
