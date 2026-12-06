'use client'

import Link from 'next/link'
import { Phone, Mail, MapPin, Clock, ArrowRight, ShieldAlert, MessageSquare, Navigation } from 'lucide-react'
import { cn } from '@/lib/utils'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { InteractiveTiltCard } from '@/components/ui/InteractiveTiltCard'
import {
  useLiveStudioContent,
  pickStudioString,
  formatTelHref,
  resolveDoorstepCards,
  splitPhoneAndExt,
} from '@/lib/cms/live-studio-client'

interface ContactSectionProps { locale: string }

export function ContactSection({ locale }: ContactSectionProps) {
  const isUrdu = locale === 'ur'
  const isRTL  = isUrdu
  const lh = (href: string) => locale === 'ur' ? `/ur${href}` : href
  const studio = useLiveStudioContent()

  const emergencyNum = (typeof studio?.contactEmergencyPhone === 'string' && studio.contactEmergencyPhone.trim())
    || (typeof studio?.emergencyPhone === 'string' && studio.emergencyPhone.trim())
    || HOSPITAL_CONFIG.contacts.emergency.displayNumber
  const receptionNum = (typeof studio?.contactReceptionPhone === 'string' && studio.contactReceptionPhone.trim())
    || (typeof studio?.contactUan === 'string' && studio.contactUan.trim())
    || HOSPITAL_CONFIG.contacts.reception.displayNumber
  const diagnosticCard = resolveDoorstepCards(studio).find((c) => c.id === 'diagnostic')
  const { phone: diagPhoneOnly, ext: diagExt } = splitPhoneAndExt(diagnosticCard?.phone)
  const diagNum = diagPhoneOnly || HOSPITAL_CONFIG.contacts.diagnostics.displayNumber
  const whatsappNum = (typeof studio?.contactWhatsApp === 'string' && studio.contactWhatsApp.trim())
    || HOSPITAL_CONFIG.contacts.whatsapp.displayNumber
  const emailDisplay = (typeof studio?.contactEmail === 'string' && studio.contactEmail.trim())
    || 'info@alkhidmatraazi.com'
  const addressDisplay = pickStudioString(
    studio,
    'contactAddressEn',
    'contactAddressUr',
    isUrdu,
    isUrdu ? '۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی' : '24-B-1, Chandni Chowk, Satellite Town, Rawalpindi'
  )
  const mapsUrl = (typeof studio?.contactGoogleMapsUrl === 'string' && studio.contactGoogleMapsUrl.trim())
    || 'https://maps.google.com/?q=Alkhidmat+Raazi+Hospital+Rawalpindi'
  const opdHoursDisplay = pickStudioString(
    studio,
    'contactOpdHoursEn',
    'contactOpdHoursUr',
    isUrdu,
    isUrdu ? 'پیر تا ہفتہ · ۸ تا ۱۰' : 'Mon – Sat · 8 AM – 10 PM'
  )

  const lines = [
    {
      labelEn: '24/7 Emergency & Ambulance',
      labelUr: 'چوبیس گھنٹے ایمرجنسی',
      number:  emergencyNum,
      dial:    formatTelHref(emergencyNum).replace(/^tel:/, ''),
      hoursEn: 'Always open · 7 days',
      hoursUr: '۲۴ گھنٹے، ساتوں دن',
      emergency: true,
    },
    {
      labelEn: 'Reception & UAN Helpline',
      labelUr: 'استقبالیہ و او پی ڈی',
      number:  receptionNum,
      dial:    formatTelHref(receptionNum).replace(/^tel:/, ''),
      hoursEn: opdHoursDisplay,
      hoursUr: opdHoursDisplay,
      emergency: false,
    },
    {
      labelEn: 'Diagnostic Lab & Imaging',
      labelUr: 'تشخیصی لیب و ایکسرے',
      number:  diagExt ? `${diagNum} (${diagExt})` : diagNum,
      dial:    formatTelHref(diagNum).replace(/^tel:/, ''),
      hoursEn: 'Lab: 24/7 · Imaging: 8 AM – 10 PM',
      hoursUr: 'لیب: ۲۴ گھنٹے · امیجنگ: ۸ تا ۱۰',
      emergency: false,
    },
    {
      labelEn: 'WhatsApp Patient Support',
      labelUr: 'واٹس ایپ مریض رہنمائی',
      number:  whatsappNum,
      dial:    formatTelHref(whatsappNum).replace(/^tel:/, ''),
      hoursEn: 'Online · Typically fast replies',
      hoursUr: 'آن لائن · فوری جواب',
      emergency: false,
    },
  ]

  return (
    <section
      className="py-10 sm:py-16 bg-white border-b border-[#E4E8EE]"
      aria-label={isUrdu ? 'ہسپتال رابطہ' : 'Contact & Assistance'}
    >
      <div className="container-site">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">

          {/* Left — editorial column */}
          <div className={cn('lg:col-span-4 flex flex-col', isRTL && 'text-right items-end')}>
            <span className={cn('inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B4F9E] mb-3', isUrdu && 'font-urdu tracking-normal')}>
              <span className="h-px w-5 bg-[#0B4F9E] inline-block" />
              {isUrdu ? 'رابطہ و رہنمائی' : 'Contact & Help'}
            </span>
            <h2
              className={cn(
                'text-3xl sm:text-4xl font-bold text-[#0E1626] tracking-tight leading-tight',
                isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl leading-[1.7]' : 'font-heading'
              )}
            >
              {isUrdu ? 'ہم سے رابطہ کریں' : 'Official Contacts'}
            </h2>
            <p className={cn('text-[0.9375rem] text-neutral-500 mt-3 leading-relaxed max-w-sm', isUrdu && 'font-urdu text-sm leading-relaxed')}>
              {isUrdu
                ? 'ہسپتال استقبالیہ، ایمرجنسی، لیب اور او پی ڈی کے تصدیق شدہ سرکاری فون نمبرز۔'
                : 'Verified direct hospital telephone lines. All numbers audited quarterly.'}
            </p>

            {/* Address card — premium */}
            <div className="group relative mt-7 w-full p-6 rounded-3xl bg-[#FAFAF7] border border-[#E4E8EE] space-y-5 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300">
              <div className="flex items-start gap-3.5 relative z-10">
                <div className="h-9 w-9 rounded-xl bg-[#F0F4F8] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-blue-100 transition-all duration-200">
                  <MapPin className="h-4 w-4 text-[#0B4F9E]" />
                </div>
                <div className={isRTL ? 'text-right' : ''}>
                  <span className={cn('block text-xs font-bold text-[#0E1626] mb-1', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu ? 'مرکزی کیمپس' : 'Main Campus'}
                  </span>
                  <span className={cn('text-xs text-neutral-500 leading-relaxed', isUrdu && 'font-urdu text-xs')}>
                    {addressDisplay}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3.5 relative z-10">
                <div className="h-9 w-9 rounded-xl bg-[#F0F4F8] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-blue-100 transition-all duration-200">
                  <Mail className="h-4 w-4 text-[#0B4F9E]" />
                </div>
                <div className={isRTL ? 'text-right' : ''}>
                  <span className={cn('block text-xs font-bold text-[#0E1626] mb-1', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu ? 'باضابطہ ای میل' : 'Official Email'}
                  </span>
                  <a href={`mailto:${emailDisplay}`} className="text-xs font-mono text-[#0B4F9E] hover:underline">
                    {emailDisplay}
                  </a>
                </div>
              </div>

              {/* Divider + actions */}
              <div className="pt-4 border-t border-[#E4E8EE] flex items-center gap-3 flex-wrap relative z-10">
                <Link href={lh('/contact')}
                  className={cn('text-xs font-bold text-[#052E5C] hover:text-[#0B4F9E] inline-flex items-center gap-1.5 transition-colors', isUrdu && 'font-urdu text-xs')}>
                  <span>{isUrdu ? 'مکمل رابطہ صفحہ' : 'Full Directory'}</span>
                  <ArrowRight className={cn('h-3 w-3', isRTL && 'rotate-180')} />
                </Link>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                  className="text-[11px] text-neutral-400 hover:text-[#052E5C] flex items-center gap-1 transition-colors ms-auto">
                  <Navigation className="h-3 w-3" /><span>Directions</span>
                </a>
              </div>
            </div>

            {/* Feedback Button */}
            <Link
              href={lh('/feedback')}
              className={cn(
                'mt-5 inline-flex items-center px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 font-bold text-xs hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all shadow-2xs active:scale-95',
                isUrdu && 'font-urdu text-xs'
              )}
            >
              <span>{isUrdu ? 'فیڈبیک' : 'Feedback'}</span>
            </Link>
          </div>

          {/* Right: Phone directory — 2×2 grid */}
          <div className="lg:col-span-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {lines.map((line, idx) => (
                <InteractiveTiltCard
                  key={idx}
                  maxTilt={5}
                  glowColor={line.emergency ? 'rgba(200, 16, 46, 0.28)' : 'rgba(11, 79, 158, 0.22)'}
                  borderGlowColor={line.emergency ? 'rgba(239, 68, 68, 0.75)' : 'rgba(56, 189, 248, 0.6)'}
                  className={cn(
                    'relative p-6 rounded-3xl border flex flex-col justify-between overflow-hidden transition-all duration-300 shadow-xs hover:shadow-xl',
                    line.emergency
                      ? 'bg-[#FEF2F2] border-red-200/70 hover:shadow-[0_8px_32px_rgba(200,16,46,0.18)]'
                      : 'bg-[#FAFAF7] border-[#E4E8EE] hover:bg-white hover:border-neutral-300 hover:shadow-[0_8px_28px_rgba(5,46,92,0.12)]',
                    isRTL && 'text-right'
                  )}
                >
                  {/* Subtle accent top stripe */}
                  <div
                    className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{ background: line.emergency ? '#C8102E' : '#0B4F9E', opacity: 0.6 }}
                    aria-hidden
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={cn(
                        'text-xs font-bold',
                        line.emergency ? 'text-[#C8102E]' : 'text-[#052E5C]',
                        isUrdu && 'font-urdu text-xs'
                      )}>
                        {isUrdu ? line.labelUr : line.labelEn}
                      </span>
                      <div className={cn(
                        'h-8 w-8 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-all duration-200',
                        line.emergency ? 'bg-red-100 text-[#C8102E]' : 'bg-[#F0F4F8] text-[#0B4F9E]'
                      )}>
                        {line.emergency
                          ? <ShieldAlert className="h-4 w-4" />
                          : <Phone className="h-3.5 w-3.5" />}
                      </div>
                    </div>

                    <div dir="ltr" className={cn(
                      'font-mono text-2xl font-bold my-3 tracking-tight',
                      line.emergency ? 'text-[#C8102E]' : 'text-[#0E1626]'
                    )}>
                      {line.number}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className={isUrdu ? 'font-urdu text-[11px]' : ''}>{isUrdu ? line.hoursUr : line.hoursEn}</span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-black/[0.06] relative z-10">
                    <a href={`tel:${line.dial}`}
                      className={cn(
                        'w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]',
                        line.emergency
                          ? 'bg-[#C8102E] hover:bg-[#E01E3C] text-white shadow-md hover:shadow-[0_0_24px_rgba(224,30,60,0.7)] btn-shine'
                          : 'bg-[#0B4F9E] hover:bg-[#1A6ED8] text-white shadow-md hover:shadow-[0_0_26px_rgba(26,110,216,0.75)] btn-shine',
                        isUrdu && 'font-urdu text-xs'
                      )}>
                      <Phone className="h-3.5 w-3.5 group-hover:animate-pulse" />
                      <span>{isUrdu ? 'ابھی کال کریں' : 'Call Now'}</span>
                    </a>
                  </div>
                </InteractiveTiltCard>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
