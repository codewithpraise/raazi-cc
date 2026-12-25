'use client'

import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { ConfirmationProvider } from '@/components/ui/ConfirmationDialog'
import enMessages from '@/i18n/messages/en.json'

export function ReceptionProviders({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="en" messages={enMessages} timeZone="Asia/Karachi">
      <ConfirmationProvider>{children}</ConfirmationProvider>
    </NextIntlClientProvider>
  )
}
