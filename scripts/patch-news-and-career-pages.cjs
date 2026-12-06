const fs = require('fs');
const path = require('path');

// 1. Patch src/app/[locale]/news/page.tsx
const newsPagePath = path.join(__dirname, '..', 'src', 'app', '[locale]', 'news', 'page.tsx');
let newsPage = fs.readFileSync(newsPagePath, 'utf8');

newsPage = newsPage.replace(
  `import { getCmsNewsArticles, getCmsNewsSections } from '@/lib/cms'`,
  `import { getCmsNewsArticles, getCmsNewsSections, getCmsNewsHeader } from '@/lib/cms'`
);

newsPage = newsPage.replace(
  `  const [newsItems, dynamicSections] = await Promise.all([\n    getCmsNewsArticles(isUrdu ? 'ur' : 'en'),\n    getCmsNewsSections(),\n  ])`,
  `  const [newsHeader, newsItems, dynamicSections] = await Promise.all([\n    getCmsNewsHeader(isUrdu ? 'ur' : 'en'),\n    getCmsNewsArticles(isUrdu ? 'ur' : 'en'),\n    getCmsNewsSections(),\n  ])`
);

newsPage = newsPage.replace(
  `<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-red-50 dark:bg-red-950/60 text-brand-red-700 dark:text-red-300 mb-3 border border-red-200 dark:border-red-800">\n              <Calendar className="h-3.5 w-3.5" />\n              {isUrdu ? 'کمیونٹی سروسز' : 'Hospital Newsroom & Camps'}\n            </span>\n            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4'}>\n              {isUrdu ? 'ہسپتال کی سرگرمیاں اور مفت طبی کیمپس' : 'Latest News & Medical Initiatives'}\n            </h1>\n            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-base text-neutral-600 dark:text-zinc-300 leading-relaxed'}>\n              {isUrdu\n                ? 'الخدمت راضی ہسپتال راولپنڈی کے زیر اہتمام ہونے والے فلاحی طبی کیمپس، نئی تشخیصی مشینری کی تنصیب اور عوامی صحت کی اہم ہدایات۔'\n                : 'Stay informed on upcoming community welfare medical camps, clinical technology advancements, and seasonal health alerts from Raazi Hospital.'}\n            </p>`,
  `<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-red-50 dark:bg-red-950/60 text-brand-red-700 dark:text-red-300 mb-3 border border-red-200 dark:border-red-800">\n              <Calendar className="h-3.5 w-3.5" />\n              {newsHeader.badge}\n            </span>\n            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-4'}>\n              {newsHeader.title}\n            </h1>\n            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 dark:text-zinc-300 leading-relaxed' : 'text-base text-neutral-600 dark:text-zinc-300 leading-relaxed'}>\n              {newsHeader.excerpt}\n            </p>`
);

newsPage = newsPage.replace(
  `<span>{isUrdu ? 'شائع شدہ خبریں و بیانات' : 'Published Bulletins & Press Releases'}</span>`,
  `<span>{newsHeader.bulletinsHeading}</span>`
);

fs.writeFileSync(newsPagePath, newsPage, 'utf8');

// 2. Patch src/app/[locale]/career/page.tsx
const careerPagePath = path.join(__dirname, '..', 'src', 'app', '[locale]', 'career', 'page.tsx');
let careerPage = fs.readFileSync(careerPagePath, 'utf8');

careerPage = careerPage.replace(
  `import { getCmsPageBySlug, getCmsCareerSections, getCmsCareerContactPhone, getCmsCareerContactEmail } from '@/lib/cms'`,
  `import { getCmsPageBySlug, getCmsCareerSections, getCmsCareerData } from '@/lib/cms'`
);

careerPage = careerPage.replace(
  `  const [cmsPage, careerSections, careerPhone, careerEmail] = await Promise.all([\n    getCmsPageBySlug('careers', activeLocale),\n    getCmsCareerSections(),\n    getCmsCareerContactPhone(),\n    getCmsCareerContactEmail(),\n  ])`,
  `  const [cmsPage, careerSections, careerData] = await Promise.all([\n    getCmsPageBySlug('careers', activeLocale),\n    getCmsCareerSections(),\n    getCmsCareerData(activeLocale),\n  ])\n  const careerPhone = careerData.phone\n  const careerEmail = careerData.email`
);

careerPage = careerPage.replace(
  `{cmsPage?.title || (isUrdu ? 'الخدمت راضی ہسپتال میں کیریئر کے مواقع' : 'Careers at Alkhidmat Raazi Hospital')}`,
  `{careerData.title || cmsPage?.title}`
);

careerPage = careerPage.replace(
  `{cmsPage?.excerpt || (isUrdu\n                ? 'انسانیت کی خدمت اور شاندار طبی ماحول میں شمولیت اختیار کریں۔ پنجاب ہیلتھ کیئر کمیشن سے تصدیق شدہ کیٹگری-۱ ہسپتال میں کیریئر رہنمائی۔'\n                : 'Join our mission of compassionate, high-standard patient care. Explore clinical and administrative career opportunities at Alkhidmat Raazi Hospital Rawalpindi.')}`,
  `{careerData.excerpt || cmsPage?.excerpt}`
);

careerPage = careerPage.replace(
  `{cmsPage?.heroImageUrl && (`,
  `{(careerData.heroImageUrl || cmsPage?.heroImageUrl) && (`
);

careerPage = careerPage.replace(
  `src={cmsPage.heroImageUrl}`,
  `src={careerData.heroImageUrl || cmsPage!.heroImageUrl}`
);

careerPage = careerPage.replace(
  `{isUrdu ? 'مستقبل کے مواقع کے لیے سی وی ارسال کریں' : 'Submit Your CV for Upcoming Opportunities'}`,
  `{careerData.cvHeading}`
);

careerPage = careerPage.replace(
  `{isUrdu\n                ? 'الخدمت راضی ہسپتال میں ڈاکٹرز، نرسنگ اور پیرامیڈیکل اسٹاف کی بھرتی وقتاً فوقتاً کی جاتی ہے۔ اپنا اپڈیٹ شدہ سی وی محکمہ ہیومن ریسورسز کو ارسال کریں۔'\n                : 'Alkhidmat Raazi Hospital continuously accepts qualified applications for medical consultants, nursing officers, and clinical support staff for upcoming departmental rosters.'}`,
  `{careerData.cvBody}`
);

careerPage = careerPage.replace(
  `{isUrdu ? 'محکمہ ہیومن ریسورسز سے رابطہ' : 'Connect with Human Resources'}`,
  `{careerData.hrHeading}`
);

fs.writeFileSync(careerPagePath, careerPage, 'utf8');

console.log('Successfully patched news and career page.tsx files');

