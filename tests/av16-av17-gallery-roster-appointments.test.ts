import fs from 'fs'
import path from 'path'
import { describe, it, expect } from 'vitest'
import {
  DEFAULT_CAREER_BLOCK_ORDER,
  DEFAULT_CAREER_SECTIONS,
  DEFAULT_NEWS_BLOCK_ORDER,
  DEFAULT_NEWS_SECTIONS,
  MAX_GALLERY_IMAGES,
  normalizeCareerBlockOrder,
  normalizeCareerHeaderLogoMode,
  normalizeCareerHeaderLogoPosition,
  normalizeCareerHeaderLogoSize,
  normalizeImagePosition,
  normalizeImageSize,
  normalizeNewsBlockOrder,
  resolveGalleryImages,
} from '@/lib/cms/dynamic-sections'
import { PRODUCTION_SITE_URL, getCanonicalSiteUrl } from '@/lib/seo'

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')

describe('a-v16: Single & Multi-Image Support for Careers and News', () => {
  it('resolves both single legacy imageUrl and multi-image arrays through one normalized helper', () => {
    expect(resolveGalleryImages({ imageUrl: '/media/a.jpg', imagePosition: 'top' })).toEqual([
      { id: 'single-image', url: '/media/a.jpg' },
    ])
    expect(resolveGalleryImages({ imageUrl: '/media/a.jpg', imagePosition: 'none' })).toEqual([])
    expect(
      resolveGalleryImages({ imageUrl: '/media/a.jpg', imagePosition: 'none' }, { includeHidden: true })
    ).toEqual([{ id: 'single-image', url: '/media/a.jpg' }])

    const multi = resolveGalleryImages({
      images: [
        { id: '1', url: '/media/uploads/p1.webp' },
        { id: '2', url: '/media/uploads/p2.webp', captionEn: 'Raazi 5 Block' },
      ],
      imageUrl: '/media/a.jpg',
      imagePosition: 'top',
    })
    expect(multi).toHaveLength(2)
    expect(multi[1]?.captionEn).toBe('Raazi 5 Block')

    const many = Array.from({ length: MAX_GALLERY_IMAGES + 10 }, (_, i) => ({
      id: `g-${i}`,
      url: `/media/uploads/${i}.webp`,
    }))
    expect(resolveGalleryImages({ images: many })).toHaveLength(MAX_GALLERY_IMAGES)
  })

  it('normalizes all 6 image positions, 3 frame sizes, and custom page block orders safely', () => {
    for (const pos of ['top', 'below-title', 'left', 'right', 'bottom', 'none'] as const) {
      expect(normalizeImagePosition(pos)).toBe(pos)
    }
    expect(normalizeImagePosition('invalid', 'below-title')).toBe('below-title')

    for (const sz of ['compact', 'balanced', 'full'] as const) {
      expect(normalizeImageSize(sz)).toBe(sz)
    }
    expect(normalizeImageSize('bogus', 'balanced')).toBe('balanced')

    expect(normalizeCareerBlockOrder(['hiring_gallery', 'header', 'hiring_gallery'])).toEqual([
      'hiring_gallery',
      'header',
      'dynamic_sections',
      'cv_submission',
      'hr_contact',
    ])
    expect(normalizeCareerBlockOrder(null)).toEqual(DEFAULT_CAREER_BLOCK_ORDER)

    expect(normalizeNewsBlockOrder(['bulletins', 'header'])).toEqual([
      'bulletins',
      'header',
      'dynamic_sections',
    ])
    expect(normalizeNewsBlockOrder(undefined)).toEqual(DEFAULT_NEWS_BLOCK_ORDER)
  })

  it('defaults Career and News sections with no broken placeholder file paths', () => {
    for (const sec of [...DEFAULT_CAREER_SECTIONS, ...DEFAULT_NEWS_SECTIONS]) {
      expect(sec.imageUrl).toBeNull()
      expect(sec.imagePosition).toBe('none')
    }
  })

  it('supports multiple file selection, uncropped rendering, 6-way positioning, and full studio serialization for Careers & News', () => {
    const editor = read('src/components/admin/StudioGalleryEditor.tsx')
    expect(editor).toContain('multiple')
    expect(editor).toContain('/api/admin/upload')
    expect(editor).toContain('object-contain')
    expect(editor).toContain('includeHidden: true')

    const picker = read('src/components/admin/ImagePositionPicker.tsx')
    for (const pos of ["'top'", "'below-title'", "'left'", "'right'", "'bottom'", "'none'"]) {
      expect(picker).toContain(pos)
    }
    expect(picker).toContain('Live Card Arrangement Preview')

    const blueprint = read('src/components/admin/PageLayoutBlueprint.tsx')
    expect(blueprint).toContain('Visual Page Map')
    expect(blueprint).toContain('QuickPositionPills')

    const gallery = read('src/components/cms/StudioGallery.tsx')
    expect(gallery).toContain("data-studio-gallery={isSingle ? 'single' : 'multi'}")
    expect(gallery).toContain("layoutMode === 'side'")
    expect(gallery).toContain('object-contain')
    expect(gallery).toContain('Show all ${total} photos')

    const studio = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studio).toContain('careerBlockOrder,')
    expect(studio).toContain('careerHeaderImages,')
    expect(studio).toContain('careerCvImages,')
    expect(studio).toContain('careerHrImages,')
    expect(studio).toContain('careerGalleryImages,')
    expect(studio).toContain('newsBlockOrder,')
    expect(studio).toContain('newsHeaderImages,')
    expect(studio).toContain('newsArticles,')
    expect(studio).toContain('newsBulletinsHeadingEn,')
    expect(studio).toContain('careerCvHeadingEn,')
    expect(studio).toContain('<PageLayoutBlueprint')
    expect(studio).toContain('<ImagePositionPicker')
    expect(studio).not.toContain('/media/hospital/front-entrance.webp')
    expect(studio).not.toContain('/media/news/newsroom.jpg')
    expect(studio).not.toContain('/media/facility/')

    const widgets = read('src/components/cms/LiveStudioWidgets.tsx')
    expect(widgets).toContain('export function LiveCareerHiringGallery')
    expect(widgets).toContain('export function LiveCareerPageContent')
    expect(widgets).toContain('export function LiveNewsPageContent')
    expect(widgets).toContain('export function LiveNewsDetailArticle')
    expect(widgets).toContain('export function LiveNewsDetailGallery')
    expect(widgets).toContain('function StudioPositionedBlock')
    expect(widgets).toContain("pos === 'below-title'")
    expect(widgets).toContain("isSideLayout = hasMedia && (pos === 'left' || pos === 'right')")

    const contentSchema = read('src/payload/collections/Content.ts')
    expect(contentSchema).toContain('Article / Project Images (Single or Multi-Photo Gallery)')
    expect(contentSchema).toContain('PayloadImagePositionField#PayloadImagePositionField')
    expect(contentSchema).toContain('PayloadImagePositionField#PayloadImageSizeField')

    const payloadField = read('src/payload/components/PayloadImagePositionField.tsx')
    expect(payloadField).toContain('PayloadImagePositionField')
    expect(payloadField).toContain('PayloadImageSizeField')

    const dashCard = read('src/payload/components/WebsiteContentStudioDashboardCard.tsx')
    expect(dashCard).toContain("id: 'careers'")
    expect(dashCard).toContain("id: 'news'")
    expect(dashCard).toContain('/raazi-operations/content-studio?tab=careers')
    expect(dashCard).toContain('/raazi-operations/content-studio?tab=news')
  })
})

