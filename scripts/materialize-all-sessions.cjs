const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  console.log('Fetching all active, approved clinic sessions...');
  const res = await pool.query(`
    SELECT * FROM clinic_sessions 
    WHERE is_active = true 
      AND schedule_status = 'approved' 
      AND approval_status = 'APPROVED'
    ORDER BY id ASC
  `);

  console.log(`Found ${res.rows.length} active sessions to materialize.`);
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

      const dateStr = targetDate.toISOString().split('T')[0];

      // Check effective dates
      if (session.effective_from) {
        const effFrom = new Date(session.effective_from).toISOString().split('T')[0];
        if (dateStr < effFrom) continue;
      }
      if (session.effective_to) {
        const effTo = new Date(session.effective_to).toISOString().split('T')[0];
        if (dateStr > effTo) continue;
      }

      const y = targetDate.getFullYear();
      const m = targetDate.getMonth();
      const d = targetDate.getDate();

      const slotStartTime = new Date(y, m, d, startH, startM, 0, 0);
      const sessionEndTime = new Date(y, m, d, endH, endM, 0, 0);

      let curr = new Date(slotStartTime);
      while (curr.getTime() + duration * 60 * 1000 <= sessionEndTime.getTime()) {
        const next = new Date(curr.getTime() + duration * 60 * 1000);
        const genKey = `sess_${session.id}_d_${dateStr}_t_${curr.toTimeString().slice(0, 8)}`;

        allSlots.push({
          sessionId: session.id,
          slotDate: dateStr,
          startTime: curr.toISOString(),
          endTime: next.toISOString(),
          capacity,
          generationKey: genKey,
        });

        curr = next;
      }
    }
  }

  console.log(`Prepared ${allSlots.length} slots in memory. Inserting in fast batches of 400...`);

  const BATCH_SIZE = 400;
  let inserted = 0;

  for (let i = 0; i < allSlots.length; i += BATCH_SIZE) {
    const chunk = allSlots.slice(i, i + BATCH_SIZE);
    const values = [];
    const params = [];

    chunk.forEach((slot, idx) => {
      const offset = idx * 6;
      values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, 0, 'available', $${offset + 6})`);
      params.push(slot.sessionId, slot.slotDate, slot.startTime, slot.endTime, slot.capacity, slot.generationKey);
    });

    const sql = `
      INSERT INTO appointment_slots (
        session_id, slot_date, start_time, end_time, capacity, booked_count, status, generation_key
      ) VALUES ${values.join(', ')}
      ON CONFLICT (session_id, slot_date, start_time) DO UPDATE 
      SET 
        capacity = GREATEST(appointment_slots.booked_count, EXCLUDED.capacity),
        generation_key = EXCLUDED.generation_key,
        updated_at = NOW()
      WHERE appointment_slots.status != 'booked' AND appointment_slots.status != 'blocked'
    `;

    await pool.query(sql, params);
    inserted += chunk.length;
    process.stdout.write(`\rProgress: ${inserted} / ${allSlots.length} slots processed...`);
  }

  console.log('\nAll batches inserted successfully!');

  // Check department distribution
  const dist = await pool.query(`
    SELECT cs.department_name_snapshot, COUNT(s.id) as slot_count
    FROM appointment_slots s
    JOIN clinic_sessions cs ON s.session_id = cs.id
    WHERE s.slot_date >= CURRENT_DATE AND s.status = 'available'
    GROUP BY cs.department_name_snapshot
    ORDER BY slot_count DESC
  `);

  console.log('\nFuture available slots by department:');
  for (const row of dist.rows) {
    console.log(`- ${row.department_name_snapshot}: ${row.slot_count} slots`);
  }

  await pool.end();
}

run().catch(console.error);
