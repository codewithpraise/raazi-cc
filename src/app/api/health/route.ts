import { NextResponse } from 'next/server'

// Track process startup timestamp
const SERVER_BOOT_TIME = Date.now()

export async function GET() {
  const uptimeSeconds = Math.floor((Date.now() - SERVER_BOOT_TIME) / 1000)

  return NextResponse.json(
    {
      status: 'healthy',
      service: 'raazi-hospital-platform',
      version: '1.0.0',
      uptimeSeconds,
      timestamp: new Date().toISOString(),
      databaseHost: process.env.DATABASE_URI ? new URL(process.env.DATABASE_URI).host : 'none',
      databaseName: process.env.DATABASE_URI ? new URL(process.env.DATABASE_URI).pathname.slice(1) : 'none',
      security: {
        hsts: true,
        csp: true,
        rateLimiting: true,
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
      },
    }
  )
}
