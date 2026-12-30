import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getCanonicalSiteUrl } from '@/lib/seo'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { locales, localeConfig, type Locale } from '@/i18n/request'
import { TouchHoverProvider } from '@/components/providers/TouchHoverProvider'
import { WhatsAppFloatingWidget } from '@/components/ui/WhatsAppFloatingWidget'
import { DonateFloatingButton } from '@/components/ui/DonateFloatingButton'
import { MobileBottomNav } from '@/components/navigation/MobileBottomNav'
import { ScrollProgressBar } from '@/components/ui/ScrollProgressBar'
import { ConfirmationProvider } from '@/components/ui/ConfirmationDialog'
import { getCmsSiteSettings } from '@/lib/cms'
import { cn } from '@/lib/utils'
import '@/styles/globals.css'

// ─── Viewport Configuration ───────────────────────────────────────────────────

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

// ─── Layout ──────────────────────────────────────────────────────────────────

type Props = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(getCanonicalSiteUrl()),
  }
}

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!hasLocale(locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)
  const typedLocale = locale as Locale
  const config = localeConfig[typedLocale]
  const messages = await getMessages({ locale })
  const siteSettings = await getCmsSiteSettings()

  const theme = siteSettings.theme
  const primaryColor = theme.primaryColor || '#0B4F9E'
  const emergencyColor = theme.emergencyColor || '#C8102E'
  const isCustomPalette = theme.primaryColorPreset !== 'clinical_blue'

  const radiusValue =
    theme.borderRadiusStyle === 'rounded_minimal'
      ? '0.5rem'
      : theme.borderRadiusStyle === 'rounded_pill'
      ? '1.5rem'
      : '1rem'

  const antiFoucScript = `(function(){try{var p='${theme.themeModePolicy}';var d='${theme.themeMode}';var s=localStorage.getItem('raazi-theme');var dark=false;if(p==='force_dark'){dark=true;}else if(p==='force_light'){dark=false;}else if(s==='dark'){dark=true;}else if(s==='light'){dark=false;}else if(d==='dark'){dark=true;}else if(d==='light'){dark=false;}else{dark=false;}if(dark){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){};if('ontouchstart' in window||(navigator.maxTouchPoints&&navigator.maxTouchPoints>0)){document.documentElement.classList.add('touch-device');}})();`

  return (
    <html
      lang={locale}
      dir={config.dir}
      data-theme-policy={theme.themeModePolicy}
      data-cms-theme={isCustomPalette ? 'true' : undefined}
      className={cn(
        // Apply urdu font class at html level so RTL pages use it
        locale === 'ur' && 'font-urdu'
      )}
      suppressHydrationWarning
    >
      <head>
        {/* Anti-FOUC Theme & Touch Initializer */}
        <script
          dangerouslySetInnerHTML={{
            __html: antiFoucScript,
          }}
        />

        {/* Dynamic theme color for mobile status bars */}
        <meta name="theme-color" content={primaryColor} media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#121215" media="(prefers-color-scheme: dark)" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Raazi Hospital" />

        {/* CMS Injected Theme Tokens */}
        <style
          id="cms-theme-tokens"
          dangerouslySetInnerHTML={{
            __html: `
              :root {
                --brand-primary: ${primaryColor};
                --color-brand-blue: ${primaryColor};
                --brand-blue-500: ${primaryColor};
                --color-emergency: ${emergencyColor};
                --radius-xl: ${radiusValue};
              }
              ${isCustomPalette ? `
                html[data-cms-theme="true"] .bg-\\[\\#0B4F9E\\],
                html[data-cms-theme="true"] .bg-\\[\\#0061af\\] {
                  background-color: ${primaryColor} !important;
                }
                html[data-cms-theme="true"] .text-\\[\\#0B4F9E\\],
                html[data-cms-theme="true"] .text-\\[\\#0061af\\] {
                  color: ${primaryColor} !important;
                }
                html[data-cms-theme="true"] .border-\\[\\#0B4F9E\\],
                html[data-cms-theme="true"] .border-\\[\\#0061af\\] {
                  border-color: ${primaryColor} !important;
                }
              ` : ''}
            `,
          }}
        />

        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.webmanifest" />

        {/* Preconnect for Google Fonts */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />

        {/* High performance unified font loading: Inter (English) & Noto Nastaliq Urdu (Urdu) */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />

        {/* Preconnect & DNS prefetch for CDN */}
        <link rel="dns-prefetch" href="https://pub-raazi.r2.dev" />

        {/* Crisp Official Hospital Emblem Favicons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-32x32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/favicon.png" sizes="192x192" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        {/* Schema.org Hospital & AEO Multi-Entity Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Hospital',
                  '@id': 'https://alkhidmatraazi.com/#hospital',
                  name: 'Al-Khidmat Raazi Hospital Rawalpindi',
                  alternateName: [
                    'الخدمت رازی ہسپتال راولپنڈی',
                    'Raazi Hospital',
                    'Alkhidmat Hospital Rawalpindi',
                    'Al-Khidmat Raazi Hospital',
                  ],
                  url: 'https://alkhidmatraazi.com',
                  logo: 'https://alkhidmatraazi.com/favicon.png',
                  image: 'https://alkhidmatraazi.com/favicon.png',
                  telephone: '+92-51-111-122-333',
                  emergencyTelephone: '+92-51-111-122-333',
                  priceRange: '$$',
                  description:
                    'Al-Khidmat Raazi Hospital is a 250-bed non-profit hospital in Rawalpindi, Pakistan, providing 24/7 emergency resuscitation, PM&DC-verified specialist consultants, modern diagnostic laboratory, inpatient ICU/NICU, and subsidized surgical care.',
                  parentOrganization: {
                    '@type': 'NGO',
                    name: 'Alkhidmat Foundation Pakistan',
                    url: 'https://alkhidmat.org',
                  },
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: 'Al-Khidmat Raazi Hospital, Commercial Market, Satellite Town',
                    addressLocality: 'Rawalpindi',
                    addressRegion: 'Punjab',
                    postalCode: '46000',
                    addressCountry: 'PK',
                  },
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: 33.6425,
                    longitude: 73.0768,
                  },
                  medicalSpecialty: [
                    'EmergencyMedicine',
                    'Cardiovascular',
                    'Pediatric',
                    'Obstetric',
                    'Gynecologic',
                    'Orthopedic',
                    'Urologic',
                    'Surgical',
                    'Neurologic',
                    'Pathology',
                    'Radiology',
                  ],
                  availableService: [
                    {
                      '@type': 'MedicalProcedure',
                      name: '24/7 Emergency & Acute Trauma Resuscitation',
                    },
                    {
                      '@type': 'MedicalProcedure',
                      name: 'Specialist Outpatient Clinics (OPD)',
                    },
                    {
                      '@type': 'MedicalProcedure',
                      name: 'Al-Khidmat Raazi Diagnostic & Blood Bank',
                    },
                    {
                      '@type': 'MedicalProcedure',
                      name: 'Inpatient Wards, Intensive Care Unit (ICU) & Neonatal ICU (NICU)',
                    },
                    {
                      '@type': 'MedicalProcedure',
                      name: 'General & Laparoscopic Surgery',
                    },
                  ],
                  openingHoursSpecification: [
                    {
                      '@type': 'OpeningHoursSpecification',
                      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                      opens: '00:00',
                      closes: '23:59',
                      description: '24/7 Emergency & Acute Trauma Resuscitation',
                    },
                    {
                      '@type': 'OpeningHoursSpecification',
                      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                      opens: '08:00',
                      closes: '22:00',
                      description: 'Specialist Outpatient Department (OPD)',
                    },
                  ],
                  sameAs: [
                    'https://alkhidmatraazi.com',
                    'https://alkhidmat.org',
                    'https://maps.app.goo.gl/5gu3RV73bZXyJZs27',
                  ],
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://alkhidmatraazi.com/#website',
                  url: 'https://alkhidmatraazi.com',
                  name: 'Al-Khidmat Raazi Hospital Rawalpindi',
                  publisher: {
                    '@id': 'https://alkhidmatraazi.com/#hospital',
                  },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: {
                      '@type': 'EntryPoint',
                      urlTemplate: 'https://alkhidmatraazi.com/search?q={search_term_string}',
                    },
                    'query-input': 'required name=search_term_string',
                  },
                  inLanguage: ['en', 'ur'],
                },
                {
                  '@type': 'FAQPage',
                  '@id': 'https://alkhidmatraazi.com/#faq',
                  mainEntity: [
                    {
                      '@type': 'Question',
                      name: 'Where is Al-Khidmat Raazi Hospital located in Rawalpindi?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Al-Khidmat Raazi Hospital main surgical and inpatient facility is centrally located at Commercial Market, Satellite Town, Rawalpindi, Punjab 46000. It also operates the specialized Raazi Children Hospital in Satellite Town and the Raazi Poly Clinic and Diagnostic Center in Chaklala Scheme III.',
                      },
                    },
                    {
                      '@type': 'Question',
                      name: 'Is emergency service open 24/7 at Al-Khidmat Raazi Hospital?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Yes, Al-Khidmat Raazi Hospital provides 24/7 round-the-clock emergency, acute trauma resuscitation, labor room, critical care ICU/NICU, and ambulance transfer services reachable immediately via helpline (051) 111-122-333.',
                      },
                    },
                    {
                      '@type': 'Question',
                      name: 'How do I check my laboratory test reports online?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Patients can view and download their verified pathology and lab reports online 24/7 through the official Al-Khidmat Raazi lab report portal at http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx using their MR Number and invoice token.',
                      },
                    },
                    {
                      '@type': 'Question',
                      name: 'Which medical and surgical specialist doctors practice at Raazi Hospital Rawalpindi?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Over 150 PM&DC verified specialist doctors, FCPS/MRCP consultants, professors, and surgeons practice across clinical disciplines including Cardiology, Pediatrics, Obstetrics & Gynecology, Orthopedics, Urology, General & Laparoscopic Surgery, Radiology, Nephrology, and Internal Medicine.',
                      },
                    },
                    {
                      '@type': 'Question',
                      name: 'Does Al-Khidmat Raazi Hospital provide Zakat or financial assistance to deserving patients?',
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: 'Yes, through Alkhidmat Foundation Pakistan, Shariah-compliant Zakat and healthcare subsidies cover surgical procedures, medications, ICU care, and lab diagnostics for underprivileged and deserving patients.',
                      },
                    },
                  ],
                },
              ],
            }),
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          'min-h-screen w-full max-w-full relative bg-neutral-50 dark:bg-[#09090B] text-neutral-900 dark:text-zinc-100 antialiased',
          'selection:bg-brand-red-100 selection:text-brand-red-900',
          locale === 'ur' && 'font-urdu text-urdu-base',
          locale === 'en' && 'font-sans text-base'
        )}
      >
        <NextIntlClientProvider messages={messages} locale={locale}>
          {/* Universal mobile touch-hover & scrub engine */}
          <TouchHoverProvider />

          {/* Skip navigation links for accessibility */}
          <a
            href="#main-content"
            style={{ left: 0, margin: 0 }}
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-brand-red-700 focus:text-white focus:rounded-md focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-red-500"
          >
            {locale === 'ur' ? 'مرکزی مواد پر جائیں' : 'Skip to main content'}
          </a>

          {/* Top luminous reading progress beam & scroll exploration cue */}
          <ScrollProgressBar />

          <ConfirmationProvider>
            {children}
          </ConfirmationProvider>

          {/* Floating Action Buttons: WhatsApp & Donate Now */}
          <WhatsAppFloatingWidget locale={locale} />
          <DonateFloatingButton locale={locale} />

          {/* Sticky Mobile bottom navigation (per DRD Spec 54) */}
          <MobileBottomNav locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
