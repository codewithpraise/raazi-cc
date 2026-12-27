import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

export const dynamic = 'force-dynamic'

/**
 * Multi-PC reception terminal heartbeat (Next.js Node parity; production uses proxy.php).
 */
const memTerminals = new Map<string, { terminalId: string; counterLabel: string; buildingCode: string; staffName: string; role: string; activeTab: string; lastSeenMs: number }>()

export async function POST(req: NextRequest) {
  const staff = await getAuthenticatedStaff(req)
  if (!staff) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }
  const body = await req.json().catch(() => ({}))
  const now = Date.now()
  const tid = String(body.terminalId || `term-${staff.id}`).slice(0, 64)
  memTerminals.set(tid, {
    terminalId: tid,
    counterLabel: String(body.counterLabel || `${staff.name} PC`).slice(0, 64),
    buildingCode: String(body.buildingCode || 'ALL').toUpperCase().slice(0, 12),
    staffName: staff.name,
    role: staff.role,
    activeTab: String(body.activeTab || 'daily_roster').slice(0, 32),
    lastSeenMs: now,
  })
  for (const [k, v] of memTerminals.entries()) {
    if (now - v.lastSeenMs > 90_000) memTerminals.delete(k)
  }
  const list = Array.from(memTerminals.values()).map((t) => ({
    ...t,
    lastSeenAt: new Date(t.lastSeenMs).toISOString(),
  }))
  return NextResponse.json({
    success: true,
    onlineCount: list.length,
    terminals: list,
  })
}
