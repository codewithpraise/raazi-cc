import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'
import '@/styles/globals.css'
import WebsiteContentStudio from '@/components/admin/WebsiteContentStudio'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Website Content Studio — Raazi CMS',
  description: 'Visual page-mirrored CMS interface for managing Raazi Hospital website content.',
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

export default async function ContentStudioPage() {
  const headers = await getHeaders()
  const payload = await getPayload({ config })

  // Verify authentication with Payload CMS
  let user: any = null
  try {
    const authResult = await payload.auth({ headers })
    user = authResult?.user
  } catch {}

  // Fallback: Verify staff token if payload.auth did not return user
  if (!user) {
    const secret = (process.env.PAYLOAD_SECRET || process.env.ADMIN_ACCESS_SECRET || '').trim()
    const cookieHeader = headers.get('cookie') || ''
    const match = cookieHeader.match(/raazi-staff-token=([^;]+)/)
    if (secret && match && match[1]) {
      const staffPayload = verifySignedStaffToken(decodeURIComponent(match[1]), secret)
      if (staffPayload && staffPayload.role) {
        user = {
          id: staffPayload.sub,
          name: staffPayload.name,
          email: staffPayload.email,
          role: staffPayload.role,
        }
      }
    }
  }

  if (!user) {
    // Preserve intended destination so that upon authentication, user directly lands on Visual CMS
    redirect('/raazi-operations/login?redirect=' + encodeURIComponent('/raazi-operations/content-studio'))
  }

  // Strict role firewall: schedule_manager is prohibited from website content studio
  if ((user as any)?.role === 'schedule_manager') {
    redirect('/raazi-operations/schedule-manager?denied=content-studio')
  }

  return (
    <div className="w-full h-screen max-h-screen overflow-hidden bg-[#070B14]">
      <WebsiteContentStudio />
    </div>
  )
}
