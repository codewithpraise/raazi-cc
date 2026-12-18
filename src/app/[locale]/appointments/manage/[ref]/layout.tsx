import { setRequestLocale } from 'next-intl/server'

export async function generateStaticParams() {
  return [
    { locale: 'en', ref: 'pass' },
    { locale: 'ur', ref: 'pass' },
  ]
}

export default async function ManageAppointmentLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string; ref: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  return children
}
