const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const csRes = await pool.query("SELECT COUNT(*) FROM clinic_sessions WHERE is_active = true");
  const slotsRes = await pool.query("SELECT COUNT(*) FROM appointment_slots");
  const futureSlotsRes = await pool.query("SELECT COUNT(*) FROM appointment_slots WHERE slot_date >= CURRENT_DATE AND status = 'available'");
  console.log('Active clinic_sessions:', csRes.rows[0].count);
  console.log('Total appointment_slots:', slotsRes.rows[0].count);
  console.log('Available future slots:', futureSlotsRes.rows[0].count);

  const deptsRes = await pool.query(`
    SELECT DISTINCT cs.department_name_snapshot, COUNT(s.id) as slot_count
    FROM clinic_sessions cs
    LEFT JOIN appointment_slots s ON s.session_id = cs.id AND s.slot_date >= CURRENT_DATE AND s.status = 'available'
    WHERE cs.is_active = true
    GROUP BY cs.department_name_snapshot
    ORDER BY slot_count DESC
  `);
  console.log('\nDepartment slots overview:');
  for (const row of deptsRes.rows) {
    console.log(`- ${row.department_name_snapshot}: ${row.slot_count} slots`);
  }

  await pool.end();
}

run().catch(console.error);

