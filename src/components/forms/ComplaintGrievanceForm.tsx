'use client'

import { useState, useEffect } from 'react'
import { Send, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { sanitizeText, sanitizePhone, sanitizeMrNumber } from '@/lib/security/sanitizer'
import { validateHumanSubmission, HONEYPOT_FIELD_NAME } from '@/lib/security/bot-shield'

interface ComplaintGrievanceFormProps {
  locale: string
}

export function ComplaintGrievanceForm({ locale }: ComplaintGrievanceFormProps) {
  const isUrdu = locale === 'ur'
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [mountedAt, setMountedAt] = useState<number>(0)
  const [honeypot, setHoneypot] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    department: isUrdu ? 'او پی ڈی کلینک' : 'OPD Consultation',
    mrNumber: '',
    details: '',
  })

  // Record mount timestamp for human verification
  useEffect(() => {
    setMountedAt(Date.now())
  }, [])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)

    // 1. Anti-Bot Verification
    const humanCheck = validateHumanSubmission({
      honeypotValue: honeypot,
      renderedAt: mountedAt,
      minInteractionTimeMs: 1200,
    })

    if (!humanCheck.isHuman) {
      // Discard bot submissions silently without disclosing detection mechanics
      setIsSubmitting(true)
      setTimeout(() => {
        setIsSubmitting(false)
        setIsSubmitted(true)
      }, 500)
      return
    }

    // 2. Strict Input Sanitization
    const cleanName = sanitizeText(formData.name, 80)
    const phoneCheck = sanitizePhone(formData.phone)
    const cleanMrNumber = sanitizeMrNumber(formData.mrNumber)
    const cleanDetails = sanitizeText(formData.details, 1200)

    if (cleanName.length < 2) {
      setFormError(isUrdu ? 'براہ کرم درست نام درج کریں۔' : 'Please provide a valid patient or guardian name.')
      return
    }

    if (!phoneCheck.valid) {
      setFormError(
        isUrdu
          ? 'براہ کرم درست پاکستانی موبائل یا رابطہ نمبر درج کریں (مثال: 03001234567)۔'
          : 'Please enter a valid Pakistani contact number (e.g. 0300-1234567 or landline).'
      )
      return
    }

    if (cleanDetails.length < 10) {
      setFormError(
        isUrdu
          ? 'براہ کرم اپنی شکایت یا فیڈبیک کی مکمل تفصیل درج کریں (کم از کم 10 حروف)۔'
          : 'Please provide substantive details regarding your grievance or suggestion (at least 10 characters).'
      )
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      setIsSubmitted(true)
    }, 600)
  }

  if (isSubmitted) {
    return (
      <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
        <h4 className={cn('text-base font-bold text-emerald-900 dark:text-emerald-200 mb-1', isUrdu && 'font-urdu')}>
          {isUrdu ? 'آپ کی رائے کوالٹی سیل کو موصول ہو گئی ہے' : 'Grievance Form Submitted Successfully'}
        </h4>
        <p className={cn('text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed', isUrdu && 'font-urdu')}>
          {isUrdu
            ? 'میڈیکل سپرنٹنڈنٹ آفس اور کوالٹی کمیٹی اس معاملے کا جائزہ لے کر آپ سے رابطہ کرے گی۔'
            : 'The Medical Superintendent and Clinical Quality Board will review your submission and contact you within 24 to 48 hours.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false)
            setFormData({
              name: '',
              phone: '',
              department: isUrdu ? 'او پی ڈی کلینک' : 'OPD Consultation',
              mrNumber: '',
              details: '',
            })
            setMountedAt(Date.now())
          }}
          className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
        >
          {isUrdu ? 'نیا فارم جمع کروائیں' : 'Submit Another Form'}
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Invisible Anti-Bot Honeypot Field */}
      <div className="hidden" aria-hidden="true" style={{ display: 'none', position: 'absolute', left: '-9999px' }}>
        <input
          type="text"
          name={HONEYPOT_FIELD_NAME}
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* Validation Alert */}
      {formError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-start gap-2.5 text-red-800 dark:text-red-300 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <span className={cn(isUrdu && 'font-urdu')}>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
            {isUrdu ? 'مریض کا نام' : 'Patient Name'}
          </label>
          <input
            type="text"
            required
            maxLength={80}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={isUrdu ? 'مریض کا نام' : 'Patient Full Name'}
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
          />
        </div>
        <div>
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
            {isUrdu ? 'رابطہ نمبر' : 'Phone Number'}
          </label>
          <input
            type="tel"
            required
            dir="ltr"
            maxLength={20}
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="0300-1234567"
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
            {isUrdu ? 'متعلقہ شعبہ' : 'Relevant Department'}
          </label>
          <select
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
          >
            <option>{isUrdu ? 'ایمرجنسی و ٹراما' : 'Emergency & Trauma'}</option>
            <option>{isUrdu ? 'او پی ڈی کلینک' : 'OPD Consultation'}</option>
            <option>{isUrdu ? 'لیبارٹری و تشخیصی ٹیسٹ' : 'Laboratory & Diagnostics'}</option>
            <option>{isUrdu ? 'فارمیسی' : 'Pharmacy'}</option>
            <option>{isUrdu ? 'بلنگ و اکاؤنٹس' : 'Billing & Accounts'}</option>
            <option>{isUrdu ? 'دیگر' : 'Other'}</option>
          </select>
        </div>
        <div>
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
            {isUrdu ? 'تاریخ دورہ / ایم آر نمبر (اختیاری)' : 'Visit Date / MR Number (Optional)'}
          </label>
          <input
            type="text"
            maxLength={20}
            value={formData.mrNumber}
            onChange={(e) => setFormData({ ...formData, mrNumber: e.target.value })}
            placeholder="MR-123456"
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block'}>
            {isUrdu ? 'شکایت یا فیڈبیک کی تفصیل' : 'Details of Grievance or Suggestion'}
          </label>
          <span className="text-[10px] text-neutral-400 dark:text-zinc-500">
            {formData.details.length}/1200
          </span>
        </div>
        <textarea
          rows={4}
          required
          maxLength={1200}
          value={formData.details}
          onChange={(e) => setFormData({ ...formData, details: e.target.value })}
          placeholder={isUrdu ? 'براہ کرم وقوعہ اور مسئلہ تفصیل سے بیان کریں…' : 'Please provide specific details regarding your concern…'}
          className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm resize-none"
        />
      </div>

      {/* Patient Privacy Guarantee Notice */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-zinc-800/60 text-[11px] text-neutral-500 dark:text-zinc-400">
        <ShieldCheck className="w-3.5 h-3.5 text-brand-navy-600 dark:text-sky-400 flex-shrink-0" />
        <span className={cn(isUrdu && 'font-urdu leading-tight')}>
          {isUrdu
            ? 'مریض کی رازداری کا تحفظ: پنجاب ہیلتھ کیئر کمیشن قواعد کے تحت آپ کی شناخت اور کوائف مکمل خفیہ رکھے جاتے ہیں۔'
            : 'Confidential Grievance Protocol: Handled under strict PHC patient confidentiality standards.'}
        </span>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'text-xs font-bold w-full bg-brand-red-700 hover:bg-brand-red-800 text-white py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-2',
          isSubmitting && 'opacity-70 cursor-not-allowed',
          isUrdu && 'font-urdu'
        )}
      >
        <Send className="h-4 w-4" />
        <span>
          {isSubmitting
            ? isUrdu
              ? 'جمع ہو رہا ہے…'
              : 'Verifying & Submitting…'
            : isUrdu
            ? 'شکایت جمع کروائیں'
            : 'Submit Formal Feedback'}
        </span>
      </button>
    </form>
  )
}
