import { chromium } from 'playwright';

async function testDoctors() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('https://alkhidmatraazi.com/doctors', { waitUntil: 'networkidle', timeout: 30000 });
  const hasSystemNotice = await page.evaluate(() => document.body.innerText.includes('System Notice'));
  console.log('Doctors page System Notice:', hasSystemNotice);
  console.log('Doctors title:', await page.title());
  console.log('Errors:', errors);
  await browser.close();
}

testDoctors();
