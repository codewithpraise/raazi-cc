const { Pool } = require('pg');
const baseUri = (process.env.DATABASE_URI || '');
const dbs = ['raazi_staging', 'neondb', 'postgres'];

async function check() {
  for (const db of dbs) {
    try {
      const p = new Pool({ connectionString: baseUri + db + '?sslmode=require', ssl: { rejectUnauthorized: false } });
      const t = await p.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'");
      console.log('DB:', db, 'Tables count:', t.rows.length);
      const cols = await p.query("SELECT column_name FROM information_schema.columns WHERE table_name='clinic_sessions'");
      console.log('DB:', db, 'clinic_sessions cols:', cols.rows.map(r => r.column_name).includes('is_booking_enabled') ? 'HAS is_booking_enabled' : 'MISSING is_booking_enabled');
      const cs = await p.query("SELECT COUNT(1) FROM clinic_sessions");
      console.log('DB:', db, 'clinic_sessions count:', cs.rows[0].count);
      const slots = await p.query("SELECT COUNT(1) FROM appointment_slots");
      console.log('DB:', db, 'appointment_slots count:', slots.rows[0].count);
      await p.end();
    } catch(e) {
      console.log('DB:', db, 'Error:', e.message);
    }
  }
}
check();

