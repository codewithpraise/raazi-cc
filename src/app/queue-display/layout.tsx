import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import '@/styles/globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: 'Live OPD Queue Display — Al-Khidmat Raazi Hospital',
  description: 'Anonymized waiting-room queue display board for Al-Khidmat Raazi Hospital Rawalpindi.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function QueueDisplayLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.png" />
      </head>
      <body className="min-h-screen bg-[#050811] text-white font-sans antialiased selection:bg-[#0B4F9E] selection:text-white">
        {children}
      </body>
    </html>
  )
}

