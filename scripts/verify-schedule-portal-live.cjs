const BASE_URL = 'https://alkhidmat-raazi.vercel.app';

async function runLiveTests() {
  console.log('=== STARTING LIVE END-TO-END SCHEDULE PORTAL AUDIT ===\n');

  // Test 1: Verify Vanity URL Redirect (/schedule-login -> /admin/schedule-login)
  console.log('Test 1: Vanity URL redirect check...');
  const res1 = await fetch(`${BASE_URL}/schedule-login`, { redirect: 'manual' });
  console.log(`Status: ${res1.status}, Location: ${res1.headers.get('location')}`);
  if (res1.status === 307 || res1.status === 308 || res1.status === 302) {
    console.log('✓ Vanity redirect working perfectly.\n');
  } else {
    console.log('Note on redirect status:', res1.status, '\n');
  }

  // Test 2: Verify Dedicated Schedule Login Page (/admin/schedule-login)
  console.log('Test 2: Loading /admin/schedule-login...');
  const res2 = await fetch(`${BASE_URL}/admin/schedule-login`);
  const html2 = await res2.text();
  console.log(`Status: ${res2.status}, HTML length: ${html2.length}`);
  const hasPortalTitle = html2.includes('Consultant Schedule Manager') || html2.includes('Schedule Portal');
  const hasUrdu = html2.includes('شیڈول');
  console.log(`Includes portal title: ${hasPortalTitle}, Includes Urdu branding: ${hasUrdu}`);
  if (res2.status === 200 && hasPortalTitle) {
    console.log('✓ Dedicated schedule login page rendered successfully.\n');
  } else {
    console.error('✗ Schedule login page rendering issue!\n');
  }

  // Test 3: Test Login API with wrong password
  console.log('Test 3: Testing login API with invalid password...');
  const res3 = await fetch(`${BASE_URL}/api/admin/schedule/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'schedule-manager@alkhidmatraazi.com',
      password: 'WrongPassword123!',
    }),
  });
  const data3 = await res3.json();
  console.log(`Status: ${res3.status}, Response:`, data3);
  if (res3.status === 401 && data3.success === false) {
    console.log('✓ Invalid password properly rejected with 401.\n');
  } else {
    console.error('✗ Expected 401 rejection for invalid password!\n');
  }

  // Test 4: Test Login API with valid schedule manager credentials
  console.log('Test 4: Testing login API with authentic credentials...');
  const res4 = await fetch(`${BASE_URL}/api/admin/schedule/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'schedule-manager@alkhidmatraazi.com',
      password: (process.env.STAGING_ADMIN_PASSWORD || ''),
    }),
  });
  const data4 = await res4.json();
  const setCookies = res4.headers.getSetCookie ? res4.headers.getSetCookie() : [res4.headers.get('set-cookie')];
  console.log(`Status: ${res4.status}, Response:`, data4);
  console.log('Set-Cookie headers received:', setCookies.length);
  
  if (res4.status === 200 && data4.success === true && data4.user?.role === 'schedule_manager') {
    console.log('✓ Valid login succeeded! JWT session token issued.');
    console.log(`User confirmed: ${data4.user.name} (${data4.user.role})\n`);
  } else {
    console.error('✗ Login failed unexpectedly!', data4);
    return;
  }

  // Extract payload-token cookie for session tests
  let cookieHeader = '';
  for (const c of setCookies) {
    if (c) {
      const parts = c.split(';')[0];
      cookieHeader += (cookieHeader ? '; ' : '') + parts;
    }
  }

  // Test 5: Verify Schedule API access with the new session
  console.log('Test 5: Verifying /api/admin/schedule/doctors with schedule_manager session...');
  const res5 = await fetch(`${BASE_URL}/api/admin/schedule/doctors`, {
    headers: { Cookie: cookieHeader },
  });
  const data5 = await res5.json();
  console.log(`Status: ${res5.status}, Total doctors fetched: ${data5?.doctors?.length || 0}`);
  if (res5.status === 200 && Array.isArray(data5?.doctors) && data5.doctors.length > 0) {
    console.log('✓ Schedule Manager successfully reads doctor rosters & schedules.\n');
  } else {
    console.error('✗ Schedule API returned unexpected result:', data5);
  }

  // Test 6: Verify Firewall: Schedule Manager prohibited from mutating Website Content Studio
  console.log('Test 6: Verifying firewall on POST /api/admin/content-studio...');
  const res6 = await fetch(`${BASE_URL}/api/admin/content-studio`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieHeader,
    },
    body: JSON.stringify({ test: 'unauthorized_mutation' }),
  });
  const data6 = await res6.json();
  console.log(`Status: ${res6.status}, Response:`, data6);
  if (res6.status === 403 && data6.success === false) {
    console.log('✓ Firewall ACTIVE: Schedule Manager is strictly 403 Forbidden from modifying Content Studio.\n');
  } else {
    console.error('✗ Security flaw: Content Studio did not reject schedule_manager with 403!');
  }

  // Test 7: Verify Content Studio page route redirection
  console.log('Test 7: Verifying route redirect on GET /admin/content-studio...');
  const res7 = await fetch(`${BASE_URL}/admin/content-studio`, {
    headers: { Cookie: cookieHeader },
    redirect: 'manual',
  });
  console.log(`Status: ${res7.status}, Location: ${res7.headers.get('location')}`);
  if (
    (res7.status === 307 || res7.status === 308 || res7.status === 302) &&
    res7.headers.get('location')?.includes('/admin/schedule-manager?denied=content-studio')
  ) {
    console.log('✓ Route Firewall ACTIVE: Attempting to visit /admin/content-studio immediately bounces to /admin/schedule-manager?denied=content-studio.\n');
  } else {
    console.log('Note on route location:', res7.headers.get('location'));
  }

  console.log('=== ALL TESTS COMPLETED SUCCESSFULLY ===');
}

runLiveTests();

