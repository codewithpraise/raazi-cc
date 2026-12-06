import { useState, useEffect } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { ArrowRight, Clock, Zap, Activity } from 'lucide-react'
import { getHospitalOperationalStatus } from '@/lib/business-logic/hospital-status'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'

interface ServicesSectionProps { locale: string }

const SERVICES = [
  { slug: 'diagnostic-centre', en: 'Diagnostic Pathology Lab',     ur: 'تشخیصی مرکز و پیتھالوجی',   descEn: 'Full blood tests, biochemistry, and rapid emergency lab investigations.', descUr: 'مکمل خون کے ٹیسٹ، بائیو کیمسٹری اور ہنگامی لیبارٹری تحقیقات۔', tagsEn: ['24/7 Lab', 'Pathology', '2-Hr Reports'], tagsUr: ['۲۴/۷ لیب', 'پیتھالوجی', '۲ گھنٹے'], walkIn: true,  is247: true,  accent: '#0B4F9E' },
  { slug: 'emergency',          en: 'Emergency & Trauma Care',      ur: 'ایمرجنسی و ٹراما نگہداشت', descEn: '24/7 emergency services: acute trauma, cardiac care, urgent surgery.', descUr: 'چوبیس گھنٹے ایمرجنسی — شدید صدمہ، قلبی ہنگامی صورتحال، فوری نگہداشت۔', tagsEn: ['24/7', 'Trauma', 'Ambulance'],         tagsUr: ['۲۴/۷', 'ٹراما', 'ایمبولینس'],     walkIn: true,  is247: true,  accent: '#C8102E' },
  { slug: 'radiology',          en: 'Radiology & Imaging',          ur: 'ریڈیالوجی و امیجنگ',       descEn: 'Digital X-Ray, ultrasound Doppler, CT scan, MRI and specialized imaging.', descUr: 'ڈیجیٹل ایکس ریے، الٹراساؤنڈ، سی ٹی اسکین، ایم آر آئی۔',         tagsEn: ['X-Ray', 'Ultrasound', 'CT Scan'],   tagsUr: ['ایکس ریے', 'الٹراساؤنڈ'],        walkIn: false, is247: false, accent: '#0B4F9E' },
  { slug: 'obs-gynae',          en: 'Obstetrics & Gynaecology',     ur: 'زچگی و امراض نسواں',       descEn: 'Maternity care, ante-natal consultations, fetal monitoring and labor ward.', descUr: 'زچگی، قبل از پیدائش مشاورت، فیٹل مانیٹرنگ اور لیبر وارڈ۔',  tagsEn: ['Maternity', 'Antenatal', 'Labor'],  tagsUr: ['زچگی', 'قبل از پیدائش'],         walkIn: false, is247: false, accent: '#059669' },
  { slug: 'pain-clinic',        en: 'Pain Management Clinic',       ur: 'درد کا مخصوص کلینک',       descEn: 'Specialised management of chronic back pain, spine, and post-trauma conditions.', descUr: 'دائمی کمر درد، جوڑوں کا جدید علاج اور ریڑھ کی ہڈی کا طریقہ کار۔', tagsEn: ['Chronic Pain', 'Spine', 'Rehab'],   tagsUr: ['دائمی درد', 'ریڑھ کی ہڈی'],       walkIn: false, is247: false, accent: '#0B4F9E' },
  { slug: 'dental',             en: 'Dental Surgery & Oral Care',   ur: 'دانتوں کی جراحی و نگہداشت', descEn: 'General dentistry, oral surgery, dental implants, scaling and root canal.', descUr: 'دندان سازی، منہ کی جراحی، اسکیلنگ اور رُوٹ کنال۔',             tagsEn: ['Oral Surgery', 'Implants'],         tagsUr: ['دندان سازی', 'جراحی دہن'],       walkIn: true,  is247: false, accent: '#052E5C' },
]

