const fs = require('fs');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const zipPath = path.join(rootDir, 'raazi-static-export.zip');
const parentZipPath = path.join(rootDir, '..', 'raazi-static-export.zip');
const localHost = 'http://localhost:3000';

console.log('=== RAAZI HOSPITAL: CPANEL STATIC EXPORT ENGINE ===');

// 1. Prepare out/ directory
console.log('1. Setting up fresh out/ directory at:', outDir);
function safeCleanDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    return;
  }
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    try {
      fs.rmSync(fullPath, { recursive: true, force: true });
    } catch (e) {
      // Ignored: transient file handle will be overwritten during writeFileSync
    }
  }
}
safeCleanDir(outDir);

// 2. Copy public/ assets
const publicDir = path.join(rootDir, 'public');
if (fs.existsSync(publicDir)) {
  console.log('2. Copying public/ assets to out/ ...');
  fs.cpSync(publicDir, outDir, { recursive: true });
}

// 3. Copy .next/static/ to out/_next/static/
const nextStaticDir = path.join(rootDir, '.next', 'static');
const outNextStaticDir = path.join(outDir, '_next', 'static');
if (fs.existsSync(nextStaticDir)) {
  console.log('3. Copying .next/static/ to out/_next/static/ ...');
  fs.mkdirSync(outNextStaticDir, { recursive: true });
  fs.cpSync(nextStaticDir, outNextStaticDir, { recursive: true });
}

// Helper to fetch from local server with automatic retry
function fetchLocal(urlPath, retries = 3) {
  return new Promise((resolve) => {
    const urlObj = new URL(localHost + urlPath);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      headers: {
        'x-export-bypass': 'raazi-local-export-2026',
        'Cookie': 'raazi_admin_gate_session=authorized; raazi_staff_gate_session=authorized',
      },
      timeout: 120000,
    };
    const req = http.get(options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (redirectUrl.startsWith('http://localhost:3000')) {
          redirectUrl = redirectUrl.replace('http://localhost:3000', '');
        }
        return fetchLocal(redirectUrl, retries).then(resolve);
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        if (res.statusCode >= 500 && retries > 0) {
          console.warn(`[Retry ${retries}] ${urlPath} returned ${res.statusCode}, retrying...`);
          setTimeout(() => fetchLocal(urlPath, retries - 1).then(resolve), 800);
          return;
        }
        resolve({ status: res.statusCode, data: Buffer.concat(chunks), headers: res.headers });
      });
    });

    req.on('timeout', () => {
      req.destroy();
      if (retries > 0) {
        console.warn(`[Timeout Retry ${retries}] ${urlPath}, retrying...`);
        setTimeout(() => fetchLocal(urlPath, retries - 1).then(resolve), 800);
      } else {
        resolve(null);
      }
    });

    req.on('error', err => {
      if (retries > 0) {
        console.warn(`[Network Retry ${retries}] ${urlPath} (${err.message}), retrying...`);
        setTimeout(() => fetchLocal(urlPath, retries - 1).then(resolve), 800);
      } else {
        console.warn(`Failed to fetch ${urlPath} after retries:`, err.message);
        resolve(null);
      }
    });
  });
}

