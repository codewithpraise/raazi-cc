import path from 'path'
import { fileURLToPath } from 'url'
import { withPayload } from '@payloadcms/next/withPayload'
import bundleAnalyzer from '@next/bundle-analyzer'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,

  // Experimental features for performance
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      '@radix-ui/react-accordion',
      '@radix-ui/react-dialog',
      '@radix-ui/react-navigation-menu',
    ],
  },

  compress: true,

  // Image optimization
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [320, 420, 640, 768, 1024, 1280, 1536, 1920, 2560],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.cloudflarestorage.com',
      },
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'alkhidmatraazi.com',
      },
      {
        protocol: 'https',
        hostname: 'www.alkhidmatraazi.com',
      },
    ],
  },

  // Security headers
  async headers() {
    // Common security headers applied to all routes
    const commonHeaders = [
      { key: 'X-DNS-Prefetch-Control', value: 'on' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
    ]

    return [
      // ── Public site: strict CSP, deny framing ─────────────────────────────
      {
        source: '/((?!admin).*)',
        headers: [
          ...commonHeaders,
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(), browsing-topics=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https://*.r2.dev https://*.r2.cloudflarestorage.com https://alkhidmatraazi.com https://images.unsplash.com https://i.ytimg.com https://*.ytimg.com",
              "connect-src 'self' https://*.cloudflare.com https://*.r2.dev https://www.youtube.com https://*.google.com",
              "media-src 'self' data: blob: https://*.r2.dev",
              "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://alkhidmatraazi.com",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
            ].join('; '),
          },
        ],
      },

      // ── Payload admin: relaxed CSP required for RSC, Lexical editor, uploads ──
      // Admin is protected by Payload's own session auth — do not rely on CSP alone.
      {
        source: '/admin(.*)',
        headers: [
          ...commonHeaders,
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self' data:",
              "img-src 'self' data: blob: https://*.r2.dev https://*.r2.cloudflarestorage.com https://images.unsplash.com",
              "connect-src 'self' https://*.r2.dev https://*.r2.cloudflarestorage.com",
              "media-src 'self' data: blob: https://*.r2.dev",
              "frame-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "worker-src 'self' blob:",
            ].join('; '),
          },
        ],
      },

      // ── API routes: no caching, security headers ───────────────────────────
      {
        source: '/api/(.*)',
        headers: [
          ...commonHeaders,
          { key: 'Cache-Control', value: 'no-store, max-age=0, must-revalidate' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },

  // Redirects
  async redirects() {
    return [
      // ── Physical Navigation & OPD Legacy Aliases ──
      {
        source: '/maps',
        destination: '/locations',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/maps',
        destination: '/:locale/locations',
        permanent: true,
      },
      {
        source: '/timings',
        destination: '/departments',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/timings',
        destination: '/:locale/departments',
        permanent: true,
      },
      {
        source: '/get-a-appointment',
        destination: '/appointments',
        permanent: true,
      },
      {
        source: '/appointment',
        destination: '/appointments',
        permanent: true,
      },
      {
        source: '/careers',
        destination: '/career',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/careers',
        destination: '/:locale/career',
        permanent: true,
      },

      // ── Canonical Legal Routes (301 Permanent Redirects) ──
      {
        source: '/privacy',
        destination: '/legal/privacy',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/privacy',
        destination: '/:locale/legal/privacy',
        permanent: true,
      },
      {
        source: '/terms',
        destination: '/legal/terms',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/terms',
        destination: '/:locale/legal/terms',
        permanent: true,
      },
      {
        source: '/complaints',
        destination: '/legal/complaints',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/complaints',
        destination: '/:locale/legal/complaints',
        permanent: true,
      },
      {
        source: '/accessibility',
        destination: '/legal/accessibility',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/accessibility',
        destination: '/:locale/legal/accessibility',
        permanent: true,
      },
      {
        source: '/patient-rights',
        destination: '/legal/patient-rights',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/patient-rights',
        destination: '/:locale/legal/patient-rights',
        permanent: true,
      },
      {
        source: '/medical-disclaimer',
        destination: '/legal/medical-disclaimer',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/medical-disclaimer',
        destination: '/:locale/legal/medical-disclaimer',
        permanent: true,
      },
      {
        source: '/emergency-disclaimer',
        destination: '/legal/emergency-disclaimer',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/emergency-disclaimer',
        destination: '/:locale/legal/emergency-disclaimer',
        permanent: true,
      },
      {
        source: '/donation-policy',
        destination: '/legal/donation-policy',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/donation-policy',
        destination: '/:locale/legal/donation-policy',
        permanent: true,
      },

      // ── Retired Unsourced Telehealth Routes ──
      {
        source: '/telehealth-consent',
        destination: '/legal',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/telehealth-consent',
        destination: '/:locale/legal',
        permanent: true,
      },
      {
        source: '/legal/telehealth-consent',
        destination: '/legal',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/legal/telehealth-consent',
        destination: '/:locale/legal',
        permanent: true,
      },

      // ── E-Services Route Aliases & Home Services Redirects (R2.4a) ──
      {
        source: '/e-services/medicine-home-delivery',
        destination: '/e-services/medicine-delivery',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/e-services/medicine-home-delivery',
        destination: '/:locale/e-services/medicine-delivery',
        permanent: true,
      },
      {
        source: '/home-services',
        destination: '/e-services',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/home-services',
        destination: '/:locale/e-services',
        permanent: true,
      },
      {
        source: '/home-services/:path*',
        destination: '/e-services/:path*',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/home-services/:path*',
        destination: '/:locale/e-services/:path*',
        permanent: true,
      },

      // ── Doctor Slug Name Correction Redirects (Patch V) ──
      {
        source: '/doctors/haroon-rashid',
        destination: '/doctors/suliman-khan',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/doctors/haroon-rashid',
        destination: '/:locale/doctors/suliman-khan',
        permanent: true,
      },
      {
        source: '/doctors/saba-maqsood',
        destination: '/doctors/saba-ahtesham',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/doctors/saba-maqsood',
        destination: '/:locale/doctors/saba-ahtesham',
        permanent: true,
      },

      // ── Physiotherapist Abdul Rehman Redirect (Patch W.2) ──
      {
        source: '/doctors/abdul-rehman',
        destination: '/doctors/abdul-rehman-pt',
        permanent: true,
      },
      {
        source: '/:locale(en|ur)/doctors/abdul-rehman',
        destination: '/:locale/doctors/abdul-rehman-pt',
        permanent: true,
      },
    ]
  },

  // Compress output
  compress: true,

  // Webpack alias for next-intl request config
  webpack: (config) => {
    config.resolve = config.resolve || {}
    config.resolve.alias = {
      ...config.resolve.alias,
      'next-intl/config': path.resolve(__dirname, 'src/i18n/request.ts'),
    }
    return config
  },
}

export default withBundleAnalyzer(withPayload(nextConfig, { devBundleServerPackages: false }))
