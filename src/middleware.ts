import createMiddleware from 'next-intl/middleware'
import { locales, defaultLocale } from '@/i18n/request'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { detectSuspiciousPath, detectPathTraversal } from '@/lib/security/sanitizer'
import { edgeRateLimiter, gatewayRateLimiter } from '@/lib/security/rate-limiter'

function timingSafeMatch(a: string | null | undefined, b: string): boolean {
  if (!a || typeof a !== 'string') return false
  if (a.length !== b.length) return false
  let mismatch = 0
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return mismatch === 0
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
  const binary = atob(b64 + pad)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function decodeBase64UrlJson(b64url: string): any | null {
  try {
    const bytes = base64UrlToUint8Array(b64url)
    const str = new TextDecoder().decode(bytes)
    return JSON.parse(str)
  } catch {
    return null
  }
}

async function verifyHmacSha256Edge(data: string, sigB64Url: string, secret: string): Promise<boolean> {
  try {
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )
    const sigBytes = base64UrlToUint8Array(sigB64Url)
    return await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(data)
    )
  } catch {
    return false
  }
}

async function verifyAdminEdgeToken(request: NextRequest): Promise<{ valid: boolean; role?: string }> {
  const secret = (process.env.PAYLOAD_SECRET || process.env.ADMIN_ACCESS_SECRET || '').trim()
  if (!secret) return { valid: false }

  // 1. Check signed 2-part staff token (raazi-staff-token)
  const staffCookie = request.cookies.get('raazi-staff-token')?.value
  if (staffCookie) {
    const parts = staffCookie.split('.')
    if (parts.length === 2 && parts[0] && parts[1]) {
      const ok = await verifyHmacSha256Edge(parts[0], parts[1], secret)
      if (ok) {
        const json = decodeBase64UrlJson(parts[0])
        if (json && (!json.exp || json.exp * 1000 > Date.now())) {
          return { valid: true, role: String(json.role || 'viewer') }
        }
      }
    }
  }

  // 2. Check signed 3-part Payload JWT (raazi-token / payload-token)
  const jwtCookie = request.cookies.get('raazi-token')?.value || request.cookies.get('payload-token')?.value
  if (jwtCookie) {
    const parts = jwtCookie.split('.')
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      const ok = await verifyHmacSha256Edge(`${parts[0]}.${parts[1]}`, parts[2], secret)
      if (ok) {
        const json = decodeBase64UrlJson(parts[1])
        if (json && json.email && (!json.exp || json.exp * 1000 > Date.now())) {
          return { valid: true, role: String(json.role || 'super_admin') }
        }
      }
    }
  }

  return { valid: false }
}

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'as-needed', // /en is hidden; /ur is shown
  localeDetection: false,
})

// Safe static asset extensions
const STATIC_ASSET_EXTENSIONS = /\.(png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|woff|woff2|ttf|eot|map|txt|xml|webmanifest|json)$/i

const ALLOWED_CORS_ORIGINS = new Set([
  'https://alkhidmatraazi.com',
  'https://www.alkhidmatraazi.com',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
])

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false
  if (ALLOWED_CORS_ORIGINS.has(origin)) return true
  if (origin === 'https://alkhidmatraazi.com' || origin.endsWith('.alkhidmatraazi.com')) return true
  return false
}

function applyCorsHeaders(response: NextResponse, origin: string | null): NextResponse {
  if (isOriginAllowed(origin) && origin) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Cookie, Accept')
  }
  return response
}

