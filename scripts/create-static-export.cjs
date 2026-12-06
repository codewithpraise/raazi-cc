const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const zipPath = path.join(rootDir, 'raazi-static-export.zip');
const parentZipPath = path.join(rootDir, '..', 'raazi-static-export.zip');
const liveHost = 'https://alkhidmat-raazi.vercel.app';

console.log('1. Setting up out directory at:', outDir);
if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

// Copy public directory to out
const publicDir = path.join(rootDir, 'public');
if (fs.existsSync(publicDir)) {
  console.log('2. Copying public/ assets to out/ ...');
  fs.cpSync(publicDir, outDir, { recursive: true });
}

// Copy .next/static to out/_next/static
const nextStaticDir = path.join(rootDir, '.next', 'static');
const outNextStaticDir = path.join(outDir, '_next', 'static');
if (fs.existsSync(nextStaticDir)) {
  console.log('3. Copying .next/static/ to out/_next/static/ ...');
  fs.mkdirSync(outNextStaticDir, { recursive: true });
  fs.cpSync(nextStaticDir, outNextStaticDir, { recursive: true });
}

// Fetch helper
function fetchUrl(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (redirectUrl.startsWith('/')) redirectUrl = liveHost + redirectUrl;
        return fetchUrl(redirectUrl).then(resolve);
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode, data: Buffer.concat(chunks), headers: res.headers });
      });
    }).on('error', err => {
      console.warn(`Failed to fetch ${url}:`, err.message);
      resolve(null);
    });
  });
}

// List of core routes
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
  '/portal/appointments',
  '/ur/portal/appointments',
  '/portal/appointments/schedule',
  '/robots.txt',
  '/manifest.webmanifest',
  '/sitemap.xml',
];

// Add doctor slug routes
try {
  const doctorsFile = fs.readFileSync(path.join(rootDir, 'src/lib/data/doctors.ts'), 'utf8');
  const slugMatches = doctorsFile.match(/slug:\s*['"]([^'"]+)['"]/g) || [];
  const slugs = Array.from(new Set(slugMatches.map(m => m.replace(/slug:\s*['"]|['"]/g, ''))));
  console.log(`Found ${slugs.length} doctor profiles to export.`);
  slugs.forEach(s => {
    routes.push(`/doctors/${s}`);
    routes.push(`/ur/doctors/${s}`);
  });
} catch (e) {
  console.warn('Could not parse doctor slugs:', e.message);
}

async function run() {
  console.log(`4. Fetching and generating ${routes.length} static pages from live deployment...`);
  
  // Download static assets referenced in live HTML to ensure zero 404s
  const downloadedAssets = new Set();

  async function checkAndDownloadAsset(assetPath) {
    if (!assetPath || downloadedAssets.has(assetPath)) return;
    downloadedAssets.add(assetPath);
    if (!assetPath.startsWith('/_next/')) return;

    const localAssetPath = path.join(outDir, assetPath);
    if (fs.existsSync(localAssetPath)) return;

    const fullUrl = liveHost + assetPath;
    const res = await fetchUrl(fullUrl);
    if (res && res.status === 200) {
      fs.mkdirSync(path.dirname(localAssetPath), { recursive: true });
      fs.writeFileSync(localAssetPath, res.data);
    }
  }

  // Batch process routes with concurrency
  const concurrency = 8;
  for (let i = 0; i < routes.length; i += concurrency) {
    const chunk = routes.slice(i, i + concurrency);
    await Promise.all(chunk.map(async (route) => {
      const url = liveHost + route;
      const res = await fetchUrl(url);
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
      }

      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, res.data);

      // Extract referenced _next scripts and stylesheets
      if (typeof res.data.toString === 'function') {
        const text = res.data.toString('utf8');
        const assetMatches = text.match(/\/_next\/static\/[a-zA-Z0-9_\-\.\/]+/g) || [];
        for (const asset of assetMatches) {
          await checkAndDownloadAsset(asset);
        }
      }
    }));
    process.stdout.write(`\rExported ${Math.min(i + concurrency, routes.length)} / ${routes.length} pages...`);
  }

  console.log('\n\n5. Creating 404.html fallback...');
  const notFoundRes = await fetchUrl(liveHost + '/_not-found');
  if (notFoundRes && notFoundRes.status === 200) {
    fs.writeFileSync(path.join(outDir, '404.html'), notFoundRes.data);
  } else if (fs.existsSync(path.join(outDir, 'index.html'))) {
    fs.copyFileSync(path.join(outDir, 'index.html'), path.join(outDir, '404.html'));
  }

  console.log('\n6. Zipping contents of out/ (not the out folder itself)...');
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  if (fs.existsSync(parentZipPath)) fs.unlinkSync(parentZipPath);

  // Using PowerShell Compress-Archive to zip the CONTENTS of out/
  const psCmd = `Compress-Archive -Path "${outDir}\\*" -DestinationPath "${zipPath}" -Force`;
  execSync(`powershell.exe -NoProfile -Command "${psCmd}"`, { stdio: 'inherit' });

  // Copy to parent directory as well so user can access from d:\raazi or d:\raazi\raazi-platform
  fs.copyFileSync(zipPath, parentZipPath);

  const stats = fs.statSync(zipPath);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

  console.log(`\n🎉 ZIP CREATED SUCCESSFULLY!`);
  console.log(`📦 Size: ${sizeMb} MB`);
  console.log(`📍 Location 1: ${zipPath}`);
  console.log(`📍 Location 2: ${parentZipPath}`);
}

run().catch(err => {
  console.error('Export error:', err);
  process.exit(1);
});
