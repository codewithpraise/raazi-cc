'use client'

import { useState } from 'react'
import {
  ExternalLink,
  ShieldCheck,
  Copy,
  Check,
  CreditCard,
  Layers,
  Heart,
  Building2,
  Stethoscope,
  Phone,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLiveStudioContent, pickStudioString } from '@/lib/cms/live-studio-client'

interface DonateSectionProps {
  locale: string
}

interface BankAccountInfo {
  title: string
  accountNumber: string
  bankName: string
  branch: string
  fundTypeEn: string
  fundTypeUr: string
}

const BANK_ACCOUNTS: Record<'zakat' | 'sadaqahHospital' | 'sadaqahEquipment', BankAccountInfo> = {
  zakat: {
    title: 'RAAZI HOSPITAL 2',
    accountNumber: '08030100271278',
    bankName: 'Meezan Bank Limited',
    branch: 'Chandni Chowk Branch, Rawalpindi',
    fundTypeEn: 'Zakat & Patient Welfare Account',
    fundTypeUr: 'زکوٰۃ و مریض ویلفیئر اکاؤنٹ',
  },
  sadaqahHospital: {
    title: 'RAAZI HOSPITAL 1',
    accountNumber: '08030100271285',
    bankName: 'Meezan Bank Limited',
    branch: 'Chandni Chowk Branch, Rawalpindi',
    fundTypeEn: 'Hospital Construction & Dev Account',
    fundTypeUr: 'تعمیر و ترقی فنڈ اکاؤنٹ',
  },
  sadaqahEquipment: {
    title: 'RAAZI HOSPITAL 1',
    accountNumber: '08030100271285',
    bankName: 'Meezan Bank Limited',
    branch: 'Chandni Chowk Branch, Rawalpindi',
    fundTypeEn: 'Medical Equipment & Tech Account',
    fundTypeUr: 'طبی آلات و ٹیکنالوجی اکاؤنٹ',
  },
}

export interface CategoryOption {
  id: string
  labelEn: string
  labelUr: string
  url: string
  isDedicated: boolean
  matchNotesEn: string
}

export const VERIFIED_DONATION_MAPPINGS: Record<
  'needyPatients' | 'hospitalDevelopment' | 'hospitalEquipment',
  CategoryOption[]
