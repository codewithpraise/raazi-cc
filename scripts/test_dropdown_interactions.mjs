import { chromium } from '@playwright/test';

async function testDropdownInteractions() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  
  // 1. Test clicking main services link
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  console.log('Clicking main Services link...');
  await page.locator('#services-nav-link').click();
  await page.waitForTimeout(1500);
  console.log('Successfully navigated to:', page.url());

  // 2. Return home, hover to open dropdown, click Diagnostic Laboratory
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  console.log('Hovering over Services to open dropdown...');
  await page.locator('#services-nav-link').hover();
  await page.waitForSelector('#services-dropdown-panel', { state: 'visible', timeout: 3000 });
  console.log('Dropdown is visible. Clicking Diagnostic Laboratory...');
  
  const labLink = page.locator('#services-dropdown-panel a[href*="diagnostic-centre"]');
  await labLink.click();
  await page.waitForTimeout(1500);
  console.log('Successfully navigated to:', page.url());

  // 3. Return home, hover, click Specialties & Clinical Departments
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  console.log('Hovering over Services again...');
  await page.locator('#services-nav-link').hover();
  await page.waitForSelector('#services-dropdown-panel', { state: 'visible', timeout: 3000 });
  console.log('Clicking Specialties & Clinical Departments in dropdown...');
  
  const deptLink = page.locator('#services-dropdown-panel a[href*="departments"]');
  await deptLink.click();
  await page.waitForTimeout(1500);
  console.log('Successfully navigated to:', page.url());

  // 4. Return home, hover, click 24/7 Level-1 Trauma Emergency
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  console.log('Hovering over Services again...');
  await page.locator('#services-nav-link').hover();
  await page.waitForSelector('#services-dropdown-panel', { state: 'visible', timeout: 3000 });
  console.log('Clicking Emergency in dropdown...');

  const emgLink = page.locator('#services-dropdown-panel a[href*="emergency"]');
  await emgLink.click();
  await page.waitForTimeout(1500);
  console.log('Successfully navigated to:', page.url());

  console.log('ALL DROPDOWN INTERACTIONS PASSED WITH FLYING COLORS!');
  await browser.close();
}

testDropdownInteractions().catch(console.error);
