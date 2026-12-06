const { Pool } = require('pg');

const stagingUri = (process.env.DATABASE_URI || '');
const pool = new Pool({ connectionString: stagingUri, ssl: { rejectUnauthorized: false } });

function formatDateOnly(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function main() {
  console.log('--- MIGRATING RAAZI_STAGING ---');
  
  // 1. Add column if not exists
  await pool.query(`
    ALTER TABLE clinic_sessions 
    ADD COLUMN IF NOT EXISTS is_booking_enabled BOOLEAN NOT NULL DEFAULT true;
  `);
  console.log('Added is_booking_enabled column to clinic_sessions on raazi_staging.');

  // 2. Add index
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_clinic_sessions_booking_enabled 
    ON clinic_sessions(doctor_id, is_booking_enabled);
  `);
  console.log('Added idx_clinic_sessions_booking_enabled index.');

  // 3. Fetch all active sessions
  const res = await pool.query(`
    SELECT * FROM clinic_sessions 
    WHERE is_active = true 
      AND schedule_status = 'approved' 
      AND approval_status = 'APPROVED'
    ORDER BY id ASC
  `);
  console.log(`Found ${res.rows.length} active approved sessions on raazi_staging.`);

  const horizonDays = 14;
  const now = new Date();
  const allSlots = [];

  for (const session of res.rows) {
    const [startH, startM] = session.start_time.split(':').map(Number);
    const [endH, endM] = session.end_time.split(':').map(Number);
    const duration = session.slot_duration_minutes || 15;
    const capacity = session.capacity_per_slot || 1;

    for (let dayOffset = 0; dayOffset <= horizonDays; dayOffset++) {
      const targetDate = new Date(now);
      targetDate.setDate(now.getDate() + dayOffset);

      if (targetDate.getDay() !== session.day_of_week) continue;

      const dateStr = formatDateOnly(targetDate);
      const effFrom = formatDateOnly(session.effective_from);
      const effTo = formatDateOnly(session.effective_to);

      if (effFrom && dateStr < effFrom) continue;
      if (effTo && dateStr > effTo) continue;

      let slotStart = new Date(targetDate);
      slotStart.setHours(startH, startM, 0, 0);

      const sessionEnd = new Date(targetDate);
      sessionEnd.setHours(endH, endM, 0, 0);

      while (slotStart.getTime() + duration * 60 * 1000 <= sessionEnd.getTime()) {
        const slotEnd = new Date(slotStart.getTime() + duration * 60 * 1000);
        const genKey = `sess_${session.id}_d_${dateStr}_t_${slotStart.toTimeString().slice(0, 8)}`;

        allSlots.push({
          sessionId: session.id,
          dateStr,
          startTime: slotStart.toISOString(),
          endTime: slotEnd.toISOString(),
          capacity,
          bookedCount: 0,
          status: 'available',
          genKey
        });

        slotStart = slotEnd;
      }
    }
  }

  console.log(`Generated ${allSlots.length} slot records to insert into raazi_staging.`);

  // Chunked batch insertion
  const CHUNK_SIZE = 300;
  let insertedTotal = 0;

  for (let i = 0; i < allSlots.length; i += CHUNK_SIZE) {
    const chunk = allSlots.slice(i, i + CHUNK_SIZE);
    
    const valueClauses = [];
    const params = [];
    let pIdx = 1;

    for (const s of chunk) {
      valueClauses.push(`($${pIdx}, $${pIdx+1}, $${pIdx+2}, $${pIdx+3}, $${pIdx+4}, $${pIdx+5}, $${pIdx+6}, $${pIdx+7})`);
      params.push(s.sessionId, s.dateStr, s.startTime, s.endTime, s.capacity, s.bookedCount, s.status, s.genKey);
      pIdx += 8;
    }

    const query = `
      INSERT INTO appointment_slots (
        session_id, slot_date, start_time, end_time, capacity, booked_count, status, generation_key
      )
      VALUES ${valueClauses.join(',\n')}
      ON CONFLICT (session_id, slot_date, start_time) DO UPDATE
      SET capacity = GREATEST(appointment_slots.booked_count, EXCLUDED.capacity),
          generation_key = EXCLUDED.generation_key,
          updated_at = NOW()
      WHERE appointment_slots.status != 'booked' AND appointment_slots.status != 'blocked'
    `;

    const r = await pool.query(query, params);
    insertedTotal += r.rowCount;
    if ((i / CHUNK_SIZE) % 10 === 0 || i + CHUNK_SIZE >= allSlots.length) {
      console.log(`Processed ${Math.min(i + CHUNK_SIZE, allSlots.length)}/${allSlots.length} slots...`);
    }
  }

  const finalSlots = await pool.query('SELECT COUNT(1) FROM appointment_slots');
  console.log(`raazi_staging total appointment_slots now: ${finalSlots.rows[0].count}`);

  await pool.end();
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
