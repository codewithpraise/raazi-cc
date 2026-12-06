const { Pool } = require('pg');
const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const connStr = env.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

async function main() {
  const ids = [105, 124, 153, 154, 156];
  for (const id of ids) {
    const docRes = await pool.query('SELECT id, slug FROM doctors WHERE id = $1', [id]);
    const shiftRes = await pool.query('SELECT * FROM doctors_opd_schedule WHERE _parent_id = $1', [id]);
    const csRes = await pool.query('SELECT * FROM clinic_sessions WHERE doctor_id = $1', [id]);
    console.log(`Doctor #${id} (${docRes.rows[0]?.slug}): shifts=${shiftRes.rows.length}, clinic_sessions=${csRes.rows.length}`);
    if (shiftRes.rows.length > 0) {
      console.log('  shift:', shiftRes.rows[0]);
    }
  }
  await pool.end();
}

main().catch(console.error);

