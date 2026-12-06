'use client'

import { useState } from 'react'
import {
  Heart, ShieldCheck, Check, Copy, Building2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'

interface MeezanBankAccountsSectionProps {
  locale?: string
}

export function MeezanBankAccountsSection({ locale = 'en' }: MeezanBankAccountsSectionProps) {
  const isUrdu = locale === 'ur'
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null)

  const handleCopy = (accNumber: string, id: string) => {
    navigator.clipboard.writeText(accNumber)
    setCopiedAccount(id)
    setTimeout(() => setCopiedAccount(null), 2500)
  }

  return (
    <section className="py-12 sm:py-16 bg-[#04172C] text-white overflow-hidden relative" aria-label={isUrdu ? 'میزان بینک اکاؤنٹس' : 'Meezan Bank Accounts'}>
      <div className="container-site max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#061E38] via-[#0A2E54] to-[#04172C] dark:from-[#061426] dark:via-[#091E36] dark:to-[#030D18] border border-[#164273] dark:border-[#1E3A5F] text-white shadow-[0_20px_50px_rgba(5,46,92,0.25)] relative overflow-hidden p-6 sm:p-9">
          {/* Top Institutional Tri-Color Accent Line: Raazi Navy + Gold Integrity + Crimson Accent */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0B4F9E] via-amber-400 to-[#C8102E]" aria-hidden />

          {/* Precision Micro-Grid Pattern */}
          <div
            className="absolute inset-0 opacity-[0.035] pointer-events-none"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
              backgroundSize: '32px 32px'
            }}
            aria-hidden
          />

          {/* Section Header */}
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-8 pb-7 border-b border-white/10">
            <div>
              <div className="inline-flex items-center gap-2 py-1 px-3.5 rounded-full bg-[#0B4F9E]/30 border border-[#38BDF8]/40 text-sky-200 text-xs font-semibold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                <span>{isUrdu ? 'شفافیت اور شریعہ کمپلائنٹ فنڈنگ' : 'Transparent Shariah-Compliant Patient Welfare'}</span>
              </div>
              <h3 className={cn('text-2xl sm:text-3xl font-bold tracking-tight text-white', isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl' : 'font-heading')}>
                {isUrdu ? 'میزان بینک میں راضی ہسپتال کے تصدیق شدہ اکاؤنٹس' : 'Official Meezan Bank Zakat & Sadaqah Accounts'}
              </h3>
              <p className={cn('text-xs sm:text-sm text-slate-200/85 mt-2 max-w-2xl leading-relaxed', isUrdu && 'font-urdu')}>
                {isUrdu
                  ? 'الخدمت راضی ہسپتال کا بنیادی منشور: "مالی تنگی کے باعث کسی بھی ضرورت مند مریض کو علاج سے محروم نہیں رکھا جاتا"۔ آپ کی زکوٰۃ براہ راست مستحقین کے علاج کے لیے مخصوص ہے۔'
                  : 'Guided by our motto: "No one is sent back because they cannot afford treatment." All Zakat is segregated and dedicated directly to deserving patients.'}
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-2.5">
              <div className="py-2 px-4 rounded-2xl bg-white/10 backdrop-blur-md text-white text-xs font-semibold border border-white/15 flex items-center gap-2 shadow-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono text-sky-200">Meezan Bank Verified</span>
              </div>
            </div>
          </div>

          {/* Dual Institutional Bank Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
            {/* Account 1: Sadaqah-e-Jariyah */}
            <div className="p-6 sm:p-7 rounded-2xl bg-gradient-to-b from-[#0E294B]/90 to-[#071930]/95 border border-[#214D80] hover:border-sky-400/60 flex flex-col justify-between overflow-hidden shadow-xl transition-all duration-300 group hover:-translate-y-0.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {isUrdu ? 'صدقہ جاریہ و توسیعی فنڈ' : 'Sadaqah-e-Jariyah Account'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-400/15 text-amber-300 border border-amber-400/30">
                    Infrastructure
                  </span>
                </div>

                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-0.5">
                  {isUrdu ? 'اکاؤنٹ ٹائٹل' : 'Account Title'}
                </div>
                <h4 className="font-bold text-lg sm:text-xl text-white tracking-tight">
                  {HOSPITAL_CONFIG.donationAccounts.sadaqah.title}
                </h4>
                <p className="text-xs text-sky-200/70 mt-1 flex items-center gap-1.5 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Meezan Bank Ltd · Rawalpindi Branch</span>
                </p>

                {/* Embossed Account Number Box */}
                <div className="mt-5 p-3.5 sm:p-4 rounded-xl bg-[#041224]/85 border border-sky-900/80 flex items-center justify-between gap-3 font-mono">
                  <div>
                    <div className="text-[9px] uppercase tracking-widest text-slate-400 mb-0.5 font-sans">
                      {isUrdu ? 'اکاؤنٹ نمبر' : 'Account Number'}
                    </div>
                    <span className="text-base sm:text-lg font-bold text-white tracking-widest selection:bg-sky-500">
                      {HOSPITAL_CONFIG.donationAccounts.sadaqah.accountNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(HOSPITAL_CONFIG.donationAccounts.sadaqah.accountNumber, 'sadaqah')}
                    className="px-3 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-sky-400/30 cursor-pointer shrink-0 min-w-[72px] sm:min-w-[78px]"
                    title={isUrdu ? 'اکاؤنٹ نمبر کاپی کریں' : 'Copy Account Number'}
                    aria-label={isUrdu ? 'صدقہ اکاؤنٹ نمبر کاپی کریں' : 'Copy Sadaqah Account Number'}
                  >
                    {copiedAccount === 'sadaqah' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300 text-xs font-sans font-bold">{isUrdu ? 'کاپی ہوگیا' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="text-xs font-sans">{isUrdu ? 'کاپی' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex items-start gap-2">
                <span className="text-amber-400 text-xs shrink-0 mt-0.5">✦</span>
                <span className={cn('text-xs text-slate-300 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu
                    ? 'ہسپتال کی تعمیر، جدید مشینوں اور توسیع کے لیے مخصوص۔'
                    : 'Dedicated to hospital infrastructure, medical machines, and facility extensions.'}
                </span>
              </div>
            </div>

            {/* Account 2: Zakat (Patient Welfare Fund) */}
            <div className="p-6 sm:p-7 rounded-2xl bg-gradient-to-b from-[#092244]/90 to-[#05162B]/95 border border-[#1F4E85] hover:border-emerald-400/60 flex flex-col justify-between overflow-hidden shadow-xl transition-all duration-300 group hover:-translate-y-0.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {isUrdu ? 'زکوٰۃ فنڈ (مریض ویلفیئر فنڈ - PWF)' : 'Zakaat Account (Patient Welfare Fund)'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                    Zakat Eligible
                  </span>
                </div>

                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-0.5">
                  {isUrdu ? 'اکاؤنٹ ٹائٹل' : 'Account Title'}
                </div>
                <h4 className="font-bold text-lg sm:text-xl text-white tracking-tight">
                  {HOSPITAL_CONFIG.donationAccounts.zakat.title}
                </h4>
                <p className="text-xs text-sky-200/70 mt-1 flex items-center gap-1.5 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Meezan Bank Ltd · Rawalpindi Branch</span>
                </p>

                {/* Embossed Account Number Box */}
                <div className="mt-5 p-3.5 sm:p-4 rounded-xl bg-[#041224]/85 border border-emerald-900/80 flex items-center justify-between gap-2 sm:gap-3 font-mono">
                  <div>
                    <div className="text-[9px] uppercase tracking-widest text-slate-400 mb-0.5 font-sans">
                      {isUrdu ? 'اکاؤنٹ نمبر' : 'Account Number'}
                    </div>
                    <span className="text-base sm:text-lg font-bold text-white tracking-widest selection:bg-emerald-500">
                      {HOSPITAL_CONFIG.donationAccounts.zakat.accountNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(HOSPITAL_CONFIG.donationAccounts.zakat.accountNumber, 'zakat')}
                    className="px-3 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-emerald-400/30 cursor-pointer shrink-0 min-w-[72px] sm:min-w-[78px]"
                    title={isUrdu ? 'اکاؤنٹ نمبر کاپی کریں' : 'Copy Account Number'}
                    aria-label={isUrdu ? 'زکوٰۃ اکاؤنٹ نمبر کاپی کریں' : 'Copy Zakat Account Number'}
                  >
                    {copiedAccount === 'zakat' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300 text-xs font-sans font-bold">{isUrdu ? 'کاپی ہوگیا' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="text-xs font-sans">{isUrdu ? 'کاپی' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex items-start gap-2">
                <span className="text-emerald-400 text-xs shrink-0 mt-0.5">✦</span>
                <span className={cn('text-xs text-slate-300 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu
                    ? 'مستحق اور نادار مریضوں کے مفت اور رعایتی علاج، ولادت اور سرجریز کے لیے مختص۔'
                    : 'Dedicated to free/subsidized treatments, deliveries, and surgeries for the deserving.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
