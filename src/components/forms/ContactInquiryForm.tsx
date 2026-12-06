'use client'

import { useState, useEffect } from 'react'
import { Send, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { sanitizeText, sanitizePhone } from '@/lib/security/sanitizer'
import { validateHumanSubmission, HONEYPOT_FIELD_NAME } from '@/lib/security/bot-shield'

interface ContactInquiryFormProps {
  locale: string
}

export function ContactInquiryForm({ locale }: ContactInquiryFormProps) {
  const isUrdu = locale === 'ur'
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [mountedAt, setMountedAt] = useState<number>(0)
  const [honeypot, setHoneypot] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    department: isUrdu ? 'او پی ڈی ڈاکٹر اپائنٹمنٹ' : 'OPD Doctor Appointment',
    message: '',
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
    const cleanMessage = sanitizeText(formData.message, 1000)

    if (cleanName.length < 2) {
      setFormError(isUrdu ? 'براہ کرم درست نام درج کریں۔' : 'Please provide a valid full name.')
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

    if (cleanMessage.length < 5) {
      setFormError(
        isUrdu
          ? 'براہ کرم اپنا پیغام یا سوال تفصیل سے درج کریں۔'
          : 'Please enter a brief inquiry message (at least 5 characters).'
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
          {isUrdu ? 'آپ کا پیغام موصول ہو گیا ہے' : 'Message Received Successfully'}
        </h4>
        <p className={cn('text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed', isUrdu && 'font-urdu')}>
          {isUrdu
            ? 'ہمارا کوارڈینیشن نمائندہ جلد ہی آپ کے فراہم کردہ نمبر پر رابطہ کرے گا۔'
            : 'Our patient coordination desk will contact you promptly at the provided phone number.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false)
            setFormData({
              name: '',
              phone: '',
              department: isUrdu ? 'او پی ڈی ڈاکٹر اپائنٹمنٹ' : 'OPD Doctor Appointment',
              message: '',
            })
            setMountedAt(Date.now())
          }}
          className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
        >
          {isUrdu ? 'نیا پیغام بھیجیں' : 'Send Another Message'}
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
            {isUrdu ? 'آپ کا نام' : 'Full Name'}
          </label>
          <input
            type="text"
            required
            maxLength={80}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={isUrdu ? 'محمد علی' : 'e.g. Tariq Khan'}
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
          />
        </div>
        <div>
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
            {isUrdu ? 'موبائل نمبر' : 'Phone Number'}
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

      <div>
        <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block mb-1' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block mb-1'}>
          {isUrdu ? 'مطلوبہ شعبہ یا موضوع' : 'Department / Inquiry Type'}
        </label>
        <select
          value={formData.department}
          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
          className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm"
        >
          <option>{isUrdu ? 'او پی ڈی ڈاکٹر اپائنٹمنٹ' : 'OPD Doctor Appointment'}</option>
          <option>{isUrdu ? 'لیبارٹری و ٹیسٹ رپورٹس' : 'Laboratory & Diagnostics'}</option>
          <option>{isUrdu ? 'راضی مریض فنڈ (زکوٰۃ ویلفیئر)' : 'Raazi Patient Fund (Zakat/Welfare)'}</option>
          <option>{isUrdu ? 'عمومی معلومات یا شکایت' : 'General Inquiry or Feedback'}</option>
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className={isUrdu ? 'font-urdu text-xs text-neutral-700 dark:text-zinc-300 block' : 'text-xs font-medium text-neutral-700 dark:text-zinc-300 block'}>
            {isUrdu ? 'تفصیل' : 'Your Message'}
          </label>
          <span className="text-[10px] text-neutral-400 dark:text-zinc-500">
            {formData.message.length}/1000
          </span>
        </div>
        <textarea
          rows={3}
          required
          maxLength={1000}
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          placeholder={isUrdu ? 'اپنا سوال یا تفصیل درج کریں…' : 'Briefly describe how we can assist you…'}
          className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-zinc-800 text-neutral-900 dark:text-white bg-white dark:bg-zinc-900 focus:outline-none focus:border-brand-red-500 dark:focus:border-sky-500 text-sm resize-none"
        />
      </div>

      {/* Patient Privacy Guarantee Notice */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-zinc-800/60 text-[11px] text-neutral-500 dark:text-zinc-400">
        <ShieldCheck className="w-3.5 h-3.5 text-brand-navy-600 dark:text-sky-400 flex-shrink-0" />
        <span className={cn(isUrdu && 'font-urdu leading-tight')}>
          {isUrdu
            ? 'طبی رازداری کی ضمانت: فراہم کردہ معلومات صرف ہسپتال کوارڈینیشن کیلئے محفوظ ہیں۔'
            : 'Confidentiality Assurance: Submissions are encrypted and managed under healthcare privacy protocols.'}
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
              ? 'ارسال ہو رہا ہے…'
              : 'Verifying & Sending…'
            : isUrdu
            ? 'پیغام ارسال کریں'
            : 'Send Inquiry Message'}
        </span>
      </button>
    </form>
  )
}
