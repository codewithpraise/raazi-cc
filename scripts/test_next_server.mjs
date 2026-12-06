import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push('PAGE ERROR: ' + err.message));

  console.log('Navigating to http://localhost:3000/feedback ...');
  await page.goto('http://localhost:3000/feedback', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'scratch/next_server_feedback.png', fullPage: true });

  const hasNotice = await page.evaluate(() => document.body.innerText.includes('System Notice'));
  const h1 = await page.$eval('h1', el => el.innerText).catch(() => 'No H1');
  const formVisible = await page.$('form').then(el => Boolean(el));

  console.log('H1:', h1);
  console.log('Form visible:', formVisible);
  console.log('Has System Notice:', hasNotice);
  console.log('Console Errors count:', consoleErrors.length);
  consoleErrors.forEach(e => console.log('  ', e));

  await browser.close();
})();
