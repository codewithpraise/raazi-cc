'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useTranslations, useLocale } from 'next-intl'
import { Phone, Mail, MapPin, Heart, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'
import { localeConfig } from '@/i18n/request'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { useLiveStudioContent, pickStudioString, formatTelHref } from '@/lib/cms/live-studio-client'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const t      = useTranslations('footer')
  const tnav   = useTranslations('nav')
  const locale = useLocale()
  const isUrdu = locale === 'ur'
  const isRTL  = localeConfig[locale as 'en' | 'ur']?.dir === 'rtl'
  const studio = useLiveStudioContent()

  const missionText = pickStudioString(
    studio,
    'footerMissionEn',
    'footerMissionUr',
    isUrdu,
    isUrdu
      ? 'معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا'
      : 'To provide quality healthcare services at an affordable cost (not for profit)'
  )
  const visionText = pickStudioString(
    studio,
    'footerVisionEn',
    'footerVisionUr',
    isUrdu,
    isUrdu
      ? 'اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔'
      : 'A Hospital with excellent professional services to community in accordance with the principles of Islam.'
  )
  const phoneDisplay =
    (typeof studio?.contactUan === 'string' && studio.contactUan.trim()) ||
    (typeof studio?.emergencyPhone === 'string' && studio.emergencyPhone.trim()) ||
    '051-111-122-333'
  const emailDisplay =
    (typeof studio?.contactEmail === 'string' && studio.contactEmail.trim()) ||
    HOSPITAL_CONFIG.contacts.email.general
  const addressDisplay = pickStudioString(
    studio,
    'contactAddressEn',
    'contactAddressUr',
    isUrdu,
    isUrdu
      ? '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی'
      : '25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi'
  )
  const hmisLabUrl =
    (typeof studio?.hmisLabUrl === 'string' && studio.hmisLabUrl.trim()) ||
    'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx'
  const socialFb = (typeof studio?.socialFacebook === 'string' && studio.socialFacebook.trim()) || HOSPITAL_CONFIG.socialLinks.facebook
  const socialFbDiag = (typeof studio?.socialFacebookDiagnostic === 'string' && studio.socialFacebookDiagnostic.trim()) || HOSPITAL_CONFIG.socialLinks.facebookDiagnostic
  const socialIg = (typeof studio?.socialInstagram === 'string' && studio.socialInstagram.trim()) || HOSPITAL_CONFIG.socialLinks.instagram
  const socialYt = (typeof studio?.socialYoutube === 'string' && studio.socialYoutube.trim()) || HOSPITAL_CONFIG.socialLinks.youtube
  const socialLi = (typeof studio?.socialLinkedin === 'string' && studio.socialLinkedin.trim()) || HOSPITAL_CONFIG.socialLinks.linkedin
  const socialTt = (typeof studio?.socialTiktok === 'string' && studio.socialTiktok.trim()) || HOSPITAL_CONFIG.socialLinks.tiktok

  const localizedHref = (href: string) =>
    locale === 'ur' ? `/ur${href}` : href

  const fontClass = locale === 'ur' ? 'font-urdu' : ''
  const textSize  = locale === 'ur' ? 'text-urdu-sm' : 'text-sm'
  const headingSize = locale === 'ur' ? 'text-urdu-base font-bold' : 'text-sm font-semibold uppercase tracking-wider'

  return (
    <footer
      className="relative bg-[#0A1628] text-white overflow-hidden"
      role="contentinfo"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div style={{ background: 'radial-gradient(ellipse 80% 50% at 0% 100%, rgba(11,79,158,0.15) 0%, transparent 60%)' }} className="absolute inset-0" />
        <div style={{ background: 'radial-gradient(ellipse 60% 40% at 100% 0%, rgba(11,79,158,0.1) 0%, transparent 60%)' }} className="absolute inset-0" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize: '48px 48px' }}
        />
      </div>

      {/* Main footer */}
      <div className="relative z-10 container-site py-14 sm:py-16">
        <div className={cn(
          'grid gap-10',
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
          isRTL && 'text-right'
        )}>
          {/* Brand column: Mission & Vision */}
          <div className="lg:col-span-1">
            {/* Logo */}
            <Link href={localizedHref('/')} className="inline-flex items-center gap-3.5 group">
              <div className="h-14 w-14 rounded-2xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xl border border-white/20 group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                <Image
                  src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                  alt="Al-Khidmat Raazi Hospital Logo"
                  className="h-full w-full object-contain"
                  width={56}
                  height={56}
                  priority
                  unoptimized
                />
              </div>
              <div className={isRTL ? 'text-right' : ''}>
                <div className={cn('font-bold text-white text-lg leading-tight tracking-tight', locale === 'ur' ? 'font-urdu-heading text-xl leading-snug' : 'font-heading')}>
                  {locale === 'ur' ? 'الخدمت رازی ہسپتال' : 'Al-Khidmat Raazi Hospital'}
                </div>
                <div className={cn('text-sky-400 font-semibold leading-tight mt-0.5', locale === 'ur' ? 'font-urdu text-xs' : 'text-[11px] uppercase tracking-wider')}>
                  {locale === 'ur' ? 'راولپنڈی · غیر منافع بخش طبی خدمت' : 'Rawalpindi · Not-for-Profit Healthcare'}
                </div>
              </div>
            </Link>

            {/* Exact Footer Mission & Vision */}
            <div className="mt-5 space-y-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block font-mono">
                  {locale === 'ur' ? 'مشن // MISSION' : 'MISSION'}
                </span>
                <p className={cn('text-xs text-neutral-300 leading-relaxed mt-0.5', fontClass)}>
                  {missionText}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block font-mono">
                  {locale === 'ur' ? 'ویژن // VISION' : 'VISION'}
                </span>
                <p className={cn('text-xs text-neutral-300 leading-relaxed mt-0.5', fontClass)}>
                  {visionText}
                </p>
              </div>
            </div>

            {/* Social links */}
            <div className={cn('mt-6 flex items-center gap-2.5 flex-wrap', isRTL && 'justify-end')}>
              <a
                href={socialFb}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-[#0061af] flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="Facebook"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a
                href={socialFbDiag}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-[#0061af] flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="Raazi Diagnostic Facebook"
                title="Raazi Diagnostic Facebook"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a
                href={socialIg}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-[#d0231a] flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="Instagram"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>
              <a
                href={socialYt}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-[#d0231a] flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="YouTube Channel"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
              <a
                href={socialLi}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-[#0077b5] flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="LinkedIn"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                </svg>
              </a>
              <a
                href={socialTt}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile-surface h-8 w-8 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 flex items-center justify-center transition-all duration-200 text-neutral-300 hover:text-white hover:shadow-xs active:scale-95"
                aria-label="TikTok"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Quick links: Removed Departments and Impact Reports; Renamed News -> News and Articles */}
          <div>
            <h3 className={cn('mb-4 text-white', headingSize, fontClass)}>
              {t('quickLinks')}
            </h3>
            <ul className="space-y-2.5" role="list">
              {[
                { href: '/doctors',    label: tnav('doctors') },
                { href: '/services',   label: tnav('services') },
                { href: '/doctor-timings', label: locale === 'ur' ? 'ڈاکٹرز کے اوقات' : 'Doctor Timings' },
                { href: '/gallery',    label: locale === 'ur' ? 'طبی گیلری' : 'Clinical Gallery' },
                { href: '/licenses',   label: locale === 'ur' ? 'لائسنس و منظوری' : 'Licenses & Accreditations' },
                { href: '/locations',  label: tnav('locations') },
                { href: '/about',      label: tnav('about') },
                { href: '/career',     label: locale === 'ur' ? 'کیریئر' : 'Career' },
                { href: '/news',       label: locale === 'ur' ? 'خبریں اور مضامین' : 'News and Articles' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={localizedHref(href)}
                    className={cn(
                      'text-neutral-400 hover:text-white transition-all duration-200',
                      isRTL ? 'hover:-translate-x-1' : 'hover:translate-x-1',
                      textSize, fontClass,
                      'inline-flex items-center gap-1.5'
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Patient: Feedback button directly below Appointments; removed Complaints row */}
          <div>
            <h3 className={cn('mb-4 text-white', headingSize, fontClass)}>
              {t('patients')}
            </h3>
            <ul className="space-y-2.5" role="list">
              {[
                { href: '/appointments',        label: locale === 'ur' ? 'اپوائنٹمنٹ' : 'Appointments' },
                { href: '/feedback',            label: locale === 'ur' ? 'مریضوں کی رائے / فیڈبیک' : 'Feedback' },
                { href: '/patient-guide',       label: tnav('patientGuide') },
                { href: '/legal/patient-rights',label: locale === 'ur' ? 'مریض کے حقوق' : 'Patient Rights' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={localizedHref(href)}
                    className={cn(
                      'text-neutral-400 hover:text-white transition-all duration-200',
                      isRTL ? 'hover:-translate-x-1' : 'hover:translate-x-1',
                      textSize, fontClass,
                      'inline-flex items-center gap-1.5'
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={hmisLabUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'text-sky-400 hover:text-sky-300 font-medium transition-all duration-200 inline-flex items-center gap-1.5',
                    isRTL ? 'hover:-translate-x-1' : 'hover:translate-x-1',
                    textSize, fontClass
                  )}
                  title={locale === 'ur' ? 'باضابطہ آن لائن لیب رپورٹ پورٹل' : 'Official Online Lab Report Portal'}
                >
                  <span>{locale === 'ur' ? 'آن لائن لیب رپورٹس پورٹل ↗' : 'Online Lab Reports ↗'}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Connect / Contact info: Removed Support Raazi button */}
          <div>
            <h3 className={cn('mb-4 text-white', headingSize, fontClass)}>
              {t('connect')}
            </h3>
            <ul className="space-y-3" role="list">
              <li>
                <a
                  href={formatTelHref(phoneDisplay)}
                  className="btn-tactile-surface flex items-start gap-2.5 text-neutral-400 hover:text-white transition-colors duration-200"
                >
                  <Phone className="h-4 w-4 mt-0.5 shrink-0 text-sky-400" aria-hidden />
                  <div>
                    <div className={cn(textSize, fontClass, 'font-medium text-white')}>
                      <span className="text-[11px] text-neutral-400 block mb-0.5">{locale === 'ur' ? 'ہمیں کال کریں:' : 'Call Us:'}</span>
                      <span dir="ltr" className="font-sans font-bold inline-block text-white text-base tracking-wide">
                        {phoneDisplay}
                      </span>
                    </div>
                    <div className={cn('text-xs text-neutral-500 mt-0.5', fontClass)}>
                      {locale === 'ur' ? 'مرکزی ہیلپ لائن / ۲۴ گھنٹے ایمرجنسی' : 'UAN Helpline / 24/7 Emergency'}
                    </div>
                  </div>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${emailDisplay}`}
                  className="flex items-start gap-2.5 text-neutral-400 hover:text-white transition-colors duration-200"
                >
                  <Mail className="h-4 w-4 mt-0.5 shrink-0 text-sky-400" aria-hidden />
                  <span className={cn(textSize, fontClass, 'break-all')}>
                    {emailDisplay}
                  </span>
                </a>
              </li>
              <li>
                <Link
                  href={localizedHref('/locations')}
                  className="flex items-start gap-2.5 text-neutral-400 hover:text-white transition-colors duration-200"
                >
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-sky-400" aria-hidden />
                  <div>
                    <div className={cn(textSize, fontClass, 'font-medium text-white')}>
                      {locale === 'ur' ? 'ہمارا پتہ (ہسپتال بلاکس و نقشہ جات)' : 'Our Location & Campus Map'}
                    </div>
                    <div className={cn('text-xs text-neutral-400 mt-0.5', fontClass)}>
                      {addressDisplay}
                    </div>
                  </div>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative z-10 border-t border-white/[0.08]">
        {/* Legal links row */}
        <div className="container-site pt-5 pb-3 flex items-center flex-wrap gap-3 justify-center sm:justify-start">
          {[
            { href: '/legal/privacy',            label: locale === 'ur' ? 'رازداری'      : 'Privacy' },
            { href: '/legal/terms',              label: locale === 'ur' ? 'شرائط'        : 'Terms' },
            { href: '/legal/medical-disclaimer', label: locale === 'ur' ? 'طبی ڈس کلیمر': 'Medical Disclaimer' },
            { href: '/legal/patient-rights',     label: locale === 'ur' ? 'مریض حقوق'   : 'Patient Rights' },
            { href: '/legal/complaints',         label: locale === 'ur' ? 'شکایات'      : 'Complaints' },
            { href: '/legal/accessibility',      label: locale === 'ur' ? 'رسائی'       : 'Accessibility' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={localizedHref(href)}
              className={cn('text-neutral-500 hover:text-neutral-300 transition-colors duration-150 text-[11px]', fontClass)}
            >
              {label}
            </Link>
          ))}
        </div>
        {/* Copyright + trust */}
        <div className="container-site pb-20 sm:pb-16 lg:pb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className={cn('text-neutral-500 text-xs text-center sm:text-start', fontClass)}>
            {t('copyright', { year: CURRENT_YEAR })}
          </p>
          <div className="flex items-center gap-4 flex-wrap justify-center sm:pe-24 lg:pe-28">
            <Link
              href={localizedHref('/licenses')}
              className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-neutral-400 hover:text-white text-[11px] transition-colors', fontClass)}
            >
              <Shield className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
              <span>{t('phcLicensed')}</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
