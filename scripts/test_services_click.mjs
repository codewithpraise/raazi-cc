import { chromium } from '@playwright/test';
import path from 'path';

const ARTIFACTS_DIR = 'C:\\Users\\DELL\\.gemini\\antigravity-ide\\brain\\b9a1b9d0-eacf-4073-8a9f-cced711af613';

async function testServices() {
  console.log('Launching Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // Test 1: Hover over Services link and capture dropdown
  console.log('Hovering over Services link...');
  const servicesLink = page.locator('#services-nav-link');
  await servicesLink.hover();
  await page.waitForTimeout(400);

  const hoverShot = path.join(ARTIFACTS_DIR, 'services_dropdown_hovered_clean.png');
  await page.screenshot({ path: hoverShot, clip: { x: 0, y: 0, width: 1280, height: 600 } });
  console.log('Saved hover screenshot to:', hoverShot);

  // Test 2: Click the services-nav-link -> should navigate to /services
  console.log('Clicking services-nav-link to navigate...');
  await servicesLink.click();
  await page.waitForTimeout(1200);
  console.log('Page URL after clicking services link:', page.url());

  // Test 3: Navigate back, click one of the dropdown items
  console.log('Testing dropdown link navigation...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  await page.locator('#services-nav-link').hover();
  await page.waitForTimeout(400);

  const labLink = page.locator('#services-dropdown-panel a[href*="diagnostic-centre"]').first();
  console.log('Diagnostic lab link count:', await labLink.count());
  if (await labLink.count() > 0) {
    await labLink.click();
    await page.waitForTimeout(1200);
    console.log('Page URL after clicking Diagnostic Lab in dropdown:', page.url());
  }

  // Test 4: Check dark mode dropdown
  console.log('Testing dark mode...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const themeToggle = page.locator('button[aria-label*="theme" i], button:has-text("Dark"), button:has-text("Light")').first();
  if (await themeToggle.count() > 0) {
    await themeToggle.click();
    await page.waitForTimeout(400);
  }
  await page.locator('#services-nav-link').hover();
  await page.waitForTimeout(400);
  const darkShot = path.join(ARTIFACTS_DIR, 'services_dropdown_dark.png');
  await page.screenshot({ path: darkShot, clip: { x: 0, y: 0, width: 1280, height: 600 } });
  console.log('Saved dark mode screenshot to:', darkShot);

  await browser.close();
}

testServices().catch(console.error);
