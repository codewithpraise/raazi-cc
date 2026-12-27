import { NextRequest, NextResponse } from 'next/server'
import { DEFAULT_TOKEN_CONFIG } from '@/lib/appointments/buildings-types'

export const dynamic = 'force-dynamic'

/**
 * Public anonymized TV Waiting-Room Queue Board fallback route (Next.js dev/Node parity).
 * Production cPanel serves this via public/api/proxy.php with real live bookings.
 * STRICT PRIVACY: Never returns patient names, CNICs, phones, MR numbers, or addresses.
 */
export async function GET(req: NextRequest) {
  const building = (req.nextUrl.searchParams.get('building') || 'ALL').toUpperCase()
  return NextResponse.json({
    success: true,
    building,
    date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date()),
    storeVersion: 0,
    tokenConfig: {
      mode: DEFAULT_TOKEN_CONFIG.mode,
      buildings: DEFAULT_TOKEN_CONFIG.buildings.filter((b) => b.enabled).map((b) => ({
        code: b.code,
        prefix: b.prefix,
        nameEn: b.nameEn,
        nameUr: b.nameUr,
      })),
    },
    nowCalling: [],
    waiting: [],
    delays: [],
    updatedAt: new Date().toISOString(),
  })
}
