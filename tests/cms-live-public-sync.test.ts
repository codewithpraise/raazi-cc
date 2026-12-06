import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  resolveDoorstepCards,
  splitPhoneAndExt,
  formatTelHref,
  formatWhatsAppHref,
  formatWhatsAppDisplay,
  pickStudioString,
  DEFAULT_DOORSTEP_CARDS,
} from '@/lib/cms/live-studio-client'

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

describe('Live Content Studio Doorstep Cards & Phone Formatters', () => {
  it('resolves edited Diagnostic Tele-Assistance card with both Phone+Ext and WhatsApp intact', () => {
    const cards = resolveDoorstepCards({
      doorstepCards: [
        {
          id: 'elab',
          tagEn: 'RAAZI E-LAB',
          titleEn: 'Home Sampling',
          whatsapp: '0301-1106666',
        },
        {
          id: 'pharmacy',
          tagEn: 'RAAZI E-PHARMACY',
          titleEn: 'Medicine Home Delivery',
          whatsapp: '0301-1106666',
        },
        {
          id: 'diagnostic',
          tagEn: 'RAAZI DIAGNOSTICS',
          titleEn: 'Diagnostic Tele-Assistance',
          descEn: 'Clinical triage, test preparation guidance, and diagnostic appointment coordination.',
          phone: '0311 1100330 Ext: 365',
          whatsapp: '0301-1106666',
        },
      ],
    })

    const diag = cards.find((c) => c.id === 'diagnostic')!
    expect(diag).toBeDefined()
    expect(diag.tagEn).toBe('RAAZI DIAGNOSTICS')
    expect(diag.titleEn).toBe('Diagnostic Tele-Assistance')
    expect(diag.descEn).toBe('Clinical triage, test preparation guidance, and diagnostic appointment coordination.')
    expect(diag.phone).toBe('0311 1100330 Ext: 365')
    expect(diag.whatsapp).toBe('0301-1106666')
  })

  it('splits phone and extension without polluting tel: href digits', () => {
    const parsed = splitPhoneAndExt('0311 1100330 Ext: 365')
    expect(parsed.phone).toBe('0311 1100330')
    expect(parsed.ext).toBe('Ext: 365')
    expect(formatTelHref('0311 1100330 Ext: 365')).toBe('tel:03111100330')
  })

  it('formats Pakistani WhatsApp numbers and wa.me links consistently', () => {
    expect(formatWhatsAppHref('0301-1106666')).toBe('https://wa.me/923011106666')
    expect(formatWhatsAppHref('https://wa.me/923011106666')).toBe('https://wa.me/923011106666')
    expect(formatWhatsAppDisplay('https://wa.me/923005551943')).toBe('0300-5551943')
    expect(formatWhatsAppDisplay('0301-1106666')).toBe('0301-1106666')
  })

  it('falls back cleanly to defaults when studio is null and picks localized overrides when set', () => {
    expect(resolveDoorstepCards(null)).toEqual(DEFAULT_DOORSTEP_CARDS)
    expect(
      pickStudioString({ homeServicesHeadingEn: 'Custom Doorstep', homeServicesHeadingUr: 'حسب ضرورت' }, 'homeServicesHeadingEn', 'homeServicesHeadingUr', false, 'Fallback')
    ).toBe('Custom Doorstep')
    expect(
      pickStudioString({ homeServicesHeadingEn: 'Custom Doorstep', homeServicesHeadingUr: 'حسب ضرورت' }, 'homeServicesHeadingEn', 'homeServicesHeadingUr', true, 'Fallback')
    ).toBe('حسب ضرورت')
  })
})

describe('CMS-to-Public Live Propagation Architecture', () => {
  it('hydrates all primary homepage, navigation, and portal client components from live Content Studio', () => {
    const consumerFiles = [
      'src/components/sections/HomeServicesSection.tsx',
      'src/components/navigation/Header.tsx',
      'src/components/sections/HeroSection.tsx',
      'src/components/navigation/Footer.tsx',
      'src/components/navigation/MobileBottomNav.tsx',
      'src/components/ui/WhatsAppFloatingWidget.tsx',
      'src/components/sections/FeaturedDoctorsSection.tsx',
      'src/components/sections/ContactSection.tsx',
      'src/components/sections/ClinicalGallerySection.tsx',
      'src/components/sections/NewsUpdatesSection.tsx',
      'src/components/sections/AccreditationsSection.tsx',
      'src/components/sections/DonateSection.tsx',
      'src/components/sections/PatientPortalClient.tsx',
    ]

    for (const rel of consumerFiles) {
      const src = read(rel)
      expect(src, `${rel} must subscribe to useLiveStudioContent`).toContain('useLiveStudioContent')
    }
  })

  it('persists full Content Studio payload on save/section-save without dropping fields', () => {
    const studioSrc = read('src/components/admin/WebsiteContentStudio.tsx')
    expect(studioSrc).toContain('buildFullStudioPayload')
    expect(studioSrc).toContain('publishLiveStudioSnapshot')
    const fullPayloadCalls = studioSrc.match(/buildFullStudioPayload\(\)/g) || []
    expect(fullPayloadCalls.length).toBeGreaterThanOrEqual(3)
  })

  it('disables caching on public CMS endpoints in proxy.php and Next.js public route', () => {
    const php = read('public/api/proxy.php')
    const homepageMatches = php.match(/\$routeNoQuery === 'public\/homepage'/g) || []
    expect(homepageMatches.length).toBe(1)
    expect(php).toContain('Cache-Control: no-store, no-cache, must-revalidate, max-age=0')

    const nextRoute = read('src/app/api/public/content-studio/route.ts')
    expect(nextRoute).toContain("export const dynamic = 'force-dynamic'")
    expect(nextRoute).toContain('no-store')
  })
})
