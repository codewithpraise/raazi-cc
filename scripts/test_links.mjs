import { chromium } from '@playwright/test';

async function testLinks() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  
  // Listen to console and page errors
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // Check link attributes
  const linkDetails = await page.evaluate(() => {
    const sLink = document.querySelector('#services-nav-link');
    const dLink = document.querySelector('header nav a[href*="doctors"]');
    return {
      services: {
        tagName: sLink ? sLink.tagName : null,
        href: sLink ? sLink.getAttribute('href') : null,
        outerHTML: sLink ? sLink.outerHTML : null
      },
      doctors: {
        tagName: dLink ? dLink.tagName : null,
        href: dLink ? dLink.getAttribute('href') : null,
      }
    };
  });
  console.log('Link details:', linkDetails);

  console.log('Clicking Doctors link...');
  await page.locator('header nav a[href*="doctors"]').first().click();
  await page.waitForTimeout(2000);
  console.log('URL after clicking Doctors:', page.url());

  console.log('Navigating back to home...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  console.log('Clicking Services nav link directly...');
  await page.locator('#services-nav-link').click();
  await page.waitForTimeout(2000);
  console.log('URL after clicking Services:', page.url());

  await browser.close();
}

testLinks().catch(console.error);
