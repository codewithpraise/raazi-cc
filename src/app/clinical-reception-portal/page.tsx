'use client'

import React, { Suspense } from 'react'
import AppointmentsStaffPortalPage from '@/app/[locale]/portal/appointments/page'

export default function ClinicalReceptionPortalRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-zinc-400">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading Clinical Reception Portal...</span>
          </div>
        </div>
      }
    >
      <AppointmentsStaffPortalPage />
    </Suspense>
  )
}

