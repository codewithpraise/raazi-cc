/**
 * Al-Khidmat Raazi Hospital — Resilient Same-Origin API Client
 * Guaranteed safe JSON parsing and direct cPanel origin resolution (https://alkhidmatraazi.com)
 * Prevents "Unexpected token '<', <!DOCTYPE... is not valid JSON" errors everywhere.
 */

export const REMOTE_API_BASE = 'https://alkhidmatraazi.com'

export interface SafeApiResponse<T = any> {
  ok: boolean
  status: number
  data: T | null
  error: string | null
}

/**
 * Returns signed Bearer Authorization header (never plaintext passwords) when staff is logged in.
 */
export function getStaffAuthBearerHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra }
  if (typeof window !== 'undefined') {
    try {
      const bearer = sessionStorage.getItem('raazi_staff_bearer')
      if (bearer && !headers['Authorization'] && !headers['authorization']) {
        headers['Authorization'] = `Bearer ${bearer}`
      }
    } catch {}
  }
  return headers
}

/**
 * Safely parse response body as JSON without ever throwing syntax errors on HTML/text.
 */
export async function safeJsonParse(res: Response): Promise<{ isJson: boolean; data: any; rawText: string }> {
  try {
    const rawText = await res.text()
    if (!rawText || !rawText.trim()) {
      return { isJson: true, data: {}, rawText: '' }
    }
    // Attempt parse
    const data = JSON.parse(rawText)
    return { isJson: true, data, rawText }
  } catch {
    return { isJson: false, data: null, rawText: '' }
  }
}

/**
 * Resilient API fetcher with automatic fallback and failover.
 * 1. Tries primary URL (relative or specified).
 * 2. If the response returns HTML (e.g., LiteSpeed/cPanel 503 or 404), it transparently
 *    falls back to the authoritative Vercel API backend.
 * 3. Never throws unhandled JSON parse syntax errors.
 */
export async function safeApiFetch<T = any>(
  pathOrUrl: string,
  options: RequestInit = {}
): Promise<SafeApiResponse<T>> {
  const isRelativeApi = pathOrUrl.startsWith('/api')
  const defaultHeaders: Record<string, string> = {
    'Accept': 'application/json',
  }
  if (options.body && typeof options.body === 'string') {
    defaultHeaders['Content-Type'] = 'application/json'
  }
  if (
    typeof window !== 'undefined' &&
    (pathOrUrl.startsWith('/api/admin') || pathOrUrl.startsWith('/api/appointments/staff'))
  ) {
    try {
      const bearer = sessionStorage.getItem('raazi_staff_bearer')
      if (bearer && !(options.headers as Record<string, string>)?.Authorization && !(options.headers as Record<string, string>)?.authorization) {
        defaultHeaders['Authorization'] = `Bearer ${bearer}`
      }
    } catch {}
  }

  const mergedOptions: RequestInit = {
    ...options,
    credentials: options.credentials ?? 'include',
    headers: {
      ...defaultHeaders,
      ...(options.headers as Record<string, string> || {}),
    },
  }

  // Attempt 1: Local / Given Endpoint
  let primaryRes: Response | null = null
  let primaryError: string | null = null

  try {
    primaryRes = await fetch(pathOrUrl, mergedOptions)
    const { isJson, data } = await safeJsonParse(primaryRes)

    if (isJson && data) {
      if (primaryRes.ok) {
        return { ok: true, status: primaryRes.status, data, error: null }
      }
      // JSON error response from server (e.g. 401 Invalid credentials)
      const errorMsg = data.error || data.message || `Request failed (${primaryRes.status})`
      return { ok: false, status: primaryRes.status, data, error: errorMsg }
    }

    // Response was NOT JSON (e.g., HTML from 503, 404, or LiteSpeed proxy failure)
    primaryError = `Server returned HTTP ${primaryRes.status} (Non-JSON)`
  } catch (err: any) {
    primaryError = err?.message || 'Network unreachable'
  }

  // Attempt 2: Retry against canonical same-origin / primary domain only if running outside primary host (never Vercel)
  if (
    isRelativeApi &&
    typeof window !== 'undefined' &&
    window.location.origin !== REMOTE_API_BASE &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1')
  ) {
    try {
      const fallbackUrl = `${REMOTE_API_BASE}${pathOrUrl}`
      const fallbackRes = await fetch(fallbackUrl, mergedOptions)
      const { isJson, data } = await safeJsonParse(fallbackRes)

      if (isJson && data) {
        if (fallbackRes.ok) {
          return { ok: true, status: fallbackRes.status, data, error: null }
        }
        const errorMsg = data.error || data.message || `Request failed (${fallbackRes.status})`
        return { ok: false, status: fallbackRes.status, data, error: errorMsg }
      }

      return {
        ok: false,
        status: fallbackRes.status,
        data: null,
        error: `Hospital clinical backend returned HTTP ${fallbackRes.status}. Please try again shortly.`,
      }
    } catch (fallbackErr: any) {
      return {
        ok: false,
        status: 503,
        data: null,
        error: fallbackErr?.message || 'Could not reach hospital backend services. Please check your internet connection.',
      }
    }
  }

  return {
    ok: false,
    status: primaryRes?.status || 500,
    data: null,
    error: primaryError || 'An unexpected connection error occurred.',
  }
}

