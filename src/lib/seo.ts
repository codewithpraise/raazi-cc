export const PRODUCTION_SITE_URL = 'https://alkhidmatraazi.com'

/**
 * Returns the canonical public HTTPS origin for SEO metadata, canonicals,
 * sitemaps, and robots directives. Local dev origins and deprecated Vercel
 * hosts are never emitted into production static HTML.
 */
export function getCanonicalSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_SERVER_URL,
  ]
  for (const raw of candidates) {
    const val = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : ''
    if (!val) continue
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(val)) continue
    if (/vercel\.app/i.test(val)) continue
    if (/^https?:\/\//i.test(val)) return val
  }
  return PRODUCTION_SITE_URL
}
