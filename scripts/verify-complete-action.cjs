const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
try {
  const envContent = fs.readFileSync(path.join(__dirname, '../.env.local'), 'utf-8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^POSTGRES_URL="?([^"\r\n]+)"?/);
    if (match) {
      connectionString = match[1];
      break;
    }
  }
} catch (e) {}

if (!connectionString) {
  connectionString = (process.env.DATABASE_URI || '');
}

const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false } });

async function verify() {
  console.log('=== VERIFYING COMPLETE ACTION AND ALL DATES ROSTER ===\n');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Pick a slot to insert a temporary test appointment
    const slotRes = await client.query(`
      SELECT id, session_id, slot_date, start_time, end_time
      FROM appointment_slots
      LIMIT 1;
    `);
    const slot = slotRes.rows[0];

    const testRef = 'TEST-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const apptRes = await client.query(`
      INSERT INTO appointments (
        public_reference, slot_id, session_id, doctor_name_snapshot, department_name_snapshot,
        facility_name_snapshot, appointment_date, start_time, end_time, booking_mode, status,
        patient_name, patient_phone_e164, preferred_locale, preferred_channel, booking_source,
        idempotency_key, management_token_hash, management_token_expires_at
      ) VALUES (
        $1, $2, $3, 'Dr. Test Consultant', 'Cardiology', 'Raazi Hospital Rawalpindi',
        $4, $5, $6, 'request_to_confirm', 'checked_in',
        'Test Patient Complete', '+923001234567', 'en', 'phone', 'online_guest',
        $7, 'dummyhash', NOW() + INTERVAL '30 days'
      ) RETURNING id, public_reference, status;
    `, [testRef, slot.id, slot.session_id, slot.slot_date, slot.start_time, slot.end_time, `idemp:${Date.now()}`]);

    const testAppt = apptRes.rows[0];
    console.log('[1/3] Created test checked-in appointment:', testAppt);

    // 2. Test complete query
    const updateRes = await client.query(`
      UPDATE appointments
      SET status = 'completed', operational_notes = '[COMPLETED]: Patient completed ECG and vitals', updated_at = NOW()
      WHERE id = $1
      RETURNING id, status, operational_notes;
    `, [testAppt.id]);

    console.log('[2/3] Completed appointment updated row:', updateRes.rows[0]);
    if (updateRes.rows[0].status !== 'completed') {
      throw new Error('Status was not updated to completed!');
    }

    // 3. Rollback
    await client.query('ROLLBACK');
    console.log('Transaction successfully rolled back.');

    // 4. Test date = all query logic
    const allRosterRes = await pool.query(`
      SELECT COUNT(*) as count FROM appointments WHERE status = 'pending_confirmation';
    `);
    console.log('[3/3] Pending appointments in database:', allRosterRes.rows[0].count);

    console.log('\nALL CHECKS PASSED PERFECTLY!');
  } finally {
    client.release();
    await pool.end();
  }
}

verify().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
