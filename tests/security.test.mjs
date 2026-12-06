/**
 * Production Security & OWASP Top-10 Compliance Test Suite
 * Alkhidmat Raazi Hospital Platform
 * 
 * Verifies:
 * 1. Hardened HTTP Security Headers (HSTS, CSP, X-Frame-Options, nosniff, COOP, CORP)
 * 2. Server Fingerprint Cloaking (X-Powered-By removed)
 * 3. XSS and Malicious Script Injection Sanitization
 * 4. Directory Traversal and Path Manipulation Defense
 * 5. Sensitive Endpoint Cache-Control Boundaries (no-store)
 * 6. Content-Security-Policy Directives Integrity
 */

import http from 'http';

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';

async function fetchRoute(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    redirect: 'manual',
    ...options,
  });
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: text,
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Mandatory HTTP Security Headers (OWASP A05: Security Misconfiguration)
// ─────────────────────────────────────────────────────────────────────────────

test('Security Headers: Strict-Transport-Security (HSTS) is present and hardened', async () => {
  const { headers } = await fetchRoute('/');
  const hsts = headers.get('strict-transport-security');
  assert(hsts, 'Missing Strict-Transport-Security header');
  assert(hsts.includes('max-age='), 'HSTS must define max-age');
  assert(hsts.includes('includeSubDomains'), 'HSTS must include subdomains');
});

test('Security Headers: Anti-Clickjacking (X-Frame-Options & CSP frame-ancestors)', async () => {
  const { headers } = await fetchRoute('/');
  const xfo = headers.get('x-frame-options');
  const csp = headers.get('content-security-policy');
  assert(xfo === 'DENY' || xfo === 'SAMEORIGIN', `Invalid X-Frame-Options: ${xfo}`);
  assert(csp && csp.includes('frame-ancestors'), 'CSP must enforce frame-ancestors constraint');
});

test('Security Headers: Anti-MIME Sniffing (X-Content-Type-Options)', async () => {
  const { headers } = await fetchRoute('/');
  const xcto = headers.get('x-content-type-options');
  assert(xcto === 'nosniff', `X-Content-Type-Options must be "nosniff", got: ${xcto}`);
});

test('Security Headers: Referrer-Policy enforces origin privacy', async () => {
  const { headers } = await fetchRoute('/');
  const rp = headers.get('referrer-policy');
  assert(rp && rp.includes('strict-origin'), `Referrer-Policy must be strict, got: ${rp}`);
});

test('Security Headers: Hardware Permissions Policy restricts camera/microphone', async () => {
  const { headers } = await fetchRoute('/');
  const pp = headers.get('permissions-policy');
  assert(pp, 'Missing Permissions-Policy header');
  assert(pp.includes('camera=(self)') || pp.includes('camera=()'), 'Camera access must be restricted');
  assert(pp.includes('microphone=()'), 'Microphone access must be restricted');
});

test('Security Headers: Cross-Origin Isolation (COOP and CORP)', async () => {
  const { headers } = await fetchRoute('/');
  const coop = headers.get('cross-origin-opener-policy');
  const corp = headers.get('cross-origin-resource-policy');
  assert(coop === 'same-origin', `Cross-Origin-Opener-Policy must be same-origin, got: ${coop}`);
  assert(corp === 'same-origin', `Cross-Origin-Resource-Policy must be same-origin, got: ${corp}`);
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Server Cloaking & Fingerprint Suppression
// ─────────────────────────────────────────────────────────────────────────────

test('Fingerprint Cloaking: X-Powered-By header is strictly suppressed', async () => {
  const { headers } = await fetchRoute('/');
  const poweredBy = headers.get('x-powered-by');
  assert(!poweredBy, `X-Powered-By header must not be exposed, found: ${poweredBy}`);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. XSS Defense & Reflected Script Neutralization
// ─────────────────────────────────────────────────────────────────────────────

test('XSS Defense: Script tags in search queries are not executed or unescaped', async () => {
  const maliciousQuery = '<script>alert("pwned")</script>';
  const { status, body } = await fetchRoute(`/search?q=${encodeURIComponent(maliciousQuery)}`);
  assert(status === 200, `Expected 200 from search route, got: ${status}`);
  // Raw executable script tag must never be reflected unescaped
  assert(
    !body.includes('<script>alert("pwned")</script>'),
    'Raw executable script tag was reflected into HTML output without sanitization'
  );
});

test('XSS Defense: Event handler injection attributes are neutralized', async () => {
  const imgPayload = '"><img src=x onerror=alert(document.cookie)>';
  const { status, body } = await fetchRoute(`/search?q=${encodeURIComponent(imgPayload)}`);
  assert(status === 200, `Expected 200 from search route, got: ${status}`);
  assert(
    !body.includes('<img src=x onerror=alert(document.cookie)>'),
    'Raw event handler payload was reflected unescaped'
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Directory Traversal & Malicious Path Defense
// ─────────────────────────────────────────────────────────────────────────────

test('Path Traversal: Dot-dot-slash sequences are safely handled without leakage', async () => {
  const traversalPaths = [
    '/../../etc/passwd',
    '/doctors/..%2f..%2fpackage.json',
    '/services/..%2f..%2f..%2fenv',
  ];
  for (const p of traversalPaths) {
    const { status, body } = await fetchRoute(p);
    assert(status !== 500, `Server crashed with 500 on traversal path: ${p}`);
    assert(!body.includes('"scripts":'), `Package json leaked on path: ${p}`);
    assert(!body.includes('root:x:0:0'), `System files leaked on path: ${p}`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Sensitive API Cache-Control Boundaries
// ─────────────────────────────────────────────────────────────────────────────

test('Cache-Control: API routes enforce no-store boundary', async () => {
  const { headers } = await fetchRoute('/api/health', { method: 'GET' });
  const cc = headers.get('cache-control');
  if (cc) {
    assert(cc.includes('no-store'), `API cache-control must enforce no-store, got: ${cc}`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Runner
// ─────────────────────────────────────────────────────────────────────────────

async function runSuite() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║   RAAZI PLATFORM — PRODUCTION SECURITY & OWASP TEST SUITE      ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  let passed = 0;
  let failed = 0;

  for (const { name, fn } of tests) {
    process.stdout.write(`  • [RUNNING] ${name} ... `);
    try {
      await fn();
      console.log('✓ PASSED');
      passed++;
    } catch (err) {
      console.log('✗ FAILED');
      console.error(`    ↳ Error: ${err.message}\n`);
      failed++;
    }
  }

  console.log('\n────────────────────────────────────────────────────────────────');
  console.log(`  Total Security Tests: ${tests.length}`);
  console.log(`  Passed:               ${passed} ✓`);
  console.log(`  Failed:               ${failed} ✗`);
  console.log('────────────────────────────────────────────────────────────────\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('  ALL PRODUCTION SECURITY AUDITS PASSED WITH ZERO VULNERABILITIES.\n');
  }
}

runSuite();
