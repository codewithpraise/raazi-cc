import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}

async function handleProxyFetch(targetUrl: string | null) {
  if (!targetUrl || typeof targetUrl !== 'string') {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
  }

  // Validate URL format
  let parsedUrl: URL
  try {
    parsedUrl = new URL(targetUrl)
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return NextResponse.json({ error: 'Invalid URL protocol' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Malformed URL' }, { status: 400 })
  }

  // Server-side fetch bypasses browser CORS restrictions
  const upstreamRes = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'Raazi-Admin-Image-Proxy/1.0',
      Accept: 'image/*',
    },
    cache: 'no-store',
  })

  if (!upstreamRes.ok) {
    return NextResponse.json(
      { error: `Upstream error: ${upstreamRes.status} ${upstreamRes.statusText}` },
      { status: upstreamRes.status }
    )
  }

  const contentType = upstreamRes.headers.get('content-type') || 'image/webp'
  const arrayBuffer = await upstreamRes.arrayBuffer()

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
    },
  })
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const targetUrl = searchParams.get('url')
    return await handleProxyFetch(targetUrl)
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Proxy fetch failed' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const targetUrl = body?.url
    return await handleProxyFetch(targetUrl)
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Proxy fetch failed' },
      { status: 500 }
    )
  }
}
