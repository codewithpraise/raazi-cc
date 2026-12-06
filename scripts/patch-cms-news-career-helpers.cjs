const fs = require('fs');
const path = require('path');

const cmsFile = path.join(__dirname, '..', 'src', 'lib', 'cms', 'index.ts');
let cmsContent = fs.readFileSync(cmsFile, 'utf8');

// 1. Add getCmsNewsHeader and enhance getCmsNewsArticles
const newsFuncsReplacement = `export async function getCmsNewsHeader(locale: 'en' | 'ur' = 'en'): Promise<{
  badge: string
  title: string
  excerpt: string
  bulletinsHeading: string
}> {
  const isUrdu = locale === 'ur'
  const defaults = {
    badge: isUrdu ? 'کمیونٹی سروسز' : 'Hospital Newsroom & Camps',
    title: isUrdu ? 'ہسپتال کی سرگرمیاں اور مفت طبی کیمپس' : 'Latest News & Medical Initiatives',
    excerpt: isUrdu
      ? 'الخدمت راضی ہسپتال راولپنڈی کے زیر اہتمام ہونے والے فلاحی طبی کیمپس، نئی تشخیصی مشینری کی تنصیب اور عوامی صحت کی اہم ہدایات۔'
      : 'Stay informed on upcoming community welfare medical camps, clinical technology advancements, and seasonal health alerts from Raazi Hospital.',
    bulletinsHeading: isUrdu ? 'شائع شدہ خبریں و بیانات' : 'Published Bulletins & Press Releases',
  }

  if (isDatabaseConfigured()) {
    try {
      const kvRes = await query<{ data: any }>(
        \`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;\`
      )
      const studio = kvRes?.rows?.[0]?.data
      if (studio) {
        return {
          badge: isUrdu ? (studio.newsBadgeUr || defaults.badge) : (studio.newsBadgeEn || defaults.badge),
          title: isUrdu ? (studio.newsTitleUr || defaults.title) : (studio.newsTitleEn || defaults.title),
          excerpt: isUrdu ? (studio.newsExcerptUr || defaults.excerpt) : (studio.newsExcerptEn || defaults.excerpt),
          bulletinsHeading: isUrdu ? (studio.newsBulletinsHeadingUr || defaults.bulletinsHeading) : (studio.newsBulletinsHeadingEn || defaults.bulletinsHeading),
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching news header from payload_kv:', err?.message)
    }
  }

  return defaults
}

export async function getCmsNewsArticles(locale: 'en' | 'ur' = 'en'): Promise<CmsNewsArticle[]> {
  const categoryLabels: Record<string, { en: string; ur: string }> = {
    hospital_news: { en: 'Hospital News', ur: 'ہسپتال کی خبریں' },
    health_tips: { en: 'Health Advisory', ur: 'صحت عامہ کی آگاہی' },
    community: { en: 'Community Services', ur: 'کمیونٹی سروسز' },
    announcement: { en: 'Announcement', ur: 'اہم اعلان' },
  }

  // 1. Authoritative: Check if administrator configured newsArticles in Visual Content Studio (payload_kv)
  if (isDatabaseConfigured()) {
    try {
      const kvRes = await query<{ data: any }>(
        \`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;\`
      )
      const studio = kvRes?.rows?.[0]?.data
      if (Array.isArray(studio?.newsArticles) && studio.newsArticles.length > 0) {
        return studio.newsArticles
          .filter((a: any) => a.isActive !== false)
          .map((a: any) => ({
            id: String(a.id),
            slug: a.slug || a.id,
            title: locale === 'ur' && a.titleUr ? a.titleUr : a.titleEn,
            excerpt: locale === 'ur' && a.excerptUr ? a.excerptUr : (a.excerptEn || ''),
            content: locale === 'ur' && a.contentUr ? a.contentUr : (a.contentEn || ''),
            heroImageUrl: a.heroImageUrl || null,
            publishedAt: a.publishedAt || new Date().toISOString(),
            category: a.category || 'hospital_news',
            categoryLabelEn: a.categoryLabelEn || categoryLabels[a.category]?.en || 'Hospital News',
            categoryLabelUr: a.categoryLabelUr || categoryLabels[a.category]?.ur || 'ہسپتال کی خبریں',
            isActive: true,
          }))
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching news articles from payload_kv:', err?.message)
    }
  }

  if (isDatabaseConfigured()) {`;