describe('a-v17: Daily OPD Roster Single Top Date Layout', () => {
  it('renders the header and date only on Block 1 and frees block 2-7 vertical header height', () => {
    const pdfSrc = read('src/components/admin/DailyRosterPdfModal.tsx')
    expect(pdfSrc).toContain('const BLOCK_HEADER_H  = 0')
    expect(pdfSrc).toContain('{isBlock1 && (')
    expect(pdfSrc).not.toContain('{currentDayLabel} {selectedDate} ( {blockIndex + 1} )')
  })
})

describe('Appointment Lifecycle Integrity (Static Manage Route, .htaccess & proxy.php)', () => {
  it('pre-generates static manage shell, wraps useSearchParams in Suspense, and rewrites dynamic refs in .htaccess', () => {
    const layout = read('src/app/[locale]/appointments/manage/[ref]/layout.tsx')
    expect(layout).toContain('generateStaticParams')
    expect(layout).toContain("ref: 'pass'")

    const managePage = read('src/app/[locale]/appointments/manage/[ref]/page.tsx')
    expect(managePage).toContain('<Suspense')
    expect(managePage).toContain('needs_rescheduling')
    expect(managePage).toContain('raazi_appointment_history')

    for (const htSrc of [read('scripts/fix-cpanel-export.cjs'), read('public/.htaccess')]) {
      expect(htSrc).toContain('appointments/manage/pass.html')
      expect(htSrc).toContain('ur/appointments/manage/pass.html')
    }
  })

  it('enforces state transitions, disruption propagation, DST-safe slot IDs, and E.164 phone checks in proxy.php', () => {
    const php = read('public/api/proxy.php')
    expect(php).toContain("'appointments/staff/schedule/resolve-disruption'")
    expect(php).toContain('$allowedTransitions = [')
    expect(php).toContain("in_array($body['disruptionType'] ?? '', ['delay', 'delayed'], true)")
    expect(php).toContain("DateTimeImmutable('2026-01-01', $utcTz)")
    expect(php).toContain('if ($hasTransientBlockTag && $dStr === $blockedDate) continue;')
    expect(php).toContain('TERMINAL_STATUS')
    expect(php).toContain("strpos($raw, '+') === 0")
  })
})

