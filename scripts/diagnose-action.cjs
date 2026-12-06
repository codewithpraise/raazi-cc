const { Pool } = require('pg');
const STAGING_URL = (process.env.DATABASE_URI || '');
const pool = new Pool({ connectionString: STAGING_URL });
async function check() {
  const evtCols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='appointment_events'");
  console.log('appointment_events columns:', evtCols.rows);
  const appt = await pool.query("SELECT * FROM appointments WHERE status = 'pending_confirmation' LIMIT 1");
  console.log('Testing with appt:', appt.rows[0]?.id, appt.rows[0]?.public_reference);
  if (appt.rows[0]) {
    try {
      // Test update that confirmBooking does:
      const resConf = await pool.query(`
        UPDATE appointments
        SET 
          status = 'confirmed',
          operational_notes = COALESCE($2, operational_notes),
          updated_at = NOW()
        WHERE id = $1
        RETURNING *;
      `, [appt.rows[0].id, 'Test Note']);
      console.log('Confirm update succeeded:', resConf.rows[0]?.status);

      // Test appointment_events insert:
      await pool.query(`
        INSERT INTO appointment_events (
          appointment_id, actor_type, actor_id, action, previous_status, new_status, metadata
        ) VALUES ($1, 'staff', $2, 'confirmed', 'pending_confirmation', 'confirmed', $3);
      `, [appt.rows[0].id, 'Operator 1', JSON.stringify({ staff_role: 'reception', notes: 'Test' })]);
      console.log('Event insert succeeded');

      // Test notification_outbox insert:
      await pool.query(`
        INSERT INTO notification_outbox (
          appointment_id, event_type, channel, recipient, template_name, locale, payload, idempotency_key, status
        ) VALUES ($1, 'booking_confirmed', $2, $3, 'booking_confirmed', $4, $5, $6, $7)
        ON CONFLICT (idempotency_key) DO NOTHING;
      `, [
        appt.rows[0].id,
        'sms',
        appt.rows[0].patient_phone_e164,
        appt.rows[0].preferred_locale,
        JSON.stringify({ test: 123 }),
        `outbox:${appt.rows[0].id}:test_conf`,
        'queued'
      ]);
      console.log('Notification outbox insert succeeded');
    } catch (err) {
      console.error('Update FAILED with error:', err.message);
    }
  }
  await pool.end();
}
check().catch(console.error);
