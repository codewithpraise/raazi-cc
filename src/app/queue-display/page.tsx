import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { QueueBoardClient } from '@/components/appointments/QueueBoardClient'

export const metadata: Metadata = {
  title: 'Live OPD Queue Display — Al-Khidmat Raazi Hospital',
  description: 'Anonymized waiting-room queue display board for Al-Khidmat Raazi Hospital Rawalpindi.',
  robots: { index: false, follow: false },
}

export default function QueueDisplayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050811] text-slate-400 flex items-center justify-center text-sm">
          Loading live queue display...
        </div>
      }
    >
      <QueueBoardClient />
    </Suspense>
  )
}
