import type { Metadata } from 'next'
import { AdminAuthGuard } from '@/components/admin/AdminAuthGuard'
import { StaffWalkInBookingClient } from '@/components/appointments/StaffWalkInBookingClient'

export const metadata: Metadata = {
  title: 'Staff Walk-In Booking Desk | Al-Khidmat Raazi Hospital',
  robots: { index: false, follow: false },
}

export default function StaffWalkInBookingPage() {
  return (
    <AdminAuthGuard
      portalName="Staff Walk-In & Phone Booking Desk"
      requiredRoles={['super_admin', 'appointment_manager', 'schedule_manager', 'reception']}
    >
      <StaffWalkInBookingClient />
    </AdminAuthGuard>
  )
}
