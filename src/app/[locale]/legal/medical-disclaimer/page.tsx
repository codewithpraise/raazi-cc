import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { AlertCircle, ShieldAlert, Phone, ChevronRight, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

interface Props {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'طبی معلوماتی دستبرداری (ڈسکلیمر) — الخدمت رازی ہسپتال راولپنڈی'
      : 'Medical Information Disclaimer — Al-Khidmat Raazi Hospital Rawalpindi',
    description: isUrdu
      ? 'رازی ہسپتال کی ویب سائٹ پر فراہم کردہ معلومات صرف عوامی آگاہی اور رہنمائی کے لیے ہیں۔ یہ کسی ڈاکٹر کے براہ راست معائنے کا نعم البدل نہیں۔'
      : 'Medical disclaimer for the Raazi Hospital digital platform. Content is for informational and wayfinding guidance only, not a clinical diagnostic consultation.',
  }
}

export default async function MedicalDisclaimerPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  return (
    <PageLayout>
      <div className="bg-paper min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-line">
        <div className="container-site max-w-4xl">
          
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 sm:mb-8 flex items-center gap-2 text-xs text-neutral-500 font-medium"
          >
            <Link href={localizedHref('/')} className="hover:text-brand-blue-900 transition-colors">
              {isUrdu ? 'ہوم' : 'Home'}
            </Link>
            <ChevronRight className={cn('h-3.5 w-3.5 text-neutral-400', isRTL && 'rotate-180')} />
            <span className="text-neutral-900 font-bold">
              {isUrdu ? 'طبی معلوماتی ڈسکلیمر' : 'Medical Disclaimer'}
            </span>
          </nav>

          {/* Critical Emergency Alert Banner */}
          <div className="p-5 sm:p-6 rounded-3xl bg-brand-red-50 border border-brand-red-200 text-brand-red-950 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <ShieldAlert className="h-6 w-6 text-brand-red-500 shrink-0 mt-0.5" />
              <div>
                <h3 className={cn('font-bold text-sm sm:text-base leading-tight', isUrdu && 'font-urdu text-sm sm:text-base')}>
                  {isUrdu ? 'ہنگامی طبی ایمرجنسی میں تاخیر مت کریں!' : 'In an Emergency, Seek Immediate In-Person Care'}
                </h3>
                <p className={cn('text-xs text-brand-red-900 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu
                    ? 'شدید سینے کے درد، سانس کی تکلیف یا شدید چوٹ کی صورت میں فوری ایمرجنسی ہیلپ لائن پر کال کریں۔'
                    : 'If you or someone else is experiencing severe chest pain, sudden paralysis, or traumatic injury, dial 051 111 122 333 or proceed immediately to Gate 1.'}
                </p>
              </div>
            </div>

            <a
              href="tel:051111122333"
              className={cn(
                'px-4 py-2.5 rounded-xl bg-brand-red-500 hover:bg-brand-red-600 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-2xs',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{isUrdu ? '051 111 122 333 ملائیں' : 'Dial Emergency: 051 111 122 333'}</span>
            </a>
          </div>

          {/* Legal / Medical Disclaimer Content */}
          <div className="bg-white rounded-3xl border border-line p-6 sm:p-12 shadow-2xs space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-brand-blue-900" />
                <span className="text-xs font-bold uppercase tracking-wider text-brand-blue-900">
                  {isUrdu ? 'ہسپتال پالیسی و قانونی وضاحت' : 'Official Hospital Disclaimer'}
                </span>
              </div>
              <h1 className={cn('text-2xl sm:text-3xl font-bold text-ink tracking-tight', isUrdu && 'font-urdu text-2xl sm:text-3xl leading-[2.1] text-right')}>
                {isUrdu ? 'طبی معلوماتی دستبرداری (Medical Disclaimer)' : 'Medical Information & Clinical Advice Disclaimer'}
              </h1>
              <p className={cn('text-xs text-neutral-400 mt-1 font-mono', isRTL && 'text-right')}>
                Last reviewed: October 2026 · Al-Khidmat Raazi Hospital Legal & Clinical Compliance
              </p>
            </div>

            <div className={cn('space-y-6 text-sm text-neutral-700 leading-relaxed border-t border-line pt-6', isRTL && 'text-right font-urdu text-xs leading-[2.4]')}>
              <section className="space-y-2">
                <h2 className={cn('font-bold text-base text-ink', isUrdu && 'font-urdu text-sm font-bold')}>
                  {isUrdu ? '۱. عمومی معلوماتی مقصد (Informational Purpose Only)' : '1. Informational and Wayfinding Nature of Platform'}
                </h2>
                <p>
                  {isUrdu
                    ? 'اس ویب سائٹ پر موجود تمام تحریری مواد، نظام الاوقات، کلینک گائیڈز اور عمومی طبی رہنمائی صرف معلوماتی اور رہنمائی کے مقاصد کے لیے فراہم کی گئی ہے۔ یہ کسی مستند ڈاکٹر کے کلینیکل معائنے، تفصیلی تشخیص، یا ادویات کے نسخے کا متبادل نہیں ہے۔'
                    : 'The content presented on the Al-Khidmat Raazi Hospital digital platform—including doctor directories, department descriptions, service guidance, and visit preparation instructions—is published solely for public general information, discovery, and facility navigation. None of the content constitutes formal clinical diagnosis, individualized medical treatment, or personalized healthcare advice.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className={cn('font-bold text-base text-ink', isUrdu && 'font-urdu text-sm font-bold')}>
                  {isUrdu ? '۲. معالج اور مریض کا تعلق (No Doctor-Patient Relationship)' : '2. No Doctor-Patient Relationship Created'}
                </h2>
                <p>
                  {isUrdu
                    ? 'ویب سائٹ کے ذریعے سروس تلاش کرنے، رابطہ فارم پر پیغام بھیجنے یا اوقات کار دیکھنے سے ڈاکٹر اور مریض کا باقاعدہ قانونی یا کلینیکل تعلق قائم نہیں ہوتا۔ جب تک مریض خود ہسپتال تشریف لا کر ڈاکٹر سے براہ راست معائنہ نہ کروا لے، تب تک علاج شروع نہیں سمجھا جائے گا۔'
                    : 'Accessing, browsing, or transmitting inquiries through this platform does not establish a formal doctor-patient or hospital-patient relationship. A patient relationship with Al-Khidmat Raazi Hospital begins only upon physical registration, clinical intake, or in-person consultation with a PMDC-registered healthcare professional at our hospital.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className={cn('font-bold text-base text-ink', isUrdu && 'font-urdu text-sm font-bold')}>
                  {isUrdu ? '۳. خود تشخیصی سے پرہیز (No Symptom Triage or Self-Diagnosis)' : '3. Prohibition of Self-Diagnosis and Triage Assumption'}
                </h2>
                <p>
                  {isUrdu
                    ? 'ہسپتال کی تلاش یا رہنمائی کا مقصد کسی علامت کی خود تشخیص کرنا نہیں ہے۔ مریضوں کو سختی سے ہدایت کی جاتی ہے کہ وہ انٹرنیٹ کی معلومات کی بنیاد پر اپنی ادویات تبدیل نہ کریں اور نہ ہی علاج میں خود ساختہ تبدیلی لائیں۔'
                    : 'Search keywords, layperson synonyms, and category listings on this platform exist strictly to help users locate relevant departments. Patients must not use search queries or descriptions to formulate self-diagnoses or to commence, alter, or discontinue any pharmaceutical regimen.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className={cn('font-bold text-base text-ink', isUrdu && 'font-urdu text-sm font-bold')}>
                  {isUrdu ? '۴. اوقاتِ کار اور شیڈول میں تبدیلی' : '4. Clinic Timings and Schedule Updates'}
                </h2>
                <p>
                  {isUrdu
                    ? 'اگرچہ الخدمت رازی ہسپتال ڈاکٹروں کے کلینک اوقات اور فیس کی درستگی کو برقرار رکھنے کی ہر ممکن کوشش کرتا ہے، تاہم ڈاکٹروں کی ہنگامی مصروفیات یا ایمرجنسی سرجری کی وجہ سے شیڈول میں وقتی تبدیلی ممکن ہے۔ کسی بھی مخصوص ڈاکٹر کو دکھانے سے قبل ہسپتال استقبالیہ پر فون (051-111-122-333) کر کے تصدیق کی جا سکتی ہے۔'
                    : 'While Al-Khidmat Raazi Hospital strives to keep consultant clinic timings, department locations, and contact details accurate and verified, clinical schedules remain subject to emergency on-call commitments. Patients are encouraged to verify consultant availability with the main reception at 051-111-122-333 prior to travelling.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className={cn('font-bold text-base text-ink', isUrdu && 'font-urdu text-sm font-bold')}>
                  {isUrdu ? '۵. ہسپتال انتظامیہ سے رابطہ (Contact & Governance)' : '5. Institutional Governance & Inquiries'}
                </h2>
                <p>
                  {isUrdu
                    ? 'طبی معلومات یا ہسپتال قوانین کے حوالے سے سوالات کے لیے میڈیکل سپرنٹنڈنٹ آفس یا مرکزی استقبالیہ (25/24-B-1 چاندنی چوک، راولپنڈی) سے دفتری اوقات میں رجوع کیا جا سکتا ہے۔'
                    : 'For institutional clarification regarding medical policies, please contact the Medical Administration Office, Al-Khidmat Raazi Hospital, 25/24-B-1 Chandni Chowk, Satellite Town, Rawalpindi, or email info@alkhidmatraazi.com.'}
                </p>
              </section>
            </div>
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
