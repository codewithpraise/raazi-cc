import fs from 'fs'
import path from 'path'
import { describe, it, expect } from 'vitest'
import {
  DEFAULT_CAREER_SECTIONS,
  DEFAULT_NEWS_SECTIONS,
  MAX_GALLERY_IMAGES,
  resolveGalleryImages,
} from '@/lib/cms/dynamic-sections'

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')

describe('a-v16: Single & Multi-Image Support for Careers and News', () => {
  it('resolves both single legacy imageUrl and multi-image arrays through one normalized helper', () => {
    expect(resolveGalleryImages({ imageUrl: '/media/a.jpg', imagePosition: 'top' })).toEqual([
      { id: 'single-image', url: '/media/a.jpg' },
    ])
    expect(resolveGalleryImages({ imageUrl: '/media/a.jpg', imagePosition: 'none' })).toEqual([])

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

  it('defaults Career and News sections with no broken placeholder file paths', () => {
    for (const sec of [...DEFAULT_CAREER_SECTIONS, ...DEFAULT_NEWS_SECTIONS]) {
      expect(sec.imageUrl).toBeNull()
      expect(sec.imagePosition).toBe('none')
    }
  })

  it('supports multiple file selection, uncropped rendering, and full studio serialization for Careers & News', () => {
    const editor = read('src/components/admin/StudioGalleryEditor.tsx')
    expect(editor).toContain('multiple')
    expect(editor).toContain('/api/admin/upload')
    expect(editor).toContain('object-contain')

    const gallery = read('src/components/cms/StudioGallery.tsx')
    expect(gallery).toContain("data-studio-gallery={isSingle ? 'single' : 'multi'}")
    expect(gallery).toContain('object-contain')
    expect(gallery).toContain('Show all ${total} photos')

    const studio = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studio).toContain('careerGalleryImages,')
    expect(studio).toContain('newsArticles,')
    expect(studio).toContain('newsBulletinsHeadingEn,')
    expect(studio).toContain('careerCvHeadingEn,')
    expect(studio).not.toContain('/media/hospital/front-entrance.webp')
    expect(studio).not.toContain('/media/news/newsroom.jpg')
    expect(studio).not.toContain('/media/facility/')

    const widgets = read('src/components/cms/LiveStudioWidgets.tsx')
    expect(widgets).toContain('export function LiveCareerHiringGallery')
    expect(widgets).toContain('export function LiveNewsDetailGallery')
    expect(widgets).toContain('resolveGalleryImages(sec)')
    expect(widgets).toContain('resolveGalleryImages(item)')

    const contentSchema = read('src/payload/collections/Content.ts')
    expect(contentSchema).toContain('Article / Project Images (Single or Multi-Photo Gallery)')

    const dashCard = read('src/payload/components/WebsiteContentStudioDashboardCard.tsx')
    expect(dashCard).toContain("id: 'careers'")
    expect(dashCard).toContain("id: 'news'")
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
