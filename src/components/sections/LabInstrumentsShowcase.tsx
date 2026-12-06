'use client'

import { useState } from 'react'
import {
  Cpu, CheckCircle2, ShieldCheck, Activity, Award,
  Sparkles, ExternalLink, Zap, Layers, Beaker, Clock
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { LAB_INSTRUMENTS_DATA, type LabInstrument } from '@/lib/data/lab-instruments'

interface LabInstrumentsShowcaseProps {
  locale: string
}

export function LabInstrumentsShowcase({ locale }: LabInstrumentsShowcaseProps) {
  const isUrdu = locale === 'ur'
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('all')

  const disciplines = [
    { id: 'all', labelEn: 'All Analyzers (15)', labelUr: 'تمام ۱۵ اینالائزرز' },
    { id: 'hematology', labelEn: 'Hematology & Coagulation', labelUr: 'ہیمیٹولوجی و کوایگولیشن' },
    { id: 'biochemistry', labelEn: 'Clinical Biochemistry', labelUr: 'کلینیکل بائیو کیمسٹری' },
    { id: 'immunology', labelEn: 'Immunoassay & Hormones', labelUr: 'ہارمونز و امیونواسے' },
    { id: 'microbiology', labelEn: 'Microbiology & Blood Culture', labelUr: 'مائیکرو بائیولوجی و کلچر' },
    { id: 'urinalysis', labelEn: 'Automated Urinalysis', labelUr: 'خودکار یورین سسٹم' },
  ]

  const filteredInstruments = LAB_INSTRUMENTS_DATA.filter((inst) => {
    if (selectedDiscipline === 'all') return true
    if (selectedDiscipline === 'hematology') {
      return inst.disciplineEn.toLowerCase().includes('hematology') || inst.disciplineEn.toLowerCase().includes('coagulation')
    }
    if (selectedDiscipline === 'biochemistry') {
      return inst.disciplineEn.toLowerCase().includes('biochemistry') || inst.disciplineEn.toLowerCase().includes('electrolytes')
    }
    if (selectedDiscipline === 'immunology') {
      return inst.disciplineEn.toLowerCase().includes('immunology') || inst.disciplineEn.toLowerCase().includes('immunoassay') || inst.disciplineEn.toLowerCase().includes('fluorescence')
    }
    if (selectedDiscipline === 'microbiology') {
      return inst.disciplineEn.toLowerCase().includes('microbiology')
    }
    if (selectedDiscipline === 'urinalysis') {
      return inst.disciplineEn.toLowerCase().includes('urinalysis')
    }
    return true
  })

  // Manufacturer style helper
  const getMfgBadge = (company: string) => {
    const c = company.toLowerCase()
    if (c.includes('roche')) return 'bg-blue-50 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800'
    if (c.includes('abbott')) return 'bg-cyan-50 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
    if (c.includes('mindray')) return 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    if (c.includes('stago')) return 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    if (c.includes('snibe')) return 'bg-violet-50 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border-violet-200 dark:border-violet-800'
    if (c.includes('bact') || c.includes('merieux')) return 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    return 'bg-neutral-100 text-neutral-800 dark:bg-zinc-800 dark:text-zinc-200 border-neutral-200 dark:border-zinc-700'
  }

  return (
    <section className="bg-slate-50/70 dark:bg-[#0c0d12] rounded-3xl border border-line dark:border-zinc-800 p-6 sm:p-10 mb-10 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-line dark:border-zinc-800">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 py-1 px-3 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 mb-3">
            <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className={cn('text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300', isUrdu && 'font-urdu-heading')}>
              {isUrdu ? 'جدید ترین تشخیصی ٹیکنالوجی ۲۰۲۶' : 'Clinical Diagnostic Instrumentation 2026'}
            </span>
          </div>

          <h2 className={cn('text-2xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight', isUrdu && 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]')}>
            {isUrdu ? 'خودکار لیبارٹری اینالائزرز اور ٹیکنالوجی کی سہولیات' : 'Automated Diagnostic Analyzers & Instrumentation'}
          </h2>

          <p className={cn('text-sm text-neutral-600 dark:text-zinc-400 mt-2 leading-relaxed', isUrdu && 'font-urdu text-sm')}>
            {isUrdu
              ? 'الخدمت راضی ڈائگنوسٹکس ۹-بی-۱ سیٹلائٹ ٹاؤن راولپنڈی میں زیر استعمال ۱۵ جدید ترین خودکار اینالائزرز۔ روش، ایبٹ، مائنڈرے اور اسٹیگو کے عالمی معیار کے آلات۔'
              : 'Official inventory of 15 advanced clinical diagnostic analyzers operating at Al-Khidmat Raazi Diagnostics (9-B-1 Satellite Town Rawalpindi). Automated barcoding, multi-level QC calibration, and zero manual mix-up error.'}
          </p>
        </div>

        {/* Quality Benchmark Badge */}
        <div className="shrink-0 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-line dark:border-zinc-800 shadow-2xs text-xs space-y-1">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>{isUrdu ? 'عالمی کیلیبریشن معیارات' : 'Automated Calibration & QC'}</span>
          </div>
          <p className="text-neutral-500 dark:text-zinc-400 text-[11px]">
            {isUrdu ? 'انٹرنل ملٹی رول کنٹرولز اور بارکوڈ ٹریکنگ' : 'Daily multi-rule internal controls & barcoding'}
          </p>
        </div>
      </div>

      {/* Discipline Filter Tabs */}
      <div className="py-6 flex flex-wrap items-center gap-2">
        {disciplines.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setSelectedDiscipline(d.id)}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer',
              selectedDiscipline === d.id
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs'
                : 'bg-white hover:bg-neutral-100 text-neutral-700 dark:bg-zinc-900 dark:hover:bg-zinc-850 dark:text-zinc-300 border border-neutral-200/80 dark:border-zinc-800'
            )}
          >
            {isUrdu ? d.labelUr : d.labelEn}
          </button>
        ))}
      </div>

      {/* Instruments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredInstruments.map((inst) => {
          const mfgStyle = getMfgBadge(inst.manufacturer)
          return (
            <div
              key={inst.sno}
              className="group rounded-2xl bg-white dark:bg-[#121217] border border-neutral-200/90 dark:border-zinc-800 hover:border-brand-blue-500/60 dark:hover:border-sky-500/60 p-5 shadow-2xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Header Strip */}
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line dark:border-zinc-800">
                  <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-bold border', mfgStyle)}>
                    {inst.manufacturer}
                  </span>

                  <span className="font-mono text-[10px] text-neutral-500 dark:text-zinc-400">
                    {inst.serialNo ? `SN: ${inst.serialNo}` : 'FULLY AUTO'}
                  </span>
                </div>

                {/* Instrument Title */}
                <h3 className={cn(
                  'font-bold text-base text-neutral-900 dark:text-white group-hover:text-brand-blue-700 dark:group-hover:text-sky-400 transition-colors leading-snug',
                  isUrdu && 'font-urdu-heading text-lg'
                )}>
                  {isUrdu ? inst.fullTitleUr : inst.fullTitleEn}
                </h3>

                {/* Subdiscipline Tag */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Beaker className="w-3 h-3 text-brand-blue-600 dark:text-sky-400 shrink-0" />
                  <span className="text-xs font-semibold text-brand-blue-900 dark:text-sky-300">
                    {isUrdu ? inst.disciplineUr : inst.disciplineEn}
                  </span>
                </div>

                {/* Description */}
                <p className={cn(
                  'text-xs text-neutral-600 dark:text-zinc-400 mt-2.5 leading-relaxed',
                  isUrdu && 'font-urdu text-xs leading-relaxed'
                )}>
                  {isUrdu ? inst.descUr : inst.descEn}
                </p>
              </div>

              {/* Bottom Specs Pill Strip */}
              <div className="mt-4 pt-3 border-t border-line dark:border-zinc-800/80 space-y-1.5 text-[11px]">
                <div className="flex items-start gap-1.5 text-neutral-700 dark:text-zinc-300">
                  <span className="text-neutral-400 dark:text-zinc-500 shrink-0 font-medium">{isUrdu ? 'صلاحیت:' : 'Scope:'}</span>
                  <span className="font-medium line-clamp-2">{inst.parameters}</span>
                </div>

                <div className="flex items-center justify-between pt-1 text-[10px] text-neutral-500 dark:text-zinc-400 font-mono">
                  <span>{inst.model}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-sans font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{isUrdu ? 'فعال / خودکار' : 'Automated Active'}</span>
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
