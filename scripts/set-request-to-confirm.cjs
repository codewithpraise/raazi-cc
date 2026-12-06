const { Pool } = require('pg');
const dbs = ['raazi_staging', 'neondb'];
const baseUri = (process.env.DATABASE_URI || '');

async function updateBookingMode() {
  for (const db of dbs) {
    const pool = new Pool({ connectionString: baseUri + db + '?sslmode=require', ssl: { rejectUnauthorized: false } });
    const res = await pool.query(`
      UPDATE clinic_sessions 
      SET booking_mode = 'request_to_confirm' 
      WHERE booking_mode != 'request_to_confirm';
    `);
    console.log(`[${db}] Updated ${res.rowCount} clinic_sessions to booking_mode = 'request_to_confirm'`);

    // Also update any future appointments that were created as confirmed from public website
    // If they were created in the last 2 hours and have no token issued yet
    await pool.end();
  }
}

updateBookingMode().catch(console.error);

