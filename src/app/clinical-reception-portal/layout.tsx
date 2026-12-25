import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import { ReceptionProviders } from './ReceptionProviders'
import '@/styles/globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: 'Clinical Reception & OPD Desk — Raazi Hospital',
  description: 'Authorized clinical reception desk portal for patient token issuance, arrival check-in, and OPD coordination.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function ClinicalReceptionLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.png" />
      </head>
      <body className="min-h-screen bg-[#070B14] text-white font-sans antialiased selection:bg-[#0B4F9E] selection:text-white">
        <ReceptionProviders>{children}</ReceptionProviders>
      </body>
    </html>
  )
}

