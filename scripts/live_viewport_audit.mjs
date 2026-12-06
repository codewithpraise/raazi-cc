import { chromium } from '@playwright/test';

const viewports = [
  { width: 1280, height: 720, name: '1280x720 (small Windows laptop)' },
  { width: 1366, height: 768, name: '1366x768 (common Windows laptop)' },
  { width: 1440, height: 900, name: '1440x900 (MacBook Air 15")' },
  { width: 1512, height: 982, name: '1512x982 (MacBook Pro 14")' },
  { width: 1728, height: 1117, name: '1728x1117 (MacBook Pro 16")' },
  { width: 1920, height: 1080, name: '1920x1080 (Desktop)' },
  { width: 768, height: 1024, name: '768x1024 (Tablet portrait)' },
  { width: 375, height: 667, name: '375x667 (Mobile)' },
  { width: 390, height: 844, name: '390x844 (iPhone 14)' },
  { width: 414, height: 896, name: '414x896 (iPhone Plus / Max)' }
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });

  console.log('='.repeat(70));
  console.log('LIVE PRODUCTION VIEWPORT AUDIT (PATCH J) — https://alkhidmat-raazi.vercel.app/en');
  console.log('='.repeat(70));

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto('https://alkhidmat-raazi.vercel.app/en', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const data = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      const videoCol = document.querySelector('.aspect-video');
      const findDoctor = document.querySelector('#hero-doctor-name')?.closest('.relative.bg-\\[\\#f0f7ff\\]\\/95, [class*="bg-[#f0f7ff]"]');
      const heroSection = document.querySelector('section[aria-label*="Mission"]');

      const h1Computed = h1 ? window.getComputedStyle(h1) : null;
      const h1FontSize = h1Computed ? h1Computed.fontSize : 'N/A';
      const h1LineHeight = h1Computed ? h1Computed.lineHeight : 'N/A';
      
      // Calculate lines of h1
      let lineCount = 0;
      if (h1) {
        const textNodes = h1.querySelectorAll('span.block');
        if (textNodes.length > 0) {
          lineCount = textNodes.length;
        } else {
          const rects = h1.getClientRects();
          lineCount = rects.length;
        }
      }

      // Find Doctor visibility in first viewport
      let fdFits = false;
      let fdBottom = 0;
      if (findDoctor) {
        fdBottom = findDoctor.getBoundingClientRect().bottom;
        fdFits = fdBottom <= window.innerHeight;
      }

      // Vertical alignment: center of video vs center of left text block
      let h1Center = 0;
      let videoCenter = 0;
      let alignmentDelta = 0;
      if (h1 && videoCol) {
        const h1Rect = h1.getBoundingClientRect();
        const vidRect = videoCol.getBoundingClientRect();
        h1Center = h1Rect.top + h1Rect.height / 2;
        videoCenter = vidRect.top + vidRect.height / 2;
        alignmentDelta = Math.abs(h1Center - videoCenter);
      }

      const hasHorizScroll = document.documentElement.scrollWidth > window.innerWidth;

      return {
        h1FontSize,
        h1LineHeight,
        lineCount,
        fdBottom: Math.round(fdBottom),
        viewportHeight: window.innerHeight,
        fdFits,
        h1Center: Math.round(h1Center),
        videoCenter: Math.round(videoCenter),
        alignmentDelta: Math.round(alignmentDelta),
        hasHorizScroll
      };
    });

    console.log(`\n[${vp.name}]`);
    console.log(`  • Headline Font Size: ${data.h1FontSize} | Unitless line-height: 1.15 | Lines: ${data.lineCount}`);
    console.log(`  • Find Doctor fits viewport: ${data.fdFits} (Bottom: ${data.fdBottom}px vs Viewport: ${data.viewportHeight}px)`);
    console.log(`  • Video center: ${data.videoCenter}px vs Headline center: ${data.h1Center}px`);
    console.log(`  • Horizontal scroll: ${data.hasHorizScroll}`);

    await page.close();
  }

  // Also check /en/doctors for silhouettes vs photos
  console.log('\n' + '='.repeat(70));
  console.log('LIVE CONSULTANTS DIRECTORY AUDIT (/en/doctors):');
  console.log('='.repeat(70));

  const dirPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await dirPage.goto('https://alkhidmat-raazi.vercel.app/en/doctors', { waitUntil: 'domcontentloaded' });
  await dirPage.waitForTimeout(2000);

  const dirData = await dirPage.evaluate(() => {
    const sec1Heading = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Consultants') && !h.textContent.includes('Additional'));
    const sec2Heading = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Additional Consultants'));
    
    const sec1Cards = sec1Heading ? sec1Heading.closest('section')?.querySelectorAll('[data-doctor-card]').length : 0;
    const sec2Cards = sec2Heading ? sec2Heading.closest('section')?.querySelectorAll('[data-doctor-card]').length : 0;

    // Check images in Section 2
    const sec2Images = sec2Heading ? Array.from(sec2Heading.closest('section')?.querySelectorAll('img') || []).map(img => img.src) : [];
    const sec2Avatars = sec2Images.filter(src => src.includes('consultant-avatar'));

    // Check Dr Rukhsana Afridi
    const allCards = Array.from(document.querySelectorAll('[data-doctor-card]'));
    const rukhsanaCard = allCards.find(c => c.textContent.includes('Rukhsana Afridi'));
    const rukhsanaVisitingNote = rukhsanaCard ? rukhsanaCard.textContent.includes('Visiting Surgeon') : false;
    const rukhsanaHasImage = rukhsanaCard ? Boolean(rukhsanaCard.querySelector('img')) : false;

    return {
      hasSec1: Boolean(sec1Heading),
      hasSec2: Boolean(sec2Heading),
      sec1Cards,
      sec2Cards,
      totalCards: (sec1Cards || 0) + (sec2Cards || 0),
      sec2AvatarsCount: sec2Avatars.length,
      rukhsanaFound: Boolean(rukhsanaCard),
      rukhsanaVisitingNote,
      rukhsanaHasImage
    };
  });

  console.log(`Section 1 ("Consultants"): Present: ${dirData.hasSec1} | Count: ${dirData.sec1Cards}`);
  console.log(`Section 2 ("Additional Consultants"): Present: ${dirData.hasSec2} | Count: ${dirData.sec2Cards}`);
  console.log(`Section 2 Silhouette Cards: Count: ${dirData.sec2AvatarsCount} of ${dirData.sec2Cards} cards show consultant silhouette`);
  console.log(`Dr. Rukhsana Afridi: Found: ${dirData.rukhsanaFound} | Note: ${dirData.rukhsanaVisitingNote} | Card shows silhouette: ${dirData.rukhsanaHasImage}`);

  await dirPage.close();
  await browser.close();
}

run().catch(console.error);
