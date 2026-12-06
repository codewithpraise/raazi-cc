import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { evaluateMedicalTriage } from '@/lib/business-logic/triage-search'
import { searchCatalog } from '@/lib/business-logic/search-engine'
import { sanitizeText, escapeRegex } from '@/lib/security/sanitizer'
import { apiSearchRateLimiter } from '@/lib/security/rate-limiter'

export async function GET(request: Request) {
  // 1. IP extraction and per-IP search rate limiting
  const forwardedFor = request.headers.get('x-forwarded-for')
  const clientIp = (forwardedFor ? forwardedFor.split(',')[0]?.trim() : request.headers.get('x-real-ip')) || 'unknown-client'

  const rateCheck = apiSearchRateLimiter.check(clientIp, 40, 60 * 1000)
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: 'Search rate limit exceeded. Please wait a moment before searching again.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rateCheck.resetMs / 1000)),
          'Cache-Control': 'no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    )
  }

  const { searchParams } = new URL(request.url)
  const rawQ = searchParams.get('q') ?? ''
  
  // 2. Strict query sanitization & length limits (prevents ReDoS and payload injection)
  const q = sanitizeText(rawQ, 80)
  const safeSearchTerm = escapeRegex(q)

  // Clamp limit between 1 and 20
  const parsedLimit = parseInt(searchParams.get('limit') ?? '10', 10)
  const limit = isNaN(parsedLimit) ? 10 : Math.max(1, Math.min(parsedLimit, 20))

  if (!q.trim()) {
    return NextResponse.json(
      {
        results: [],
        total: 0,
        query: '',
        triage: evaluateMedicalTriage(''),
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    )
  }

  // Evaluate clinical urgency and symptom triage safely
  const triage = evaluateMedicalTriage(q)

  try {
    const payload = await getPayload({ config: configPromise })

    const [doctors, services, departments] = await Promise.all([
      payload.find({
        collection: 'doctors',
        where: {
          and: [
            { isActive: { equals: true } },
            { 'verificationMetadata.verificationStatus': { equals: 'verified_by_hospital' } },
            {
              or: [
                { name: { like: safeSearchTerm } },
                { designation: { like: safeSearchTerm } },
              ],
            },
          ],
        },
        limit: 5,
        select: { name: true, title: true, designation: true, slug: true, photo: true },
      }),
      payload.find({
        collection: 'services',
        where: {
          and: [
            { isActive: { equals: true } },
            { name: { like: safeSearchTerm } },
          ],
        },
        limit: 5,
        select: { name: true, shortDescription: true, slug: true, category: true },
      }),
      payload.find({
        collection: 'departments',
        where: {
          and: [
            { isActive: { equals: true } },
            { name: { like: safeSearchTerm } },
          ],
        },
        limit: 3,
        select: { name: true, shortDescription: true, slug: true, icon: true },
      }),
    ])

    const catalogMatches = searchCatalog(q, { limit })
    const catalogMapped = catalogMatches.map((item) => ({
      type: item.type,
      id: item.id,
      name: item.titleEn,
      description: item.subtitleEn,
      href: item.url,
    }))

    const combined = [
      ...catalogMapped,
      ...doctors.docs.map((d: any) => {
        const rawName = typeof d.name === 'string' ? d.name : ''
        const prefix = typeof d.title === 'string' && d.title !== 'Untitled' ? d.title.trim() : 'Dr.'
        const formattedName = rawName.startsWith('Dr') || rawName.startsWith('Prof') ? rawName : `${prefix} ${rawName}`.trim()
        return {
          type: 'doctor' as const,
          id: d.id,
          name: formattedName,
          description: typeof d.designation === 'string' ? d.designation : '',
          href: `/doctors/${typeof d.slug === 'string' ? d.slug : d.id}`,
        }
      }),
      ...services.docs.map((s) => ({
        type: 'service' as const,
        id: s.id,
        name: typeof s.name === 'string' ? s.name : '',
        description: typeof s.shortDescription === 'string' ? s.shortDescription : '',
        href: `/services/${typeof s.slug === 'string' ? s.slug : s.id}`,
      })),
      ...departments.docs.map((d) => ({
        type: 'department' as const,
        id: d.id,
        name: typeof d.name === 'string' ? d.name : '',
        description: typeof d.shortDescription === 'string' ? d.shortDescription : '',
        href: `/departments/${typeof d.slug === 'string' ? d.slug : d.id}`,
      })),
    ]

    const seen = new Set<string>()
    const results = combined.filter((item) => {
      if (seen.has(item.href)) return false
      seen.add(item.href)
      return true
    }).slice(0, limit)

    return NextResponse.json(
      {
        results,
        total: results.length,
        query: q,
        triage,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
        },
      }
    )
  } catch {
    // Graceful fallback using verified search engine
    const catalogMatches = searchCatalog(q, { limit })
    const fallbackResults = catalogMatches.length > 0
      ? catalogMatches.map((item) => ({
          type: item.type,
          id: item.id,
          name: item.titleEn,
          description: item.subtitleEn,
          href: item.url,
        }))
      : triage.recommendedDepartmentSlug
      ? [
          {
            type: 'department' as const,
            id: triage.recommendedDepartmentSlug,
            name: triage.recommendedDepartmentEn ?? 'Department',
            description: 'Recommended specialist department for your query.',
            href: `/departments/${triage.recommendedDepartmentSlug}`,
          },
        ]
      : []

    return NextResponse.json(
      {
        results: fallbackResults,
        total: fallbackResults.length,
        query: q,
        triage,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    )
  }
}

// Disallow non-GET HTTP methods
export async function POST() {
  return new NextResponse('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } })
}

export async function PUT() {
  return new NextResponse('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } })
}

export async function DELETE() {
  return new NextResponse('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } })
}
