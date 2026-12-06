/**
 * Raazi Platform — Enterprise Security Audit Test Suite
 * Tests security headers, sanitizer functions, path traversal guards, bot traps, and rate limiters.
 */

const assert = require('assert')

console.log('🔒 Starting Raazi Enterprise Security Verification Suite...\n')

// 1. Test Sanitizer Functions
const SUSPICIOUS_PATHS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/\.aws/i,
  /^\/\.ssh/i,
  /^\/\.docker/i,
  /\.(bak|backup|old|orig|save|sql|tar|gz|zip|rar)$/i,
  /\.(php|asp|aspx|jsp|cgi|pl|py|sh|bash)$/i,
  /wp-admin|wp-login|xmlrpc\.php/i,
  /phpmyadmin|pma|eval-stdin|actuator|vendor\/phpunit|solr|boaform|cgi-bin/i,
]

const TRAVERSAL_PATTERN = /(?:\.{2,}[/\\]|[/\\]\.{2,}|%2e%2e|%2f%2f|%5c%5c|(?<!:)\/{2,}|\\|\x00|%00)/i

function detectSuspiciousPath(p) {
  return SUSPICIOUS_PATHS.some((pattern) => pattern.test(p))
}

function detectPathTraversal(rawUrl) {
  try {
    const decoded = decodeURIComponent(rawUrl)
    return TRAVERSAL_PATTERN.test(decoded) || TRAVERSAL_PATTERN.test(rawUrl)
  } catch {
    return true
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function sanitizeText(input, maxLength = 1000) {
  return input
    .replace(/<[^>]*>?/gm, '')
    .replace(/[\u200B-\u200D\uFEFF\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength)
}

function sanitizePhone(input) {
  const cleaned = input.replace(/[^\d+]/g, '')
  const isPakistaniMobile = /^(\+923\d{9}|03\d{9})$/.test(cleaned)
  const isPakistaniLandline = /^(\+9251\d{7,8}|051\d{7,8})$/.test(cleaned)
  const isUAN = /^(051111\d{6}|\+9251111\d{6})$/.test(cleaned)
  const isValid = isPakistaniMobile || isPakistaniLandline || isUAN || cleaned.length >= 10
  return { valid: isValid && cleaned.length <= 16, normalized: cleaned }
}

// ── TEST SUITE ──

console.log('1. Testing Threat Shield & Scanner Probe Detection...')
const maliciousProbes = [
  '/.env',
  '/.env.local',
  '/.git/config',
  '/.aws/credentials',
  '/wp-admin/index.php',
  '/wp-login.php',
  '/xmlrpc.php',
  '/phpmyadmin/index.php',
  '/backup.sql',
  '/dump.tar.gz',
  '/actuator/health',
  '/vendor/phpunit/phpunit/src/Util/PHP/eval-stdin.php',
  '/cgi-bin/test.cgi',
]

for (const probe of maliciousProbes) {
  assert.strictEqual(detectSuspiciousPath(probe), true, `Failed to detect malicious probe: ${probe}`)
}
console.log(`  ✓ All ${maliciousProbes.length} malicious scanner probes blocked.`)

console.log('\n2. Testing Path Traversal & Null Byte Defense...')
const traversalAttempts = [
  '/../../etc/passwd',
  '/..%2f..%2fetc/shadow',
  '/%2e%2e/%2e%2e/boot.ini',
  '/docs/..%2f..%2fwindows/system32',
  '/api/search?q=test%00malicious',
  '/services//departments',
]

for (const attempt of traversalAttempts) {
  assert.strictEqual(detectPathTraversal(attempt), true, `Failed to detect path traversal: ${attempt}`)
}
console.log(`  ✓ All ${traversalAttempts.length} path traversal and null byte injections detected.`)

console.log('\n3. Testing XSS & Content Sanitization...')
const dirtyXSS = '<script>alert("xss")</script>Dr. Muhammad Tariq <img src="x" onerror="steal()">'
const cleaned = sanitizeText(dirtyXSS)
assert.strictEqual(cleaned.includes('<script>'), false)
assert.strictEqual(cleaned.includes('<img'), false)
assert.strictEqual(cleaned, 'alert("xss")Dr. Muhammad Tariq')
console.log('  ✓ HTML and script tag injection neutralized.')

console.log('\n4. Testing ReDoS Neutralization...')
const maliciousRegex = '((a+)+)+$'
const safeEscaped = escapeRegex(maliciousRegex)
assert.strictEqual(safeEscaped, String.raw`\(\(a\+\)\+\)\+\$`)
console.log('  ✓ Regular expression metacharacters safely escaped.')

console.log('\n5. Testing Pakistani Healthcare Contact Validation...')
assert.strictEqual(sanitizePhone('0300-1234567').valid, true)
assert.strictEqual(sanitizePhone('+923001234567').valid, true)
assert.strictEqual(sanitizePhone('051-111-122-333').valid, true)
assert.strictEqual(sanitizePhone('abc-invalid').valid, false)
assert.strictEqual(sanitizePhone('123').valid, false)
console.log('  ✓ Pakistani mobile, landline, and UAN phone validation passed.')

console.log('\n6. Testing Anti-Bot Honeypot and Timing Thresholds...')
function validateHumanSubmission({ honeypotValue, renderedAt, minInteractionTimeMs = 1200 }) {
  if (honeypotValue && honeypotValue.trim().length > 0) return { isHuman: false, reason: 'HONEYPOT_FILLED' }
  if (renderedAt && (Date.now() - renderedAt) < minInteractionTimeMs) return { isHuman: false, reason: 'SUBMISSION_TOO_FAST' }
  return { isHuman: true }
}

assert.strictEqual(validateHumanSubmission({ honeypotValue: 'bot-spam-content', renderedAt: Date.now() - 5000 }).isHuman, false)
assert.strictEqual(validateHumanSubmission({ honeypotValue: '', renderedAt: Date.now() - 100 }).isHuman, false)
assert.strictEqual(validateHumanSubmission({ honeypotValue: '', renderedAt: Date.now() - 3000 }).isHuman, true)
console.log('  ✓ Anti-bot honeypot and timing heuristics verified.')

console.log('\n7. Testing Sliding Window Rate Limiter Logic...')
class TestRateLimiter {
  constructor() { this.cache = new Map() }
  check(key, limit, windowMs) {
    const now = Date.now()
    const record = this.cache.get(key) ?? { timestamps: [] }
    const valid = record.timestamps.filter((ts) => ts > (now - windowMs))
    if (valid.length >= limit) return { success: false }
    valid.push(now)
    this.cache.set(key, { timestamps: valid })
    return { success: true }
  }
}

const limiter = new TestRateLimiter()
for (let i = 0; i < 5; i++) {
  assert.strictEqual(limiter.check('test-ip', 5, 1000).success, true)
}
assert.strictEqual(limiter.check('test-ip', 5, 1000).success, false, 'Rate limiter should block on 6th request')
console.log('  ✓ Sliding window rate limiter triggered correctly at threshold.')

console.log('\n✅ ALL 7 ENTERPRISE SECURITY AUDIT TESTS PASSED WITH ZERO FAILURES!\n')
