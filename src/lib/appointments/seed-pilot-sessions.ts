/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Fast Batch Seeding of Approved Pilot Clinic Sessions & Discrete Slots
 */

try {
  process.loadEnvFile?.('.env.local')
} catch {}
try {
  process.loadEnvFile?.('.env')
} catch {}

import { query, withTransaction } from './db'

export async function seedPilotSessionsAndSlots() {
  console.log('[Appointment Seeder] Seeding default appointment types...')

  await withTransaction(async (client) => {
    // 1. Appointment Types
    await client.query(`
      INSERT INTO appointment_types (code, name_en, name_ur, default_duration_minutes, booking_mode, advance_horizon_days, min_notice_hours)
      VALUES 
        ('opd_consultation', 'OPD Specialist Consultation', 'او پی ڈی اسپیشلسٹ معائنہ', 15, 'request_to_confirm', 14, 2),
        ('follow_up', 'Follow-up Consultation', 'فالو اپ معائنہ', 15, 'request_to_confirm', 14, 2)
      ON CONFLICT (code) DO UPDATE 
      SET 
        name_en = EXCLUDED.name_en,
        name_ur = EXCLUDED.name_ur,
        updated_at = NOW();
    `)

    const typeRes = await client.query(`SELECT id FROM appointment_types WHERE code = 'opd_consultation' LIMIT 1;`)
    const opdTypeId = typeRes.rows[0]!.id

    // 2. Pilot Clinic Sessions
    const sessions = [
      {
        session_code: 'PILOT-CARDIO-01',
        doctor_id: null,
        doctor_name: 'Dr. Tahir Naveed (Consultant Cardiologist)',
        department_id: 1,
        department_name: 'Cardiology',
        facility_id: 1,
        facility_name: 'Al-Khidmat Raazi Hospital Rawalpindi',
        day_of_week: 1, // Monday
        start_time: '10:00:00',
        end_time: '13:00:00',
        slot_duration: 15,
        capacity_per_slot: 1,
        booking_mode: 'request_to_confirm',
      },
      {
        session_code: 'PILOT-PEDIA-01',
        doctor_id: null,
        doctor_name: 'Dr. Sumaira Farooq (Consultant Pediatrician)',
        department_id: 2,
        department_name: 'Pediatrics',
        facility_id: 1,
        facility_name: 'Al-Khidmat Raazi Hospital Rawalpindi',
        day_of_week: 2, // Tuesday
        start_time: '09:00:00',
        end_time: '12:00:00',
        slot_duration: 15,
        capacity_per_slot: 1,
        booking_mode: 'request_to_confirm',
      },
      {
        session_code: 'PILOT-GYNAE-01',
        doctor_id: null,
        doctor_name: 'Dr. Farzana Kausar (Consultant Gynecologist)',
        department_id: 3,
        department_name: 'Gynecology & Obstetrics',
        facility_id: 1,
        facility_name: 'Al-Khidmat Raazi Hospital Rawalpindi',
        day_of_week: 3, // Wednesday
        start_time: '11:00:00',
        end_time: '14:00:00',
        slot_duration: 15,
        capacity_per_slot: 1,
        booking_mode: 'request_to_confirm',
      },
    ]

    const allSlots: Array<{
      sessionId: number
      dateStr: string
      startTime: string
      endTime: string
      capacity: number
    }> = []

    for (const s of sessions) {
      const sessRes = await client.query(
        `
        INSERT INTO clinic_sessions (
          session_code, doctor_id, doctor_name_snapshot, department_id, department_name_snapshot,
          facility_id, facility_name_snapshot, appointment_type_id, day_of_week,
          start_time, end_time, slot_duration_minutes, capacity_per_slot, booking_mode,
          status, is_active, approval_status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'scheduled', true, 'PENDING CLIENT APPROVAL'
        )
        ON CONFLICT (session_code) DO UPDATE
        SET 
          doctor_name_snapshot = EXCLUDED.doctor_name_snapshot,
          department_name_snapshot = EXCLUDED.department_name_snapshot,
          start_time = EXCLUDED.start_time,
          end_time = EXCLUDED.end_time,
          updated_at = NOW()
        RETURNING id;
        `,
        [
          s.session_code,
          s.doctor_id,
          s.doctor_name,
          s.department_id,
          s.department_name,
          s.facility_id,
          s.facility_name,
          opdTypeId,
          s.day_of_week,
          s.start_time,
          s.end_time,
          s.slot_duration,
          s.capacity_per_slot,
          s.booking_mode,
        ]
      )

      const sessionId = sessRes.rows[0]!.id

      // Calculate slots for next 14 days
      const now = new Date()
      for (let dayOffset = 1; dayOffset <= 14; dayOffset++) {
        const targetDate = new Date(now)
        targetDate.setDate(now.getDate() + dayOffset)

        const dateStr = targetDate.toISOString().split('T')[0]! // YYYY-MM-DD
        const [startH, startM] = s.start_time.split(':').map(Number)
        const [endH, endM] = s.end_time.split(':').map(Number)

        let currentSlotStart = new Date(targetDate)
        currentSlotStart.setHours(startH!, startM!, 0, 0)

        const sessionEnd = new Date(targetDate)
        sessionEnd.setHours(endH!, endM!, 0, 0)

        while (currentSlotStart.getTime() + s.slot_duration * 60 * 1000 <= sessionEnd.getTime()) {
          const currentSlotEnd = new Date(currentSlotStart.getTime() + s.slot_duration * 60 * 1000)

          allSlots.push({
            sessionId,
            dateStr,
            startTime: currentSlotStart.toISOString(),
            endTime: currentSlotEnd.toISOString(),
            capacity: s.capacity_per_slot,
          })

          currentSlotStart = currentSlotEnd
        }
      }
    }

    // 3. Fast Batch Multi-Row Insertion
    if (allSlots.length > 0) {
      console.log(`[Appointment Seeder] Batch inserting ${allSlots.length} slots...`)
      const chunkSize = 100
      for (let i = 0; i < allSlots.length; i += chunkSize) {
        const chunk = allSlots.slice(i, i + chunkSize)
        const valueClauses: string[] = []
        const params: any[] = []

        chunk.forEach((slot, idx) => {
          const offset = idx * 5
          valueClauses.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, 0, 'available')`)
          params.push(slot.sessionId, slot.dateStr, slot.startTime, slot.endTime, slot.capacity)
        })

        await client.query(
          `
          INSERT INTO appointment_slots (
            session_id, slot_date, start_time, end_time, capacity, booked_count, status
          ) VALUES ${valueClauses.join(', ')}
          ON CONFLICT (session_id, slot_date, start_time) DO NOTHING;
          `,
          params
        )
      }
    }
  })

  console.log('[Appointment Seeder] Batch seeding completed successfully.')
}

if (process.argv[1]?.includes('seed-pilot-sessions')) {
  seedPilotSessionsAndSlots()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err)
      process.exit(1)
    })
}
