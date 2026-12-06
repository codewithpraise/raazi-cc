import type { Metadata } from 'next'
import FeedbackPage, { generateMetadata as generateFeedbackMetadata } from '@/app/[locale]/feedback/page'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return generateFeedbackMetadata({ params })
}

export default async function ComplaintsPage({ params }: Props) {
  return <FeedbackPage params={params} />
}