cmsContent = cmsContent.replace(
  `export async function getCmsNewsArticles(locale: 'en' | 'ur' = 'en'): Promise<CmsNewsArticle[]> {\n  const categoryLabels: Record<string, { en: string; ur: string }> = {\n    hospital_news: { en: 'Hospital News', ur: 'ہسپتال کی خبریں' },\n    health_tips: { en: 'Health Advisory', ur: 'صحت عامہ کی آگاہی' },\n    community: { en: 'Community Services', ur: 'کمیونٹی سروسز' },\n    announcement: { en: 'Announcement', ur: 'اہم اعلان' },\n  }\n\n  if (isDatabaseConfigured()) {`,
  newsFuncsReplacement
);

// 2. Add getCmsCareerData
const careerDataReplacement = `export async function getCmsCareerData(locale: 'en' | 'ur' = 'en'): Promise<{
  title: string
  excerpt: string
  heroImageUrl: string | null
  cvHeading: string
  cvBody: string
  hrHeading: string
  phone: string
  email: string
}> {
  const isUrdu = locale === 'ur'
  const defaults = {
    title: isUrdu ? 'الخدمت راضی ہسپتال میں کیریئر کے مواقع' : 'Careers at Alkhidmat Raazi Hospital',
    excerpt: isUrdu
      ? 'انسانیت کی خدمت اور شاندار طبی ماحول میں شمولیت اختیار کریں۔ پنجاب ہیلتھ کیئر کمیشن سے تصدیق شدہ کیٹگری-۱ ہسپتال میں کیریئر رہنمائی۔'
      : 'Join our mission of compassionate, high-standard patient care. Explore clinical and administrative career opportunities at Alkhidmat Raazi Hospital Rawalpindi.',
    heroImageUrl: null,
    cvHeading: isUrdu ? 'مستقبل کے مواقع کے لیے سی وی ارسال کریں' : 'Submit Your CV for Upcoming Opportunities',
    cvBody: isUrdu
      ? 'الخدمت راضی ہسپتال میں ڈاکٹرز، نرسنگ اور پیرامیڈیکل اسٹاف کی بھرتی وقتاً فوقتاً کی جاتی ہے۔ اپنا اپڈیٹ شدہ سی وی محکمہ ہیومن ریسورسز کو ارسال کریں۔'
      : 'Alkhidmat Raazi Hospital continuously accepts qualified applications for medical consultants, nursing officers, and clinical support staff for upcoming departmental rosters.',
    hrHeading: isUrdu ? 'محکمہ ہیومن ریسورسز سے رابطہ' : 'Connect with Human Resources',
    phone: '051 4906611',
    email: 'jobs@alkhidmat.com',
  }

  if (isDatabaseConfigured()) {
    try {
      const kvRes = await query<{ data: any }>(
        \`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;\`
      )
      const studio = kvRes?.rows?.[0]?.data
      if (studio) {
        return {
          title: isUrdu ? (studio.careerTitleUr || defaults.title) : (studio.careerTitleEn || defaults.title),
          excerpt: isUrdu ? (studio.careerExcerptUr || defaults.excerpt) : (studio.careerExcerptEn || defaults.excerpt),
          heroImageUrl: studio.careerHeroImage || defaults.heroImageUrl,
          cvHeading: isUrdu ? (studio.careerCvHeadingUr || defaults.cvHeading) : (studio.careerCvHeadingEn || defaults.cvHeading),
          cvBody: isUrdu ? (studio.careerCvBodyUr || defaults.cvBody) : (studio.careerCvBodyEn || defaults.cvBody),
          hrHeading: isUrdu ? (studio.careerHrHeadingUr || defaults.hrHeading) : (studio.careerHrHeadingEn || defaults.hrHeading),
          phone: (studio.careerContactPhone && studio.careerContactPhone.trim()) || defaults.phone,
          email: (studio.careerContactEmail && studio.careerContactEmail.trim()) || defaults.email,
        }
      }
    } catch (err: any) {
      console.warn('[CMS Data Access] Error fetching career data from payload_kv:', err?.message)
    }
  }

  return defaults
}

export async function getCmsCareerContactPhone(): Promise<string> {`;

cmsContent = cmsContent.replace(
  `export async function getCmsCareerContactPhone(): Promise<string> {`,
  careerDataReplacement
);

fs.writeFileSync(cmsFile, cmsContent, 'utf8');
console.log('Successfully updated src/lib/cms/index.ts');

