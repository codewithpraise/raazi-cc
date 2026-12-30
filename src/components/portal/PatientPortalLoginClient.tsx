'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ShieldCheck, Lock, User, KeyRound, Smartphone,
  ArrowRight, CheckCircle2, AlertCircle, FileText,
  Calendar, Pill, ExternalLink, HelpCircle, Loader2,
  ChevronLeft, Sparkles, Building2, Stethoscope
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface PatientPortalLoginClientProps {
  locale: string
}

type TabType = 'patient' | 'staff'
type AuthMode = 'password' | 'otp'

export function PatientPortalLoginClient({ locale }: PatientPortalLoginClientProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const localizedHref = (href: string) => (locale === 'ur' ? `/ur${href}` : href)

  const [activeTab, setActiveTab] = useState<TabType>('patient')
  const [authMode, setAuthMode] = useState<AuthMode>('password')

  // Form inputs
  const [identifier, setIdentifier] = useState('')
  const [secret, setSecret] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Pre-fill demo credentials
  const handleQuickDemoFill = (type: 'patient' | 'staff') => {
    setActiveTab(type)
    setErrorMessage(null)
    if (type === 'patient') {
      setIdentifier('RZ-2024-8841')
      setSecret('••••••••')
    } else {
      setIdentifier('DR-UZ-504')
      setSecret('••••••••')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!identifier.trim()) {
      setErrorMessage(
        isUrdu
          ? 'براہ کرم اپنا ایم آر نمبر، شناختی کارڈ یا فون نمبر درج فرمائیں۔'
          : 'Please enter your MR Number, CNIC, or Mobile Number.'
      )
      return
    }

    if (!secret.trim()) {
      setErrorMessage(
        isUrdu
          ? 'براہ کرم اپنا پاس ورڈ یا او ٹی پی درج فرمائیں۔'
          : 'Please enter your password or verification code.'
      )
      return
    }

    setIsLoading(true)

    // Simulate verification with Raazi HMIS
    setTimeout(() => {
      setIsLoading(false)
      setIsSuccess(true)
    }, 1100)
  }

  const handleSignOut = () => {
    setIsSuccess(false)
    setIdentifier('')
    setSecret('')
  }

  return (
    <div className="bg-[#FAFAF7] dark:bg-[#09090C] text-neutral-900 dark:text-zinc-100 min-h-screen pt-4 pb-16 border-b border-[#E4E8EE] dark:border-zinc-800">
      <div className="container-site max-w-4xl mx-auto px-4">

        {/* Back Link & Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href={localizedHref('/portal')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-[#0061af] dark:hover:text-sky-400 transition-colors"
          >
            <ChevronLeft className={cn('w-4 h-4', isUrdu && 'rotate-180')} />
            <span>{isUrdu ? 'واپس پیشنٹ پورٹل' : 'Back to Patient Portal'}</span>
          </Link>

          <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
            HMIS v4.8 · SSL 256-Bit
          </span>
        </div>

        {/* Main Login Card */}
        <div className="bg-white dark:bg-[#121216] rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-xl overflow-hidden max-w-xl mx-auto">
          
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0B4F9E] via-[#0061af] to-sky-700 p-6 sm:p-8 text-white relative overflow-hidden text-center">
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-sky-100 text-[11px] font-semibold mb-3">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
                <span>{isUrdu ? 'رازی تصدیق شدہ سکیور پورٹل' : 'Secure Hospital Portal'}</span>
              </div>

              <h1 className={cn('text-2xl sm:text-3xl font-extrabold tracking-tight', isUrdu ? 'font-urdu-heading text-2xl sm:text-3xl' : 'font-heading')}>
                {isUrdu ? 'الخدمت رازی پیشنٹ لاگ ان' : 'Raazi Hospital Patient Portal'}
              </h1>

              <p className={cn('mt-2 text-xs sm:text-sm text-sky-100/90 leading-relaxed max-w-md mx-auto', isUrdu && 'font-urdu text-xs')}>
                {isUrdu
                  ? 'اپنی تشخیصی رپورٹس، ڈاکٹر اپوائنٹمنٹس اور ہوم سروسز کے لیے لاگ ان فرمائیں۔'
                  : 'Access your electronic medical records, diagnostic test results, and specialist consultation appointments.'}
              </p>
            </div>
          </div>

          {/* If successfully authenticated in mock mode */}
          {isSuccess ? (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-3.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className={cn('text-sm font-bold text-emerald-900 dark:text-emerald-200', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'خوش آمدید! آپ کامیابی سے لاگ ان ہو چکے ہیں' : 'Authentication Successful — Welcome!'}
                  </h3>
                  <p className={cn('text-xs text-emerald-700 dark:text-emerald-300/90 mt-0.5', isUrdu && 'font-urdu text-xs')}>
                    {isUrdu
                      ? 'الخدمت رازی ہسپتال راولپنڈی ہاسپٹل انفارمیشن سسٹم میں آپ کا ریکارڈ فعال ہے۔'
                      : 'Your record is verified and active on Al-Khidmat Raazi Hospital HMIS.'}
                  </p>
                </div>
              </div>

              {/* Patient Record Snapshot */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0061af]/10 text-[#0061af] dark:text-sky-400 flex items-center justify-center font-bold text-sm">
                      MB
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {isUrdu ? 'محمد بلال' : 'Muhammad Bilal'}
                      </h4>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                        MR #: {identifier || 'RZ-2024-8841'} · Blood: B+
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Active Patient
                  </span>
                </div>

                {/* Quick Dashboard Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400" />
                      <span>{isUrdu ? 'آئندہ اپائنٹمنٹ' : 'Next Appointment'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300">
                      Assoc. Prof. Dr. Usman Zafar
                    </p>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-0.5">
                      OPD Room 12 · Confirmed
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white mb-1">
                      <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{isUrdu ? 'تازہ ترین رپورٹ' : 'Latest Lab Report'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300">
                      Complete Blood Picture (CBC)
                    </p>
                    <span className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold block mt-0.5">
                      Ready for Download (PDF)
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 pt-2">
                <a
                  href="http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-awwwards-primary w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                >
                  <FileText className="w-4 h-4" />
                  <span>{isUrdu ? 'باضابطہ لیب رپورٹ سرور کھولیں' : 'Open Official Diagnostic Server'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  {isUrdu ? 'سائن آؤٹ کریں' : 'Sign Out / Switch Account'}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">

              {/* Persona Tabs: Patient vs Hospital Staff */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/60">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('patient')
                    setErrorMessage(null)
                  }}
                  className={cn(
                    'py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer',
                    activeTab === 'patient'
                      ? 'bg-white dark:bg-zinc-900 text-[#0061af] dark:text-sky-400 shadow-sm'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'مریض پورٹل' : 'Patient Portal'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('staff')
                    setErrorMessage(null)
                  }}
                  className={cn(
                    'py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer',
                    activeTab === 'staff'
                      ? 'bg-white dark:bg-zinc-900 text-[#0061af] dark:text-sky-400 shadow-sm'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'ڈاکٹرز و عملہ' : 'Consultants & Staff'}</span>
                </button>
              </div>

              {/* Quick Demo Pre-fill Pill */}
              <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-blue-50/70 dark:bg-sky-950/40 border border-blue-200/60 dark:border-sky-800/40">
                <div className="flex items-center gap-1.5 text-[#0061af] dark:text-sky-300 font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{isUrdu ? 'تجرباتی اکاؤنٹ' : 'Preview Demo:'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemoFill(activeTab)}
                  className="font-bold text-[11px] text-[#0061af] dark:text-sky-300 hover:underline cursor-pointer bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-md border border-blue-200 dark:border-sky-700 shadow-2xs active:scale-95 transition-all"
                >
                  {isUrdu ? 'ڈیمو معلومات درج کریں' : 'Auto-Fill Demo Account'}
                </button>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Identifier Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                    {activeTab === 'patient'
                      ? (isUrdu ? 'ایم آر نمبر، شناختی کارڈ یا موبائل نمبر' : 'MR Number / Mobile Number / CNIC')
                      : (isUrdu ? 'کنسلٹنٹ یا سٹاف آئی ڈی' : 'Staff ID / Hospital Email')}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      {activeTab === 'patient' ? <Smartphone className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={
                        activeTab === 'patient'
                          ? (isUrdu ? 'مثال: RZ-2024-8841 یا 0300-1234567' : 'e.g. RZ-2024-8841 or 0300-1234567')
                          : 'e.g. DR-UZ-504 or staff@alkhidmatraazi.com'
                      }
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0061af] focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Secret Input (Password or OTP) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                      {authMode === 'password'
                        ? (isUrdu ? 'پاس ورڈ' : 'Password')
                        : (isUrdu ? '۶ ہندسوں کا او ٹی پی پن' : '6-Digit OTP Code')}
                    </label>

                    {activeTab === 'patient' && (
                      <button
                        type="button"
                        onClick={() => setAuthMode(authMode === 'password' ? 'otp' : 'password')}
                        className="text-[11px] font-semibold text-[#0061af] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        {authMode === 'password'
                          ? (isUrdu ? 'او ٹی پی پن سے لاگ ان کریں' : 'Login via SMS OTP')
                          : (isUrdu ? 'پاس ورڈ استعمال کریں' : 'Login via Password')}
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0061af] focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Submit CTA */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn-awwwards-primary w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-98 disabled:opacity-75"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{isUrdu ? 'تصدیق جاری ہے...' : 'Verifying Record...'}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>{isUrdu ? 'پورٹل لاگ ان کریں' : 'Sign In to Portal'}</span>
                        <ArrowRight className={cn('w-4 h-4', isUrdu && 'rotate-180')} />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Help & Support Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
                  <span>
                    {isUrdu
                      ? 'ایم آر نمبر بھول گئے؟ ہیلپ ڈیسک:'
                      : 'Need help finding your MR #?'}
                  </span>
                </div>
                <a
                  href="tel:051111122333"
                  className="font-mono font-bold text-slate-700 dark:text-zinc-200 hover:text-[#0061af] dark:hover:text-sky-400 transition-colors"
                >
                  051-111-122-333
                </a>
              </div>

            </div>
          )}

        </div>

        {/* Security & Confidentiality Notice */}
        <div className="mt-8 text-center max-w-lg mx-auto">
          <p className="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">
            {isUrdu
              ? 'الخدمت رازی ہسپتال راولپنڈی کے تمام میڈیکل ریکارڈز، لیب ٹیسٹس اور ڈاکٹر کنسلٹیشنز طبی رازداری اور پنجاب ہیلتھ کیئر کمیشن کے ضوابط کے تحت محفوظ ہیں۔'
              : 'All medical records and test results are confidential and protected under Healthcare Commission privacy standards.'}
          </p>
        </div>

      </div>
    </div>
  )
}
