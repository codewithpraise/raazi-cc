import type { Metadata } from 'next'
import Link from 'next/link'
import { PageLayout } from '@/components/layout/PageLayout'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import {
  ShieldCheck, FileText, Lock, AlertTriangle, Users,
  MessageSquareWarning, Accessibility, HeartHandshake,
  ExternalLink, ChevronRight, Scale, Clock, CheckCircle2, ArrowRight,
  ShieldAlert
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { setRequestLocale } from 'next-intl/server'

const LEGAL_METADATA = {
  status: 'LEGAL_REVIEW_REQUIRED',
  version: '2.0-PK',
  effectiveDate: '2026-10-01',
  reviewDate: '2027-04-01',
  regulatoryFrameworks: [
    'Punjab Healthcare Commission (PHC) Act & Regulations',
    'Pakistan Medical & Dental Council (PM&DC) Code of Ethics (2026 Edition)',
    'Electronic Transactions Ordinance, 2002 (ETO)',
    'Prevention of Electronic Crimes Act (PECA, as amended 2025)',
    'MoITT Personal Data Protection Bill (Status: Federal Draft, non-enacted)',
  ],
}

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: `${isUrdu ? 'قانونی و ریگولیٹری مرکز' : 'Legal & Regulatory Center'} | ${HOSPITAL_CONFIG.institution.nameEn}`,
    description: isUrdu
      ? 'راضی ہسپتال راولپنڈی کا قانونی و ریگولیٹری فریم ورک، پرائیویسی پالیسی، حقوق مریضاں، اور شکایات کے باضابطہ ذرائع۔'
      : 'Official legal governance, regulatory disclosures, patient rights under PHC guidelines, and privacy policies for Raazi Hospital Rawalpindi.',
  }
}

