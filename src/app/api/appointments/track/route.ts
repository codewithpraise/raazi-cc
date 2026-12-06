/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Patient Status Tracking & Digital Verification Pass API
 */

import { NextRequest, NextResponse } from 'next/server'
import { trackBooking, AppointmentError } from '@/lib/appointments/booking-service'
import { checkRateLimit } from '@/lib/appointments/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    const rateLimit = await checkRateLimit(`track_get:${clientIp}`, 60, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many status inquiries. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
      )
    }

    const { searchParams } = new URL(request.url)
    const ref = searchParams.get('ref')?.trim().toUpperCase()
    const phone = searchParams.get('phone')?.trim()
    const token = searchParams.get('token')?.trim()

    if (!ref) {
      return NextResponse.json(
        { success: false, error: 'Appointment reference code is required.' },
        { status: 400 }
      )
    }

    if (!phone && !token) {
      return NextResponse.json(
        { success: false, error: 'Phone number or management token is required for verification.' },
        { status: 400 }
      )
    }

    const appt = await trackBooking(ref, { phone, token })
    if (!appt) {
      return NextResponse.json(
        {
          success: false,
          error: 'No appointment found matching this reference code and phone verification.',
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      appointment: appt,
    })
  } catch (err: any) {
    if (err instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, error: err.message, code: err.code },
        { status: err.statusCode }
      )
    }
    console.error('Tracking API error:', err)
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred while looking up appointment.' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp = forwardedFor ? forwardedFor.split(',')[0]!.trim() : '127.0.0.1'

    const rateLimit = await checkRateLimit(`track_post:${clientIp}`, 60, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many status inquiries. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.resetInSeconds) } }
      )
    }

    let body: any
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON request' }, { status: 400 })
    }

    const ref = body?.ref?.trim().toUpperCase()
    const phone = body?.phone?.trim()
    const token = body?.token?.trim()

    if (!ref) {
      return NextResponse.json(
        { success: false, error: 'Appointment reference code is required.' },
        { status: 400 }
      )
    }

    if (!phone && !token) {
      return NextResponse.json(
        { success: false, error: 'Phone number or management token is required for verification.' },
        { status: 400 }
      )
    }

    const appt = await trackBooking(ref, { phone, token })
    if (!appt) {
      return NextResponse.json(
        {
          success: false,
          error: 'No appointment found matching this reference code and phone verification.',
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      appointment: appt,
    })
  } catch (err: any) {
    if (err instanceof AppointmentError) {
      return NextResponse.json(
        { success: false, error: err.message, code: err.code },
        { status: err.statusCode }
      )
    }
    console.error('Tracking API error:', err)
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred while looking up appointment.' },
      { status: 500 }
    )
  }
}
