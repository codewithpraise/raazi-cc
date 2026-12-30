import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Al-Khidmat Raazi Hospital Rawalpindi',
    short_name: 'Raazi Hospital',
    description: 'Leading tertiary healthcare, 24/7 emergency & trauma, clinical diagnostics, and patient welfare in Rawalpindi & Islamabad.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B4F9E',
    theme_color: '#0B4F9E',
    orientation: 'portrait',
    icons: [
      {
        src: '/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/favicon.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
