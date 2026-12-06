'use client'

import React, { Suspense } from 'react'
import StaffAppointmentsPortal from '@/app/[locale]/portal/appointments/page'

export default function AppointmentsReceptionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F6F9] dark:bg-[#09090C]" />}>
      <StaffAppointmentsPortal />
    </Suspense>
  )
}
