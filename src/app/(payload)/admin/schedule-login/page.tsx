import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'
import '@/styles/globals.css'
import { ScheduleLoginClient } from '@/components/admin/ScheduleLoginClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Consultant Schedule Portal Login — Raazi Hospital',
  description: 'Authorized login portal for doctor OPD clinic rosters and operating days management.',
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

interface ScheduleLoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function ScheduleLoginPage({ searchParams }: ScheduleLoginPageProps) {
  const resolvedSearchParams = await searchParams
  const redirectTarget = typeof resolvedSearchParams?.redirect === 'string'
    ? resolvedSearchParams.redirect
    : typeof resolvedSearchParams?.from === 'string'
    ? resolvedSearchParams.from
    : null

  const headers = await getHeaders()
  const payload = await getPayload({ config })

  // If already authenticated with privileges, redirect directly to intended destination
  let user: any = null
  try {
    const authResult = await payload.auth({ headers })
    user = authResult?.user
  } catch {}

  if (!user) {
    const secret = (process.env.PAYLOAD_SECRET || process.env.ADMIN_ACCESS_SECRET || '').trim()
    const cookieHeader = headers.get('cookie') || ''
    const match = cookieHeader.match(/raazi-staff-token=([^;]+)/)
    if (secret && match && match[1]) {
      const staffPayload = verifySignedStaffToken(decodeURIComponent(match[1]), secret)
      if (staffPayload && staffPayload.role) {
        user = { role: staffPayload.role }
      }
    }
  }

  const allowedRoles = ['schedule_manager', 'super_admin', 'content_admin', 'editor']
  if (user && allowedRoles.includes(user.role)) {
    if (redirectTarget && (redirectTarget.startsWith('/admin') || redirectTarget.startsWith('/raazi-operations') || redirectTarget.startsWith('/portal') || redirectTarget.startsWith('/clinical-reception-portal'))) {
      if (redirectTarget.includes('content-studio') && user.role === 'schedule_manager') {
        redirect('/raazi-operations/schedule-manager?denied=content-studio')
      }
      const finalRedirect = redirectTarget.startsWith('/admin')
        ? redirectTarget.replace(/^\/admin/, '/raazi-operations')
        : redirectTarget
      redirect(finalRedirect)
    }
    redirect('/raazi-operations/schedule-manager')
  }

  return <ScheduleLoginClient redirectTarget={redirectTarget} />
}

