import { chromium } from '@playwright/test';
import path from 'path';

const ARTIFACTS_DIR = 'C:\\Users\\DELL\\.gemini\\antigravity-ide\\brain\\b9a1b9d0-eacf-4073-8a9f-cced711af613';

async function finalVerify() {
  console.log('Starting Chrome for final verification...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // 1. Verify hovering over Services
  console.log('1. Hovering over Services nav link...');
  await page.locator('#services-nav-link').hover();
  await page.waitForTimeout(500);

  const isDropdownVisible = await page.evaluate(() => {
    const panel = document.querySelector('#services-dropdown-panel');
    if (!panel) return false;
    const rect = panel.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && window.getComputedStyle(panel).display !== 'none';
  });
  console.log('Dropdown visible on hover:', isDropdownVisible);

  const hoverShot = path.join(ARTIFACTS_DIR, 'final_services_hover.png');
  await page.screenshot({ path: hoverShot, clip: { x: 0, y: 0, width: 1280, height: 600 } });
  console.log('Saved hover screenshot:', hoverShot);

  // 2. Click a link inside dropdown: Diagnostic Laboratory
  console.log('2. Clicking Diagnostic Laboratory inside dropdown...');
  const labLink = page.locator('#services-dropdown-panel a[href*="diagnostic-centre"]').first();
  await labLink.click();
  await page.waitForTimeout(2000);
  console.log('Navigated to:', page.url());

  // 3. Return home and click Services text link directly
  console.log('3. Navigating back to home...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  console.log('Clicking Services text link directly...');
  await page.locator('#services-nav-link').click();
  await page.waitForTimeout(2000);
  console.log('Navigated to:', page.url());

  // 4. Test 1024px navbar fit
  console.log('4. Testing 1024px navbar layout...');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const overflow1024 = await page.evaluate(() => {
    const header = document.querySelector('header');
    const container = header ? header.querySelector('div') : null;
    return {
      scrollWidth: container ? container.scrollWidth : 0,
      clientWidth: container ? container.clientWidth : 0,
      isOverflowing: container ? container.scrollWidth > container.clientWidth : false
    };
  });
  console.log('1024px navbar overflow check:', overflow1024);

  const shot1024 = path.join(ARTIFACTS_DIR, 'final_navbar_1024.png');
  await page.screenshot({ path: shot1024, clip: { x: 0, y: 0, width: 1024, height: 160 } });
  console.log('Saved 1024 screenshot:', shot1024);

  await browser.close();
  console.log('FINAL VERIFICATION COMPLETED SUCCESSFULLY!');
}

finalVerify().catch(console.error);
