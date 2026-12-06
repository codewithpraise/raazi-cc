import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { ShieldAlert, AlertTriangle, PhoneCall, Ambulance, Clock, Scale } from 'lucide-react'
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
    title: `${isUrdu ? 'ایمرجنسی سروسز، ٹریج اور قانونی استثنا' : 'Emergency Triage & Critical Care Statutory Disclaimer'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'پنجاب ہیلتھ کیئر کمیشن کے ٹریج ضوابط، ایمرجنسی داخلے، ایمبولینس سروس اور بستروں کی دستیابی کا قانونی فریم ورک۔'
      : 'Statutory emergency care parameters, triage categorization under PHC Core Standards, ambulance dispatch liabilities, and inter-facility transfer protocols.',
  }
}

export default async function EmergencyDisclaimerPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const lh = (h: string) => (locale === 'ur' ? `/ur${h}` : h)

  const articles = [
    {
      num: '01',
      titleEn: 'Clinical Triage & Life-Threatening Prioritization',
      titleUr: 'طبی ٹریج اور فوری جان بچانے کے اقدامات کی ترجیح',
      bodyEn: 'Raazi Emergency operates strictly under international clinical triage protocols (Red, Yellow, Green) mandated by the Punjab Healthcare Commission (PHC). Patients presenting with unstable vitals, acute cardiac events, active hemorrhage, or respiratory arrest are treated immediately, regardless of token order or arrival sequence. Non-emergent cases will experience triage waiting intervals.',
      bodyUr: 'راضی ہسپتال کا ایمرجنسی ڈیپارٹمنٹ پنجاب ہیلتھ کیئر کمیشن کے لازمی ٹریج نظام کے تحت کام کرتا ہے۔ شدید خطرے کے شکار مریضوں (جیسے دل کا دورہ، شدید خون کا اخراج یا سانس کی بندش) کو آمد کی ترتیب کے بغیر فوری طبی امداد دی جاتی ہے۔ غیر ہنگامی مریضوں کو ٹریج کے مطابق انتظار کرنا پڑ سکتا ہے۔',
    },
    {
      num: '02',
      titleEn: 'Emergency Stabilization & Bed Capacity Limitation',
      titleUr: 'ہنگامی طبی استحکام اور بستروں کی گنجائش کی حدود',
      bodyEn: 'In accordance with PM&DC Emergency Protocols, Raazi Hospital provides immediate resuscitation and vital sign stabilization to all presenting emergencies. However, admission to Intensive Care (ICU), Coronary Care (CCU), or Neonatal ICU (NICU) remains contingent upon verified clinical bed availability. If specialized critical beds are exhausted, the medical team initiates safe, accompanied tertiary transfers.',
      bodyUr: 'ہسپتال ہر آنے والے ہنگامی مریض کو ابتدائی طبی امداد اور استحکام فراہم کرتا ہے۔ تاہم، آئی سی یو، سی سی یو، یا این آئی سی یو میں باقاعدہ داخلہ بستروں کی دستیابی پر منحصر ہے۔ گنجائش نہ ہونے کی صورت میں ڈاکٹرز بحفاظت کسی دوسرے ہسپتال منتقلی کا انتظام کرتے ہیں۔',
    },
    {
      num: '03',
      titleEn: 'Ambulance Transit & Unforeseen Traffic Delay Waiver',
      titleUr: 'ایمبولینس ٹرانزٹ اور روڈ ٹریفک تاخیر کا قانونی استثنا',
      bodyEn: 'While Alkhidmat ambulance units maintain rapid dispatch times, the hospital and Alkhidmat Foundation explicitly disclaim legal liability for transit delays caused by metropolitan traffic congestion, road blockages, extreme meteorological conditions, or unavoidable vehicular failures outside reasonable operational control.',
      bodyUr: 'الخدمت ایمبولینس سروس فوری روانگی کے لیے کوشاں رہتی ہے، تاہم شہر کے روڈ ٹریفک، سڑکوں کی بندش، موسم کی خرابی یا ناگزیر رکاوٹوں کے باعث ہونے والی تاخیر پر ہسپتال کسی قانونی ہرجانے کا ذمہ دار نہیں ہے۔',
    },
    {
      num: '04',
      titleEn: 'Unaccompanied Patients & Emergency Life-Saving Consent',
      titleUr: 'لاوارث یا بے ہوش مریضوں کی زندگی بچانے کا طبی استثنا',
      bodyEn: 'Under Section 22 of the PHC Medical Regulations and the PM&DC Code of Ethics (2026), in situations where an unconscious, critically injured, or minor patient presents without next-of-kin, the attending emergency consultant is legally authorized and ethically mandated to perform immediate life-saving surgical, pharmacological, or resuscitation procedures without prior familial financial or administrative clearance.',
      bodyUr: 'بے ہوش، لاوارث یا شدید زخمی مریض کے ساتھ لواحقین موجود نہ ہونے کی صورت میں معالج کو قانون اور طبی اخلاقیات کے تحت فوری جان بچانے والے آپریشن، ادویات اور اقدامات کرنے کا مکمل اختیار حاصل ہے۔',
    },
    {
      num: '05',
      titleEn: 'Zero-Tolerance Policy on Violence Towards Healthcare Workers',
      titleUr: 'طبی عملے پر تشدد یا دھمکیوں کے خلاف زیرو ٹالرنس پالیسی',
      bodyEn: 'Raazi Hospital enforces a strict zero-tolerance policy against physical violence, harassment, intimidation, or property destruction directed at on-duty physicians, nurses, and paramedical staff. Any such infraction triggers immediate criminal referral under the Pakistan Penal Code (PPC) and Punjab Healthcare Protection statutes.',
      bodyUr: 'ڈیوٹی پر موجود ڈاکٹرز، نرسز یا پیرا میڈیکل عملے سے بدتمیزی، تشدد، دھمکی یا ہسپتال املاک کو نقصان پہنچانے پر فوری قانونی کارروائی اور پولیس ایف آئی آر درج کرائی جائے گی۔',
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
              {isUrdu ? 'ایمرجنسی و ٹریج ضوابط' : 'Emergency Triage Disclaimer'}
            </span>
          </nav>

          {/* Document Header Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-neutral-200/80 mb-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200/70">
                <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                {isUrdu ? 'پنجاب ہیلتھ کیئر کمیشن ایمرجنسی پروٹوکولز' : 'PHC Core Emergency Clinical Standards'}
              </span>
              <span className="text-[11px] font-mono text-neutral-400">
                REF: RZ-ER-2026-V1
              </span>
            </div>

            <h1 className={cn(
              'font-bold text-neutral-900 mb-4 tracking-tight',
              isUrdu ? 'font-urdu text-3xl sm:text-4xl leading-tight' : ' text-3xl sm:text-4xl'
            )}>
              {isUrdu
                ? 'ایمرجنسی سروسز، ٹریج اور قانونی استثنا'
                : 'Emergency Care, Clinical Triage & Transfer Protocol'}
            </h1>

            <p className={cn(
              'text-base text-neutral-600 leading-relaxed mb-6',
              isUrdu ? 'font-urdu text-sm sm:text-base leading-relaxed' : ''
            )}>
              {isUrdu
                ? 'یہ دستاویز راضی ہسپتال چاندنی چوک راولپنڈی کے چوبیس گھنٹے ایمرجنسی وارڈ میں علاج کے طبی اصولوں، ٹریج کی ترجیحات اور قانونی تحفظ کی تفصیل فراہم کرتی ہے۔'
                : 'This document sets forth the clinical operating procedures, triage classifications, life-saving resuscitation standards, and statutory liability boundaries for 24/7 emergency operations.'}
            </p>

            <div className="p-4 rounded-2xl bg-red-50 border border-red-200/80 flex items-start gap-3">
              <PhoneCall className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
              <div className={cn('text-xs text-red-900', isUrdu && 'font-urdu text-xs leading-normal')}>
                <span className="font-bold block mb-0.5">
                  {isUrdu ? 'فوری ایمرجنسی ہاٹ لائن:' : 'Direct Emergency Dispatch Hotline:'}
                </span>
                {isUrdu ? (
                  <>
                    کسی بھی فوری ایمرجنسی کی صورت میں براہِ راست{' '}
                    <span dir="ltr" className="font-bold underline">051 111 122 333</span> یا{' '}
                    <span dir="ltr" className="font-bold underline">1122</span> پر رابطہ کریں۔
                  </>
                ) : (
                  <>
                    For immediate trauma response or cardiac collapse, call{' '}
                    <span className="font-bold underline font-mono">051 111 122 333</span> or dial Rescue{' '}
                    <span className="font-bold underline font-mono">1122</span> immediately.
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Articles */}
          <div className="space-y-6 mb-12">
            {articles.map((a) => (
              <div
                key={a.num}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:border-red-300 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg">
                    ARTICLE {a.num}
                  </span>
                  <h2 className={cn(
                    'font-bold text-neutral-900 text-lg sm:text-xl',
                    isUrdu && 'font-urdu text-base sm:text-lg'
                  )}>
                    {isUrdu ? a.titleUr : a.titleEn}
                  </h2>
                </div>
                <p className={cn(
                  'text-neutral-700 leading-relaxed text-sm sm:text-base',
                  isUrdu ? 'font-urdu text-sm sm:text-base leading-relaxed text-right' : ''
                )}>
                  {isUrdu ? a.bodyUr : a.bodyEn}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Callout */}
          <div className="bg-[#C8102E] text-white rounded-3xl p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <span className="text-xs text-red-200 font-semibold uppercase tracking-wider block mb-1">
                {isUrdu ? 'چوبیس گھنٹے ٹراما سینٹر' : '24/7 Active Trauma Care'}
              </span>
              <p className={cn('text-sm text-red-100 max-w-xl', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                {isUrdu
                  ? 'راضی ہسپتال چاندنی چوک راولپنڈی میں چوبیس گھنٹے ایمرجنسی ڈاکٹرز، ٹراما سرجنز اور لائف سپورٹ سہولیات ہمہ وقت تیار ہیں۔'
                  : 'Fully equipped trauma resuscitation bays, cardiac monitoring units, and emergency pharmacy operational 24/7 at Chandni Chowk, Rawalpindi.'}
              </p>
            </div>
            <a
              href="tel:051111122333"
              className="shrink-0 px-6 py-3 rounded-xl bg-white text-red-700 font-bold text-xs hover:bg-neutral-100 transition-colors shadow-sm flex items-center gap-2"
            >
              <PhoneCall className="h-4 w-4" />
              <span>051 111 122 333</span>
            </a>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
