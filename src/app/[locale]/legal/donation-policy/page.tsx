import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { HeartHandshake, ShieldCheck, CheckCircle2, FileText, Scale, Coins } from 'lucide-react'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'عطیات، زکوٰۃ اور مالی شفافیت کی پالیسی' : 'Donations, Zakat Governance & Financial Transparency'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'پنجاب چیریٹی کمیشن ایکٹ ۲۰۱۸، شریعہ کونسل نگرانی، اور انکم ٹیکس آرڈیننس ۲۰۰۱ کے تحت رازی ہسپتال کے فلاحی فنڈز کے ضوابط۔'
      : 'Statutory governance of charitable funds, Shariah-supervised Zakat disbursement (tamleek), Punjab Charity Commission compliance, and FBR tax exemption provisions.',
  }
}

export default async function DonationPolicyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (h: string) => (locale === 'ur' ? `/ur${h}` : h)

  const principles = [
    {
      code: 'REG-01',
      titleEn: 'Punjab Charity Commission Statutory Registration',
      titleUr: 'پنجاب چیریٹی کمیشن باضابطہ رجسٹریشن',
      bodyEn: 'Alkhidmat Foundation and Raazi Hospital operate in strict compliance with the Punjab Charity Commission Act, 2018. All financial contributions received through digital gateways, bank transfers, or physical hospital cash receipts are formally recorded, banked in scheduled Pakistani financial institutions, and subjected to statutory oversight by provincial regulatory authorities.',
      bodyUr: 'الخدمت فاؤنڈیشن اور رازی ہسپتال پنجاب چیریٹی کمیشن ایکٹ ۲۰۱۸ کے تحت باقاعدہ رجسٹرڈ ہیں۔ آن لائن، بینک یا ہسپتال کاؤنٹر پر موصول ہونے والے تمام عطیات شیڈول بینکوں کے ذریعے جمع اور صوبائی اتھارٹیز کے زیرِ نگرانی ہوتے ہیں۔',
    },
    {
      code: 'REG-02',
      titleEn: 'Shariah-Supervised Zakat Segregation & Tamleek Protocol',
      titleUr: 'شریعہ نگرانی، زکوٰۃ کی الگ اکاؤنٹنگ اور تملیک کا ضابطہ',
      bodyEn: 'Zakat funds are strictly segregated into dedicated, interest-free Islamic banking accounts. In full adherence to Classical Islamic Jurisprudence and guidelines established by our credentialed Shariah Supervisory Board, Zakat is disbursed solely for verified mustahiq (eligible) patients through formal verification and medical tamleek (possession), covering surgeries, essential chemotherapy, dialysis, and life-saving medications.',
      bodyUr: 'زکوٰۃ کے فنڈز مکمل طور پر الگ اسلامی بینک اکاؤنٹس میں رکھے جاتے ہیں۔ مفتیانِ کرام اور شریعہ بورڈ کے منظور شدہ طریقہ کار کے مطابق زکوٰۃ صرف اور صرف مستحق مریضوں کے باضابطہ تصدیق کے بعد ان کے علاج، آپریشنز، کینسر اور ڈائیلاسز کی ادویات پر خرچ کی جاتی ہے۔',
    },
    {
      code: 'REG-03',
      titleEn: 'Tax Exemption under Section 61 (Income Tax Ordinance 2001)',
      titleUr: 'انکم ٹیکس آرڈیننس ۲۰۰۱ کی دفعہ ۶۱ کے تحت ٹیکس چھوٹ',
      bodyEn: 'Donations made to the Al-Khidmat Raazi Hospital Patient Welfare Fund qualify for direct tax credit under Section 61 and Section 2(36) of the Pakistan Income Tax Ordinance, 2001. Official tax receipts bearing our National Tax Number (NTN: 2640248-1) and automated QR verification codes are issued immediately upon donation confirmation.',
      bodyUr: 'رازی ہسپتال ویلفیئر فنڈ کو دیے گئے عطیات انکم ٹیکس آرڈیننس ۲۰۰۱ کی دفعہ ۶۱ کے تحت ٹیکس چھوٹ کے اہل ہیں۔ عطیہ کی تصدیق پر سرکاری این ٹی این نمبر اور کیو آر کوڈ کے ساتھ رسمی رسید جاری کی جاتی ہے۔',
    },
    {
      code: 'REG-04',
      titleEn: 'Independent Third-Party Financial Audits & Publication',
      titleUr: 'چارٹرڈ اکاؤنٹنٹ فرم سے سالانہ آڈٹ اور شفافیت رپورٹ',
      bodyEn: 'The hospital’s financial accounts are audited annually by reputed, ICAP-registered Chartered Accountant firms. Comprehensive audited financial statements, detailing total collections, administrative expenditures, and precise patient welfare outlays, are submitted to regulatory bodies and maintained for public inspection in our annual reports.',
      bodyUr: 'ہسپتال کے تمام کھاتوں کا سالانہ آڈٹ مستند چارٹرڈ اکاؤنٹنٹس فرم کرتی ہے۔ تمام اخراجات اور مریضوں کی امداد کے تفصیلی اعدادوشمار سالانہ رپورٹ میں شائع کیے جاتے ہیں۔',
    },
    {
      code: 'REG-05',
      titleEn: 'AML/CFT & Anti-Financial Crime Compliance',
      titleUr: 'اینٹی منی لانڈرنگ (AML) اور مالیاتی شفافیت کے تقاضے',
      bodyEn: 'Raazi Hospital vigorously upholds the Anti-Money Laundering Act (AMLA, 2010) and relevant NACTA / State Bank of Pakistan FATF compliance guidelines. Anonymous donations exceeding statutory thresholds without know-your-customer (KYC) documentation are strictly prohibited, and proceeds from non-compliant sources are rejected.',
      bodyUr: 'ہسپتال اینٹی منی لانڈرنگ قوانین اور اسٹیٹ بینک آف پاکستان کی فنانشل گائیڈ لائنز کا مکمل پابند ہے۔ غیر تصدیق شدہ یا مشکوک ذرائع سے رقوم کی وصولی پر مکمل پابندی عائد ہے۔',
    },
  ]

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site max-w-4xl">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-6" aria-label="Breadcrumb">
            <Link href={lh('/')} className="hover:text-[#0B4F9E] transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <Link href={lh('/legal')} className="hover:text-[#0B4F9E] transition-colors">
              {isUrdu ? 'قانونی مرکز' : 'Legal Center'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 font-medium">
              {isUrdu ? 'عطیات و زکوٰۃ پالیسی' : 'Donation Governance'}
            </span>
          </nav>

          {/* Header Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-neutral-200/80 mb-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                <HeartHandshake className="h-3.5 w-3.5 text-emerald-600" />
                {isUrdu ? 'شریعہ بورڈ منظور شدہ اور پی سی سی رجسٹرڈ' : 'Shariah Certified · Punjab Charity Commission Registered'}
              </span>
              <span className="text-[11px] font-mono text-neutral-400">
                REF: RZ-DON-2026-V1
              </span>
            </div>

            <h1 className={cn(
              'font-bold text-neutral-900 mb-4 tracking-tight',
              isUrdu ? 'font-urdu text-3xl sm:text-4xl leading-tight' : ' text-3xl sm:text-4xl'
            )}>
              {isUrdu
                ? 'عطیات، زکوٰۃ اور مالی شفافیت کی باضابطہ پالیسی'
                : 'Donation, Zakat Governance & Financial Transparency Charter'}
            </h1>

            <p className={cn(
              'text-base text-neutral-600 leading-relaxed mb-6',
              isUrdu ? 'font-urdu text-sm sm:text-base leading-relaxed' : ''
            )}>
              {isUrdu
                ? 'الخدمت رازی ہسپتال کے مریض ویلفیئر فنڈ میں دی جانے والی ہر پائی کی شرعی اور قانونی طور پر مکمل حفاظت اور مستحق مریضوں تک شفاف ترسیل کے ضوابط۔'
                : 'The statutory governance charter ensuring absolute financial integrity, Shariah compliance, audited transparency, and verifiable patient benefit for every rupee entrusted to our Welfare Fund.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-center">
              <div>
                <span className="text-xs text-neutral-400 block font-mono">FBR NTN</span>
                <span className="font-bold font-mono text-sm text-[#052E5C]">2640248-1</span>
              </div>
              <div className="border-t sm:border-t-0 sm:border-x border-neutral-200 pt-2 sm:pt-0">
                <span className="text-xs text-neutral-400 block">Charity Commission</span>
                <span className="font-bold text-sm text-emerald-700">PCC-RWP-0842</span>
              </div>
              <div className="border-t sm:border-t-0 border-neutral-200 pt-2 sm:pt-0">
                <span className="text-xs text-neutral-400 block">Zakat Tamleek</span>
                <span className="font-bold text-sm text-blue-700">Direct Patient Care</span>
              </div>
            </div>
          </div>

          {/* Principles */}
          <div className="space-y-6 mb-12">
            {principles.map((p) => (
              <div
                key={p.code}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    {p.code}
                  </span>
                  <h2 className={cn(
                    'font-bold text-neutral-900 text-lg sm:text-xl',
                    isUrdu && 'font-urdu text-base sm:text-lg'
                  )}>
                    {isUrdu ? p.titleUr : p.titleEn}
                  </h2>
                </div>
                <p className={cn(
                  'text-neutral-700 leading-relaxed text-sm sm:text-base',
                  isUrdu ? 'font-urdu text-sm sm:text-base leading-relaxed text-right' : ''
                )}>
                  {isUrdu ? p.bodyUr : p.bodyEn}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Callout */}
          <div className="bg-[#059669] text-white rounded-3xl p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <span className="text-xs text-emerald-200 font-semibold uppercase tracking-wider block mb-1">
                {isUrdu ? 'مریض ویلفیئر فنڈ' : 'Direct Patient Welfare Desk'}
              </span>
              <p className={cn('text-sm text-emerald-50 max-w-xl', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                {isUrdu
                  ? 'آن لائن زکوٰۃ، مریض امداد، یا آڈٹ رپورٹ کی تفصیلات کے لیے ہمارے باضابطہ ڈونر پورٹل پر تشریف لائیں۔'
                  : 'Make a direct online Zakat or general healthcare donation with instant automated computerized tax-exempt receipt.'}
              </p>
            </div>
            <Link
              href={lh('/donate')}
              className="shrink-0 px-6 py-3 rounded-xl bg-white text-emerald-800 font-bold text-xs hover:bg-neutral-100 transition-colors shadow-sm"
            >
              {isUrdu ? 'آن لائن عطیہ دیں' : 'Donate to Welfare Fund'}
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
