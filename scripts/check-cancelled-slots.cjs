const { Pool } = require('pg');
const pool = new Pool({ 
  connectionString: (process.env.DATABASE_URI || ''), 
  ssl: { rejectUnauthorized: false } 
});

async function check() {
  // Check slots that have booked_count > 0
  const bookedSlots = await pool.query(`
    SELECT s.id, s.slot_date, s.start_time, s.booked_count, s.status,
           (SELECT count(*) FROM appointments a WHERE a.slot_id = s.id AND a.status IN ('confirmed', 'pending_confirmation', 'checked_in')) as active_appts,
           (SELECT count(*) FROM appointments a WHERE a.slot_id = s.id AND a.status IN ('cancelled_by_patient', 'cancelled_by_staff', 'cancelled_by_clinic', 'rejected')) as cancelled_appts
    FROM appointment_slots s
    WHERE s.booked_count > 0 OR s.status != 'available'
  `);
  console.log('Booked slots on raazi_staging:', bookedSlots.rows);

  // If any slot has active_appts = 0 and booked_count > 0, fix it!
  const fixed = await pool.query(`
    UPDATE appointment_slots s
    SET booked_count = 0, status = 'available', updated_at = NOW()
    WHERE (s.booked_count > 0 OR s.status = 'booked')
      AND NOT EXISTS (
        SELECT 1 FROM appointments a 
        WHERE (a.slot_id = s.id OR (a.session_id = s.session_id AND a.appointment_date = s.slot_date AND a.start_time = s.start_time))
          AND a.status IN ('confirmed', 'pending_confirmation', 'checked_in')
      );
  `);
  console.log('Re-opened slots with only cancelled bookings:', fixed.rowCount);

  await pool.end();
}

check().catch(console.error);