describe('a-v18 & a-v19: Centered Poster Sizing, Career Header Logo Control & Alkhidmatraazi.com SEO', () => {
  it('centers multi-card hiring and news posters cleanly at larger readable widths across 1..4+ cards', () => {
    const gallery = read('src/components/cms/StudioGallery.tsx')
    expect(gallery).not.toContain('lg:grid-cols-4')
    expect(gallery).toContain('flex flex-wrap justify-center items-start gap-5 sm:gap-6')
    expect(gallery).toContain('lg:w-[calc(33.333%-1.1rem)]')
    expect(gallery).toContain('max-w-[450px]')
    expect(gallery).toContain('max-w-[440px]')
    expect(gallery).toContain('max-w-xl')
    expect(gallery).toContain('max-h-[720px]')

    const studio = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studio).toContain("artSize === 'compact'")
    expect(studio).toContain('flex flex-wrap justify-center items-start gap-2.5')

    const careerPage = read('src/app/[locale]/career/page.tsx')
    expect(careerPage).toContain('max-w-5xl')
  })

  it('normalizes and exposes complete admin control over Careers header icon/logo (replace, hide, move, resize)', () => {
    for (const mode of ['default', 'custom', 'hidden'] as const) {
      expect(normalizeCareerHeaderLogoMode(mode)).toBe(mode)
    }
    expect(normalizeCareerHeaderLogoMode('bad', 'default')).toBe('default')

    for (const pos of ['top-center', 'top-left', 'top-right', 'inline', 'below-title'] as const) {
      expect(normalizeCareerHeaderLogoPosition(pos)).toBe(pos)
    }
    expect(normalizeCareerHeaderLogoPosition('bad', 'top-center')).toBe('top-center')

    for (const sz of ['sm', 'md', 'lg'] as const) {
      expect(normalizeCareerHeaderLogoSize(sz)).toBe(sz)
    }
    expect(normalizeCareerHeaderLogoSize('bad', 'md')).toBe('md')

    const studio = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studio).toContain('Header Top Icon / Logo')
    expect(studio).toContain('Use Raazi Hospital Seal')
    expect(studio).toContain('careerHeaderLogoMode,')
    expect(studio).toContain('careerHeaderLogoUrl,')
    expect(studio).toContain('careerHeaderLogoPosition,')
    expect(studio).toContain('careerHeaderLogoSize,')

    const widgets = read('src/components/cms/LiveStudioWidgets.tsx')
    expect(widgets).toContain('careerHeaderLogoMode')
    expect(widgets).toContain('careerHeaderLogoUrl')
    expect(widgets).toContain('careerHeaderLogoPosition')
    expect(widgets).toContain('careerHeaderLogoSize')

    const cmsIndex = read('src/lib/cms/index.ts')
    expect(cmsIndex).toContain('headerLogoMode:')
    expect(cmsIndex).toContain('headerLogoUrl:')
    expect(cmsIndex).toContain('headerLogoPosition:')
    expect(cmsIndex).toContain('headerLogoSize:')
  })

  it('enforces https://alkhidmatraazi.com across canonicals, sitemap.ts, robots.txt, and cPanel build scripts', () => {
    const prevServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    try {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://alkhidmat-raazi.vercel.app'
      process.env.NEXT_PUBLIC_SERVER_URL = 'http://localhost:3000'
      expect(getCanonicalSiteUrl()).toBe(PRODUCTION_SITE_URL)
      expect(PRODUCTION_SITE_URL).toBe('https://alkhidmatraazi.com')
    } finally {
      if (prevServerUrl === undefined) delete process.env.NEXT_PUBLIC_SERVER_URL
      else process.env.NEXT_PUBLIC_SERVER_URL = prevServerUrl
      if (prevSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
      else process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl
    }

    const sitemapSrc = read('src/app/sitemap.ts')
    expect(sitemapSrc).toContain('PRODUCTION_SITE_URL')
    expect(sitemapSrc).not.toContain('vercel.app')

    const layoutSrc = read('src/app/[locale]/layout.tsx')
    expect(layoutSrc).toContain('getCanonicalSiteUrl')

    const homeSrc = read('src/app/[locale]/page.tsx')
    expect(homeSrc).toContain('getCanonicalSiteUrl')

    const robotsTxt = read('public/robots.txt')
    expect(robotsTxt).toContain('https://alkhidmatraazi.com/sitemap.xml')
    expect(robotsTxt).not.toContain('vercel.app')

    const syncPy = read('scripts/sync_fresh_build_to_out.py')
    expect(syncPy).toContain('https://alkhidmatraazi.com')
    expect(syncPy).toContain('sitemap.xml')
    expect(syncPy).toContain('robots.txt')

    const packPy = read('scripts/pack_production_zip.py')
    expect(packPy).toContain('sitemap.xml')
    expect(packPy).toContain('robots.txt')
    expect(packPy).toContain('vercel.app')
  })
})
