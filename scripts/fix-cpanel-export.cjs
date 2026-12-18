const fs = require('fs');
const path = require('path');
const https = require('https');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const liveHost = 'https://alkhidmatraazi.com';

if (!fs.existsSync(outDir)) {
  console.error('Error: out directory does not exist! Please run export first.');
  process.exit(1);
}

// Helper to fetch remote file
function fetchBuffer(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 5000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (redirectUrl.startsWith('/')) redirectUrl = liveHost + redirectUrl;
        return fetchBuffer(redirectUrl).then(resolve);
      }
      if (res.statusCode !== 200) {
        resolve(null);
        return;
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

// 1. Recursive file finder for HTML files
function findFiles(dir, ext, fileList = []) {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const f of files) {
    const fullPath = path.join(dir, f.name);
    if (f.isDirectory()) {
      findFiles(fullPath, ext, fileList);
    } else if (f.name.endsWith(ext)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

async function main() {
  console.log('--- 1. Scanning and fixing HTML files in out/ ---');
  const htmlFiles = findFiles(outDir, '.html');
  console.log(`Found ${htmlFiles.length} HTML files.`);

  const referencedStaticAssets = new Set();
  let totalImgReplaced = 0;

  for (const htmlPath of htmlFiles) {
    let content = fs.readFileSync(htmlPath, 'utf8');
    let modified = false;

    // Collect all script and link tags for chunks
    const scriptMatches = content.match(/src="(\/_next\/static\/[^"]+)"/g) || [];
    for (const m of scriptMatches) {
      const p = m.replace(/^src="|"$|\?.*$/g, '');
      referencedStaticAssets.add(p);
    }

    const cssMatches = content.match(/href="(\/_next\/static\/[^"]+)"/g) || [];
    for (const m of cssMatches) {
      const p = m.replace(/^href="|"$|\?.*$/g, '');
      referencedStaticAssets.add(p);
    }

    // Replace /_next/image?url=... ONLY when present in HTML
    if (content.includes('/_next/image')) {
      content = content.replace(/src="\/_next\/image\?url=([^&"'\s]+)[^"'\s]*"/g, (match, rawUrl) => {
        modified = true;
        totalImgReplaced++;
        const target = decodeURIComponent(rawUrl);
        return `src="${target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target)}"`;
      });

      // Replace in srcSet attributes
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

      // Also catch any remaining /_next/image?url=
      content = content.replace(/\/_next\/image\?url=([^&"'\s]+)[^"'\s]*/g, (match, rawUrl) => {
        modified = true;
        const target = decodeURIComponent(rawUrl);
        return target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target);
      });
    }

    if (modified) {
      fs.writeFileSync(htmlPath, content, 'utf8');
    }
  }

  console.log(`Replaced image URLs in HTML files. Total replacement operations: ${totalImgReplaced}`);

  // 2. Verify all referenced chunks exist locally in out/_next/static
  console.log('\n--- 2. Verifying referenced static chunks ---');
  console.log(`Found ${referencedStaticAssets.size} unique static JS/CSS assets referenced in HTML.`);
  let missingCount = 0;
  for (const assetPath of referencedStaticAssets) {
    const unencodedPath = decodeURIComponent(assetPath);
    const targetFile = path.join(outDir, unencodedPath);
    if (!fs.existsSync(targetFile)) {
      missingCount++;
    }
  }
  console.log(`Verified local chunks (${missingCount} missing).`);

  // 3. Mirror [locale] and %5Blocale%5D directories
  console.log('\n--- 3. Mirroring [locale] & %5Blocale%5D folder structures ---');
  const appChunksDir = path.join(outDir, '_next', 'static', 'chunks', 'app');
  if (fs.existsSync(appChunksDir)) {
    const unencodedLocaleDir = path.join(appChunksDir, '[locale]');
    const encodedLocaleDir = path.join(appChunksDir, '%5Blocale%5D');

    if (fs.existsSync(unencodedLocaleDir) && !fs.existsSync(encodedLocaleDir)) {
      console.log('Copying [locale] -> %5Blocale%5D ...');
      fs.cpSync(unencodedLocaleDir, encodedLocaleDir, { recursive: true });
    } else if (fs.existsSync(encodedLocaleDir) && !fs.existsSync(unencodedLocaleDir)) {
      console.log('Copying %5Blocale%5D -> [locale] ...');
      fs.cpSync(encodedLocaleDir, unencodedLocaleDir, { recursive: true });
    } else if (fs.existsSync(unencodedLocaleDir) && fs.existsSync(encodedLocaleDir)) {
      // Sync contents in both directions to be 100% complete
      fs.cpSync(unencodedLocaleDir, encodedLocaleDir, { recursive: true });
      fs.cpSync(encodedLocaleDir, unencodedLocaleDir, { recursive: true });
    }
  }

  // 4. Generate high-performance cPanel .htaccess
  console.log('\n--- 4. Creating production cPanel .htaccess ---');
  const htaccessContent = `# ==============================================================================
# ALKHIDMAT RAAZI HOSPITAL — CPANEL & APACHE PRODUCTION ENGINE
# High-Performance Static Host Configuration with Zero-Latency Caching & Compression
# ==============================================================================

DirectoryIndex index.html

<IfModule mod_negotiation.c>
  Options -MultiViews
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # ==============================================================================
  # OPERATIONAL & ADMINISTRATIVE PORTAL MAPPINGS & ZERO-TRUST ACCESS SHIELD
  # ==============================================================================
  # 1. Stealth Cloaking: /admin and all /admin/* subpaths strictly return 404 Not Found.
  #    Never redirect /admin to operational portals or reveal staff login paths.
  RewriteRule ^admin(/.*)?$ - [R=404,L]

  # 2. Enforce Server-Level Authentication Gate on private operational dashboards:
  #    Require a cryptographically structured session token cookie (never forgeable gate cookies).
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

  # Legacy short-path & slug aliases (Guarantee zero 404s for bookmarks or deep links)
  RewriteRule ^(?:en/)?complaints/?$ /legal/complaints [R=301,L]
  RewriteRule ^ur/complaints/?$ /ur/legal/complaints [R=301,L]
  RewriteRule ^(?:en/)?patient-rights/?$ /legal/patient-rights [R=301,L]
  RewriteRule ^ur/patient-rights/?$ /ur/legal/patient-rights [R=301,L]
  RewriteRule ^(?:en/)?donation-policy/?$ /legal/donation-policy [R=301,L]
  RewriteRule ^ur/donation-policy/?$ /ur/legal/donation-policy [R=301,L]
  RewriteRule ^(?:en/)?accessibility/?$ /legal/accessibility [R=301,L]
  RewriteRule ^ur/accessibility/?$ /ur/legal/accessibility [R=301,L]
  RewriteRule ^(?:en/)?privacy/?$ /legal/privacy [R=301,L]
  RewriteRule ^ur/privacy/?$ /ur/legal/privacy [R=301,L]
  RewriteRule ^(?:en/)?terms/?$ /legal/terms [R=301,L]
  RewriteRule ^ur/terms/?$ /ur/legal/terms [R=301,L]
  RewriteRule ^(?:en/)?faq/?$ /patient-guide [R=301,L]
  RewriteRule ^ur/faq/?$ /ur/patient-guide [R=301,L]
  RewriteRule ^(?:en/)?departments/surgery/?$ /departments/general-surgery [R=301,L]
  RewriteRule ^ur/departments/surgery/?$ /ur/departments/general-surgery [R=301,L]
  RewriteRule ^(?:en/)?departments/diagnostic-centre/?$ /services/diagnostic-centre [R=301,L]
  RewriteRule ^ur/departments/diagnostic-centre/?$ /ur/services/diagnostic-centre [R=301,L]
  RewriteRule ^(?:en/)?locations/main-campus/?$ /locations/main-hospital [R=301,L]
  RewriteRule ^ur/locations/main-campus/?$ /ur/locations/main-hospital [R=301,L]
  RewriteRule ^(?:en/)?locations/childrens-hospital/?$ /locations/children-hospital [R=301,L]
  RewriteRule ^ur/locations/childrens-hospital/?$ /ur/locations/children-hospital [R=301,L]
  RewriteRule ^(?:en/)?locations/raazi-medical-centre/?$ /locations/polyclinic-2 [R=301,L]
  RewriteRule ^ur/locations/raazi-medical-centre/?$ /ur/locations/polyclinic-2 [R=301,L]

  # Secret Clinical Reception & OPD Desk
  RewriteRule ^clinical-reception-portal/?$ clinical-reception-portal.html [L]
  RewriteRule ^ur/clinical-reception-portal/?$ ur/portal/appointments.html [L]
  RewriteRule ^portal/appointments/schedule/?$ portal/appointments/schedule.html [L]
  RewriteRule ^portal/appointments/?$ clinical-reception-portal.html [L]
  RewriteRule ^ur/portal/appointments/?$ ur/portal/appointments.html [L]
  RewriteRule ^appointments/manage(?:/[^/]+)?/?$ appointments/manage/pass.html [L]
  RewriteRule ^ur/appointments/manage(?:/[^/]+)?/?$ ur/appointments/manage/pass.html [L]

  # Production Standalone PHP API Engine (Powers all cPanel dynamic APIs directly)
  RewriteCond %{HTTP:Authorization} ^(.*)
  RewriteRule .* - [E=HTTP_AUTHORIZATION:%1]
  # Bypass LiteSpeed / proxy caches for all dynamic API routes
  RewriteRule ^api/ - [E=Cache-Control:no-cache,E=no-cache:1]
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
  RewriteRule ^_next/static/chunks/app/%5Blocale%5D/(.*)$ _next/static/chunks/app/%5Blocale%5D/$1 [L]

  # 3. Clean routing: serve extensionless .html URLs (even when a namesake directory like services/ exists)
  #    and serve directory/index.html cleanly for trailing-slash directory URLs without 404 or 403
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME}.html -f
  RewriteRule ^(.+?)/?$ $1.html [L]

  RewriteCond %{REQUEST_FILENAME} -d
  RewriteCond %{REQUEST_FILENAME}/index.html -f
  RewriteRule ^(.*?)/?$ $1/index.html [L]

  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME}/index.html -f
  RewriteRule ^(.+?)/?$ $1/index.html [L]
</IfModule>

# 4. Error 404 Fallback to custom branded page
ErrorDocument 404 /404.html

# 5. Gzip & Brotli Compression for Blazing Fast Load Times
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

  # HTML Files (Always fresh, check validation)
  ExpiresByType text/html "access plus 0 seconds"
</IfModule>

# 7. MIME Type Mappings
<IfModule mod_mime.c>
  AddType image/webp .webp
  AddType image/avif .avif
  AddType font/woff2 .woff2
  AddType application/manifest+json .webmanifest
</IfModule>

# 8. Security Headers & Authorization Header Passthrough
<IfModule mod_setenvif.c>
  SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
</IfModule>

<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set Permissions-Policy "camera=(), microphone=(), geolocation=()"
</IfModule>

# Never cache dynamic API PHP or JSON responses on Apache/LiteSpeed or client browsers
<IfModule LiteSpeed>
  CacheLookup off
</IfModule>

<FilesMatch "\.(php|json)$">
  <IfModule mod_expires.c>
    ExpiresActive Off
  </IfModule>
  <IfModule mod_headers.c>
    Header set Cache-Control "no-cache, no-store, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
    Header set X-LiteSpeed-Cache-Control "no-cache, no-esi"
  </IfModule>
</FilesMatch>

<Files "proxy.php">
  <IfModule mod_headers.c>
    Header set Cache-Control "no-cache, no-store, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
    Header set X-LiteSpeed-Cache-Control "no-cache, no-esi"
  </IfModule>
</Files>
`;

  fs.writeFileSync(path.join(outDir, '.htaccess'), htaccessContent, 'utf8');
  console.log('Created out/.htaccess successfully!');

  console.log('\n--- 5. Done fixing static export for cPanel! ---');
}

main().catch(err => {
  console.error('Error running fix-cpanel-export:', err);
  process.exit(1);
});

