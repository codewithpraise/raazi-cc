import { chromium } from '@playwright/test';

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: false,
    args: ['--remote-debugging-port=9222']
  });
  console.log('Chrome launched with remote debugging port 9222');
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto('http://localhost:3000');
  console.log('Navigated to http://localhost:3000');
  await new Promise((resolve) => setTimeout(resolve, 600000));
}

main().catch(console.error);
