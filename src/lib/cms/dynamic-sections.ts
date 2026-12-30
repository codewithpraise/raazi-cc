/**
 * AL-KHIDMAT RAAZI HOSPITAL — DYNAMIC CMS SECTIONS (CLIENT & SERVER SAFE)
 *
 * Pure data types and baseline defaults for dynamic page sections
 * Safe to import in both Client Components ('use client') and Server Components.
 */

/**
 * One picture inside a Content-Studio gallery. Single-image AND multi-image content share this shape
 * (a gallery of length 1 is a single picture). Hiring posts are typically 4:5 posters, so galleries
 * render 4:5 tiles and never crop the picture.
 */
export interface StudioGalleryImage {
  id: string
  url: string
  captionEn?: string
  captionUr?: string
}

export type StudioImagePosition = 'top' | 'below-title' | 'left' | 'right' | 'bottom' | 'none'
export type StudioImageSize = 'compact' | 'balanced' | 'full'

export type CareerHeaderLogoMode = 'default' | 'custom' | 'hidden'
export type CareerHeaderLogoPosition = 'top-center' | 'top-left' | 'top-right' | 'inline' | 'below-title'
export type CareerHeaderLogoSize = 'sm' | 'md' | 'lg'

export function normalizeCareerHeaderLogoMode(
  mode: unknown,
  fallback: CareerHeaderLogoMode = 'default'
): CareerHeaderLogoMode {
  return mode === 'default' || mode === 'custom' || mode === 'hidden' ? mode : fallback
}

export function normalizeCareerHeaderLogoPosition(
  pos: unknown,
  fallback: CareerHeaderLogoPosition = 'top-center'
): CareerHeaderLogoPosition {
  return pos === 'top-center' ||
    pos === 'top-left' ||
    pos === 'top-right' ||
    pos === 'inline' ||
    pos === 'below-title'
    ? pos
    : fallback
}

export function normalizeCareerHeaderLogoSize(
  sz: unknown,
  fallback: CareerHeaderLogoSize = 'md'
): CareerHeaderLogoSize {
  return sz === 'sm' || sz === 'md' || sz === 'lg' ? sz : fallback
}

export type CareerPageBlockId =
  | 'header'
  | 'hiring_gallery'
  | 'dynamic_sections'
  | 'cv_submission'
  | 'hr_contact'

export type NewsPageBlockId = 'header' | 'dynamic_sections' | 'bulletins'

export const DEFAULT_CAREER_BLOCK_ORDER: CareerPageBlockId[] = [
  'header',
  'hiring_gallery',
  'dynamic_sections',
  'cv_submission',
  'hr_contact',
]

export const DEFAULT_NEWS_BLOCK_ORDER: NewsPageBlockId[] = [
  'header',
  'dynamic_sections',
  'bulletins',
]

const VALID_IMAGE_POSITIONS = new Set<StudioImagePosition>([
  'top',
  'below-title',
  'left',
  'right',
  'bottom',
  'none',
])

const VALID_IMAGE_SIZES = new Set<StudioImageSize>(['compact', 'balanced', 'full'])

export function normalizeImagePosition(
  pos: unknown,
  fallback: StudioImagePosition = 'bottom'
): StudioImagePosition {
  return typeof pos === 'string' && VALID_IMAGE_POSITIONS.has(pos as StudioImagePosition)
    ? (pos as StudioImagePosition)
    : fallback
}

export function normalizeImageSize(
  size: unknown,
  fallback: StudioImageSize = 'balanced'
): StudioImageSize {
  return typeof size === 'string' && VALID_IMAGE_SIZES.has(size as StudioImageSize)
    ? (size as StudioImageSize)
    : fallback
}

export function normalizeCareerBlockOrder(order: unknown): CareerPageBlockId[] {
  const valid = new Set<CareerPageBlockId>(DEFAULT_CAREER_BLOCK_ORDER)
  const out: CareerPageBlockId[] = []
  if (Array.isArray(order)) {
    for (const item of order) {
      if (typeof item === 'string' && valid.has(item as CareerPageBlockId) && !out.includes(item as CareerPageBlockId)) {
        out.push(item as CareerPageBlockId)
      }
    }
  }
  for (const fallbackId of DEFAULT_CAREER_BLOCK_ORDER) {
    if (!out.includes(fallbackId)) out.push(fallbackId)
  }
  return out
}

