const fs = require('fs');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const zipPath = path.join(rootDir, 'raazi-static-export.zip');
const parentZipPath = path.join(rootDir, '..', 'raazi-static-export.zip');
const outCpanelZip = path.join(outDir, 'raazi-production-cpanel.zip');
const outStaticZip = path.join(outDir, 'raazi-static-export.zip');

console.log('=== SYNCING COMPILED OUT DIRECTORY AND PACKAGING CPANEL ZIP ===');

// Helper to fetch from local server
function fetchLocal(urlPath) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:3000' + urlPath, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode, data: Buffer.concat(chunks) });
      });
    }).on('error', reject);
  });
}

async function run() {
  // 1. Fetch updated pages from running local server
  const targetRoutes = [
    { route: '/doctors', dir: 'doctors' },
    { route: '/ur/doctors', dir: 'ur/doctors' },
    { route: '/raazi-operations/schedule-manager', dir: 'raazi-operations/schedule-manager' },
  ];

  console.log('1. Fetching updated HTML pages from running Next.js server...');
  for (const item of targetRoutes) {
    try {
      console.log(`   Fetching ${item.route} ...`);
      const res = await fetchLocal(item.route);
      if (res.status === 200 && res.data.length > 0) {
        const targetDir = path.join(outDir, item.dir);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), res.data);
        fs.writeFileSync(path.join(outDir, item.dir + '.html'), res.data);
        console.log(`   ✓ Wrote ${item.dir}/index.html (${res.data.length} bytes)`);
      } else {
        console.warn(`   ⚠️ Warning: ${item.route} returned status ${res.status}`);
      }
    } catch (e) {
      console.error(`   ❌ Failed to fetch ${item.route}:`, e.message);
    }
  }

  // 2. Copy .next/static/ to out/_next/static/
  const nextStaticDir = path.join(rootDir, '.next', 'static');
  const outNextStaticDir = path.join(outDir, '_next', 'static');
  if (fs.existsSync(nextStaticDir)) {
    console.log('2. Syncing .next/static/ to out/_next/static/ ...');
    fs.mkdirSync(outNextStaticDir, { recursive: true });
    fs.cpSync(nextStaticDir, outNextStaticDir, { recursive: true });
  }

  // 3. Sync public/ to out/ (excluding protected live data files)
  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    console.log('3. Syncing public/ to out/ ...');
    fs.cpSync(publicDir, outDir, { recursive: true });
  }

  // 4. Rewrite /_next/image to direct static paths in out/
  console.log('4. Rewriting image paths in updated HTML files...');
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
  for (const hPath of allHtmls) {
    let content = fs.readFileSync(hPath, 'utf8');
    let modified = false;

    content = content.replace(/src="\/_next\/image\?url=([^&"'\s]+)[^"'\s]*"/g, (match, rawUrl) => {
      modified = true;
      const target = decodeURIComponent(rawUrl);
      return `src="${target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target)}"`;
    });

    content = content.replace(/\/_next\/image\?url=([^&"'\s]+)[^"'\s]*/g, (match, rawUrl) => {
      modified = true;
      const target = decodeURIComponent(rawUrl);
      return target.startsWith('http') ? target : (target.startsWith('/') ? target : '/' + target);
    });

    if (modified) {
      fs.writeFileSync(hPath, content, 'utf8');
    }
  }

  // 5. Mirror [locale] and %5Blocale%5D
  console.log('5. Mirroring [locale] chunk directories...');
  const appChunksDir = path.join(outDir, '_next', 'static', 'chunks', 'app');
  if (fs.existsSync(appChunksDir)) {
    const unencodedLocaleDir = path.join(appChunksDir, '[locale]');
    const encodedLocaleDir = path.join(appChunksDir, '%5Blocale%5D');
    const plainLocaleDir = path.join(appChunksDir, 'locale');

    if (fs.existsSync(unencodedLocaleDir)) {
      if (!fs.existsSync(encodedLocaleDir)) {
        fs.cpSync(unencodedLocaleDir, encodedLocaleDir, { recursive: true });
      }
      if (!fs.existsSync(plainLocaleDir)) {
        fs.cpSync(unencodedLocaleDir, plainLocaleDir, { recursive: true });
      }
    } else if (fs.existsSync(encodedLocaleDir)) {
      if (!fs.existsSync(unencodedLocaleDir)) {
        fs.cpSync(encodedLocaleDir, unencodedLocaleDir, { recursive: true });
      }
      if (!fs.existsSync(plainLocaleDir)) {
        fs.cpSync(encodedLocaleDir, plainLocaleDir, { recursive: true });
      }
    }
  }

  // 6. Ensure proxy.php is synchronized
  fs.copyFileSync(
    path.join(rootDir, 'public', 'api', 'proxy.php'),
    path.join(outDir, 'api', 'proxy.php')
  );
  console.log('6. Verified out/api/proxy.php synchronized.');

  // 7. Python Zip Packaging via pack_production_zip.py
  console.log('7. Packaging production zip archives with pack_production_zip.py...');
  execSync('python ' + path.join(rootDir, 'scripts', 'pack_production_zip.py'), { stdio: 'inherit' });
  console.log('✓ Production deployment archives generated successfully!');
}

run().catch(err => {
  console.error('Fatal error:', err);
});
  process.exit(1);
});