export function ServicesSection({ locale }: ServicesSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu
  const [hospitalStatus, setHospitalStatus] = useState(() => getHospitalOperationalStatus())
  useEffect(() => { setHospitalStatus(getHospitalOperationalStatus()) }, [])

  return (
    <section className="py-10 sm:py-16 bg-[#FAFAF7] dark:bg-[#09090C] border-b border-[#E4E8EE] dark:border-zinc-800" aria-labelledby="services-heading">
      <div className="container-site">
        {/* Section header */}
        <div className={cn('mb-10 sm:mb-12 max-w-2xl', isRTL ? 'text-right' : 'text-left')}>
          <span className={cn('text-[10px] font-bold uppercase tracking-[0.12em] text-[#0B4F9E] dark:text-sky-400 block mb-2', isUrdu && 'font-urdu tracking-normal text-[10px]')}>
            {isUrdu ? 'ہماری خدمات' : 'Clinical Services'}
          </span>
          <h2
            id="services-heading"
            className={cn(
              'text-2xl sm:text-3xl font-bold text-[#0E1626] dark:text-white tracking-tight',
              isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
            )}
          >
            {isUrdu ? 'جامع اور جدید طبی خدمات' : 'Comprehensive clinical services'}
          </h2>
          <p className={cn('mt-2 max-w-lg text-neutral-500 dark:text-zinc-400 leading-relaxed', isUrdu ? 'font-urdu text-sm leading-[1.9]' : 'text-[0.9375rem]')}>
            {isUrdu
              ? 'ہماری سہولتوں میں تشخیصی اور علاجی خدمات چوبیس گھنٹے ایمرجنسی سپورٹ کے ساتھ دستیاب ہیں۔'
              : 'Diagnostic, surgical, and therapeutic services operated under rigorous patient-first clinical standards.'}
          </p>
        </div>

        {/* Service cards grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => {
            const open    = svc.is247 || hospitalStatus.isOpdOpen
            const statusEn = svc.is247 ? 'Open 24/7' : open ? 'OPD Open Now' : 'OPD Closed'
            const statusUr = svc.is247 ? '۲۴/۷ فعال'  : open ? 'او پی ڈی کھلی' : 'او پی ڈی بند'

            return (
              <Link
                key={svc.slug}
                href={locale === 'ur' ? `/ur/services/${svc.slug}` : `/services/${svc.slug}`}
                className="group block rounded-3xl"
              >
                <InteractiveTiltCard
                  maxTilt={4}
                  glowColor="rgba(11, 79, 158, 0.16)"
                  borderGlowColor="rgba(56, 189, 248, 0.45)"
                  className={cn(
                    'flex flex-col bg-white dark:bg-[#121216] rounded-3xl border border-[#E4E8EE] dark:border-zinc-800 overflow-hidden h-full',
                    'transition-all duration-300 hover:border-[#0B4F9E]/50 dark:hover:border-sky-500/50 shadow-xs hover:shadow-xl hover:-translate-y-1',
                    isRTL && 'text-right'
                  )}
                >
                  {/* Per-service accent top bar */}
                  <div
                    className="h-1 w-full shrink-0 group-hover:h-1.5 transition-all duration-300"
                    style={{ background: `linear-gradient(90deg, ${svc.accent} 0%, ${svc.accent}80 100%)` }}
                  />

                  <div className="p-5 sm:p-6 flex flex-col flex-1">
                    {/* Name row */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={cn('flex-1 min-w-0 font-bold text-[#0E1626] dark:text-white leading-snug group-hover:text-[#0B4F9E] dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all', isUrdu ? 'font-urdu text-base' : 'text-base sm:text-[1.0625rem]')}>
                        {isUrdu ? svc.ur : svc.en}
                      </h3>
                      <div className="h-7 w-7 rounded-full bg-slate-100 dark:bg-zinc-800 group-hover:bg-[#0B4F9E] text-slate-400 group-hover:text-white flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-105 group-hover:translate-x-0.5 shadow-xs">
                        <ArrowRight className={cn('h-3.5 w-3.5 transition-transform', isRTL && 'rotate-180')} aria-hidden />
                      </div>
                    </div>

                  {/* Description */}
                  <p className={cn('mt-2 text-neutral-500 line-clamp-2 leading-relaxed', isUrdu ? 'font-urdu text-xs sm:text-sm leading-[1.85]' : 'text-sm')}>
                    {isUrdu ? svc.descUr : svc.descEn}
                  </p>

                  {/* Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(isUrdu ? svc.tagsUr : svc.tagsEn).map((tag) => (
                      <span
                        key={tag}
                        className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0F4F8] text-neutral-600 border border-[#E4E8EE]', isUrdu && 'font-urdu text-[10px]')}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Flex spacer */}
                  <div className="flex-1" />

                  {/* Meta row */}
                  <div className="mt-4 pt-4 border-t border-[#F0F4F8] flex items-center justify-between text-xs">
                    {/* Walk-in */}
                    <div className="flex items-center gap-1.5 text-neutral-500">
                      <Clock className="h-3 w-3 text-neutral-400 shrink-0" aria-hidden />
                      <span className={cn('font-medium', isUrdu && 'font-urdu text-[11px]')}>
                        {svc.walkIn
                          ? (isUrdu ? 'بغیر اپوائنٹمنٹ' : 'Walk-in Welcome')
                          : (isUrdu ? 'اپوائنٹمنٹ درکار' : 'By Appointment')}
                      </span>
                    </div>

                    {/* Live status chip */}
                    <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-[10px]',
                      open
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/80'
                        : 'bg-neutral-100 dark:bg-zinc-800 text-neutral-500 dark:text-zinc-400 border border-neutral-200 dark:border-zinc-700'
                    )}>
                      {open ? (
                        <Activity className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 text-neutral-400 dark:text-zinc-500 shrink-0" />
                      )}
                      <span className={isUrdu ? 'font-urdu text-[10px]' : ''}>{isUrdu ? statusUr : statusEn}</span>
                    </div>
                  </div>
                </div>
              </InteractiveTiltCard>
            </Link>
          )
        })}
        </div>

        {/* View all */}
        <div className={cn('mt-8 flex', isRTL ? 'justify-start' : 'justify-end')}>
          <Link
            href={locale === 'ur' ? '/ur/services' : '/services'}
            className={cn('inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E4E8EE] hover:border-[#0B4F9E]/50 text-xs font-bold text-[#052E5C] hover:bg-[#F0F4F8] transition-all duration-200', isUrdu && 'font-urdu text-xs')}
          >
            <span>{isUrdu ? 'تمام خدمات دیکھیں' : 'View all services'}</span>
            <ArrowRight className={cn('h-3.5 w-3.5', isRTL && 'rotate-180')} />
          </Link>
        </div>
      </div>

      {/* Reuse the same keyframe defined in HeroSection */}
      <style>{`
        @keyframes heroPulseDot {
          0%,100%{opacity:1;transform:scale(1);}
          50%{opacity:0.3;transform:scale(0.7);}
        }
      `}</style>
    </section>
  )
}
