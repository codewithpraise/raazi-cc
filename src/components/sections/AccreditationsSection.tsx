'use client'

import { useState } from 'react'
import {
  ShieldCheck, FileText, Download, Award,
  CheckCircle2, Building, ChevronRight, ExternalLink
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ACCREDITATIONS_DATA, type LicenseItem } from '@/lib/data/accreditations'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'
import { useLiveStudioContent } from '@/lib/cms/live-studio-client'

interface AccreditationsSectionProps {
  locale: string
}

export function AccreditationsSection({ locale }: AccreditationsSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [selectedLicense, setSelectedLicense] = useState<LicenseItem | null>(null)
  const studio = useLiveStudioContent()

  const phcNo =
    (typeof studio?.phcLicenseNo === 'string' && studio.phcLicenseNo.trim()) ||
    '39521'
  const phcCustomSummary =
    typeof studio?.licensesPhcEn === 'string' &&
    studio.licensesPhcEn.trim() &&
    studio.licensesPhcEn.trim() !== 'Punjab Healthcare Commission (PHC) Category-1 Regular License #39521.'
      ? studio.licensesPhcEn.trim()
      : null

  return (
    <section className="py-10 sm:py-16 bg-mist/30 dark:bg-[#09090C] border-b border-line dark:border-zinc-800 text-neutral-900 dark:text-zinc-100">
      <div className="container-site">
        
        {/* Section Header */}
        <div className={cn('max-w-3xl mb-12 sm:mb-16', isRTL ? 'text-right' : 'text-left')}>
          <div className="inline-flex items-center gap-2 py-1 px-3 rounded-full bg-blue-50 dark:bg-sky-950/70 border border-blue-200 dark:border-sky-800/80 text-brand-blue-900 dark:text-sky-300 text-xs font-bold mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>{isUrdu ? 'قانونی منظوری اور کوالٹی سرٹیفیکیشنز' : 'Regulatory Licensing & Accreditations'}</span>
          </div>

          <h2 className={cn('text-3xl sm:text-5xl font-extrabold text-ink dark:text-white tracking-tight', isUrdu && 'font-urdu leading-[2.1]')}>
            {isUrdu ? 'پنجاب ہیلتھ کیئر کمیشن سے باضابطہ تصدیق شدہ' : 'Punjab Healthcare Commission Licensed & ISO-9001 Certified'}
          </h2>

          <p className={cn('text-sm sm:text-base text-neutral-600 dark:text-zinc-300 mt-3 leading-relaxed', isUrdu && 'font-urdu text-sm leading-relaxed')}>
            {isUrdu
              ? 'الخدمت رازی ہسپتال راولپنڈی پنجاب ہیلتھ کیئر کمیشن (پی ایچ سی) کے ریگولر کیٹیگری ۱ لائسنس اور آئی ایس او ۹۰۰۱:۲۰۱۵ سرٹیفیکیشن کے تحت خدمات انجام دے رہا ہے۔ تمام متعلقہ لائسنسز عوام کے معائنے کے لیے دستیاب ہیں۔'
              : (phcCustomSummary ||
                `Al-Khidmat Raazi Hospital operates under the stringent clinical governance standards of the Punjab Healthcare Commission (PHC Regular Category I License #${phcNo}), ISO 9001:2015, PBTA Category A, and the College of Physicians & Surgeons Pakistan (CPSP).`)}
          </p>
        </div>

        {/* Accreditations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {ACCREDITATIONS_DATA.map((lic) => (
            <InteractiveTiltCard
              key={lic.id}
              maxTilt={5}
              glowColor="rgba(16, 185, 129, 0.22)"
              borderGlowColor="rgba(52, 211, 153, 0.65)"
              className="p-6 rounded-3xl bg-white dark:bg-[#121216] border border-line dark:border-zinc-800 hover:border-brand-blue-400 dark:hover:border-sky-600 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden"
            >
              <div className="relative z-10">
                {/* Header Tag */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="py-1 px-2.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 group-hover:scale-105 transition-transform">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    <span>{isUrdu ? lic.validityUr : lic.validityEn}</span>
                  </span>
                  <span className="text-[11px] font-mono font-bold text-neutral-400">
                    {lic.licenseNumber}
                  </span>
                </div>

                {/* Title */}
                <h3 className={cn('text-base font-bold text-ink dark:text-white leading-snug group-hover:text-brand-blue-900 dark:group-hover:text-sky-400 transition-colors', isUrdu && 'font-urdu')}>
                  {isUrdu ? lic.titleUr : lic.titleEn}
                </h3>

                {/* Authority */}
                <p className={cn('text-xs font-semibold text-brand-blue-700 dark:text-sky-400 mt-1', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? lic.issuingAuthorityUr : lic.issuingAuthorityEn}
                </p>

                {/* Description */}
                <p className={cn('text-xs text-neutral-600 dark:text-zinc-400 mt-2.5 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                  {isUrdu ? lic.descriptionUr : lic.descriptionEn}
                </p>

                {/* Facility location */}
                <div className="mt-3 pt-3 border-t border-line/60 dark:border-zinc-800 text-[11px] text-neutral-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span className="truncate">{isUrdu ? lic.addressUr : lic.addressEn}</span>
                </div>
              </div>

              {/* Action */}
              <div className="mt-5 pt-3 border-t border-line/60 dark:border-zinc-800 flex items-center justify-between relative z-10">
                <span className="text-[11px] font-medium text-neutral-400">
                  {isUrdu ? lic.categoryUr : lic.categoryEn}
                </span>

                {lic.pdfDownloadUrl && (
                  <a
                    href={lic.pdfDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue-900 dark:text-sky-400 hover:underline active:scale-95 transition-transform"
                  >
                    <span>{isUrdu ? 'سرٹیفکیٹ دیکھیں' : 'View License'}</span>
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </InteractiveTiltCard>
          ))}
        </div>

        {/* Quality Assurance Statement Banner */}
        <div className="group relative mt-12 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-brand-blue-900 via-[#0a3f7a] to-brand-blue-900 text-white flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden shadow-xl border border-sky-800/40">
          <div className="max-w-2xl relative z-10">
            <h4 className="text-lg sm:text-xl font-bold flex items-center gap-2">
              <Award className="w-5 h-5 text-sky-300 group-hover:scale-105 transition-transform duration-200" />
              <span>Independent Quality Assurance & Infection Control Directorate</span>
            </h4>
            <p className="text-xs sm:text-sm text-sky-100/80 mt-1.5 leading-relaxed">
              Every operating theatre, blood transfusion service, and intensive care bed at Al-Khidmat Raazi Hospital is audited for strict microbiological sterility, bio-medical waste segregation, and PM&DC / PHC standards.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3 relative z-10">
            <span className="py-2 px-4 rounded-xl bg-white/10 border border-white/20 text-xs font-bold hover:bg-white/20 transition-colors">
              ISO 9001:2015 Certified
            </span>
            <span className="py-2 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold hover:bg-emerald-500/30 transition-colors">
              PHC Category I
            </span>
          </div>
        </div>

      </div>
    </section>
  )
}
