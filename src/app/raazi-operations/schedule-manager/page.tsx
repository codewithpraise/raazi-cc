'use client'

import React, { Suspense } from 'react'
import { DoctorScheduleManager } from '@/components/admin/DoctorScheduleManager'
import { AdminAuthGuard } from '@/components/admin/AdminAuthGuard'

export default function RaaziScheduleManagerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-zinc-400">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading Doctor Schedule Manager...</span>
          </div>
        </div>
      }
    >
      <AdminAuthGuard
        portalName="Doctor Schedule Manager"
        requiredRoles={['super_admin', 'schedule_manager', 'content_admin', 'editor', 'admin']}
      >
        <DoctorScheduleManager />
      </AdminAuthGuard>
    </Suspense>
  )
}