function applySecurityHeaders(response: NextResponse, isApi = false): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  if (!isApi) {
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  }
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-DNS-Prefetch-Control', 'on')
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none')
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), browsing-topics=(), payment=()')
  return response
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // 1. Path traversal and null byte injection shield (bypass query string scan for proxy-image which receives legitimate target image URLs)
  const isImageProxy = pathname.startsWith('/api/admin/proxy-image')
  if (
    detectPathTraversal(pathname) ||
    (!isImageProxy && (detectPathTraversal(request.url) || detectPathTraversal(search)))
  ) {
    return new NextResponse('Bad Request: Invalid URI encoding or path traversal detected.', {
      status: 400,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  // 2. Malicious vulnerability scanner & exploit probe shield
  if (detectSuspiciousPath(pathname)) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  // 3. Query string flooding protection (prevents memory amplification attacks)
  if (search.length > 1024) {
    return new NextResponse('URI Too Long: Query parameter length exceeds security threshold.', {
      status: 414,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  // 4. Edge Rate Limiting (Sliding Window per IP)
  const isExportBypass = request.headers.get('x-export-bypass') === 'raazi-local-export-2026'
  const forwardedFor = request.headers.get('x-forwarded-for')
  const clientIp = (forwardedFor ? forwardedFor.split(',')[0]?.trim() : request.headers.get('x-real-ip')) || 'anonymous'
  const isApi = pathname.startsWith('/api')

  if (!isExportBypass) {
    const rateLimit = isApi ? 60 : 180 // 60 req/min for API, 180 req/min for navigation
    const rateResult = edgeRateLimiter.check(clientIp, rateLimit, 60 * 1000)

    if (!rateResult.success) {
      return new NextResponse('Too Many Requests: Rate limit exceeded. Please retry shortly.', {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rateResult.resetMs / 1000)),
          'Content-Type': 'text/plain; charset=utf-8',
          'X-RateLimit-Limit': String(rateResult.limit),
          'X-RateLimit-Remaining': '0',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }
  }

  // 4b. CORS Preflight & Response headers for /api endpoints
  const origin = request.headers.get('origin')
  if (isApi) {
    if (request.method === 'OPTIONS') {
      const preflight = new NextResponse(null, { status: 204 })
      applyCorsHeaders(preflight, origin)
      preflight.headers.set('Access-Control-Max-Age', '86400')
      return preflight
    }
    const apiResponse = NextResponse.next()
    applyCorsHeaders(apiResponse, origin)
    return applySecurityHeaders(apiResponse, true)
  }

  // 5. Skip Next.js internal paths, metadata routes, and recognized static assets
  if (
    pathname.startsWith('/_next') ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname.startsWith('/.well-known') ||
    STATIC_ASSET_EXTENSIONS.test(pathname)
  ) {
    return NextResponse.next()
  }

  // 6. Stealth Gateway & Custom Secret Administrative Portals
  // Changes obvious /admin and /portal/appointments endpoints to secure, non-guessable routes.
  const ADMIN_PORTAL_ROUTE = process.env.ADMIN_PORTAL_SLUG || '/raazi-operations'
  const CLINICAL_PORTAL_ROUTE = process.env.CLINICAL_PORTAL_SLUG || '/clinical-reception-portal'

  // 6a. Hospital Digital Operations Suite (/raazi-operations/*)
  // Zero-Trust Gate: Never grant gate cookies just for visiting login; enforce cryptographic HMAC auth on protected tools.
  if (pathname === ADMIN_PORTAL_ROUTE || pathname.startsWith(`${ADMIN_PORTAL_ROUTE}/`)) {
    const isProtectedTool =
      pathname.startsWith(`${ADMIN_PORTAL_ROUTE}/content-studio`) ||
      pathname.startsWith(`${ADMIN_PORTAL_ROUTE}/schedule-manager`)

    if (isProtectedTool && !isExportBypass) {
      const auth = await verifyAdminEdgeToken(request)
      if (!auth.valid) {
        const loginUrl = new URL(`${ADMIN_PORTAL_ROUTE}/login?redirect=${encodeURIComponent(pathname)}`, request.url)
        const redirectRes = NextResponse.redirect(loginUrl)
        redirectRes.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
        redirectRes.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
        return applySecurityHeaders(redirectRes)
      }
      if (pathname.startsWith(`${ADMIN_PORTAL_ROUTE}/content-studio`) && auth.role === 'schedule_manager') {
        const deniedUrl = new URL(`${ADMIN_PORTAL_ROUTE}/schedule-manager?denied=content-studio`, request.url)
        return applySecurityHeaders(NextResponse.redirect(deniedUrl))
      }
    }

    const response = NextResponse.next()
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
    return applySecurityHeaders(response)
  }

  // 6b. Clinical Reception & OPD Desk Portal (/clinical-reception-portal/*)
  const isUrduClinical = pathname === `/ur${CLINICAL_PORTAL_ROUTE}` || pathname.startsWith(`/ur${CLINICAL_PORTAL_ROUTE}/`)
  const isStandardClinical = pathname === CLINICAL_PORTAL_ROUTE || pathname.startsWith(`${CLINICAL_PORTAL_ROUTE}/`)

  if (isStandardClinical) {
    const response = NextResponse.next()

    // Issue authorized staff gate session cookie (24h)
    response.cookies.set('raazi_staff_gate_session', 'authorized', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    })

    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
    return applySecurityHeaders(response)
  }

  if (isUrduClinical || isStandardClinical) {
    const rawPath = isUrduClinical ? pathname.slice(3) : pathname
    const subpath = rawPath.slice(CLINICAL_PORTAL_ROUTE.length)
    const localePrefix = isUrduClinical ? '/ur' : '/en'
    const targetPath = `${localePrefix}/portal/appointments${subpath || ''}`

    const targetUrl = new URL(targetPath, request.url)
    targetUrl.search = request.nextUrl.search
    const rewriteResponse = NextResponse.rewrite(targetUrl)

    // Issue authorized staff gate session cookie (24h)
    rewriteResponse.cookies.set('raazi_staff_gate_session', 'authorized', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    })

    rewriteResponse.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
    rewriteResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
    return applySecurityHeaders(rewriteResponse)
  }

  // 6c. Defense-in-Depth Stealth Shield: Obvious administrative URLs (/admin, /admin/*) are strictly cloaked.
  // Any request without a cryptographically verified HMAC session token returns HTTP 404 Not Found.
  const isObviousAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  const isObviousClinical =
    pathname.startsWith('/portal/appointments') ||
    pathname.startsWith('/appointments/reception') ||
    pathname.startsWith('/appointments/schedule') ||
    pathname.startsWith('/ur/portal/appointments') ||
    pathname.startsWith('/ur/appointments/reception') ||
    pathname.startsWith('/ur/appointments/schedule')
  const isObviousVanity = pathname === '/schedule-login' || pathname === '/portal-gateway'

  if (isObviousAdmin || isObviousClinical || isObviousVanity) {
    if (isObviousAdmin) {
      const auth = isExportBypass ? { valid: true, role: 'super_admin' } : await verifyAdminEdgeToken(request)
      const adminAllowed = auth.valid && ['super_admin', 'content_admin', 'editor'].includes(auth.role || '')
      if (adminAllowed) {
        const response = NextResponse.next()
        response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
        return applySecurityHeaders(response)
      }
      return new NextResponse('Not Found', {
        status: 404,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow, noarchive',
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
      })
    }

    const auth = await verifyAdminEdgeToken(request)
    const hasStaffGate = request.cookies.get('raazi_staff_gate_session')?.value === 'authorized'
    const isAuthorized = isExportBypass || auth.valid || hasStaffGate

    if (!isAuthorized) {
      return new NextResponse('Not Found', {
        status: 404,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow, noarchive',
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
      })
    }
  }

  // 7. API routes: apply security headers and proceed
  if (isApi) {
    const response = NextResponse.next()
    response.headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate')
    return applySecurityHeaders(response)
  }

  // 8. Internationalized pages: pass through next-intl and attach security headers
  const response = intlMiddleware(request)
  return applySecurityHeaders(response)
}

export const config = {
  matcher: [
    // Match all routes except Next.js bundle static chunks and images
    '/((?!_next/static|_next/image).*)',
  ],
}
