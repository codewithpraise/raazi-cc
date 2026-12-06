const { Pool } = require('pg');
const pool = new Pool({ 
  connectionString: (process.env.DATABASE_URI || ''), 
  ssl: { rejectUnauthorized: false } 
});

async function check() {
  const r = await pool.query(`
    SELECT cs.doctor_name_snapshot, COUNT(s.id) as slot_count
    FROM appointment_slots s
    JOIN clinic_sessions cs ON s.session_id = cs.id
    WHERE cs.department_name_snapshot ILIKE '%gyn%' OR cs.department_name_snapshot ILIKE '%maternity%'
    GROUP BY cs.doctor_name_snapshot
    ORDER BY slot_count DESC
  `);
  console.log('Gynecology doctor slots in raazi_staging now:', r.rows);
  await pool.end();
}

check().catch(console.error);