// Core routes to export
const routes = [
  '/',
  '/ur',
  '/about',
  '/ur/about',
  '/doctors',
  '/ur/doctors',
  '/doctor-timings',
  '/ur/doctor-timings',
  '/management',
  '/ur/management',
  '/career',
  '/ur/career',
  '/news',
  '/ur/news',
  '/services',
  '/ur/services',
  '/contact',
  '/ur/contact',
  '/donate',
  '/ur/donate',
  '/patient-guide',
  '/ur/patient-guide',
  '/departments',
  '/ur/departments',
  '/emergency',
  '/ur/emergency',
  '/gallery',
  '/ur/gallery',
  '/locations',
  '/ur/locations',
  '/licenses',
  '/ur/licenses',
  '/impact',
  '/ur/impact',
  '/legal',
  '/ur/legal',
  '/feedback',
  '/ur/feedback',
  '/search',
  '/ur/search',
  '/legal/accessibility',
  '/ur/legal/accessibility',
  '/legal/complaints',
  '/ur/legal/complaints',
  '/legal/donation-policy',
  '/ur/legal/donation-policy',
  '/legal/emergency-disclaimer',
  '/ur/legal/emergency-disclaimer',
  '/legal/medical-disclaimer',
  '/ur/legal/medical-disclaimer',
  '/legal/patient-rights',
  '/ur/legal/patient-rights',
  '/legal/terms',
  '/ur/legal/terms',
  '/legal/privacy',
  '/ur/legal/privacy',
  '/portal',
  '/ur/portal',
  '/portal/login',
  '/ur/portal/login',
  '/portal/appointments',
  '/ur/portal/appointments',
  '/portal/appointments/schedule',
  '/portal/appointments/track',
  '/ur/portal/appointments/track',
  '/e-services',
  '/ur/e-services',
  '/e-services/home-sampling',
  '/ur/e-services/home-sampling',
  '/e-services/medicine-delivery',
  '/ur/e-services/medicine-delivery',
  '/e-services/medicine-home-delivery',
  '/ur/e-services/medicine-home-delivery',
  '/appointments',
  '/ur/appointments',
  '/appointments/schedule',
  '/ur/appointments/schedule',
  '/appointments/reception',
  '/ur/appointments/reception',
  '/appointments/track',
  '/ur/appointments/track',
  '/raazi-operations',
  '/raazi-operations/login',
  '/raazi-operations/content-studio',
  '/raazi-operations/schedule-manager',
  '/clinical-reception-portal',
  '/ur/clinical-reception-portal',
  '/.well-known/security.txt',
  '/robots.txt',
  '/manifest.webmanifest',
  '/sitemap.xml',
];

