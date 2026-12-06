'use client'

import Link from 'next/link'
import {
  FileText, Calendar, Pill, Phone, ExternalLink,
  ShieldCheck, ArrowRight, CheckCircle2,
  Microscope, MessageSquare, Download, Clock,
  LogIn, User, AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import {
  useLiveStudioContent,
  resolveDoorstepCards,
  splitPhoneAndExt,
  formatTelHref,
  formatWhatsAppHref,
  formatWhatsAppDisplay,
} from '@/lib/cms/live-studio-client'

interface PatientPortalClientProps {
  locale: string
}

export function PatientPortalClient({ locale }: PatientPortalClientProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)
  const studio = useLiveStudioContent()

  const officialPortalUrl =
    (typeof studio?.hmisLabUrl === 'string' && studio.hmisLabUrl.trim()) ||
    (typeof studio?.portalHmisUrl === 'string' && studio.portalHmisUrl.trim()) ||
    'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx'

  const doorstep = resolveDoorstepCards(studio)
  const elabCard = doorstep.find((c) => c.id === 'elab')
  const pharmacyCard = doorstep.find((c) => c.id === 'pharmacy')
  const diagCard = doorstep.find((c) => c.id === 'diagnostic')
  const elabWhatsapp = (elabCard?.whatsapp || pharmacyCard?.whatsapp || '0301-1106666').trim()
  const elabWhatsappHref = formatWhatsAppHref(elabWhatsapp)
  const diagParsed = splitPhoneAndExt((diagCard?.phone || '03111-1100330 Ext: 365').trim())
  const diagPhoneDisplay = diagParsed.phone || '03111-1100330'
  const diagExtDisplay = diagParsed.ext || 'Ext: 365'
  const diagPhoneHref = formatTelHref(diagPhoneDisplay)
  const uanPhone =
    (typeof studio?.contactUan === 'string' && studio.contactUan.trim()) ||
    '051-111-122-333'
  const uanHref = formatTelHref(uanPhone)
  const supportWhatsappDisplay = formatWhatsAppDisplay(studio?.contactWhatsApp, '0300-5551943')
  const supportWhatsappHref = formatWhatsAppHref(
    studio?.contactWhatsApp || HOSPITAL_CONFIG.contacts.whatsapp.chatUrl
  )
  const phcNo =
    (typeof studio?.phcLicenseNo === 'string' && studio.phcLicenseNo.trim()) ||
    '39521'

  return (
    <div className="bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 min-h-screen pt-3 pb-12 sm:pt-4 sm:pb-16 border-b border-[#E4E8EE] dark:border-zinc-800">
      <div className="container-site max-w-5xl">
        
        {/* Page Header */}
        <div className={cn('mb-5 sm:mb-6 text-center max-w-2xl mx-auto', isRTL && 'text-center')}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B4F9E]/10 dark:bg-sky-950/60 border border-[#0B4F9E]/20 text-[#0B4F9E] dark:text-sky-300 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'راضی تصدیق شدہ ای سروسز' : 'Verified Raazi E-Services'}</span>
          </div>

          <h1 className={cn('text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight', isUrdu ? 'font-urdu-heading text-3xl sm:text-4xl leading-[1.6]' : 'font-heading')}>
            {isUrdu ? 'پیشنٹ پورٹل و آن لائن لیب رپورٹس' : 'Patient Portal & Lab Reports'}
          </h1>

          <p className={cn('mt-3 text-slate-600 dark:text-zinc-400 text-xs sm:text-sm sm:leading-relaxed', isUrdu && 'font-urdu text-xs leading-relaxed')}>
            {isUrdu
              ? 'اپنے ٹوکن یا ایم آر نمبر کے ذریعے الخدمت راضی ہسپتال کے تصدیق شدہ تشخیصی نظام سے لیب رپورٹس حاصل کریں اور گھر بیٹھے ہسپتال سہولیات سے استفادہ کریں۔'
              : 'Access your official pathology test reports and diagnostic results directly through our secure online system.'}
          </p>
        </div>

        {/* ── 1. PRIMARY FEATURED HERO: OFFICIAL LAB REPORTS ACCESS ── */}
        <div className="mb-10 bg-white dark:bg-zinc-900 rounded-3xl border-2 border-[#0B4F9E]/20 dark:border-sky-500/20 p-6 sm:p-10 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-radial from-[#0B4F9E]/5 to-transparent pointer-events-none" />
          
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {isUrdu ? 'سرکاری تشخیصی پورٹل' : 'Official Diagnostic Portal'}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {isUrdu ? '۲۴/۷ آن لائن دستیاب' : 'Available 24/7'}
                </span>
              </div>

              <h2 className={cn('text-xl sm:text-2xl font-bold text-slate-900 dark:text-white', isUrdu && 'font-urdu-heading text-xl sm:text-2xl')}>
                {isUrdu ? 'آن لائن تشخیصی لیب رپورٹ پورٹل' : 'Download Diagnostic Lab Reports'}
              </h2>

              <p className={cn('mt-2 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed', isUrdu && 'font-urdu text-xs leading-relaxed')}>
                {isUrdu
                  ? 'ہسپتال کی طرف سے فراہم کردہ رسید پر درج ٹوکن نمبر کے ذریعے اپنی تصدیق شدہ پیتھالوجی اور ڈائیگنوسٹک پی ڈی ایف رپورٹ فوری ڈاؤن لوڈ کریں۔'
                  : 'Patients can view and download verified PDF reports for pathology, microbiology, hematology, and biochemistry tests using the Token / MR Number on their billing receipt.'}
              </p>

              {/* 3 Step Instructions */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800">
                  <div className="text-[11px] font-bold text-[#0B4F9E] dark:text-sky-400 mb-1 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#0B4F9E]/10 dark:bg-sky-400/20 flex items-center justify-center text-[10px]">1</span>
                    <span>{isUrdu ? 'رسید چیک کریں' : 'Check Receipt'}</span>
                  </div>
                  <p className={cn('text-[11px] text-slate-500 dark:text-zinc-400', isUrdu && 'font-urdu text-[10px]')}>
                    {isUrdu ? 'بلنگ سلپ پر درج ٹوکن یا ایم آر نمبر نوٹ فرمائیں' : 'Find your Token or MR # on your test invoice'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800">
                  <div className="text-[11px] font-bold text-[#0B4F9E] dark:text-sky-400 mb-1 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#0B4F9E]/10 dark:bg-sky-400/20 flex items-center justify-center text-[10px]">2</span>
                    <span>{isUrdu ? 'پورٹل کھولیں' : 'Open Portal'}</span>
                  </div>
                  <p className={cn('text-[11px] text-slate-500 dark:text-zinc-400', isUrdu && 'font-urdu text-[10px]')}>
                    {isUrdu ? 'نیچے بٹن پر کلک کر کے سرکاری سسٹم پر جائیں' : 'Click the button to access the official server'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800">
                  <div className="text-[11px] font-bold text-[#0B4F9E] dark:text-sky-400 mb-1 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-[#0B4F9E]/10 dark:bg-sky-400/20 flex items-center justify-center text-[10px]">3</span>
                    <span>{isUrdu ? 'ڈاؤن لوڈ کریں' : 'Download PDF'}</span>
                  </div>
                  <p className={cn('text-[11px] text-slate-500 dark:text-zinc-400', isUrdu && 'font-urdu text-[10px]')}>
                    {isUrdu ? 'تصدیق شدہ پی ڈی ایف رپورٹ حاصل کریں' : 'View signed, verified report immediately'}
                  </p>
                </div>
              </div>
            </div>

            {/* Prominent External Portal Action Button & Login */}
            <div className="w-full lg:w-auto shrink-0 flex flex-col items-center gap-3">
              <Link
                href={localizedHref('/portal/login')}
                className={cn(
                  'w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#0061af] hover:bg-[#004e8c] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer group active:scale-98',
                  isUrdu && 'font-urdu-heading'
                )}
              >
                <LogIn className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>{isUrdu ? 'پورٹل لاگ ان' : 'Patient Portal Login'}</span>
                <ArrowRight className={cn('w-4 h-4 group-hover:translate-x-0.5 transition-transform', isUrdu && 'rotate-180')} />
              </Link>

              <a
                href={officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'w-full sm:w-auto px-7 py-3 rounded-2xl bg-white dark:bg-zinc-800 text-[#0B4F9E] dark:text-sky-300 border border-[#0B4F9E]/25 dark:border-sky-500/30 hover:border-[#0B4F9E] font-bold text-xs sm:text-sm shadow-2xs hover:shadow transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer group active:scale-98',
                  isUrdu && 'font-urdu-heading'
                )}
              >
                <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                <span>{isUrdu ? 'باضابطہ لیب پورٹل' : 'Official Lab Reports Server'}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-75" />
              </a>

              <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono text-center">
                124.109.36.27/HMIS/pathology
              </span>
            </div>
          </div>
        </div>

        {/* ── 2. QUICK DIRECT ACCESS SERVICES GRID ── */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <h3 className={cn('text-base font-bold text-slate-900 dark:text-white', isUrdu && 'font-urdu-heading')}>
              {isUrdu ? 'مریضوں کے لیے اہم براہ راست رابطے' : 'Direct Patient Care & Support Lines'}
            </h3>
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              {isUrdu ? 'مصدقہ ہسپتال نمبرز' : 'Verified Hospital Hotlines'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* 1. Raazi E-Pharmacy (Doorstep Medicine) */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-[#E4E8EE] dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <Pill className="w-5 h-5" />
                </div>
                <h4 className={cn('font-bold text-sm text-slate-900 dark:text-white whitespace-nowrap overflow-hidden text-ellipsis', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? 'راضی ای فارمیسی اور ای لیب' : 'Raazi E-Pharmacy & E-Lab'}
                </h4>
                <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? 'گھر پر تصدیق شدہ ادویات کی فوری ترسیل' : 'Door-to-door delivery for genuine medicines across Rawalpindi.'}
                </p>
              </div>
              <a
                href={elabWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <span className="font-mono">{elabWhatsapp}</span>
                <Phone className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* 2. Raazi Diagnostics */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-[#E4E8EE] dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                  <Microscope className="w-5 h-5" />
                </div>
                <h4 className={cn('font-bold text-sm text-slate-900 dark:text-white', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? (diagCard?.titleUr || 'راضی ڈائیگنوسٹکس') : (diagCard?.titleEn || 'Raazi Diagnostics')}
                </h4>
                <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu
                    ? (diagCard?.descUr || 'چوبیس گھنٹے پیتھالوجی ٹیسٹس، ایکسرے اور الٹراساؤنڈ رہنمائی ڈیسک')
                    : (diagCard?.descEn || '24/7 automated pathology test inquiries and imaging helpdesk.')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                <a
                  href={diagPhoneHref}
                  className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                >
                  <span className="font-mono">{diagPhoneDisplay}</span>
                  <Phone className="w-3.5 h-3.5" />
                </a>
                {diagExtDisplay && (
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
                    {diagExtDisplay}
                  </span>
                )}
              </div>
            </div>

            {/* 3. Consultant Appointments & Schedules */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-[#E4E8EE] dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0B4F9E] dark:text-sky-400 flex items-center justify-center mb-3">
                  <Calendar className="w-5 h-5" />
                </div>
                <h4 className={cn('font-bold text-sm text-slate-900 dark:text-white', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? 'ڈاکٹرز کے اوقات و بکنگ' : 'OPD Appointments'}
                </h4>
                <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? '۱۵۰+ کنسلٹنٹس کا معائنہ، کلینک اوقات اور رہنمائی' : 'Check specialist schedules or call UAN to reserve OPD tokens.'}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-bold text-[#0B4F9E] dark:text-sky-400">
                <Link href={localizedHref('/appointments')} className="hover:underline flex items-center gap-1">
                  <span>{isUrdu ? 'شیڈول دیکھیں' : 'View Timings'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a href={uanHref} className="font-mono text-slate-500 hover:text-[#0B4F9E]">
                  {uanPhone}
                </a>
              </div>
            </div>

            {/* 4. Official WhatsApp Helpdesk */}
            <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-[#E4E8EE] dark:border-zinc-800 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <h4 className={cn('font-bold text-sm text-slate-900 dark:text-white', isUrdu && 'font-urdu text-sm')}>
                  {isUrdu ? 'واٹس ایپ ہیلپ ڈیسک' : 'WhatsApp Support'}
                </h4>
                <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? 'معلومات، رہنمائی اور کلینیکل سوالات کے فوری جوابات' : 'Instant patient guidance, fee queries, and general inquiries.'}
                </p>
              </div>
              <a
                href={supportWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <span className="font-mono">{supportWhatsappDisplay}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

          </div>
        </div>

        {/* ── 3. AUTHENTIC PATIENT NOTICE & ACCREDITATION STRIP ── */}
        <div className="rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 p-5 text-xs text-slate-600 dark:text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">
                {isUrdu
                  ? `پنجاب ہیلتھ کیئر کمیشن لائسنس یافتہ ادارہ (#${phcNo})`
                  : `Punjab Healthcare Commission Licensed Facility (#${phcNo})`}
              </span>
              <span>
                {isUrdu
                  ? 'تمام تشخیصی ٹیسٹ اور رپورٹس مصدقہ پیتھالوجسٹس اور بین الاقوامی کوالٹی کنٹرول کے تحت تیار کی جاتی ہیں۔'
                  : 'All pathology investigations are calibrated under ISO 9001:2015 quality frameworks and consultant pathologist supervision.'}
              </span>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2 flex-wrap">
            <Link
              href={localizedHref('/feedback')}
              className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 font-semibold text-xs hover:bg-amber-100 transition-colors inline-flex items-center active:scale-95"
            >
              <span>{isUrdu ? 'فیڈبیک' : 'Feedback'}</span>
            </Link>
            <Link
              href={localizedHref('/contact')}
              className="px-4 py-2 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 font-semibold text-xs hover:border-[#0B4F9E] transition-colors active:scale-95"
            >
              {isUrdu ? 'ہسپتال سے رابطہ' : 'Contact Hospital Desk'}
            </Link>
          </div>
        </div>

      </div>
    </div>
  )
}
