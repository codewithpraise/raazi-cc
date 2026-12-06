import { chromium } from '@playwright/test';

async function testAllDropdownLinks() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // Open dropdown
  await page.locator('#services-menu-trigger').click();
  await page.waitForTimeout(400);

  const links = await page.evaluate(() => {
    const anchors = Array.from(document.querySelectorAll('#services-dropdown-panel a'));
    return anchors.map(a => a.getAttribute('href'));
  });
  console.log('Dropdown links discovered:', links);

  for (const href of links) {
    console.log(`Testing navigation to ${href}...`);
    const resp = await page.goto(`http://localhost:3000${href}`, { waitUntil: 'domcontentloaded' });
    console.log(`Status for ${href}:`, resp.status());
    await page.waitForTimeout(400);
  }

  await browser.close();
}

testAllDropdownLinks().catch(console.error);