> = {
  // ── Column 1: Support Needy Patients ───────────────────────────────────────
  needyPatients: [
    {
      id: 'c1-safe-delivery',
      labelEn: 'Safe Delivery',
      labelUr: 'محفوظ زچگی (سیف ڈیلیوری)',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Maternal healthcare and safe delivery assistance fund.',
    },
    {
      id: 'c1-general-surgery',
      labelEn: 'General Surgery',
      labelUr: 'جنرل سرجری',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Surgical operations support for deserving patients.',
    },
    {
      id: 'c1-dialysis-session',
      labelEn: 'Dialysis Session',
      labelUr: 'ڈائیلاسز سیشن',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Dialysis sessions assistance for kidney patients.',
    },
    {
      id: 'c1-urology-surgery',
      labelEn: 'Urology Surgery',
      labelUr: 'یورولوجی سرجری',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Urological surgery and treatment fund.',
    },
    {
      id: 'c1-orthopedic-surgery',
      labelEn: 'Orthopedic Surgery',
      labelUr: 'آرتھوپیڈک سرجری',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Bone, trauma, and orthopedic surgical care fund.',
    },
    {
      id: 'c1-kidney-transplant',
      labelEn: 'Kidney Transplant',
      labelUr: 'گردے کی پیوند کاری',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Kidney transplant assistance fund.',
    },
  ],

  // ── Column 2: Hospital Development ─────────────────────────────────────────
  hospitalDevelopment: [
    {
      id: 'c2-operation-theater',
      labelEn: 'Operation Theater',
      labelUr: 'آپریشن تھیٹر',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'Operation theater complex development and upgrade.',
    },
    {
      id: 'c2-patient-ward',
      labelEn: 'Patient Ward',
      labelUr: 'مریض وارڈ',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'Inpatient ward expansion and patient facility care.',
    },
    {
      id: 'c2-icu-ccu',
      labelEn: 'ICU/CCU',
      labelUr: 'آئی سی یو / سی سی یو',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'Intensive Care and Coronary Care unit development.',
    },
    {
      id: 'c2-patient-bed',
      labelEn: 'Patient Bed',
      labelUr: 'مریض کا بیڈ',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'Dedicated hospital bed endowment.',
    },
    {
      id: 'c2-cath-lab',
      labelEn: 'Cath Lab',
      labelUr: 'کیتھ لیب',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'Cardiac catheterization laboratory development.',
    },
    {
      id: 'c2-others',
      labelEn: 'Others',
      labelUr: 'دیگر ترقیاتی منصوبے',
      url: 'https://alkhidmat.org/donations/area-of-work/health/hospitals',
      isDedicated: true,
      matchNotesEn: 'General hospital infrastructure & Sadaqah Jariyah.',
    },
  ],

  // ── Column 3: Equipment ────────────────────────────────────────────────────
  hospitalEquipment: [
    {
      id: 'c3-anesthesia-machine',
      labelEn: 'Anesthesia Machine',
      labelUr: 'اینستھیزیا مشین',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Advanced anesthesia workstation for operation theaters.',
    },
    {
      id: 'c3-ventilator',
      labelEn: 'Ventilator',
      labelUr: 'وینٹی لیٹر',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Critical care life-support ventilator.',
    },
    {
      id: 'c3-c-arm',
      labelEn: 'C-Arm',
      labelUr: 'سی آرم مشین',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Real-time X-ray fluoroscopy surgical C-Arm imaging system.',
    },
    {
      id: 'c3-laparoscopic-tower',
      labelEn: 'Laparoscopic Tower',
      labelUr: 'لیپروسکوپک ٹاور',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Minimally invasive HD laparoscopic surgery tower.',
    },
    {
      id: 'c3-ot-table-light',
      labelEn: 'OT Table/Light',
      labelUr: 'او ٹی ٹیبل اور لائٹ',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: 'Surgical hydraulic operating table and shadowless OT light.',
    },
    {
      id: 'c3-ecg-machine',
      labelEn: 'ECG Machine',
      labelUr: 'ای سی جی مشین',
      url: 'https://alkhidmat.org/donations/area-of-work/health',
      isDedicated: false,
      matchNotesEn: '12-lead diagnostic electrocardiograph.',
    },
  ],
}

// Aliases for component consumption
const NEEDY_PATIENT_OPTIONS = VERIFIED_DONATION_MAPPINGS.needyPatients
const HOSPITAL_DEV_OPTIONS = VERIFIED_DONATION_MAPPINGS.hospitalDevelopment
const HOSPITAL_EQUIP_OPTIONS = VERIFIED_DONATION_MAPPINGS.hospitalEquipment

