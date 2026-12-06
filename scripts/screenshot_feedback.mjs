import { chromium } from 'playwright';
import path from 'path';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
  
  const localHtml = 'file:///' + path.resolve('out/feedback.html').replace(/\\/g, '/');
  console.log('Loading:', localHtml);
  await page.goto(localHtml, { waitUntil: 'load' });
  await page.screenshot({ path: 'scratch/local_feedback.png', fullPage: true });
  console.log('Saved scratch/local_feedback.png');

  try {
    console.log('Loading live https://alkhidmatraazi.com/feedback ...');
    await page.goto('https://alkhidmatraazi.com/feedback', { waitUntil: 'networkidle', timeout: 15000 });
    await page.screenshot({ path: 'scratch/live_feedback.png', fullPage: true });
    console.log('Saved scratch/live_feedback.png');
  } catch (e) {
    console.log('Error loading live:', e.message);
  }

  await browser.close();
})();
