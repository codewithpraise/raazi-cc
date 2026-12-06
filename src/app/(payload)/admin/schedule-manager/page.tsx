import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'
import '@/styles/globals.css'
import DoctorScheduleManager from '@/components/admin/DoctorScheduleManager'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Doctor Schedule Manager — Raazi CMS',
  description: 'Manage doctor operating days, timings, and OPD clinic schedules in bulk.',
  robots: {
    index: false,
    follow: false,
  },
}

function verifySignedStaffToken(token: string, secret: string) {
  try {
    const parts = token.split('.')
    if (parts.length !== 2) return null
    const [payloadB64, sig] = parts
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64!).digest('base64url')
    const sigBuf = Buffer.from(sig!)
    const expBuf = Buffer.from(expectedSig)
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null
    const json = JSON.parse(Buffer.from(payloadB64!, 'base64url').toString('utf8'))
    if (json.exp && json.exp * 1000 < Date.now()) return null
    return json
  } catch {
    return null
  }
}

export default async function ScheduleManagerPage() {
  const headers = await getHeaders()
  const payload = await getPayload({ config })

  // 1. Primary verification with Payload CMS native auth
  let user: any = null
  try {
    const authResult = await payload.auth({ headers })
    user = authResult?.user
  } catch {}

  // 2. Resilient Fallback: check cryptographically signed staff token from cookies
  if (!user) {
    const secret = (process.env.PAYLOAD_SECRET || process.env.ADMIN_ACCESS_SECRET || '').trim()
    const cookieHeader = headers.get('cookie') || ''
    const match = cookieHeader.match(/raazi-staff-token=([^;]+)/)
    if (secret && match && match[1]) {
      const staffPayload = verifySignedStaffToken(decodeURIComponent(match[1]), secret)
      if (staffPayload && staffPayload.role) {
        user = {
          id: staffPayload.sub,
          name: staffPayload.name || 'Staff Member',
          email: staffPayload.email,
          role: staffPayload.role,
        }
      }
    }
  }

  const allowedRoles = ['schedule_manager', 'super_admin', 'content_admin', 'editor']
  if (!user || !allowedRoles.includes(user.role)) {
    redirect('/raazi-operations/login')
  }

  return (
    <main className="w-full min-h-screen bg-[#0F1117]">
      <DoctorScheduleManager
        currentUser={{
          name: (user as any).name || (user as any).email || 'Staff Member',
          email: (user as any).email,
          role: (user as any).role,
        }}
      />
    </main>
  )
}