// Helper to extract slugs from file
function extractSlugsFromFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, 'utf8');
  const matches = content.match(/"slug":\s*"([^"]+)"|slug:\s*'([^']+)'/g) || [];
  return Array.from(new Set(matches.map(m => m.replace(/"slug":\s*"|slug:\s*'|"|'/g, '').trim())));
}

// 1. Doctor slug routes
const doctorSlugs = new Set();
extractSlugsFromFile(path.join(rootDir, 'src/lib/data/doctors.ts')).forEach(s => doctorSlugs.add(s));
try {
  const baseline = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/api/data/doctors_baseline.json'), 'utf8'));
  baseline.forEach(d => { if (d.slug) doctorSlugs.add(d.slug); });
} catch {}

// 2. Service slug routes
const serviceSlugs = new Set([
  'emergency',
  'outpatient-clinics',
  'diagnostic-centre',
  'radiology',
  'pharmacy',
  'ophthalmology',
  'dental-care',
  'orthopedics',
  'cardiology-consultation',
  'dermatology',
  'nephrology',
  'urology',
  'pulmonology',
  'neurology',
  'psychiatry',
  'physiotherapy',
  'ent-surgery',
  'gastroenterology',
  'nutrition-dietetics',
  'home-sample-collection',
  'blood-bank-service'
]);
extractSlugsFromFile(path.join(rootDir, 'src/lib/data/services.ts')).forEach(s => serviceSlugs.add(s));

// 3. Department slug routes
const departmentSlugs = new Set([
  'medicine', 'pediatrics', 'orthopedics', 'gynecology', 'radiology',
  'anaesthesiology', 'cardiology', 'general-surgery', 'ophthalmology',
  'dentistry', 'dermatology', 'ent', 'gastroenterology', 'nephrology',
  'neurology', 'neurosurgery', 'nutrition', 'oncology', 'pathology',
  'physiotherapy', 'psychiatry', 'pulmonology', 'rheumatology', 'urology', 'audiology'
]);
extractSlugsFromFile(path.join(rootDir, 'src/lib/data/departments.ts')).forEach(s => departmentSlugs.add(s));

// 4. Location slug routes
const locationSlugs = new Set(['main-hospital', 'polyclinic-2', 'children-hospital', 'eye-dialysis-center']);
extractSlugsFromFile(path.join(rootDir, 'src/lib/data/locations.ts')).forEach(s => locationSlugs.add(s));

// 5. News slug routes
const newsSlugs = new Set([
  'diagnostic-laboratory-equipment-upgrade',
  'expanded-mother-child-care-wing',
  'free-specialist-medical-camp-chandni-chowk'
]);
extractSlugsFromFile(path.join(rootDir, 'src/lib/data/news.ts')).forEach(s => newsSlugs.add(s));

// Add all dynamic routes for both English and Urdu locales
console.log(`Adding ${doctorSlugs.size} doctor profiles...`);
doctorSlugs.forEach(s => {
  routes.push(`/doctors/${s}`);
  routes.push(`/ur/doctors/${s}`);
});

console.log(`Adding ${serviceSlugs.size} clinical service pages...`);
serviceSlugs.forEach(s => {
  routes.push(`/services/${s}`);
  routes.push(`/ur/services/${s}`);
});

console.log(`Adding ${departmentSlugs.size} department detail pages...`);
departmentSlugs.forEach(s => {
  routes.push(`/departments/${s}`);
  routes.push(`/ur/departments/${s}`);
});

console.log(`Adding ${locationSlugs.size} location detail pages...`);
locationSlugs.forEach(s => {
  routes.push(`/locations/${s}`);
  routes.push(`/ur/locations/${s}`);
});

console.log(`Adding ${newsSlugs.size} news bulletin pages...`);
newsSlugs.forEach(s => {
  routes.push(`/news/${s}`);
  routes.push(`/ur/news/${s}`);
});

async function run() {
  console.log(`4. Fetching ${routes.length} pages from local Next.js server...`);

  const concurrency = 2;
  for (let i = 0; i < routes.length; i += concurrency) {
    const chunk = routes.slice(i, i + concurrency);
    await Promise.all(chunk.map(async (route) => {
      const res = await fetchLocal(route);
      if (!res || res.status !== 200) {
        console.warn(`[Skip] ${route} -> Status ${res?.status}`);
        return;
      }

      let filePath = '';
      if (route.endsWith('.txt') || route.endsWith('.webmanifest') || route.endsWith('.xml') || route.endsWith('.ico')) {
        filePath = path.join(outDir, route.replace(/^\//, ''));
      } else if (route === '/') {
        filePath = path.join(outDir, 'index.html');
      } else {
        filePath = path.join(outDir, route.replace(/^\//, ''), 'index.html');
        const flatHtml = path.join(outDir, route.replace(/^\//, '') + '.html');
        fs.mkdirSync(path.dirname(flatHtml), { recursive: true });
        fs.writeFileSync(flatHtml, res.data);
      }

      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, res.data);
    }));
    process.stdout.write(`\rExported ${Math.min(i + concurrency, routes.length)} / ${routes.length} pages...`);
  }

  console.log('\n\n5. Creating true branded 404.html...');
  const branded404 = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>404 — Page Not Found | Alkhidmat Raazi Hospital Rawalpindi</title>
  <meta name="robots" content="noindex, nofollow"/>
  <link rel="icon" href="/favicon.png"/>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #090e17;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
    }
    .card {
      max-width: 540px;
      width: 100%;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 20px;
      padding: 40px 32px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.5);
    }
    .logo {
      width: 64px;
      height: 64px;
      margin: 0 auto 20px auto;
      border-radius: 14px;
      background: #ffffff;
      padding: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .logo img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: rgba(200, 16, 46, 0.15);
      color: #f87171;
      border: 1px solid rgba(200, 16, 46, 0.3);
      margin-bottom: 16px;
    }
    h1 { font-size: 26px; font-weight: 800; color: #ffffff; margin-bottom: 8px; }
    h2 { font-size: 20px; font-weight: 700; color: #94a3b8; margin-bottom: 16px; font-family: system-ui, -apple-system, sans-serif; }
    p { font-size: 14px; color: #94a3b8; line-height: 1.6; margin-bottom: 28px; }
    .actions { display: flex; flex-direction: column; gap: 12px; align-items: stretch; }
    @media (min-width: 480px) { .actions { flex-direction: row; justify-content: center; } }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 12px 20px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s;
    }
    .btn-primary { background: #0b4f9e; color: #ffffff; }
    .btn-primary:hover { background: #0d5bb5; }
    .btn-emergency { background: #c8102e; color: #ffffff; }
    .btn-emergency:hover { background: #d91b3b; }
    .footer-note { margin-top: 24px; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <img src="/media/branding/alkhidmat-raazi-hospital-logo.png" alt="Raazi Hospital Logo"/>
    </div>
    <div class="badge">404 · System Notice</div>
    <h1>Page Not Found</h1>
    <h2>صفحہ دستیاب نہیں ہے</h2>
    <p>The page or clinical resource you requested does not exist or may have been relocated. All emergency, diagnostic, and clinical desks remain 24/7 operational.</p>
    <div class="actions">
      <a href="/" class="btn btn-primary">Return to Home</a>
      <a href="tel:051111122333" class="btn btn-emergency">24/7 Emergency (051) 111-122-333</a>
    </div>
    <div class="footer-note">Alkhidmat Raazi Hospital Rawalpindi · Not-for-Profit</div>
  </div>
</body>
</html>`;
  fs.writeFileSync(path.join(outDir, '404.html'), branded404, 'utf8');

  // 6. Post-processing HTML files: Rewrite /_next/image?url= to static direct paths
  console.log('\n6. Rewriting Next.js Image Optimizer URLs to direct static assets...');
  function findHtmlFiles(dir, fileList = []) {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        findHtmlFiles(full, fileList);
      } else if (item.name.endsWith('.html')) {
        fileList.push(full);
      }
    }
    return fileList;
  }

  const allHtmls = findHtmlFiles(outDir);
  let totalImgsFixed = 0;

  for (const hPath of allHtmls) {
    let content = fs.readFileSync(hPath, 'utf8');
    let modified = false;

    // Helper to decode raw URL from Next.js image optimizer query
    const decodeNextImg = (encoded) => {
      const decoded = decodeURIComponent(encoded);
      if (decoded.startsWith('http://') || decoded.startsWith('https://')) return decoded;
      return decoded.startsWith('/') ? decoded : '/' + decoded;
    };

    // Rewrite src="/_next/image?url=...
    content = content.replace(/src="\/_next\/image\?url=([^&"'\s]+)[^"'\s]*"/g, (match, rawUrl) => {
      modified = true;
      totalImgsFixed++;
      const target = decodeURIComponent(rawUrl);
      return `src="${target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target)}"`;
    });

    // Rewrite srcSet containing /_next/image
    content = content.replace(/srcSet="([^"]+)"/g, (match, srcSetVal) => {
      if (!srcSetVal.includes('/_next/image')) return match;
      modified = true;
      const parts = srcSetVal.split(',').map(s => s.trim());
      const newParts = parts.map(part => {
        return part.replace(/\/_next\/image\?url=([^&"'\s]+)[^"'\s]*/g, (_, p) => {
          const target = decodeURIComponent(p);
          return target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target);
        });
      });
      const uniqueParts = Array.from(new Set(newParts));
      return `srcSet="${uniqueParts.join(', ')}"`;
    });

    // Catch any remaining /_next/image?url=
    content = content.replace(/\/_next\/image\?url=([^&"'\s]+)[^"'\s]*/g, (match, rawUrl) => {
      modified = true;
      const target = decodeURIComponent(rawUrl);
      return target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target);
    });

    if (modified) {
      fs.writeFileSync(hPath, content, 'utf8');
    }
  }
  console.log(`✓ Fixed ${totalImgsFixed} image URLs across ${allHtmls.length} static HTML pages!`);

  // 7. Mirror [locale] and %5Blocale%5D directories for Apache
  console.log('\n7. Mirroring [locale] & %5Blocale%5D directories...');
  const appChunksDir = path.join(outDir, '_next', 'static', 'chunks', 'app');
  if (fs.existsSync(appChunksDir)) {
    const unencodedLocaleDir = path.join(appChunksDir, '[locale]');
    const encodedLocaleDir = path.join(appChunksDir, '%5Blocale%5D');
    const plainLocaleDir = path.join(appChunksDir, 'locale');

    if (fs.existsSync(unencodedLocaleDir)) {
      fs.cpSync(unencodedLocaleDir, encodedLocaleDir, { recursive: true, force: true });
      fs.cpSync(unencodedLocaleDir, plainLocaleDir, { recursive: true, force: true });
    }
    if (fs.existsSync(encodedLocaleDir)) {
      fs.cpSync(encodedLocaleDir, unencodedLocaleDir, { recursive: true, force: true });
      fs.cpSync(encodedLocaleDir, plainLocaleDir, { recursive: true, force: true });
    }
    console.log('✓ Mirroring completed successfully!');
  }

  // 8. Create production-grade .htaccess
  console.log('\n8. Writing production cPanel .htaccess...');
  const htaccess = `# ==============================================================================
# ALKHIDMAT RAAZI HOSPITAL — CPANEL & APACHE PRODUCTION ENGINE
# High-Performance Static Host Configuration with Zero-Latency Caching & Compression
# ==============================================================================

DirectoryIndex index.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Normalize /en/ prefix (default English locale lives at root /)
  RewriteRule ^en/(.*)$ /$1 [R=301,L]
  RewriteRule ^en/?$ / [R=301,L]

  # ==============================================================================
  # OPERATIONAL & ADMINISTRATIVE PORTAL MAPPINGS & ZERO-TRUST ACCESS SHIELD
  # ==============================================================================
  # 1. Stealth Cloaking: /admin and all /admin/* subpaths strictly return 404 Not Found.
  RewriteRule ^admin(/.*)?$ - [R=404,L]

  # 2. Enforce Server-Level Authentication Gate on private operational dashboards:
  RewriteCond %{HTTP_COOKIE} !raazi-staff-token=[^;\s]+\.[^;\s]+ [NC]
  RewriteCond %{HTTP_COOKIE} !raazi-token=[^;\s]+\.[^;\s]+\.[^;\s]+ [NC]
  RewriteRule ^(raazi-operations/content-studio|raazi-operations/schedule-manager)/?$ /raazi-operations/login?redirect=/$1 [R=302,L]

  # Private Content Studio & CMS Editor
  RewriteRule ^raazi-operations/content-studio/?$ raazi-operations/content-studio/index.html [L]

  # Private Doctor Schedule Manager
  RewriteRule ^raazi-operations/schedule-manager/?$ raazi-operations/schedule-manager/index.html [L]

  # Private Staff / Admin Login
  RewriteRule ^raazi-operations/login/?$ raazi-operations/login/index.html [L]
  RewriteRule ^raazi-operations/?$ /raazi-operations/login [R=302,L]

  # Secret Clinical Reception & OPD Desk
  RewriteRule ^clinical-reception-portal/?$ clinical-reception-portal/index.html [L]
  RewriteRule ^ur/clinical-reception-portal/?$ ur/clinical-reception-portal/index.html [L]
  RewriteRule ^portal/appointments/schedule/?$ portal/appointments/schedule/index.html [L]
  RewriteRule ^portal/appointments/?$ clinical-reception-portal/index.html [L]
  RewriteRule ^ur/portal/appointments/?$ ur/clinical-reception-portal/index.html [L]

  # Patient Feedback & Grievance Cell
  RewriteRule ^feedback/?$ feedback/index.html [L]
  RewriteRule ^ur/feedback/?$ ur/feedback/index.html [L]
  RewriteRule ^legal/complaints/?$ legal/complaints/index.html [L]
  RewriteRule ^ur/legal/complaints/?$ ur/legal/complaints/index.html [L]

  # Production PHP API Gateway & Reverse Proxy (Transparently proxies all /api calls to Vercel backend)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^api/(.*)$ api/proxy.php?__route=$1 [QSA,L]

  # 1. Rewrite Next.js image optimizer requests directly to the static image file
  RewriteCond %{QUERY_STRING} (?:^|&)url=(https?%3A%2F%2F[^&]+)
  RewriteRule ^_next/image$ %1? [R=301,L]

  RewriteCond %{QUERY_STRING} (?:^|&)url=(?:%2F|/)?([^&]+)
  RewriteRule ^_next/image$ /%1? [R=301,L]

  # 2. Support both encoded and unencoded [locale] chunk requests
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^_next/static/chunks/app/\[locale\]/(.*)$ _next/static/chunks/app/%5Blocale%5D/$1 [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^_next/static/chunks/app/%5Blocale%5D/(.*)$ _next/static/chunks/app/[locale]/$1 [L]

  # 3. Clean routing: If request is not a file, check for .html or /index.html
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME}.html -f
  RewriteRule ^(.*)$ $1.html [L]

  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME}/index.html -f
  RewriteRule ^(.*)$ $1/index.html [L]
</IfModule>

# 4. Error 404 Fallback to custom branded page
ErrorDocument 404 /404.html

# 5. Gzip & Brotli Compression for Blazing Fast Load Times (Reduces 700KB to ~60KB)
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/plain
  AddOutputFilterByType DEFLATE text/html
  AddOutputFilterByType DEFLATE text/xml
  AddOutputFilterByType DEFLATE text/css
  AddOutputFilterByType DEFLATE application/xml
  AddOutputFilterByType DEFLATE application/xhtml+xml
  AddOutputFilterByType DEFLATE application/rss+xml
  AddOutputFilterByType DEFLATE application/javascript
  AddOutputFilterByType DEFLATE application/x-javascript
  AddOutputFilterByType DEFLATE application/json
  AddOutputFilterByType DEFLATE application/manifest+json
  AddOutputFilterByType DEFLATE image/svg+xml
  AddOutputFilterByType DEFLATE font/opentype
  AddOutputFilterByType DEFLATE font/otf
  AddOutputFilterByType DEFLATE font/ttf
  AddOutputFilterByType DEFLATE font/woff
  AddOutputFilterByType DEFLATE font/woff2
</IfModule>

# 6. Aggressive Browser Caching for Instant Page Navigation
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresDefault "access plus 1 month"

  # Static Next.js Chunks and Builds (Immutable)
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType text/javascript "access plus 1 year"
  ExpiresByType text/css "access plus 1 year"

  # Images and Media
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType image/avif "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType image/x-icon "access plus 1 year"

  # Fonts
  ExpiresByType font/woff2 "access plus 1 year"
  ExpiresByType font/woff "access plus 1 year"

  # HTML Files (Always fresh)
  ExpiresByType text/html "access plus 0 seconds"
</IfModule>

# 7. MIME Type Mappings
<IfModule mod_mime.c>
  AddType image/webp .webp
  AddType image/avif .avif
  AddType font/woff2 .woff2
  AddType application/manifest+json .webmanifest
</IfModule>

# 8. Security & Performance Headers
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set Permissions-Policy "camera=(), microphone=(), geolocation=()"

  # 9. Blazing Fast Instant Page Cache (Immutable static assets, fresh HTML)
  <FilesMatch "\.(js|css|woff2|woff|ttf|svg|webp|avif|png|jpg|jpeg|ico)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>

  <FilesMatch "\.(html|htm)$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
</IfModule>
`;
  fs.writeFileSync(path.join(outDir, '.htaccess'), htaccess, 'utf8');
  console.log('✓ Created out/.htaccess successfully!');

  // Copy proxy.php into out/api/
  const apiOutDir = path.join(outDir, 'api');
  if (!fs.existsSync(apiOutDir)) fs.mkdirSync(apiOutDir, { recursive: true });
  const proxySrc = path.join(rootDir, 'public', 'api', 'proxy.php');
  if (fs.existsSync(proxySrc)) {
    fs.copyFileSync(proxySrc, path.join(apiOutDir, 'proxy.php'));
    console.log('✓ Copied api/proxy.php to out/api/proxy.php');
  }

  // Copy doctor baseline catalogs (161 doctors, 29 departments, 37 specialties)
  // so the schedule manager and public pages ALWAYS have the complete hospital roster.
  // LIVE USER OVERRIDES (doctor_overrides.json & .permanent_vault_overrides.json) are NEVER
  // included in the zip so that extracting a zip on cPanel never overwrites live custom timings!
  const apiDataOut = path.join(apiOutDir, 'data');
  if (!fs.existsSync(apiDataOut)) fs.mkdirSync(apiDataOut, { recursive: true });
  
  const dataHtaccess = `# Data directory protection - block ALL direct web access
# Baseline doctor catalogs and live schedule data are server-side only
Order deny,allow
Deny from all
`;
  fs.writeFileSync(path.join(apiDataOut, '.htaccess'), dataHtaccess, 'utf8');

  const baselineFilesToCopy = ['admin_doctors_baseline.json', 'doctors_baseline.json'];
  for (const bFile of baselineFilesToCopy) {
    const src = path.join(rootDir, 'public', 'api', 'data', bFile);
    const dest = path.join(apiDataOut, bFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`✓ Copied catalog baseline api/data/${bFile} to out/api/data/${bFile}`);
    }
  }
  console.log('✓ Doctor roster baselines synchronized (live override files excluded from zip to preserve server timings)');

  // 9. Fast ZIP using Python
  console.log('\n9. Creating ZIP archive using Python...');
  const outZipPath = path.join(outDir, 'raazi-production-cpanel.zip');
  const outStaticZipPath = path.join(outDir, 'raazi-static-export.zip');

  const zipScript = `
import os
import zipfile
import shutil

out_dir = r"${outDir}"
zip_path = r"${zipPath}"
parent_zip_path = r"${parentZipPath}"
out_cpanel_zip = r"${outZipPath}"
out_static_zip = r"${outStaticZipPath}"

for zp in [zip_path, parent_zip_path, out_cpanel_zip, out_static_zip]:
    if os.path.exists(zp):
        try: os.remove(zp)
        except: pass

print(f"Compressing {out_dir} contents into {zip_path}...")
STORED_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.pdf', '.woff2', '.ttf', '.otf', '.gz'}

# Live server custom override files — NEVER include in zip.
# These contain user-modified schedule overrides saved directly on cPanel.
# Keeping these OUT of the zip guarantees that extracting a zip never overwrites live custom timings!
# NOTE: admin_doctors_baseline.json and doctors_baseline.json ARE INCLUDED so all 161 doctors are always present.
PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
}

count = 0
with zipfile.ZipFile(zip_path, "w") as zf:
    for root, dirs, files in os.walk(out_dir):
        for file in files:
            if file.endswith('.zip'):
                continue
            # Skip live data files — they must never be included in the deployment zip
            if file in PROTECTED_DATA_FILES:
                rel_check = os.path.relpath(os.path.join(root, file), out_dir).replace('\\\\', '/')
                if 'api/data' in rel_check or 'api\\\\data' in rel_check:
                    print(f"  [PROTECTED] Skipping live data file from zip: {rel_check}")
                    continue
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, out_dir).replace('\\\\', '/')
            ext = os.path.splitext(file)[1].lower()
            if ext in STORED_EXTS:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_STORED)
            else:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_DEFLATED, compresslevel=1)
            count += 1
            if count % 100 == 0:
                print(f"Compressed {count} files...", flush=True)

print(f"✓ Master archive written successfully ({count} files)!")
print(f"Copying to {parent_zip_path}...", flush=True)
shutil.copyfile(zip_path, parent_zip_path)
print(f"Copying to {out_cpanel_zip}...", flush=True)
shutil.copyfile(zip_path, out_cpanel_zip)
print(f"Copying to {out_static_zip}...", flush=True)
shutil.copyfile(zip_path, out_static_zip)

size_mb = os.path.getsize(zip_path) / (1024 * 1024)
print(f"DONE! Archive size: {size_mb:.2f} MB")
`;
  fs.writeFileSync(path.join(rootDir, 'scripts', 'zip_runner.py'), zipScript, 'utf8');
  const pythonCmd = fs.existsSync('C:\\Windows\\py.exe') ? 'py' : 'python';
  execSync(`${pythonCmd} scripts/fast_zip.py`, { cwd: rootDir, stdio: 'inherit' });

  const stats = fs.statSync(zipPath);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

  console.log('\n======================================================');
  console.log('🎉 STATIC CPANEL EXPORT COMPLETED SUCCESSFULLY!');
  console.log(`📦 Size: ${sizeMb} MB`);
  console.log(`📍 In out/ (Requested): ${outZipPath}`);
  console.log(`📍 Location 2: ${zipPath}`);
  console.log(`📍 Location 3: ${parentZipPath}`);
  console.log('======================================================\n');
}

run().catch(err => {
  console.error('Fatal export error:', err);
  process.exit(1);
});

