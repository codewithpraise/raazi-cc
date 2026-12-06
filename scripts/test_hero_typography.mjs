import { chromium } from '@playwright/test';

const viewports = [
  { width: 1280, height: 720, name: '1280x720 (small Windows laptop)' },
  { width: 1366, height: 768, name: '1366x768 (common Windows laptop)' },
  { width: 1440, height: 900, name: '1440x900 (MacBook Air 15)' },
  { width: 1512, height: 982, name: '1512x982 (MacBook Pro 14)' },
  { width: 1728, height: 1117, name: '1728x1117 (MacBook Pro 16)' },
  { width: 1920, height: 1080, name: '1920x1080 (Desktop)' },
  { width: 768, height: 1024, name: '768x1024 (Tablet portrait)' },
  { width: 375, height: 667, name: '375x667 (Mobile)' },
  { width: 390, height: 844, name: '390x844 (iPhone 14)' },
  { width: 414, height: 896, name: '414x896 (iPhone Plus)' }
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: "Futura Bk BT", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; }
          
          .hero-section {
            position: relative;
            background: #fff;
            padding-top: clamp(24px, 4vh, 64px);
            padding-bottom: clamp(20px, 3.5vh, 48px);
            width: 100%;
          }
          
          .hero-container {
            max-width: 1280px;
            margin: 0 auto;
            padding-left: clamp(16px, 2vw, 32px);
            padding-right: clamp(16px, 2vw, 32px);
          }
          
          .hero-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: clamp(24px, 3vw, 64px);
            align-items: center;
          }
          @media (min-width: 1024px) {
            .hero-grid {
              grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
              align-items: center;
            }
          }
          
          .eyebrow {
            font-size: clamp(13px, 1vw, 16px);
            line-height: 1.55;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #0061af;
            font-weight: 700;
            margin-bottom: clamp(6px, 1vh, 12px);
          }
          
          .mission-headline {
            font-size: clamp(24px, 2.4vw, 42px);
            line-height: 1.15;
            letter-spacing: -0.01em;
            font-weight: 700;
            color: #0f172a;
          }
          
          .mission-line {
            display: block;
          }
          @media (min-width: 1024px) {
            .mission-line {
              white-space: nowrap;
            }
          }
          
          .vision-body {
            font-size: clamp(13px, 1vw, 16px);
            line-height: 1.55;
            color: #334155;
            margin-top: clamp(8px, 1.2vh, 16px);
            max-width: 580px;
          }
          
          .btn-container {
            margin-top: clamp(16px, 2.5vh, 40px);
          }
          
          .btn-learn-more {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-size: clamp(14px, 1.1vw, 17px);
            line-height: 1;
            padding: clamp(10px, 1.2vh, 14px) clamp(18px, 1.5vw, 24px);
            background: #0061af;
            color: #fff;
            border-radius: 12px;
            font-weight: 700;
            text-decoration: none;
          }
          
          .find-doctor {
            margin-top: clamp(24px, 3.5vh, 48px);
            background: #f0f7ff;
            border: 1px solid #d5e4f5;
            border-radius: 16px;
            padding: clamp(12px, 1.8vh, 18px);
          }
          
          .filter-label {
            font-size: clamp(13px, 0.95vw, 15px);
            line-height: 1.4;
            font-weight: 700;
            color: #334155;
            display: block;
            margin-bottom: 4px;
          }
          
          .video-container {
            width: 100%;
            aspect-ratio: 16 / 9;
            background: #0f172a;
            border-radius: 16px;
            max-height: clamp(240px, 42vh, 460px);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
          }
        </style>
      </head>
      <body>
        <section class="hero-section" id="hero-sec">
          <div class="hero-container">
            <div class="hero-grid">
              <div class="left-col">
                <div class="eyebrow">Welcome to Alkhidmat Raazi Hospital Rawalpindi</div>
                <h1 class="mission-headline" id="mission-text">
                  <span class="mission-line">To provide quality healthcare services</span>
                  <span class="mission-line">at an affordable cost</span>
                  <span class="mission-line">(not for profit)</span>
                </h1>
                <p class="vision-body">A Hospital with excellent professional services to community in accordance with the principles of Islam.</p>
                <div class="btn-container">
                  <a href="#" class="btn-learn-more">Learn More &rarr;</a>
                </div>
                <div class="find-doctor" id="find-doctor-box">
                  <span class="filter-label">Search Doctor by Name</span>
                  <input style="width: 100%; padding: 8px; border-radius: 8px; border: 1px solid #ccc;" placeholder="Doctor name...">
                </div>
              </div>
              <div class="right-col">
                <div class="video-container" id="video-box">Video Carousel</div>
              </div>
            </div>
          </div>
        </section>
      </body>
      </html>
    `;

    await page.setContent(html);

    const metrics = await page.evaluate(() => {
      const h1 = document.getElementById('mission-text');
      const lines = h1.querySelectorAll('.mission-line');
      const fd = document.getElementById('find-doctor-box');
      const sec = document.getElementById('hero-sec');
      
      const computed = window.getComputedStyle(h1);
      const fontSize = computed.fontSize;
      const lineHeight = computed.lineHeight;

      // Count actual visual lines
      let totalLines = 0;
      lines.forEach(l => {
        const rects = l.getClientRects();
        totalLines += Math.max(1, rects.length);
      });

      const fdBottom = fd.getBoundingClientRect().bottom;
      const viewportHeight = window.innerHeight;
      const fitsInViewport = fdBottom <= viewportHeight;
      const hasHorizontalScroll = document.documentElement.scrollWidth > window.innerWidth;

      return {
        fontSize,
        lineHeight,
        totalLines,
        fdBottom,
        viewportHeight,
        fitsInViewport,
        hasHorizontalScroll
      };
    });

    console.log(`[${vp.name}]`);
    console.log(`  Font size: ${metrics.fontSize} | Lines: ${metrics.totalLines} | Fits in viewport: ${metrics.fitsInViewport} (fdBottom: ${Math.round(metrics.fdBottom)}px vs vh: ${metrics.viewportHeight}px) | Horiz scroll: ${metrics.hasHorizontalScroll}`);
    
    await page.close();
  }

  await browser.close();
}

run().catch(console.error);
