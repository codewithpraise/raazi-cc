import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { Lock, Shield, Eye, Database, FileCheck } from 'lucide-react'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'رازداری اور نجی معلومات کی پالیسی' : 'Privacy & Confidentiality Policy'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'طبی ریکارڈ کے تحفظ، رازداری اور پنجاب ہیلتھ کیئر کمیشن کے قواعد کے تحت رازی ہسپتال کی پرائیویسی پالیسی۔'
      : 'Patient medical record confidentiality, digital data protection, and privacy policy at Raazi Hospital.',
  }
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const lHref = (path: string) => (isUrdu ? `/ur${path}` : path)

  const sections = [
    {
      titleEn: '1. Collection of Health & Clinical Data',
      titleUr: '۱. طبی و ذاتی معلومات کا حصول',
      descEn: 'We collect personal identification, clinical history, diagnostic imagery, and lab results exclusively to provide accurate medical care and legal hospital record-keeping under PHC regulations.',
      descUr: 'ہم مریض کی ذاتی شناخت، بیماری کی تاریخ، تشخیصی ایکسرے اور لیب رپورٹس صرف علاج کی بہتری اور قانونی تقاضوں کے تحت جمع کرتے ہیں۔',
    },
    {
      titleEn: '2. Strict Medical Confidentiality',
      titleUr: '۲. طبی رازداری کا تحفظ',
      descEn: 'All physicians, nurses, and laboratory personnel are bound by the Hippocratic Oath and hospital NDAs. Your medical diagnosis is never disclosed to external parties or commercial entities.',
      descUr: 'ہسپتال کا تمام طبی اور نرسنگ عملہ طبی حلف اور رازداری کے قواعد کا پابند ہے۔ آپ کی تشخیصی رپورٹ کسی بیرونی یا تجارتی ادارے کو فراہم نہیں کی جاتی۔',
    },
    {
      titleEn: '3. Digital Records & Online Portal Security',
      titleUr: '۳. ڈیجیٹل سسٹم اور آن لائن رپورٹس کی حفاظت',
      descEn: 'Digital health records and electronic lab outputs are stored on encrypted, access-controlled hospital servers with audit-logged role permissions.',
      descUr: 'آن لائن لیب نتائج اور کمپیوٹرائزڈ ریکارڈز انکرپٹڈ سرورز پر محفوظ ہیں جہاں صرف متعلقہ معالج کو رسائی دی جاتی ہے۔',
    },
    {
      titleEn: '4. Patient Access to Medical History',
      titleUr: '۴. مریض کا اپنی رپورٹوں تک رسائی کا حق',
      descEn: 'Patients or their designated legal representatives possess the permanent right to inspect and obtain verified copies of their diagnostic records and discharge summaries.',
      descUr: 'مریض یا اس کے قانونی نمائندے کو کسی بھی وقت اپنے میڈیکل ریکارڈ، ڈسچارج سلپ اور لیب رپورٹس کی تصدیق شدہ نقل حاصل کرنے کا مکمل حق ہے۔',
    },
    {
      titleEn: '5. Private Device Vault & Zero-Invasive Architecture',
      titleUr: '۵. پرائیویٹ ڈیوائس والٹ اور نان انویسو ٹیکنالوجی',
      descEn: 'Outpatient appointment bookings and digital consultation passes are stored strictly inside your local browser vault via deterministic Web Crypto identifiers (UUIDv4). Raazi Hospital does not employ intrusive canvas drawing, audio context perturbation, cross-site tracking cookies, or persistent profiling databases. You retain full autonomy to permanently purge your local consultation history at any time from your token pass or booking portal.',
      descUr: 'آن لائن اپوائنٹمنٹس اور ڈیجیٹل او پی ڈی پاسز صرف آپ کی ذاتی ڈیوائس کے براؤزر والٹ میں محفوظ رہتے ہیں۔ رازی ہسپتال کسی بھی قسم کی خفیہ ٹریکنگ، کینوس فنگر پرنٹنگ یا تجارتی پروفائلنگ کا استعمال نہیں کرتا۔ مریض جب چاہے اپنی ڈیوائس سے یہ تمام ریکارڈز ایک کلک پر مکمل طور پر ختم کر سکتا ہے۔',
    },
    {
      titleEn: '6. Two-Way Operational Signals & Ethical Telemetry Purpose',
      titleUr: '۶. دو طرفہ ہسپتال مواصلات اور ٹیلی میٹری کے مقاصد',
      descEn: 'Interactive queue signals (e.g. "Arrived at Gate 2", "Running Late", or staff delay advisories) transmit minimal operational metadata solely to coordinate clinic reception, calculate real-time wait times, and optimize OPD crowd flow under Punjab Healthcare Commission (PHC) and Prevention of Electronic Crimes Act (PECA) standards. Ethical device metrics (device type, screen resolution) are utilized exclusively to format digital passes legibly for clinic barcode scanners.',
      descUr: 'استقبالیہ کے ساتھ دو طرفہ سگنلز (جیسے ہسپتال آمد کی اطلاع، تاخیر کا نوٹس یا معالج کی تاخیر کی وارننگ) کا مقصد صرف او پی ڈی رش کو کنٹرول کرنا اور ویٹنگ ٹائم کو کم کرنا ہے۔ ڈیوائس سے متعلق عمومی معلومات صرف اس لیے استعمال ہوتی ہیں تاکہ بارکوڈ اور ٹوکن موبائل سکرین پر واضح نظر آ سکیں۔',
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
            <span className="text-neutral-900 font-medium">{isUrdu ? 'پرائیویسی پالیسی' : 'Privacy Policy'}</span>
          </nav>

          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.03)] border border-neutral-200/80 mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 mb-3">
              <Lock className="h-3.5 w-3.5" />
              {isUrdu ? 'طبی رازداری منشور' : 'Patient Data Protection'}
            </span>
            <h1 className={isUrdu ? 'font-urdu text-3xl sm:text-4xl font-bold text-neutral-900 mb-4' : 'text-3xl sm:text-4xl font-bold text-neutral-900 mb-4'}>
              {isUrdu ? 'رازداری اور ڈیٹا کے تحفظ کی پالیسی' : 'Privacy & Medical Confidentiality Policy'}
            </h1>
            <p className={isUrdu ? 'font-urdu text-base text-neutral-600 leading-relaxed' : 'text-base text-neutral-600 leading-relaxed'}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال پاکستان میڈیکل اینڈ ڈینٹل کونسل (PMDC) اور پنجاب ہیلتھ کیئر کمیشن (PHC) کے اخلاقی اور قانونی ضوابط کے تحت مریضوں کے ڈیٹا کے مکمل تحفظ کا پابند ہے۔'
                : 'Al-Khidmat Raazi Hospital adheres to the highest statutory and clinical confidentiality standards established by the Punjab Healthcare Commission (PHC) and PMDC.'}
            </p>
          </div>

          <div className="space-y-6">
            {sections.map((sec, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs">
                <h2 className={isUrdu ? 'font-urdu text-lg font-bold text-neutral-900 mb-2' : 'text-lg font-bold text-neutral-900 mb-2'}>
                  {isUrdu ? sec.titleUr : sec.titleEn}
                </h2>
                <p className={isUrdu ? 'font-urdu text-sm text-neutral-600 leading-relaxed' : 'text-sm text-neutral-600 leading-relaxed'}>
                  {isUrdu ? sec.descUr : sec.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 text-xs text-neutral-500 text-center">
            {isUrdu
              ? 'آخری تجدید: اکتوبر ۲۰۲۶ • الخدمت رازی ہسپتال راولپنڈی'
              : 'Last Updated: October 2026 • Al-Khidmat Raazi Hospital Rawalpindi'}
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
