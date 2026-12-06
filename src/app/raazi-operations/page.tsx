'use client'

import React, { Suspense } from 'react'
import { ScheduleLoginClient } from '@/components/admin/ScheduleLoginClient'

export default function RaaziOperationsRootPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-zinc-400">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading staff portal...</span>
          </div>
        </div>
      }
    >
      <ScheduleLoginClient />
    </Suspense>
  )
}

