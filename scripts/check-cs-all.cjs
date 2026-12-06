const { Pool } = require('pg');
const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const connStr = env.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

async function main() {
  // Let's check all columns in clinic_sessions
  const cols = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'clinic_sessions'
  `);
  console.log('Columns in clinic_sessions:', cols.rows.map(c => `${c.column_name} (${c.data_type})`));

  // Let's check all sessions in clinic_sessions
  const allSessions = await pool.query('SELECT id, doctor_id, doctor_name_snapshot, approval_status, schedule_status, is_active FROM clinic_sessions');
  console.log(`Total sessions in clinic_sessions table: ${allSessions.rows.length}`);
  const uniqueDocIds = [...new Set(allSessions.rows.map(s => s.doctor_id))];
  console.log(`Unique doctor_ids in clinic_sessions: ${uniqueDocIds.length}`);

  await pool.end();
}

main().catch(console.error);