export default async function LegalCenterPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const legalDocuments = [
    {
      id: 'privacy',
      href: '/legal/privacy',
      titleEn: 'Privacy & Clinical Data Protection Policy',
      titleUr: 'پرائیویسی و طبی ڈیٹا کے تحفظ کی پالیسی',
      descEn: 'Governing the lawful handling of clinical records, lab results, and local device vault passes under PHC, PECA, and zero-fingerprinting privacy standards.',
      descUr: 'پنجاب ہیلتھ کیئر کمیشن کے ضوابط، پرائیویٹ ڈیوائس والٹ اور سخت طبی رازداری کے تحت مریضوں کے ریکارڈز کا تحفظ۔',
      badgeEn: 'PHC, PECA & Vault Aligned',
      badgeUr: 'پی ایچ سی و والٹ تحفظ',
      icon: <Lock className="h-5 w-5 text-[#052E5C]" />,
    },
    {
      id: 'terms',
      href: '/legal/terms',
      titleEn: 'Website Terms of Use & Acceptable Access',
      titleUr: 'ویب سائٹ کے استعمال کے شرائط و ضوابط',
      descEn: 'Informational platform boundaries, intellectual property, external service disclaimers, and user communications under the Electronic Transactions Ordinance (ETO 2002) and PECA.',
      descUr: 'الیکٹرانک ٹرانزیکشنز آرڈیننس ۲۰۰۲ اور سائبر قوانین کے تحت ہسپتال ویب پورٹل کے استعمال کی شرائط۔',
      badgeEn: 'Statutory ETO Notice',
      badgeUr: 'قانونی ضوابط',
      icon: <FileText className="h-5 w-5 text-[#0B4F9E]" />,
    },
    {
      id: 'medical-disclaimer',
      href: '/legal/medical-disclaimer',
      titleEn: 'Medical Information & Clinical Advice Disclaimer',
      titleUr: 'طبی معلومات اور غیر ہنگامی رہنمائی کی وضاحت',
      descEn: 'Clarifies that digital portal content is strictly educational and does not constitute a doctor-patient relationship, remote clinical diagnosis, or replacement for immediate emergency triage.',
      descUr: 'آن لائن مواد معالج سے باضابطہ معائنے یا ایمرجنسی طبی امداد کا متبادل نہیں ہے۔',
      badgeEn: 'Mandatory Clinical Notice',
      badgeUr: 'لازمی طبی تنبیہ',
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" />,
    },
    {
      id: 'patient-rights',
      href: '/legal/patient-rights',
      titleEn: 'Patient Rights & Responsibilities Charter',
      titleUr: 'حقوق و فرائض مریضاں کا باضابطہ چارٹر',
      descEn: 'Formulated in strict adherence to Punjab Healthcare Commission (PHC) patient rights directives and PM&DC 2026 ethics regarding informed consent, dignified treatment, and fee transparency.',
      descUr: 'پنجاب ہیلتھ کیئر کمیشن اور پی ایم ڈی سی اخلاقیات کے تحت مریض کے باوقار علاج اور معلومات کے حقوق۔',
      badgeEn: 'PHC Statutory Charter',
      badgeUr: 'پی ایچ سی منشور',
      icon: <Users className="h-5 w-5 text-emerald-700" />,
    },
    {
      id: 'complaints',
      href: '/legal/complaints',
      titleEn: 'Grievance Redressal & PHC Escalation Procedure',
      titleUr: 'شکایات کا اندراج اور پی ایچ سی طریقہ کار',
      descEn: 'Official internal complaint registration procedure and statutory guidance on escalation to the Punjab Healthcare Commission pursuant to Section 19 of the PHC Act.',
      descUr: 'ہسپتال کے اندرونی شکایتی کاؤنٹر اور پنجاب ہیلتھ کیئر کمیشن سے باضابطہ رجوع کا قانونی راستہ۔',
      badgeEn: 'Statutory Grievance Protocol',
      badgeUr: 'شکایات کا ضابطہ',
      icon: <MessageSquareWarning className="h-5 w-5 text-[#C8102E]" />,
    },
    {
      id: 'accessibility',
      href: '/legal/accessibility',
      titleEn: 'Digital Accessibility Statement & Physical Facilities',
      titleUr: 'ڈیجیٹل و جسمانی رسائی کا اعلان',
      descEn: 'Documenting WCAG 2.2 AA target digital adherence alongside verified physical campus facilities: wheelchair ramps, lifts, and dedicated patient transit support.',
      descUr: 'ڈبلیو سی اے جی معیارات اور ہسپتال میں وہیل چیئر و لفٹ کی تصدیق شدہ سہولیات کی تفصیل۔',
      badgeEn: 'WCAG 2.2 Target',
      badgeUr: 'رسائی کا معیار',
      icon: <Accessibility className="h-5 w-5 text-[#052E5C]" />,
    },
    {
      id: 'emergency-disclaimer',
      href: '/legal/emergency-disclaimer',
      titleEn: 'Emergency Care, Clinical Triage & Transfer Protocol',
      titleUr: 'ایمرجنسی سروسز، ٹریج اور قانونی استثنا',
      bodyEn: 'Mandated triage categorization (Red/Yellow/Green) under PHC Core Standards, ambulance transit liabilities, critical bed capacity limits, and emergency resuscitation authorizations.',
      descEn: 'Mandated triage categorization (Red/Yellow/Green) under PHC Core Standards, ambulance transit liabilities, and critical care bed capacity protocols.',
      descUr: 'پنجاب ہیلتھ کیئر کمیشن کے ٹریج ضوابط، ایمرجنسی داخلے، ایمبولینس سروس اور بستروں کی دستیابی کا قانونی فریم ورک۔',
      badgeEn: 'PHC Emergency Standards',
      badgeUr: 'پی ایچ سی ایمرجنسی معیار',
      icon: <ShieldAlert className="h-5 w-5 text-[#C8102E]" />,
    },
    {
      id: 'donation-policy',
      href: '/legal/donation-policy',
      titleEn: 'Donations, Zakat Governance & Financial Transparency Charter',
      titleUr: 'عطیات، زکوٰۃ اور مالی شفافیت کی باضابطہ پالیسی',
      descEn: 'Statutory governance under Punjab Charity Commission Act 2018, Shariah-supervised Zakat segregation (tamleek), Section 61 FBR tax credits, and annual CA audits.',
      descUr: 'پنجاب چیریٹی کمیشن ایکٹ ۲۰۱۸، شریعہ کونسل نگرانی، اور انکم ٹیکس آرڈیننس ۲۰۰۱ کے تحت راضی ہسپتال کے فلاحی فنڈز کے ضوابط۔',
      badgeEn: 'PCC & Shariah Certified',
      badgeUr: 'پی سی سی و شریعہ تصدیق شدہ',
      icon: <HeartHandshake className="h-5 w-5 text-emerald-700" />,
    },
  ]

  return (
    <PageLayout>
      <div className="bg-[#FAF9F5] min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16">
        <div className="container-site max-w-5xl">
          
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-2.5 sm:mb-3" aria-label="Breadcrumb">
            <Link href={localizedHref('/')} className="hover:text-[#0B4F9E] transition-colors">
              {isUrdu ? 'مرکزی صفحہ' : 'Home'}
            </Link>
            <span>/</span>
            <span className="text-neutral-900 font-medium">{isUrdu ? 'قانونی مرکز' : 'Legal & Governance'}</span>
          </nav>

          {/* Editorial Legal Header */}
          <div className="bg-[#052E5C] text-white rounded-3xl p-6 sm:p-12 mb-10 shadow-md relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold border border-white/15 flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-sky-300" />
                  <span>{isUrdu ? 'قانونی و ریگولیٹری فریم ورک' : 'Legal & Regulatory Center'}</span>
                </span>
                <span className="text-white/40 text-xs font-mono">v{LEGAL_METADATA.version}</span>
              </div>

              <h1 className={cn(
                'text-2xl sm:text-4xl font-bold tracking-tight mb-4',
                isUrdu && 'font-urdu text-2xl sm:text-3xl leading-[2.1]'
              )}>
                {isUrdu ? 'الخدمت راضی ہسپتال — قانونی و ریگولیٹری دستاویزات' : 'Raazi Hospital Legal, Ethical & Regulatory Framework'}
              </h1>

              <p className={cn(
                'text-sm sm:text-base text-white/80 max-w-3xl leading-relaxed',
                isUrdu && 'font-urdu text-xs sm:text-sm leading-relaxed'
              )}>
                {isUrdu
                  ? 'یہ پلیٹ فارم پنجاب ہیلتھ کیئر کمیشن (PHC)، پاکستان میڈیکل اینڈ ڈینٹل کونسل (PM&DC) کے جدید ضوابط اخلاق (۲۰۲۶) اور مروجہ پاکستانی قوانین کے تحت شفاف اور قانونی طریقے سے چلایا جاتا ہے۔'
                  : 'Official governance policies, patient rights, clinical disclaimers, and complaint mechanisms. Anchored in applicable Pakistani healthcare law, PM&DC 2026 ethics, and Punjab Healthcare Commission statutory standards.'}
              </p>

              {/* Status and Governance Meta */}
              <div className="mt-6 pt-6 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-white/70">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-sky-300" />
                  <span>{isUrdu ? 'موثر تاریخ: اکتوبر ۲۰۲۶' : `Effective: ${LEGAL_METADATA.effectiveDate}`}</span>
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{isUrdu ? 'حالت: نظر ثانی برائے اشاعت' : `Status: ${LEGAL_METADATA.status}`}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Statutory Disclaimer Box (Spec 77 & 78: Honest real-world legal basis) */}
          <div className={cn(
            'p-5 sm:p-6 rounded-2xl bg-amber-50/80 border border-amber-200/90 mb-10 text-xs sm:text-sm text-amber-950 leading-relaxed',
            isRTL && 'text-right'
          )}>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong className={cn('block font-bold text-amber-900 mb-1', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? 'قانونی نوٹس برائے اطلاق و عدالتی دائرہ کار' : 'Important Statutory & Governance Clarification'}
                </strong>
                <p className={cn('text-neutral-700 text-xs leading-relaxed', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                  {isUrdu
                    ? 'یہ دستاویزات کسی بھی ہسپتال کو حقیقی غفلت، طبی لاپرواہی یا ریگولیٹری خلاف ورزی کے قانونی اثرات سے استثنیٰ نہیں دیتیں۔ ان کا مقصد ہسپتال کی پالیسیوں، مریض کے حقوق اور پنجاب ہیلتھ کیئر کمیشن کے وضع کردہ شفاف ضوابط کی وضاحت کرنا ہے۔ وفاقی پرسنل ڈیٹا پروٹیکشن بل (PDPB) وزارت انفارمیشن ٹیکنالوجی کی جانب سے تاحال مسودہ قانون ہے اور نافذ العمل ایکٹ نہیں ہے۔'
                    : 'These legal documents do not purport to eliminate liability arising from actual clinical negligence, malpractice, or regulatory non-compliance. Their objective is to establish an honest, transparent legal framework aligned with Punjab Healthcare Commission standards. Note that the federal Personal Data Protection Bill (PDPB) remains listed by MoITT as an unenacted draft rather than an enacted comprehensive statute.'}
                </p>
              </div>
            </div>
          </div>

          {/* 6 Core Legal Documents Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-12">
            {legalDocuments.map((doc) => (
              <Link
                key={doc.id}
                href={localizedHref(doc.href)}
                className={cn(
                  'group p-6 rounded-3xl bg-white border border-[#E4E8EE] shadow-2xs hover:shadow-md hover:border-[#0B4F9E]/40 transition-all flex flex-col justify-between',
                  isRTL && 'text-right'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="h-10 w-10 rounded-xl bg-[#F0F4F8] flex items-center justify-center border border-[#E4E8EE]">
                      {doc.icon}
                    </div>
                    <span className={cn('text-[11px] font-semibold px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200/80', isUrdu && 'font-urdu text-[10px]')}>
                      {isUrdu ? doc.badgeUr : doc.badgeEn}
                    </span>
                  </div>

                  <h2 className={cn('text-base sm:text-lg font-bold text-neutral-900 group-hover:text-[#052E5C] transition-colors mb-2', isUrdu && 'font-urdu text-base leading-snug')}>
                    {isUrdu ? doc.titleUr : doc.titleEn}
                  </h2>

                  <p className={cn('text-xs text-neutral-600 leading-relaxed mb-4', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                    {isUrdu ? doc.descUr : doc.descEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center gap-1 text-xs font-bold text-[#052E5C] group-hover:text-[#0B4F9E]">
                  <span>{isUrdu ? 'دستاویز ملاحظہ کریں' : 'Read Full Policy'}</span>
                  <ArrowRight className={cn('h-3.5 w-3.5 transition-transform group-hover:translate-x-1', isRTL && 'rotate-180 group-hover:-translate-x-1')} />
                </div>
              </Link>
            ))}
          </div>

          {/* Statutory Reference Registry (Spec 78 & 88) */}
          <div className={cn('p-6 sm:p-8 rounded-3xl bg-white border border-[#E4E8EE] text-xs', isRTL && 'text-right')}>
            <h3 className={cn('font-bold text-sm text-neutral-900 mb-3', isUrdu && 'font-urdu text-sm')}>
              {isUrdu ? 'بنیادی قانونی حوالہ جات و ریگولیٹری اتھارٹیز' : 'Authoritative Legal & Statutory Citations'}
            </h3>
            <ul className="space-y-2 text-neutral-600">
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#052E5C] mt-1.5 shrink-0" />
                <span>
                  <strong>Punjab Healthcare Commission (PHC) Act:</strong> PHC Licensed, Regular Category-I License 2025. Governs clinical standards, patient safety protocols, and statutory complaint handling.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#052E5C] mt-1.5 shrink-0" />
                <span>
                  <strong>PM&DC Code of Ethics (2026):</strong> Regulates medical practitioner conduct, patient autonomy, informed consent, and confidential healthcare records.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#052E5C] mt-1.5 shrink-0" />
                <span>
                  <strong>Electronic Transactions Ordinance, 2002 (ETO):</strong> Statutory recognition of digital records, notices, and electronic communications across Pakistan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#052E5C] mt-1.5 shrink-0" />
                <span>
                  <strong>Prevention of Electronic Crimes Act (PECA, amended 2025):</strong> Cybersecurity, data integrity, and unauthorized data access protections.
                </span>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
