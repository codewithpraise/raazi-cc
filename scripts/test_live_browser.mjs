import { chromium } from 'playwright';

async function testUrl(url) {
  console.log(`\nTesting ${url}...`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', err => {
    consoleErrors.push('PAGE ERROR: ' + err.message);
  });

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    // Check if System Notice is visible
    const hasSystemNotice = await page.evaluate(() => {
      return document.body.innerText.includes('System Notice');
    });

    const title = await page.title();
    const h1 = await page.$eval('h1', el => el.innerText).catch(() => 'No H1');
    const formVisible = await page.$('form').then(el => Boolean(el));

    console.log(`Title: ${title}`);
    console.log(`H1: ${h1}`);
    console.log(`Form visible: ${formVisible}`);
    console.log(`System Notice displayed: ${hasSystemNotice}`);
    if (consoleErrors.length > 0) {
      console.log(`Console Errors (${consoleErrors.length}):`);
      consoleErrors.forEach(e => console.log('  ', e));
    } else {
      console.log('No console errors!');
    }
  } catch (e) {
    console.error(`Failed to load ${url}:`, e.message);
  } finally {
    await browser.close();
  }
}

async function run() {
  await testUrl('https://alkhidmatraazi.com/feedback');
  await testUrl('https://alkhidmatraazi.com/legal/complaints');
}

run();
