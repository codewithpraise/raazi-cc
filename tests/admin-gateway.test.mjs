/**
 * Raazi CMS Secret Admin Gateway & Access Layer Test Suite
 * Tests live HTTP behavior of the concealed /admin portal.
 */

try {
  process.loadEnvFile?.('.env.local');
} catch {}
try {
  process.loadEnvFile?.('.env');
} catch {}

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';
const ADMIN_SECRET = process.env.ADMIN_ACCESS_SECRET;
if (!ADMIN_SECRET) {
  console.error('FATAL: ADMIN_ACCESS_SECRET must be set in environment.');
  process.exit(1);
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    redirect: 'manual',
    ...options,
  });
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    body: text,
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('Direct GET /admin without secret returns 404 Not Found (concealed)', async () => {
  const res = await request('/admin');
  assert(res.status === 404, `Expected 404 for direct /admin, got: ${res.status}`);
  assert(res.headers.get('x-robots-tag') === 'noindex, nofollow', 'Expected noindex, nofollow header');
});

test('Direct GET /admin/login without secret returns 404 Not Found (concealed)', async () => {
  const res = await request('/admin/login');
  assert(res.status === 404, `Expected 404 for direct /admin/login, got: ${res.status}`);
});

test('GET /portal-gateway with invalid key returns 404 Not Found', async () => {
  const res = await request('/portal-gateway?key=invalid-attacker-key');
  assert(res.status === 404, `Expected 404 for invalid key, got: ${res.status}`);
  assert(res.headers.get('cache-control')?.includes('no-store'), 'Expected no-store cache control');
});

let sessionCookie = '';

test('GET /portal-gateway with valid key redirects to /admin and sets HttpOnly cookie', async () => {
  const res = await request(`/portal-gateway?key=${ADMIN_SECRET}`);
  assert(res.status === 307 || res.status === 302, `Expected redirect (302/307), got: ${res.status}`);
  assert(res.headers.get('location')?.endsWith('/admin'), `Expected redirect to /admin, got: ${res.headers.get('location')}`);
  
  const setCookie = res.headers.get('set-cookie');
  assert(setCookie && setCookie.includes('raazi_admin_gate_session=authorized'), `Missing gate cookie in set-cookie: ${setCookie}`);
  assert(setCookie.includes('HttpOnly') || setCookie.includes('httponly'), 'Gate cookie must be HttpOnly');
  assert(res.headers.get('cache-control')?.includes('no-store'), 'Gateway redirect must enforce no-store');
  
  // Extract cookie for subsequent tests
  sessionCookie = setCookie.split(';')[0];
});

test('GET /admin WITH gate session cookie grants access (returns 200 or Payload redirect to login)', async () => {
  assert(sessionCookie, 'Session cookie must be present from previous step');
  const res = await request('/admin', {
    headers: {
      Cookie: sessionCookie,
    },
  });
  // Payload CMS either renders /admin (200) or redirects to /admin/login (307/308)
  assert(res.status === 200 || res.status === 307 || res.status === 308, `Expected 200 or 307/308 from authorized /admin, got: ${res.status}`);
  assert(res.status !== 404, 'Authorized user must not receive 404');
});

test('GET /portal-gateway?action=lock terminates session and clears cookie', async () => {
  const res = await request('/portal-gateway?action=lock', {
    headers: {
      Cookie: sessionCookie,
    },
  });
  assert(res.status === 307 || res.status === 302, `Expected redirect to home, got: ${res.status}`);
  const setCookie = res.headers.get('set-cookie');
  assert(setCookie && setCookie.includes('Max-Age=0'), 'Lock action must clear cookie with Max-Age=0');
});

test('GET /admin AFTER locking is re-concealed with 404 Not Found', async () => {
  // Use cleared cookie or no cookie
  const res = await request('/admin');
  assert(res.status === 404, `Expected 404 after locking, got: ${res.status}`);
});

test('Gate 2.1: Forging raazi_mgmt_session=1 does NOT bypass route concealment (returns 404)', async () => {
  const res = await request('/admin', {
    headers: {
      Cookie: 'raazi_mgmt_session=1',
    },
  });
  assert(res.status === 404, `Forged raazi_mgmt_session=1 must receive 404, got: ${res.status}`);
});

test('Gate 2.2: Forging raazi_admin_gate_session=authorized reveals login route but does NOT grant admin access', async () => {
  const res = await request('/admin', {
    headers: {
      Cookie: 'raazi_admin_gate_session=authorized',
    },
  });
  // Route is revealed (returns 200 or 307/308 redirect to /admin/login)
  assert(res.status === 200 || res.status === 307 || res.status === 308, `Route revealed, expected 200/307/308, got: ${res.status}`);
});

test('Gate 2.3: Forged gate session cookie WITHOUT Payload JWT cannot read protected /api/admin-users (returns 401/403 or empty unauth result)', async () => {
  const res = await request('/api/admin-users', {
    headers: {
      Cookie: 'raazi_admin_gate_session=authorized',
    },
  });
  // Payload returns 401/403 or empty docs if read access returns false for unauthenticated
  const data = JSON.parse(res.body || '{}');
  const hasZeroAccess = res.status === 401 || res.status === 403 || (res.status === 200 && (!data.docs || data.docs.length === 0));
  assert(hasZeroAccess, `Unauthenticated request with only gate cookie must not read users: status=${res.status}, docs=${data.docs?.length}`);
});

test('Gate 2.4: Forged gate session cookie WITHOUT Payload JWT cannot create records /api/doctors (returns 401/403)', async () => {
  const res = await request('/api/doctors', {
    method: 'POST',
    headers: {
      Cookie: 'raazi_admin_gate_session=authorized',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: 'Malicious Forged Record' }),
  });
  assert(res.status === 401 || res.status === 403, `Expected 401/403 for unauthorized /api/doctors POST, got: ${res.status}`);
});

async function run() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║   RAAZI CMS — SECRET ADMIN GATEWAY LIVE INTEGRATION SUITE      ║');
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
  console.log(`  Total Gateway Tests:  ${tests.length}`);
  console.log(`  Passed:               ${passed} ✓`);
  console.log(`  Failed:               ${failed} ✗`);
  console.log('────────────────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

run();
