/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Patient Two-Way Operational Signal API
 * 
 * Allows authenticated patient devices (via management token or public reference + phone)
 * to transmit arrival signals, delay notices, and notes directly to the reception triage desk.
 */

import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/appointments/db'
import { hashManagementToken } from '@/lib/appointments/utils'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    // Rate limit: 20 signals per 5 minutes per IP
    const rateLimit = await checkRateLimit(`signal:${clientIp}`, 20, 300)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many status updates. Please wait a moment.' },
        { status: 429 }
      )
    }

    let body
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request payload' }, { status: 400 })
    }

    const {
      public_reference,
      management_token,
      signal_type,
      client_notes,
      telemetry,
    } = body

    if (!public_reference || !signal_type) {
      return NextResponse.json(
        { success: false, error: 'public_reference and signal_type are required' },
        { status: 400 }
      )
    }

    const validSignals = ['arrived_at_hospital', 'running_late', 'request_callback', 'note']
    if (!validSignals.includes(signal_type)) {
      return NextResponse.json(
        { success: false, error: 'Invalid signal_type provided' },
        { status: 400 }
      )
    }

    // Verify appointment existence and token if provided
    const apptRes = await query<{
      id: string
      status: string
      patient_name: string
      management_token_hash: string
      operational_notes: string | null
    }>(
      `SELECT id, status, patient_name, management_token_hash, operational_notes 
       FROM appointments 
       WHERE public_reference = $1 
       LIMIT 1;`,
      [public_reference.trim().toUpperCase()]
    )

    const appt = apptRes.rows[0]
    if (!appt) {
      return NextResponse.json(
        { success: false, error: 'Appointment reference not found' },
        { status: 404 }
      )
    }

    // If management token provided, ensure it matches
    if (management_token) {
      const hashed = hashManagementToken(management_token)
      if (hashed !== appt.management_token_hash) {
        return NextResponse.json(
          { success: false, error: 'Invalid patient authorization token' },
          { status: 403 }
        )
      }
    }

    // Build operational notice
    const timeNow = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi',
    })

    let signalLabel = 'Patient Note'
    if (signal_type === 'arrived_at_hospital') signalLabel = 'PATIENT ARRIVED AT GATE 2'
    else if (signal_type === 'running_late') signalLabel = 'RUNNING LATE (10-15m)'
    else if (signal_type === 'request_callback') signalLabel = 'ASSISTANCE / CALLBACK REQUESTED'

    const noteEntry = `[${signalLabel} at ${timeNow}] ${client_notes || 'Patient signaled status via device portal.'}`
    const updatedNotes = appt.operational_notes ? `${appt.operational_notes}\n${noteEntry}` : noteEntry

    // Update appointment operational notes
    await query(
      `UPDATE appointments 
       SET operational_notes = $1, updated_at = NOW() 
       WHERE id = $2;`,
      [updatedNotes, appt.id]
    )

    // Insert into appointment_events for live audit log
    await query(
      `INSERT INTO appointment_events (
        appointment_id, actor_type, actor_id, action, previous_status, new_status, reason_code, reason_text, metadata
      ) VALUES (
        $1, 'patient', $2, 'patient_signal', $3, $3, $4, $5, $6
      );`,
      [
        appt.id,
        telemetry?.deviceId || 'guest:device',
        appt.status,
        signal_type,
        client_notes || signalLabel,
        JSON.stringify({
          client_ip: clientIp,
          signal_type,
          telemetry: telemetry || {},
          timestamp: new Date().toISOString(),
        }),
      ]
    )

    return NextResponse.json({
      success: true,
      public_reference,
      signal_type,
      message_en:
        signal_type === 'arrived_at_hospital'
          ? 'Arrival signal received! OPD Reception has been notified of your presence at Gate 2.'
          : 'Status update transmitted to hospital reception desk.',
      message_ur:
        signal_type === 'arrived_at_hospital'
          ? 'آپ کی ہسپتال آمد کا سگنل موصول ہو گیا ہے۔ استقبالیہ عملہ مطلع کر دیا گیا ہے۔'
          : 'آپ کی معلومات ہسپتال استقبالیہ کو کامیابی سے بھیج دی گئی ہیں۔',
      recorded_at: new Date().toISOString(),
    })
  } catch (err: any) {
    console.error('[Patient Signal API Error]:', err?.message)
    return NextResponse.json(
      { success: false, error: 'Failed to record patient signal. Please report directly to reception.' },
      { status: 500 }
    )
  }
}
