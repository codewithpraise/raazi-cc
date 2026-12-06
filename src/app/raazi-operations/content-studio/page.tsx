'use client'

import React, { Suspense } from 'react'
import WebsiteContentStudio from '@/components/admin/WebsiteContentStudio'
import { AdminAuthGuard } from '@/components/admin/AdminAuthGuard'

export default function RaaziContentStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-zinc-400">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading Website Content Studio...</span>
          </div>
        </div>
      }
    >
      <AdminAuthGuard
        portalName="Website Content Studio"
        requiredRoles={['super_admin', 'content_admin', 'editor', 'admin']}
      >
        <WebsiteContentStudio />
      </AdminAuthGuard>
    </Suspense>
  )
}
