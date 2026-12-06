import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function clearCookiesAndRedirect(url: string) {
  const response = NextResponse.redirect(new URL(url, 'http://localhost:3000'))
  response.cookies.set('raazi-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('payload-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi-staff-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  return response
}

export async function POST(req: NextRequest) {
  const response = NextResponse.json({
    success: true,
    redirectTo: '/raazi-operations/login',
  })

  response.cookies.set('raazi-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('payload-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi-staff-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi_admin_gate_session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi_staff_gate_session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })

  return response
}

export async function GET(req: NextRequest) {
  const loginUrl = new URL('/raazi-operations/login', req.url)
  const response = NextResponse.redirect(loginUrl)

  response.cookies.set('raazi-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('payload-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi-staff-token', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi_admin_gate_session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })
  response.cookies.set('raazi_staff_gate_session', '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
  })

  return response
}

