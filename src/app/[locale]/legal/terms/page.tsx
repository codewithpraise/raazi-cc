import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'شرائط و ضوابط' : 'Terms & Conditions of Care'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'راضی ہسپتال میں داخلے، او پی ڈی معائنے، ادویات اور ہسپتال کے ضوابط۔'
      : 'Terms and conditions governing clinical care, inpatient admissions, and billing at Raazi Hospital.',
  }
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const terms = [
    {
      titleEn: '1. Outpatient Consultations & Tokens',
      titleUr: '۱. او پی ڈی معائنہ اور ٹوکن سسٹم',
      descEn: 'OPD tokens are non-transferable and serviced in order of arrival. In case of emergencies, doctor consultation timings may experience slight adjustments.',
      descUr: 'او پی ڈی ٹوکن صرف متعلقہ مریض کے لیے ہوتا ہے۔ ہنگامی کیسز کی صورت میں معالج کے شیڈول میں معمولی تبدیلی ہو سکتی ہے۔',
    },
    {
      titleEn: '2. Hospital Admissions & Attendant Guidelines',
      titleUr: '۲. داخلہ مریض اور تیمارداروں کے قواعد',
      descEn: 'For patient hygiene and infection control, only one primary attendant pass is issued per inpatient bed in general wards, and two for private rooms.',
      descUr: 'انفیکشن کے بچاؤ کے لیے جنرل وارڈ میں ایک مریض کے ساتھ صرف ایک تیماردار کو رکنے کی اجازت ہے۔',
    },
    {
      titleEn: '3. Billing, Receipts & Welfare Concessions',
      titleUr: '۳. بلنگ، ادائیگیاں اور فلاحی رعایت',
      descEn: 'All payments must be made strictly at authorized hospital billing counters against computerized receipts. Financial concessions under the Raazi Welfare Fund require formal verification by the welfare desk.',
      descUr: 'تمام ادائیگیاں صرف ہسپتال کے کمپیوٹرائزڈ کیش کاؤنٹر پر کریں اور سرکاری رسید حاصل کریں۔ فلاحی رعایت کے لیے ویلفیئر ڈیسک سے تصدیق ضروری ہے۔',
    },
    {
      titleEn: '4. Non-Smoking & Hospital Discipline',
      titleUr: '۴. تمباکو نوشی کی سخت ممانعت و ہسپتال ڈسپلن',
      descEn: 'Smoking, pan/gutka, and weapons are strictly prohibited inside the hospital premises. Violations are reportable under Pakistani health laws.',
      descUr: 'ہسپتال کی حدود میں تمباکو نوشی، پان گٹکا اور اسلحہ لانا سختی سے منع ہے اور قانونی جرم ہے۔',
    },
    {
      titleEn: '5. Digital OPD Tokens & Two-Way Queue Communication',
      titleUr: '۵. ڈیجیٹل او پی ڈی ٹوکن اور دو طرفہ قطار مواصلات',
      descEn: 'Patients holding online reservation tokens must present themselves at OPD Reception Counter 1 (Gate 2) at least 15 minutes prior to their assigned slot. Patients can signal their physical presence or notify 10-minute transit delays directly via the live pass button. Emergency cases and ICU calls take clinical precedence; doctor delay notices dispatched to patient digital tokens must be respected as authorized clinical advisories.',
      descUr: 'آن لائن ٹوکن رکھنے والے مریضوں کے لیے ضروری ہے کہ وہ اپنے وقت سے ۱۵ منٹ قبل او پی ڈی کاؤنٹر ۱ (گیٹ ۲) پر رپورٹ کریں۔ مریض موبائل پاس کے ذریعے اپنی آمد کا سگنل بھیج سکتے ہیں۔ ہنگامی آپریشنز کی صورت میں معالج کی جانب سے بھیجے گئے تاخیری پیغامات ہسپتال کے مصدقہ نوٹس تصور ہوں گے۔',
    },
  ]

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site max-w-4xl">
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-6" aria-label="Breadcrumb">
            <Link href={lHref('/')} className="hover:text-brand-red-700 transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? 'شرائط و ضوابط' : 'Terms & Conditions'}</span>
          </nav>

          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 mb-3">
              <FileText className="h-3.5 w-3.5" />
              {isUrdu ? 'ادارہ جاتی ضوابط' : 'Hospital Guidelines'}
            </span>
            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'ہسپتال کی شرائط و ضوابط' : 'Terms & Conditions of Care'}
            </h1>
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 leading-relaxed' : 'text-base text-neutral-600 leading-relaxed'}>
              {isUrdu
                ? 'یہ شرائط مریضوں، لواحقین اور ہسپتال کے مابین پرامن، محفوظ اور اعلیٰ معیار کے علاج کو یقینی بنانے کے لیے وضع کی گئی ہیں۔'
                : 'These guidelines are designed to ensure safety, quality care, and smooth recovery for all patients receiving care at Raazi Hospital.'}
            </p>
          </div>

          <div className="space-y-6">
            {terms.map((t, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                <h2 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-2' : 'text-lg font-bold text-neutral-900 mb-2'}>
                  {isUrdu ? t.titleUr : t.titleEn}
                </h2>
                <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 leading-relaxed' : 'text-sm text-neutral-600 leading-relaxed'}>
                  {isUrdu ? t.descUr : t.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
