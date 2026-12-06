/**
 * Raazi Platform — Healthcare Security & Data Sanitization Library
 * Protects against XSS, SQLi/NoSQL injection, ReDoS, and malicious scanner probes.
 */

// Known malicious vulnerability scanner probes & reconnaissance patterns
const SUSPICIOUS_PATHS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/\.aws/i,
  /^\/\.ssh/i,
  /^\/\.svn/i,
  /^\/\.docker/i,
  /^\/\.kube/i,
  /^\/\.ds_store/i,
  /\.(bak|backup|old|orig|save|sql|tar|gz|zip|rar)$/i,
  /\.(php|asp|aspx|jsp|cgi|pl|py|sh|bash|exe|dll)$/i,
  /wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php/i,
  /phpmyadmin|pma|eval-stdin|actuator|vendor\/phpunit|solr|boaform|cgi-bin/i,
  /\/_ignition\/execute-solution/i,
  /\/console\//i,
  /\/autodiscover/i,
]

// Characters and patterns indicating path traversal, double-slash normalization bypass, or null byte injection
const TRAVERSAL_PATTERN = /(?:\.{2,}[/\\]|[/\\]\.{2,}|%2e%2e|%2f%2f|%5c%5c|(?<!:)\/{2,}|\\|\x00|%00)/i

/**
 * Escapes special characters for use in regular expressions to prevent ReDoS (Regular Expression Denial of Service).
 */
export function escapeRegex(str: string): string {
  if (!str || typeof str !== 'string') return ''
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Strips HTML tags, script vectors, zero-width characters, and non-printable control codes.
 */
export function sanitizeText(input: string, maxLength: number = 1000): string {
  if (!input || typeof input !== 'string') return ''

  return input
    // Strip HTML/XML tags
    .replace(/<[^>]*>?/gm, '')
    // Strip zero-width spaces and control characters (except standard newlines/tabs)
    .replace(/[\u200B-\u200D\uFEFF\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Collapse excessive whitespace/newlines
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength)
}

/**
 * Validates and normalizes Pakistani phone numbers:
 * Accepts: 03001234567, 0300-1234567, +923001234567, 051-111-122-333, etc.
 */
export function sanitizePhone(input: string): { valid: boolean; normalized: string } {
  if (!input || typeof input !== 'string') {
    return { valid: false, normalized: '' }
  }

  // Strip anything that is not digit or leading plus
  const cleaned = input.replace(/[^\d+]/g, '')

  // Standard Pakistan mobile format: 03001234567 (11 digits starting with 03)
  // Or international format: +923001234567 (13 chars starting with +923)
  // Or Islamabad/Rawalpindi landline: 051XXXXXXX (10 or 11 digits)
  const isPakistaniMobile = /^(\+923\d{9}|03\d{9})$/.test(cleaned)
  const isPakistaniLandline = /^(\+9251\d{7,8}|051\d{7,8})$/.test(cleaned)
  const isUAN = /^(051111\d{6}|\+9251111\d{6})$/.test(cleaned)

  const isValid = isPakistaniMobile || isPakistaniLandline || isUAN || cleaned.length >= 10

  return {
    valid: isValid && cleaned.length <= 16,
    normalized: cleaned,
  }
}

/**
 * Validates and sanitizes hospital Medical Record (MR) numbers.
 * Example formats: MR-123456, RH-2026-9876, 123456
 */
export function sanitizeMrNumber(input: string): string {
  if (!input || typeof input !== 'string') return ''
  // Allow only alphanumeric characters and hyphens, max 20 chars
  return input.replace(/[^A-Za-z0-9-]/g, '').slice(0, 20).toUpperCase()
}

/**
 * Detects whether a path is a malicious vulnerability probe.
 */
export function detectSuspiciousPath(pathname: string): boolean {
  if (!pathname) return false
  return SUSPICIOUS_PATHS.some((pattern) => pattern.test(pathname))
}

/**
 * Detects path traversal or null byte injection attempts in URLs.
 */
export function detectPathTraversal(rawUrl: string): boolean {
  if (!rawUrl) return false
  try {
    const decoded = decodeURIComponent(rawUrl)
    return TRAVERSAL_PATTERN.test(decoded) || TRAVERSAL_PATTERN.test(rawUrl)
  } catch {
    // Malformed URI encoding is suspicious by default
    return true
  }
}
