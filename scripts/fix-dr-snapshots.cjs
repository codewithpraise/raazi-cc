const { Pool } = require('pg');

const dbs = [
  'raazi_staging',
  'neondb'
];
const baseUri = (process.env.DATABASE_URI || '');

async function fixBoth() {
  for (const db of dbs) {
    console.log(`\n=== Checking & Fixing ${db} ===`);
    const pool = new Pool({ connectionString: baseUri + db + '?sslmode=require', ssl: { rejectUnauthorized: false } });
    
    // Check how many have Dr. or generic name
    const countRes = await pool.query(`
      SELECT COUNT(*) 
      FROM clinic_sessions cs
      WHERE TRIM(cs.doctor_name_snapshot) IN ('Dr.', 'Dr', 'Doctor', '') OR cs.doctor_name_snapshot IS NULL
    `);
    console.log(`[${db}] Sessions with generic/empty doctor_name_snapshot: ${countRes.rows[0].count}`);

    // Update clinic_sessions with real doctor name from doctors_locales (en)
    const updateRes = await pool.query(`
      UPDATE clinic_sessions cs
      SET doctor_name_snapshot = TRIM(dl.name)
      FROM doctors_locales dl
      WHERE cs.doctor_id = dl._parent_id 
        AND dl._locale = 'en'
        AND dl.name IS NOT NULL 
        AND TRIM(dl.name) != ''
        AND (TRIM(cs.doctor_name_snapshot) IN ('Dr.', 'Dr', 'Doctor', '') OR cs.doctor_name_snapshot IS NULL);
    `);
    console.log(`[${db}] Updated clinic_sessions doctor_name_snapshot rows: ${updateRes.rowCount}`);

    // Also check if any appointments table has doctor_name_snapshot = 'Dr.'
    const apptCheck = await pool.query(`
      SELECT COUNT(*) FROM appointments WHERE TRIM(doctor_name_snapshot) IN ('Dr.', 'Dr', '')
    `);
    console.log(`[${db}] Appointments with generic doctor_name_snapshot: ${apptCheck.rows[0].count}`);

    // Check remaining clinic_sessions with Dr.
    const remaining = await pool.query(`
      SELECT DISTINCT cs.doctor_id, cs.doctor_name_snapshot
      FROM clinic_sessions cs
      WHERE TRIM(cs.doctor_name_snapshot) IN ('Dr.', 'Dr', '')
    `);
    console.log(`[${db}] Remaining generic sessions:`, remaining.rows);

    await pool.end();
  }
}

fixBoth().catch(console.error);