export function normalizeNewsBlockOrder(order: unknown): NewsPageBlockId[] {
  const valid = new Set<NewsPageBlockId>(DEFAULT_NEWS_BLOCK_ORDER)
  const out: NewsPageBlockId[] = []
  if (Array.isArray(order)) {
    for (const item of order) {
      if (typeof item === 'string' && valid.has(item as NewsPageBlockId) && !out.includes(item as NewsPageBlockId)) {
        out.push(item as NewsPageBlockId)
      }
    }
  }
  for (const fallbackId of DEFAULT_NEWS_BLOCK_ORDER) {
    if (!out.includes(fallbackId)) out.push(fallbackId)
  }
  return out
}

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
  imagePosition?: StudioImagePosition
  imageSize?: StudioImageSize
  /** Multi-image gallery (1..N pictures). When empty, the legacy single `imageUrl` is used. */
  images?: StudioGalleryImage[]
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
    titleUr: 'الخدمت رازی ہسپتال میں کیریئر',
    subtitleEn: 'Professional Excellence in Patient-Centered Healthcare',
    subtitleUr: 'مریضوں کی خدمت اور پیشہ ورانہ مہارت',
    badgeEn: 'Our Culture',
    badgeUr: 'ہمارا ماحول',
    contentEn:
      'Join our team of dedicated healthcare professionals serving the twin cities. At Al-Khidmat Raazi Hospital, we provide clinical training, merit-based career progression, and an ethical, collaborative hospital environment.',
    contentUr:
      'راولپنڈی و اسلام آباد کے عوام کی خدمت کے لیے ہماری پرعزم میڈیکل ٹیم کا حصہ بنیں۔ الخدمت رازی ہسپتال میں ہم کلینیکل تربیت، میرٹ کی بنیاد پر ترقی اور اسلامی اقدار پر مبنی بہترین ماحول فراہم کرتے ہیں۔',
    imageUrl: null,
    imagePosition: 'none',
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
    imageUrl: null,
    imagePosition: 'none',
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
      'Stay informed on new clinical services, visiting consultant schedules, free community medical camps, and health advisories directly from Al-Khidmat Raazi Hospital administration.',
    contentUr:
      'الخدمت رازی ہسپتال کے نئے کلینیکل شعبہ جات، وزٹنگ کنسلٹنٹس، مفت طبی کیمپس اور صحت سے متعلق اہم رہنمائی سے باخبر رہیں۔',
    imageUrl: null,
    imagePosition: 'none',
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
      'رازی ہسپتال کا نام نامور مسلم طبیب ابو بکر محمد بن زکریا الرازی کے نام پر رکھا گیا ہے جنہوں نے طب اور اخلاقیات میں انقلابی خدمات انجام دیں۔ ہم اسی جذبے کے تحت راولپنڈی اور ملحقہ علاقوں کے مریضوں کو ہمہ وقت طبی نگہداشت پیش کرتے ہیں۔',
    imageUrl: '/media/gallery/raazi-hospital-main-entry.webp',
    imagePosition: 'right',
    order: 1,
    isVisible: true,
  },
]


/** Hard cap so a runaway upload loop can never bloat studio_content.json. */
export const MAX_GALLERY_IMAGES = 40

/**
 * Normalises ANY image-bearing studio item into one ordered gallery:
 *  - `images[]` (multi-image) wins when it has at least one valid picture;
 *  - otherwise the legacy single `imageUrl` becomes a one-picture gallery;
 *  - `imagePosition === 'none'` means hidden publicly (`includeHidden: false`),
 *    while `{ includeHidden: true }` preserves uploaded pictures in admin pickers.
 */
export function resolveGalleryImages(
  item: {
    images?: StudioGalleryImage[] | null
    imageUrl?: string | null
    imagePosition?: string | null
    heroImageUrl?: string | null
  },
  options?: { includeHidden?: boolean }
): StudioGalleryImage[] {
  const includeHidden = Boolean(options?.includeHidden)
  if (!includeHidden && item.imagePosition === 'none') return []

  const gallery = Array.isArray(item.images)
    ? item.images.filter((img) => img && typeof img.url === 'string' && img.url.trim() !== '')
    : []
  if (gallery.length > 0) return gallery.slice(0, MAX_GALLERY_IMAGES)

  const single = (item.imageUrl || item.heroImageUrl || '').trim()
  if (!single || single === '__NONE__') return []
  return [{ id: 'single-image', url: single }]
}

export function makeGalleryImageId(): string {
  return `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
