import { chromium } from '@playwright/test';
import path from 'path';

const ARTIFACTS_DIR = 'C:\\Users\\DELL\\.gemini\\antigravity-ide\\brain\\b9a1b9d0-eacf-4073-8a9f-cced711af613';

async function verify() {
  console.log('Launching Chrome...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--no-sandbox', '--disable-gpu']
  });
  console.log('Chrome launched successfully.');

  const viewports = [
    { name: '1024', width: 1024, height: 768 },
    { name: '1280', width: 1280, height: 800 },
    { name: '1440', width: 1440, height: 900 }
  ];

  const results = [];

  for (const vp of viewports) {
    console.log(`Testing viewport ${vp.name}...`);
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);

    const data = await page.evaluate(() => {
      const header = document.querySelector('header');
      const navContainer = header ? header.querySelector('div') : null;
      const logo = navContainer ? navContainer.children[0] : null;
      const nav = navContainer ? navContainer.querySelector('nav') : null;
      const actionCluster = navContainer ? navContainer.children[navContainer.children.length - 1] : null;

      const windowWidth = window.innerWidth;
      const containerScrollWidth = navContainer ? navContainer.scrollWidth : 0;
      const containerClientWidth = navContainer ? navContainer.clientWidth : 0;

      const logoRect = logo ? logo.getBoundingClientRect() : null;
      const navRect = nav ? nav.getBoundingClientRect() : null;
      const actionRect = actionCluster ? actionCluster.getBoundingClientRect() : null;

      return {
        viewportWidth: windowWidth,
        containerScrollWidth,
        containerClientWidth,
        isOverflowing: containerScrollWidth > containerClientWidth,
        logoWidth: logoRect ? logoRect.width : 0,
        navWidth: navRect ? navRect.width : 0,
        navVisible: nav ? window.getComputedStyle(nav).display : 'none',
        actionWidth: actionRect ? actionRect.width : 0,
        totalChildrenWidth: (logoRect ? logoRect.width : 0) + (navRect ? navRect.width : 0) + (actionRect ? actionRect.width : 0)
      };
    });

    const screenshotPath = path.join(ARTIFACTS_DIR, `navbar_${vp.name}.png`);
    await page.screenshot({ path: screenshotPath, clip: { x: 0, y: 0, width: vp.width, height: 160 } });
    results.push({ viewport: vp.name, data, screenshotPath });
    console.log(`Viewport ${vp.name} result:`, data);
    await page.close();
  }

  await browser.close();
  console.log('ALL DONE:');
  console.log(JSON.stringify(results, null, 2));
}

verify().catch(console.error);
