/**
 * ALKHIDMAT RAAZI HOSPITAL — DYNAMIC CMS SECTIONS (CLIENT & SERVER SAFE)
 *
 * Pure data types and baseline defaults for dynamic page sections
 * Safe to import in both Client Components ('use client') and Server Components.
 */

export interface DynamicCmsSection {
  id: string
  titleEn: string
  titleUr?: string
  subtitleEn?: string
  subtitleUr?: string
  badgeEn?: string
  badgeUr?: string
  contentEn: string
  contentUr?: string
  imageUrl?: string | null
  imageAltEn?: string
  imageAltUr?: string
  imagePosition?: 'left' | 'right' | 'top' | 'bottom' | 'none'
  layoutStyle?: 'feature' | 'banner' | 'card' | 'callout'
  bgStyle?: 'default' | 'subtle-blue' | 'charcoal' | 'bordered'
  ctaTextEn?: string
  ctaTextUr?: string
  ctaUrl?: string
  secondaryCtaTextEn?: string
  secondaryCtaTextUr?: string
  secondaryCtaUrl?: string
  date?: string
  category?: string
  tags?: string[]
  order: number
  isVisible?: boolean
  isEnabled?: boolean
}

export const DEFAULT_CAREER_SECTIONS: DynamicCmsSection[] = [
  {
    id: 'career-culture',
    titleEn: 'Work at Raazi Hospital',
    titleUr: 'الخدمت راضی ہسپتال میں کیریئر',
    subtitleEn: 'Professional Excellence in Patient-Centered Healthcare',
    subtitleUr: 'مریضوں کی خدمت اور پیشہ ورانہ مہارت',
    badgeEn: 'Our Culture',
    badgeUr: 'ہمارا ماحول',
    contentEn:
      'Join our team of dedicated healthcare professionals serving the twin cities. At Alkhidmat Raazi Hospital, we provide clinical training, merit-based career progression, and an ethical, collaborative hospital environment.',
    contentUr:
      'راولپنڈی و اسلام آباد کے عوام کی خدمت کے لیے ہماری پرعزم میڈیکل ٹیم کا حصہ بنیں۔ الخدمت راضی ہسپتال میں ہم کلینیکل تربیت، میرٹ کی بنیاد پر ترقی اور اسلامی اقدار پر مبنی بہترین ماحول فراہم کرتے ہیں۔',
    imageUrl: '/media/career/culture.jpg',
    imagePosition: 'right',
    ctaTextEn: 'Explore Open Positions',
    ctaTextUr: 'ملازمت کے مواقع دیکھیں',
    ctaUrl: '#open-positions',
    order: 1,
    isVisible: true,
  },
  {
    id: 'career-benefits',
    titleEn: 'Benefits & Development',
    titleUr: 'ملازمین کی فلاح و سہولیات',
    subtitleEn: 'Comprehensive Support for Clinical & Administrative Staff',
    subtitleUr: 'میڈیکل اور انتظامی عملے کے لیے مکمل معاونت',
    badgeEn: 'Why Join Us',
    badgeUr: 'ہمارے ساتھ کیوں کام کریں',
    contentEn:
      'We offer competitive compensation, medical benefits for employees and immediate families, continuous medical education (CME) sponsorships, and structured growth pathways across clinical and nursing departments.',
    contentUr:
      'ہم ملازمین اور ان کے اہل خانہ کے لیے مسابقتی مراعات، میڈیکل کوریج، مسلسل طبی تعلیم کے مواقع اور ترقی کے واضح راستے فراہم کرتے ہیں۔',
    imageUrl: '/media/career/benefits.jpg',
    imagePosition: 'left',
    order: 2,
    isVisible: true,
  },
]

export const DEFAULT_NEWS_SECTIONS: DynamicCmsSection[] = [
  {
    id: 'news-announcement',
    titleEn: 'Hospital Updates & Announcements',
    titleUr: 'ہسپتال کی اہم خبریں اور اعلانات',
    subtitleEn: 'Verified Medical News, Community Health Camps & Service Additions',
    subtitleUr: 'تصدیق شدہ طبی خبریں، میڈیکل کیمپس اور نئی سہولیات',
    badgeEn: 'Official Newsroom',
    badgeUr: 'سرکاری پریس روم',
    contentEn:
      'Stay informed on new clinical services, visiting consultant schedules, free community medical camps, and health advisories directly from Alkhidmat Raazi Hospital administration.',
    contentUr:
      'الخدمت راضی ہسپتال کے نئے کلینیکل شعبہ جات، وزٹنگ کنسلٹنٹس، مفت طبی کیمپس اور صحت سے متعلق اہم رہنمائی سے باخبر رہیں۔',
    imageUrl: '/media/news/newsroom.jpg',
    imagePosition: 'right',
    order: 1,
    isVisible: true,
  },
]

export const DEFAULT_ABOUT_SECTIONS: DynamicCmsSection[] = [
  {
    id: 'about-community-trust',
    titleEn: 'Two Decades of Healing in the Twin Cities',
    titleUr: 'راولپنڈی و اسلام آباد کے لاکھوں شہریوں کا قابل اعتماد شفا خانہ',
    subtitleEn: 'Founded in 2006 — Compassionate Non-Profit Healthcare',
    subtitleUr: '۲۰۰۶ سے انسانیت کی بے لوث خدمت',
    badgeEn: 'Our Legacy',
    badgeUr: 'ہمارا ورثہ',
    contentEn:
      'Named after the legendary physician Abu Bakr Muhammad ibn Zakariyya al-Razi, pioneer of clinical medicine and medical ethics, Raazi Hospital upholds the standard that medicine is a noble trust. Equipped with digital radiology, fully licensed pathology laboratories, modern surgical suites, pediatric incubators, and round-the-clock emergency medical teams, we ensure patients receive care without delay.',
    contentUr:
      'راضی ہسپتال کا نام نامور مسلم طبیب ابو بکر محمد بن زکریا الرازی کے نام پر رکھا گیا ہے جنہوں نے طب اور اخلاقیات میں انقلابی خدمات انجام دیں۔ ہم اسی جذبے کے تحت راولپنڈی اور ملحقہ علاقوں کے مریضوں کو ہمہ وقت طبی نگہداشت پیش کرتے ہیں۔',
    imageUrl: '/media/gallery/raazi-hospital-main-entry.webp',
    imagePosition: 'right',
    order: 1,
    isVisible: true,
  },
]