export function DonateSection({ locale }: DonateSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const studio = useLiveStudioContent()

  const customAccountNo =
    typeof studio?.donateAccountNo === 'string' &&
    studio.donateAccountNo.trim() &&
    studio.donateAccountNo.trim() !== '0101-0102456789'
      ? studio.donateAccountNo.trim()
      : null
  const customBankTitle =
    typeof studio?.donateBankTitle === 'string' &&
    studio.donateBankTitle.trim() &&
    studio.donateBankTitle.trim() !== 'Alkhidmat Foundation Raazi Hospital'
      ? studio.donateBankTitle.trim()
      : null
  const zakatAccount: BankAccountInfo = {
    title: customBankTitle || BANK_ACCOUNTS.zakat.title,
    accountNumber: customAccountNo || BANK_ACCOUNTS.zakat.accountNumber,
    bankName:
      (customAccountNo && typeof studio?.donateBankName === 'string' && studio.donateBankName.trim()) ||
      BANK_ACCOUNTS.zakat.bankName,
    branch:
      (customAccountNo && typeof studio?.donateBranchCode === 'string' && studio.donateBranchCode.trim()) ||
      BANK_ACCOUNTS.zakat.branch,
    fundTypeEn: BANK_ACCOUNTS.zakat.fundTypeEn,
    fundTypeUr: BANK_ACCOUNTS.zakat.fundTypeUr,
  }

  const defaultStudioZakatEn = '100% Shariah-Compliant Zakat Fund strictly segregated for verified deserving and destitute patients.'
  const defaultStudioZakatUr = '۱۰۰٪ شریعہ کے مطابق زکوٰۃ فنڈ جو صرف تصدیق شدہ مستحق اور نادار مریضوں کے علاج پر خرچ کیا جاتا ہے۔'
  const rawZakatStatement = pickStudioString(
    studio,
    'donateZakatStatementEn',
    'donateZakatStatementUr',
    isUrdu,
    ''
  )
  const customZakatStatement =
    rawZakatStatement &&
    rawZakatStatement !== defaultStudioZakatEn &&
    rawZakatStatement !== defaultStudioZakatUr
      ? rawZakatStatement
      : null

  // Filter tabs: All | Zakat | Sadaqah
  const [filterType, setFilterType] = useState<'all' | 'zakat' | 'sadaqah'>('all')

  // Selected option for each column
  const [selectedNeedyOption, setSelectedNeedyOption] = useState<CategoryOption>(NEEDY_PATIENT_OPTIONS[0]!)
  const [selectedDevOption, setSelectedDevOption] = useState<CategoryOption>(HOSPITAL_DEV_OPTIONS[0]!)
  const [selectedEquipOption, setSelectedEquipOption] = useState<CategoryOption>(HOSPITAL_EQUIP_OPTIONS[0]!)

  // Copied account feedback
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null)

  const copyToClipboard = (accountNum: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(accountNum)
      setCopiedAccount(accountNum)
      setTimeout(() => setCopiedAccount(null), 2500)
    }
  }

  return (
    <section
      id="donors-section"
      className="pt-6 pb-10 sm:pt-8 sm:pb-14 bg-gradient-to-b from-[#FAFAF7] via-[#F4F8FC]/60 to-[#FAFAF7] dark:from-[#070D18] dark:via-[#0D1627] dark:to-[#070D18] text-slate-900 dark:text-slate-100 border-t border-b border-[#E4E8EE] dark:border-[#1E2D4A] relative overflow-hidden"
      aria-labelledby="donors-heading"
    >
      {/* Background Architectural Grid Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(#0B4F9E 1px, transparent 1px), linear-gradient(90deg, #0B4F9E 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
        aria-hidden
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-6 sm:mb-8">
          <div className={cn('max-w-2xl', isRTL && 'text-right')}>
            <h2
              id="donors-heading"
              className={cn(
                'text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight',
                isUrdu && 'font-urdu-heading text-2xl sm:text-4xl leading-[1.6]'
              )}
            >
              {isUrdu ? (
                <>
                  آپ کا عطیہ، کسی مجبور کی <span className="text-[#0061af] dark:text-sky-400">زندگی بچا سکتا ہے</span>
                </>
              ) : (
                <>
                  Donation Categories & <span className="text-[#0061af] dark:text-sky-400">Institutional Welfare</span>
                </>
              )}
            </h2>

            <p
              className={cn(
                'mt-2.5 text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed',
                isUrdu && 'font-urdu text-sm sm:text-base leading-relaxed'
              )}
            >
              {isUrdu
                ? 'الخدمت رازی ہسپتال راولپنڈی میں زکوٰۃ و صدقات کو اپنی پسند کے شعبے کے لیے مختص کریں۔ براہِ راست آن لائن بینک ٹرانسفر (آئی بی ایف ٹی) یا فاؤنڈیشن گیٹ وے کے ذریعے باآسانی عطیہ دیں۔'
                : 'Direct your contributions to three vital pillars. Select a category to route directly to official Alkhidmat fundraisers, or use the dedicated bank accounts for instant IBFT.'}
            </p>
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white dark:bg-[#121216] border border-slate-200 dark:border-zinc-800 shadow-2xs shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
                filterType === 'all'
                  ? 'bg-[#0061af] text-white shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              {isUrdu ? 'تمام شعبہ جات' : 'All Categories (3)'}
            </button>
            <button
              type="button"
              onClick={() => setFilterType('zakat')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                filterType === 'zakat'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400'
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{isUrdu ? 'صرف زکوٰۃ' : 'Zakat Eligible'}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType('sadaqah')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                filterType === 'sadaqah'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400'
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>{isUrdu ? 'صدقہ جاریہ' : 'Sadaqah Jariyah'}</span>
            </button>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* ── THREE DONATION COLUMNS (EQUAL HEIGHT, CLEAN ARCHITECTURE) ──      */}
        {/* ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch">
          
          {/* ================================================================ */}
          {/* COLUMN 1: SUPPORT NEEDY PATIENTS                                 */}
          {/* ================================================================ */}
          {(filterType === 'all' || filterType === 'zakat') && (
            <div className="group rounded-3xl bg-white dark:bg-[#121216] border border-[#0061af]/40 dark:border-sky-500/60 ring-2 ring-[#0061af]/10 dark:ring-sky-500/20 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden h-full">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-[#0061af]" aria-hidden />

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div>
                  {/* DD.1: Centered Tag (No Left Decorative Logo) */}
                  <div className="flex items-center justify-center mb-3.5">
                    <span className={cn(
                      'inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 shadow-2xs',
                      isUrdu && 'font-urdu'
                    )}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{isUrdu ? 'زکوٰۃ اہل' : 'Zakat Eligible'}</span>
                    </span>
                  </div>

                  {/* Column Heading */}
                  <h3 className={cn(
                    'font-extrabold text-slate-900 dark:text-white text-lg sm:text-xl lg:text-[17px] xl:text-xl tracking-tight text-center',
                    isUrdu && 'font-urdu leading-snug'
                  )}>
                    {isUrdu ? 'مستحق اور نادار مریضوں کی کفالت' : 'Support Needy Patients'}
                  </h3>

                  {/* ── DD.2 & EE.1/EE.2: INTERACTIVE 3x2 FILTER OPTIONS GRID ── */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{isUrdu ? 'کیٹیگری منتخب کریں:' : 'Select Category:'}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {NEEDY_PATIENT_OPTIONS.map((option) => {
                        const isSelected = selectedNeedyOption.id === option.id

                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setSelectedNeedyOption(option)}
                            className={cn(
                              'relative p-2 rounded-xl border text-center transition-all duration-150 flex items-center justify-center cursor-pointer select-none min-h-[44px] active:scale-95',
                              isSelected
                                ? 'bg-emerald-600 text-white font-bold border-emerald-600 shadow-xs ring-2 ring-emerald-500/25'
                                : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-emerald-300 dark:hover:border-emerald-700/60 hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 font-medium'
                            )}
                          >
                            <span className={cn('text-[11px] leading-tight line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                              {isUrdu ? option.labelUr : option.labelEn}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* ── DD.5: DEDICATED ZAKAT BANK ACCOUNT (INSIDE COLUMN) ── */}
                  <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800 text-xs space-y-2">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-zinc-800">
                      <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isUrdu ? 'بینک ٹرانسفر (آئی بی ایف ٹی)' : 'Direct IBFT Bank Details'}</span>
                      </span>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                        {isUrdu ? 'زکوٰۃ فنڈ' : 'Zakat Fund'}
                      </span>
                    </div>

                    <div className="space-y-1 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                        <span className="font-sans font-medium">{isUrdu ? 'اکاؤنٹ کا عنوان:' : 'Title:'}</span>
                        <strong className="text-slate-900 dark:text-white font-sans font-bold">{zakatAccount.title}</strong>
                      </div>

                      <div className="flex items-center justify-between bg-white dark:bg-zinc-800 p-2 rounded-lg border border-slate-200 dark:border-zinc-700">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">{isUrdu ? 'اکاؤنٹ نمبر' : 'Account Number'}</span>
                          <strong className="text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-extrabold tracking-wider">
                            {zakatAccount.accountNumber}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(zakatAccount.accountNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200 text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                          title="Copy account number"
                        >
                          {copiedAccount === zakatAccount.accountNumber ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">{isUrdu ? 'کاپی ہو گیا' : 'Copied!'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{isUrdu ? 'کاپی' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 pt-1 font-sans">
                        {zakatAccount.bankName} — {zakatAccount.branch}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── EE.3: STANDARDIZED CTA BUTTON (Temporarily hidden per client request: client will add verified links later) ── */}
                <div className="mt-5 pt-3">
                  {/*
                  <a
                    href={selectedNeedyOption.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative group/btn w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-[0_8px_25px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 overflow-hidden cursor-pointer"
                  >
                    <span className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 -translate-x-full group-hover/btn:translate-x-[350%] transition-transform duration-700 ease-out pointer-events-none" />
                    <Heart className="w-4 h-4 fill-white transition-transform group-hover/btn:scale-110 shrink-0" />
                    <span className={cn(isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'ضرورتمند مریضوں کے لیے عطیہ کریں' : 'Donate to Needy Patients'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80 group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                  </a>
                  */}
                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-800/60 flex items-center justify-center">
                    <a
                      href="tel:03005312955"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-[#0061af] dark:hover:text-sky-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
                      <span className={cn('tracking-wide', isUrdu && 'font-urdu')}>
                        {isUrdu ? 'عبد الحمید 5312955-0300' : 'Abdul Hameed 0300-5312955'}
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* COLUMN 2: SUPPORT HOSPITAL DEVELOPMENT                           */}
          {/* ================================================================ */}
          {(filterType === 'all' || filterType === 'sadaqah') && (
            <div className="group rounded-3xl bg-white dark:bg-[#121216] border border-slate-200/90 dark:border-zinc-800/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden h-full">
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-600" aria-hidden />

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div>
                  {/* DD.1: Centered Tag (No Left Decorative Logo) */}
                  <div className="flex items-center justify-center mb-3.5">
                    <span className={cn(
                      'inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 shadow-2xs',
                      isUrdu && 'font-urdu'
                    )}>
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>{isUrdu ? 'صدقہ جاریہ' : 'Sadaqah-e-Jariyah'}</span>
                    </span>
                  </div>

                  {/* DD.1: Single-Line Desktop Heading */}
                  <h3 className={cn(
                    'font-extrabold text-slate-900 dark:text-white text-base sm:text-lg lg:text-[15.5px] xl:text-lg tracking-tight text-center whitespace-nowrap overflow-hidden text-ellipsis',
                    isUrdu && 'font-urdu leading-snug whitespace-normal'
                  )}>
                    {isUrdu ? 'ہسپتال کی تعمیر و توسیع' : 'Hospital Development'}
                  </h3>

                  {/* ── DD.2 & EE.1/EE.2: INTERACTIVE 3x2 FILTER OPTIONS GRID ── */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>{isUrdu ? 'شعبہ منتخب کریں:' : 'Select Sector:'}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {HOSPITAL_DEV_OPTIONS.map((option) => {
                        const isSelected = selectedDevOption.id === option.id

                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setSelectedDevOption(option)}
                            className={cn(
                              'relative p-2 rounded-xl border text-center transition-all duration-150 flex items-center justify-center cursor-pointer select-none min-h-[44px] active:scale-95',
                              isSelected
                                ? 'bg-amber-600 text-white font-bold border-amber-600 shadow-xs ring-2 ring-amber-500/25'
                                : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-amber-300 dark:hover:border-amber-700/60 hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 font-medium'
                            )}
                          >
                            <span className={cn('text-[11px] leading-tight line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                              {isUrdu ? option.labelUr : option.labelEn}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* ── DD.5: DEDICATED SADAQAH BANK ACCOUNT (08030100271285) ── */}
                  <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800 text-xs space-y-2">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-zinc-800">
                      <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isUrdu ? 'بینک ٹرانسفر (آئی بی ایف ٹی)' : 'Direct IBFT Bank Details'}</span>
                      </span>
                      <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
                        {isUrdu ? 'صدقہ جاریہ' : 'Sadaqah Jariyah'}
                      </span>
                    </div>

                    <div className="space-y-1 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                        <span className="font-sans font-medium">{isUrdu ? 'اکاؤنٹ کا عنوان:' : 'Title:'}</span>
                        <strong className="text-slate-900 dark:text-white font-sans font-bold">{BANK_ACCOUNTS.sadaqahHospital.title}</strong>
                      </div>

                      <div className="flex items-center justify-between bg-white dark:bg-zinc-800 p-2 rounded-lg border border-slate-200 dark:border-zinc-700">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">{isUrdu ? 'اکاؤنٹ نمبر' : 'Account Number'}</span>
                          <strong className="text-[#052E5C] dark:text-sky-300 text-xs sm:text-sm font-extrabold tracking-wider">
                            {BANK_ACCOUNTS.sadaqahHospital.accountNumber}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(BANK_ACCOUNTS.sadaqahHospital.accountNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200 text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                          title="Copy account number"
                        >
                          {copiedAccount === BANK_ACCOUNTS.sadaqahHospital.accountNumber ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">{isUrdu ? 'کاپی ہو گیا' : 'Copied!'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{isUrdu ? 'کاپی' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 pt-1 font-sans">
                        {BANK_ACCOUNTS.sadaqahHospital.bankName} — {BANK_ACCOUNTS.sadaqahHospital.branch}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── EE.3: STANDARDIZED CTA BUTTON (Temporarily hidden per client request: client will add verified links later) ── */}
                <div className="mt-5 pt-3">
                  {/*
                  <a
                    href={selectedDevOption.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative group/btn w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-[0_8px_25px_rgba(245,158,11,0.35)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 overflow-hidden cursor-pointer"
                  >
                    <span className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 -translate-x-full group-hover/btn:translate-x-[350%] transition-transform duration-700 ease-out pointer-events-none" />
                    <Building2 className="w-4 h-4 transition-transform group-hover/btn:scale-110 shrink-0" />
                    <span className={cn(isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'ہسپتال کی ترقی کے لیے عطیہ کریں' : 'Donate to Hospital Development'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80 group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                  </a>
                  */}
                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-800/60 flex items-center justify-center">
                    <a
                      href="tel:03005312955"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className={cn('tracking-wide', isUrdu && 'font-urdu')}>
                        {isUrdu ? 'عبد الحمید 5312955-0300' : 'Abdul Hameed 0300-5312955'}
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* COLUMN 3: SUPPORT HOSPITAL EQUIPMENT                             */}
          {/* ================================================================ */}
          {(filterType === 'all' || filterType === 'sadaqah') && (
            <div className="group rounded-3xl bg-white dark:bg-[#121216] border border-slate-200/90 dark:border-zinc-800/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden h-full">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0061af] via-sky-500 to-blue-600" aria-hidden />

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div>
                  {/* DD.1: Centered Tag (No Left Decorative Logo) */}
                  <div className="flex items-center justify-center mb-3.5">
                    <span className={cn(
                      'inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-blue-50 text-[#0061af] border border-blue-200 dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-800/60 shadow-2xs',
                      isUrdu && 'font-urdu'
                    )}>
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                      <span>{isUrdu ? 'صدقہ جاریہ' : 'Sadaqah-e-Jariyah'}</span>
                    </span>
                  </div>

                  {/* DD.1: Single-Line Desktop Heading */}
                  <h3 className={cn(
                    'font-extrabold text-slate-900 dark:text-white text-base sm:text-lg lg:text-[15.5px] xl:text-lg tracking-tight text-center whitespace-nowrap overflow-hidden text-ellipsis',
                    isUrdu && 'font-urdu leading-snug whitespace-normal'
                  )}>
                    {isUrdu ? 'طبی آلات و مشینری' : 'Equipment'}
                  </h3>

                  {/* ── DD.2 & EE.1/EE.2: INTERACTIVE 3x2 FILTER OPTIONS GRID ── */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400" />
                        <span>{isUrdu ? 'طبی آلہ منتخب کریں:' : 'Select Equipment:'}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {HOSPITAL_EQUIP_OPTIONS.map((option) => {
                        const isSelected = selectedEquipOption.id === option.id

                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setSelectedEquipOption(option)}
                            className={cn(
                              'relative p-2 rounded-xl border text-center transition-all duration-150 flex items-center justify-center cursor-pointer select-none min-h-[44px] active:scale-95',
                              isSelected
                                ? 'bg-[#0061af] text-white font-bold border-[#0061af] shadow-xs ring-2 ring-blue-500/25'
                                : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-blue-300 dark:hover:border-blue-700/60 hover:bg-slate-100/80 dark:hover:bg-zinc-800/60 font-medium'
                            )}
                          >
                            <span className={cn('text-[11px] leading-tight line-clamp-2', isUrdu && 'font-urdu text-xs')}>
                              {isUrdu ? option.labelUr : option.labelEn}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* ── DD.5: DEDICATED SADAQAH BANK ACCOUNT (08030100271285) ── */}
                  <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800 text-xs space-y-2">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-zinc-800">
                      <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-[#0061af]" />
                        <span>{isUrdu ? 'بینک ٹرانسفر (آئی بی ایف ٹی)' : 'Direct IBFT Bank Details'}</span>
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#0061af] dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">
                        {isUrdu ? 'صدقہ جاریہ' : 'Sadaqah Jariyah'}
                      </span>
                    </div>

                    <div className="space-y-1 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                        <span className="font-sans font-medium">{isUrdu ? 'اکاؤنٹ کا عنوان:' : 'Title:'}</span>
                        <strong className="text-slate-900 dark:text-white font-sans font-bold">{BANK_ACCOUNTS.sadaqahEquipment.title}</strong>
                      </div>

                      <div className="flex items-center justify-between bg-white dark:bg-zinc-800 p-2 rounded-lg border border-slate-200 dark:border-zinc-700">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">{isUrdu ? 'اکاؤنٹ نمبر' : 'Account Number'}</span>
                          <strong className="text-[#052E5C] dark:text-sky-300 text-xs sm:text-sm font-extrabold tracking-wider">
                            {BANK_ACCOUNTS.sadaqahEquipment.accountNumber}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(BANK_ACCOUNTS.sadaqahEquipment.accountNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200 text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                          title="Copy account number"
                        >
                          {copiedAccount === BANK_ACCOUNTS.sadaqahEquipment.accountNumber ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">{isUrdu ? 'کاپی ہو گیا' : 'Copied!'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{isUrdu ? 'کاپی' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 pt-1 font-sans">
                        {BANK_ACCOUNTS.sadaqahEquipment.bankName} — {BANK_ACCOUNTS.sadaqahEquipment.branch}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── EE.3: STANDARDIZED CTA BUTTON (Temporarily hidden per client request: client will add verified links later) ── */}
                <div className="mt-5 pt-3">
                  {/*
                  <a
                    href={selectedEquipOption.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative group/btn w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#0061af] via-blue-600 to-sky-600 hover:from-[#004e8c] hover:to-blue-500 text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-[0_8px_25px_rgba(0,97,175,0.40)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 overflow-hidden cursor-pointer"
                  >
                    <span className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 -translate-x-full group-hover/btn:translate-x-[350%] transition-transform duration-700 ease-out pointer-events-none" />
                    <Stethoscope className="w-4 h-4 transition-transform group-hover/btn:scale-110 shrink-0" />
                    <span className={cn(isUrdu && 'font-urdu text-xs')}>
                      {isUrdu ? 'طبی آلات کے لیے عطیہ کریں' : 'Donate to Equipment'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80 group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                  </a>
                  */}
                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-800/60 flex items-center justify-center">
                    <a
                      href="tel:03005312955"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-[#0061af] dark:hover:text-sky-400 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
                      <span className={cn('tracking-wide', isUrdu && 'font-urdu')}>
                        {isUrdu ? 'عبد الحمید 5312955-0300' : 'Abdul Hameed 0300-5312955'}
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Institutional Transparency Footnote */}
        <div className="mt-10 p-5 rounded-2xl bg-white dark:bg-[#121216] border border-slate-200/90 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-zinc-400 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <p className={cn('leading-relaxed', isUrdu && 'font-urdu')}>
              {customZakatStatement ||
                (isUrdu
                  ? 'الخدمت رازی ہسپتال راولپنڈی کے تمام عطیات اور زکوٰۃ پنجاب چیریٹی کمیشن اور شریعہ بورڈ کے منظور شدہ فریم ورک کے تحت خرچ کیے جاتے ہیں۔'
                  : 'All contributions to Al-Khidmat Raazi Hospital Rawalpindi are administered under statutory Punjab Charity Commission registration and Shariah Supervisory Board compliance.')}
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
            <span>NTN: 2640248-1</span>
            <span>·</span>
            <span>PCC-RWP-0842</span>
          </div>
        </div>

      </div>
    </section>
  )
}
