const { Pool } = require('pg');
const dbs = ['raazi_staging', 'neondb'];
const baseUri = (process.env.DATABASE_URI || '');

async function cleanTitles() {
  for (const db of dbs) {
    const pool = new Pool({ connectionString: baseUri + db + '?sslmode=require', ssl: { rejectUnauthorized: false } });
    await pool.query(`
      UPDATE clinic_sessions 
      SET doctor_name_snapshot = 'Dr Haroon Rashid'
      WHERE doctor_name_snapshot ILIKE '%Haroon Rashid%';
    `);
    await pool.query(`
      UPDATE clinic_sessions 
      SET doctor_name_snapshot = 'Dr Raffia Shahid'
      WHERE doctor_name_snapshot ILIKE '%Raffia Shahid%';
    `);
    console.log(`Cleaned parentheticals on ${db}`);
    await pool.end();
  }
}
cleanTitles().catch(console.error);

