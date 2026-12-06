import http from 'http';
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const outDir = path.resolve('out');

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  let reqPath = decodeURIComponent(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';
  
  let filePath = path.join(outDir, reqPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath) && fs.existsSync(filePath + '.html')) {
    filePath = filePath + '.html';
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found: ' + reqPath);
  }
});

server.listen(8086, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });

  const testRoutes = [
    '/feedback',
    '/ur/feedback',
    '/legal/complaints',
    '/ur/legal/complaints',
    '/doctors',
    '/about',
    '/contact',
  ];

  for (const route of testRoutes) {
    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(`http://localhost:8086${route}`, { waitUntil: 'networkidle' });
    const hasNotice = await page.evaluate(() => document.body.innerText.includes('System Notice'));
    const title = await page.title();
    console.log(`Route [${route}]: Notice=${hasNotice} | Errors=${errors.length} | Title="${title}"`);
  }

  await browser.close();
  server.close();
});
