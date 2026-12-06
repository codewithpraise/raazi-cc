const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
try {
  const envContent = fs.readFileSync(path.join(__dirname, '../.env.local'), 'utf-8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^POSTGRES_URL="?([^"\r\n]+)"?/);
    if (match) {
      connectionString = match[1];
      break;
    }
  }
} catch (e) {}

if (!connectionString) {
  connectionString = (process.env.DATABASE_URI || '');
}

const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false } });

async function verifyAnalytics() {
  console.log('=== VERIFYING CLINICAL ANALYTICS DATABASE QUERIES ===\n');

  // Query 1: Status counts
  const statusRes = await pool.query(`
    SELECT status, COUNT(*)::text as count
    FROM appointments
    GROUP BY status;
  `);
  console.log('[1/4] Status breakdown:', statusRes.rows);

  // Query 2: Department breakdown
  const deptRes = await pool.query(`
    SELECT department_name_snapshot as department, COUNT(*)::text as count
    FROM appointments
    GROUP BY department_name_snapshot
    ORDER BY count DESC;
  `);
  console.log('[2/4] Department breakdown (top 3):', deptRes.rows.slice(0, 3));

  // Query 3: Hourly distribution using TO_CHAR
  const hourlyRes = await pool.query(`
    SELECT 
      TO_CHAR(start_time AT TIME ZONE 'Asia/Karachi', 'HH24:00') as hour_slot, 
      COUNT(*)::text as count
    FROM appointments
    GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Karachi', 'HH24:00')
    ORDER BY hour_slot ASC;
  `);
  console.log('[3/4] Hourly distribution:', hourlyRes.rows);

  // Query 4: Recent feed
  const recentFeedRes = await pool.query(`
    SELECT 
      e.id, 
      e.action, 
      e.actor_type, 
      e.actor_id, 
      e.created_at,
      a.public_reference,
      a.patient_name
    FROM appointment_events e
    LEFT JOIN appointments a ON e.appointment_id = a.id
    ORDER BY e.created_at DESC
    LIMIT 5;
  `);
  console.log('[4/4] Recent telemetry feed:', recentFeedRes.rows.length, 'events found.');

  console.log('\nALL CLINICAL ANALYTICS QUERIES PASSED WITH ZERO ERRORS!');
  await pool.end();
}

verifyAnalytics().catch(err => {
  console.error('Analytics test failed:', err);
  process.exit(1);
});
