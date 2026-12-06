import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { Eye, Shield, CheckCircle2, HeartHandshake, Phone } from 'lucide-react'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'رسائی اور معذور افراد کی سہولیات' : 'Accessibility Statement'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'الخدمت راضی ہسپتال میں جسمانی اور ڈیجیٹل رسائی کے لیے اٹھائے گئے اقدامات۔'
      : 'Raazi Hospital commitment to physical barrier-free access and WCAG 2.1 AA digital accessibility.',
  }
}

export default async function AccessibilityPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const physicalFeatures = [
    {
      titleEn: 'Step-Free Entrances & Wheelchair Ramps',
      titleUr: 'بغیر سیڑھیوں کے داخلی راستے اور ریمپ',
      descEn: 'All public entrances, including 24/7 Emergency Gate 1 and Main OPD Reception, feature gentle slope ramps compliant with medical accessibility standards.',
      descUr: 'ایمرجنسی گیٹ ۱ اور مرکزی استقبالیہ پر وہیل چیئر کے لیے معیاری ڈھلوان ریمپ موجود ہیں۔',
    },
    {
      titleEn: 'Complimentary Wheelchairs at Every Gate',
      titleUr: 'ہر گیٹ پر مفت وہیل چیئر اور پورٹر سروس',
      descEn: 'Hospital transport chairs and trained patient transport porters are stationed at Gate 1 and Gate 2 for immediate transit.',
      descUr: 'گیٹ ۱ اور ۲ پر وہیل چیئرز اور معاون عملہ مریض کو وارڈ تک پہنچانے کے لیے ہر وقت تیار رہتا ہے۔',
    },
    {
      titleEn: 'Wide Stretcher-Ready Elevators',
      titleUr: 'کشادہ اسٹریچر لفٹیں اور معاون اشارے',
      descEn: 'High-speed hospital lifts connect all 4 floors with voice floor announcements and Braille floor button labeling.',
      descUr: 'تمام چار منزلوں تک رسائی کے لیے کشادہ لفٹیں اور بریل اشارے نصب ہیں۔',
    },
  ]

  const digitalFeatures = [
    {
      titleEn: 'Bilingual RTL/LTR Architecture',
      titleUr: 'اردو اور انگریزی کی مکمل فطری ہم آہنگی',
      descEn: 'Native Nastaliq typography with balanced line heights and full screen reader support in Urdu and English.',
      descUr: 'اردو سکرین ریڈرز اور نستعلیق فونٹس کے ساتھ معذور افراد کے لیے آسان ترین ویب سائٹ۔',
    },
    {
      titleEn: 'WCAG 2.1 AAA Contrast Guarantees',
      titleUr: 'واضح الفاظ اور ہائی کنٹراسٹ ڈسپلے',
      descEn: 'All text elements exceed 4.5:1 to 7:1 contrast ratios to assist low-vision patients and elderly users.',
      descUr: 'تمام تحریریں بڑے اور واضح الفاظ میں ہیں تاکہ بزرگ اور کمزور نظر کے مریض آسانی سے پڑھ سکیں۔',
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
            <span className="text-neutral-900 font-medium">{isUrdu ? 'رسائی منشور' : 'Accessibility'}</span>
          </nav>

          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 mb-3">
              <Eye className="h-3.5 w-3.5" />
              {isUrdu ? 'آسان رسائی کی ضمانت' : 'Barrier-Free Healthcare'}
            </span>
            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'ہسپتال کی رسائی اور خصوصی سہولیات' : 'Accessibility & Inclusive Care'}
            </h1>
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 leading-relaxed' : 'text-base text-neutral-600 leading-relaxed'}>
              {isUrdu
                ? 'الخدمت راضی ہسپتال معذور افراد، بزرگوں اور خصوصی ضروریات کے حامل مریضوں کے لیے رکاوٹ سے پاک ماحول فراہم کرنے کے لیے پرعزم ہے۔'
                : 'Healthcare is a fundamental human right. Raazi Hospital is architected physically and digitally to ensure barrier-free healing for persons with disabilities and elderly citizens.'}
            </p>
          </div>

          <div className="mb-10">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'ہسپتال کے اندر جسمانی سہولیات' : 'Physical Facility Accommodations'}
            </h2>
            <div className="space-y-4">
              {physicalFeatures.map((f, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                  <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-1' : 'text-lg font-bold text-neutral-900 mb-1'}>
                    {isUrdu ? f.titleUr : f.titleEn}
                  </h3>
                  <p className={isUrdu ? 'font-urdu text-sm text-neutral-600' : 'text-sm text-neutral-600'}>
                    {isUrdu ? f.descUr : f.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-10">
            <h2 className={isUrdu ? 'font-urdu text-2xl font-bold text-neutral-900 mb-4' : 'text-2xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'ڈیجیٹل ویب سائٹ رسائی' : 'Digital Platform Accessibility'}
            </h2>
            <div className="space-y-4">
              {digitalFeatures.map((f, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                  <h3 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-1' : 'text-lg font-bold text-neutral-900 mb-1'}>
                    {isUrdu ? f.titleUr : f.titleEn}
                  </h3>
                  <p className={isUrdu ? 'font-urdu text-sm text-neutral-600' : 'text-sm text-neutral-600'}>
                    {isUrdu ? f.descUr : f.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Need assistance helpline */}
          <div className="bg-neutral-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className={isUrdu ? 'font-urdu text-xl font-bold mb-1' : 'text-xl font-bold mb-1'}>
                {isUrdu ? 'خصوصی رہنمائی یا وہیل چیئر کی قبل از آمد بکنگ؟' : 'Need Special Assistance Upon Arrival?'}
              </h3>
              <p className={isUrdu ? 'font-urdu text-xs text-neutral-400' : 'text-xs text-neutral-400'}>
                {isUrdu
                  ? 'ہمارے استقبالیہ عملے کو کال کریں تاکہ ہسپتال پہنچنے سے قبل وہیل چیئر گیٹ پر تیار ہو۔'
                  : 'Call our patient reception desk prior to arrival for dedicated wheelchair escort at Gate 1.'}
              </p>
            </div>
            <a
              href={`tel:${HOSPITAL_CONFIG.contacts.reception.dialableNumber}`}
              className="btn btn-primary btn-md rounded-xl shrink-0"
            >
              <Phone className="h-4 w-4" />
              <span>{HOSPITAL_CONFIG.contacts.reception.displayNumber}</span>
            </a>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
