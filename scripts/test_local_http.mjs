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

  if (!fs.existsSync(filePath)) {
    // Try .html
    if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    }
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

server.listen(8085, async () => {
  console.log('Server running on http://localhost:8085');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push('PAGE ERROR: ' + err.message));

  console.log('Navigating to http://localhost:8085/feedback ...');
  await page.goto('http://localhost:8085/feedback', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'scratch/http_local_feedback.png', fullPage: true });

  const hasNotice = await page.evaluate(() => document.body.innerText.includes('System Notice'));
  const h1 = await page.$eval('h1', el => el.innerText).catch(() => 'No H1');
  console.log('H1:', h1);
  console.log('Has System Notice:', hasNotice);
  console.log('Console Errors count:', consoleErrors.length);
  consoleErrors.forEach(e => console.log('  ', e));

  await browser.close();
  server.close();
});
