import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { PatientFeedbackForm } from '@/components/forms/PatientFeedbackForm'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'شکایات و کوالٹی فیڈبیک' : 'Patient Feedback & Complaint Form'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'الخدمت رازی ہسپتال میں مریضوں کے مسائل، تجاویز اور شکایات کے فوری ازالے کا پورٹل۔'
      : 'Official patient feedback and complaint submission portal at Al-Khidmat Raazi Hospital Rawalpindi.',
  }
}

export default async function FeedbackPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')

  return (
    <PageLayout>
      <div className="bg-[#F8FAFC] dark:bg-[#09090C] min-h-screen py-4 sm:py-6 text-neutral-900 dark:text-zinc-100 transition-colors">
        <div className="container-site max-w-5xl">
          <PatientFeedbackForm locale={locale} />
        </div>
      </div>
    </PageLayout>
  )
}
