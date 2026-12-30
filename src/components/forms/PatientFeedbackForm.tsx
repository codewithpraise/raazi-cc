'use client'

import React, { useState, useRef } from 'react'
import {
  User,
  Phone,
  Mail,
  Building2,
  Star,
  Wrench,
  ThumbsUp,
  MessageSquare,
  ShieldCheck,
  Send,
  AlertCircle,
  ArrowUp,
} from 'lucide-react'

interface PatientFeedbackFormProps {
  locale?: string
}

export function PatientFeedbackForm({ locale = 'en' }: PatientFeedbackFormProps) {
  const isUrdu = locale === 'ur'

  // Form State
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('Select Department')
  const [visitType, setVisitType] = useState('ER')
  const [rating, setRating] = useState('Good')
  const [issues, setIssues] = useState<string[]>([])
  const [otherIssue, setOtherIssue] = useState('')
  const [recommend, setRecommend] = useState('Yes')
  const [description, setDescription] = useState('')

  // Validation State & Field Refs for Instant Auto-Scroll + Focus
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const nameCardRef = useRef<HTMLDivElement>(null)
  const phoneCardRef = useRef<HTMLDivElement>(null)
  const emailCardRef = useRef<HTMLDivElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const phoneInputRef = useRef<HTMLInputElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)

  const scrollToField = (key: 'name' | 'phone' | 'email') => {
    const cardMap = { name: nameCardRef, phone: phoneCardRef, email: emailCardRef }
    const inputMap = { name: nameInputRef, phone: phoneInputRef, email: emailInputRef }
    const targetCard = cardMap[key]?.current
    const targetInput = inputMap[key]?.current

    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } else if (targetInput) {
      targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    if (targetInput) {
      setTimeout(() => {
        try {
          targetInput.focus({ preventScroll: true })
        } catch {
          targetInput.focus()
        }
      }, 260)
    }
  }

  // Issue Checklist Options (matching image exactly)
  const issueOptionsCol1 = [
    'Staff behavior',
    'Long waiting time',
    'Cleanliness / hygiene issue',
    'Consultant Related issue',
  ]

  const issueOptionsCol2 = [
    'Overcharging / billing issue',
    'Emergency not handled effectively',
    'Facility / equipment not working',
  ]

  const toggleIssue = (issue: string) => {
    setIssues((prev) =>
      prev.includes(issue) ? prev.filter((i) => i !== issue) : [...prev, issue]
    )
  }

  // Strict Validation Check returning first invalid field key in visual top-to-bottom order
  const validate = () => {
    const newErrors: { name?: string; phone?: string; email?: string } = {}
    let firstInvalidKey: 'name' | 'phone' | 'email' | null = null

    // Name check (min 2 chars)
    if (!fullName.trim() || fullName.trim().length < 2) {
      newErrors.name = isUrdu
        ? 'براہ کرم اپنا مکمل نام درج کریں۔'
        : 'Please enter your full name (minimum 2 characters).'
      if (!firstInvalidKey) firstInvalidKey = 'name'
    }

    // Phone check (Pakistani format or min 10 digits)
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
    if (!cleanPhone || cleanPhone.length < 10 || !/^\+?[0-9]{10,14}$/.test(cleanPhone)) {
      newErrors.phone = isUrdu
        ? 'براہ کرم درست فون نمبر درج کریں (مثال: 0300-1234567)۔'
        : 'Please enter a valid phone number (e.g. 0300-1234567).'
      if (!firstInvalidKey) firstInvalidKey = 'phone'
    }

    // Email check (RFC standard email format)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    if (!email.trim() || !emailRegex.test(email.trim())) {
      newErrors.email = isUrdu
        ? 'براہ کرم درست ای میل ایڈریس درج کریں۔'
        : 'Please enter a valid email address (e.g. name@example.com).'
      if (!firstInvalidKey) firstInvalidKey = 'email'
    }

    setErrors(newErrors)
    return { isValid: Object.keys(newErrors).length === 0, firstInvalidKey }
  }

  // Handle Submit & Launch Gmail Directly (No Banner)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const { isValid, firstInvalidKey } = validate()
    if (!isValid) {
      if (firstInvalidKey) {
        scrollToField(firstInvalidKey)
      }
      return
    }

    // Gather final issues list
    const finalIssues = [...issues]
    if (otherIssue.trim()) {
      finalIssues.push(`Other: ${otherIssue.trim()}`)
    }

    const toEmail = 'feedback@alkhidmatraazi.com'
    const ccEmail = 'chairman@alkhidmatraazi.com'
    const subject = `Patient Feedback & Complaint Form — ${fullName} (${department !== 'Select Department' ? department : visitType})`

    const bodyText = `AL-KHIDMAT RAAZI HOSPITAL RAWALPINDI
PATIENT FEEDBACK & COMPLAINT SUBMISSION
==================================================

PATIENT DETAILS:
• Full Name: ${fullName.trim()}
• Phone Number: ${phone.trim()}
• Email Address: ${email.trim()}

VISIT INFORMATION:
• Department: ${department !== 'Select Department' ? department : 'General'}
• Visit Type: ${visitType}

EXPERIENCE RATING:
• Overall Rating: ${rating}
• Would Recommend Hospital: ${recommend}

ISSUES REPORTED:
${finalIssues.length > 0 ? finalIssues.map((i) => `  - ${i}`).join('\n') : '  None selected'}

EXPERIENCE DETAILS:
${description.trim() ? description.trim() : 'No additional comments provided.'}

==================================================
Submitted securely via Al-Khidmat Raazi Hospital Portal
Confidentiality Protected under PHC Standards`

    const encodedSubject = encodeURIComponent(subject)
    const encodedBody = encodeURIComponent(bodyText)

    // Gmail Web Direct Compose URL
    const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toEmail)}&cc=${encodeURIComponent(ccEmail)}&su=${encodedSubject}&body=${encodedBody}`

    // Standard Native Mailto URL (triggers native Gmail app on Android/iOS/Desktop)
    const mailtoUrl = `mailto:${encodeURIComponent(toEmail)}?cc=${encodeURIComponent(ccEmail)}&subject=${encodedSubject}&body=${encodedBody}`

    setIsSubmitting(true)
    setTimeout(() => setIsSubmitting(false), 2500)

    // Direct launch without showing any banner on the page
    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

    if (isMobile) {
      window.location.href = mailtoUrl
    } else {
      const win = window.open(gmailWebUrl, '_blank')
      if (!win || win.closed || typeof win.closed === 'undefined') {
        window.location.href = mailtoUrl
      }
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Outer Card with Soft Teal Tint & Subtle Border */}
      <div className="bg-white dark:bg-[#121824] rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-[0_4px_24px_rgb(0,0,0,0.04)] border border-[#CCEAE4] dark:border-teal-900/40">
        
        {/* Header Banner inside card (Soft Mint Background) */}
        <div className="rounded-xl sm:rounded-2xl p-3 sm:p-4 mb-3 bg-gradient-to-r from-[#E6F8F5] via-[#EDFBF8] to-[#E2F6F3] dark:from-teal-950/40 dark:via-teal-900/30 dark:to-teal-950/40 border border-[#BDECE3] dark:border-teal-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B3355] dark:text-teal-200 tracking-tight">
              {isUrdu ? 'مریضوں کا فیڈبیک اور شکایات فارم' : 'Patient Feedback & Complaint Form'}
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 mt-0.5 font-medium">
              {isUrdu ? 'اپنا تجربہ شیئر کریں، اپنی قیمتی رائے دیں' : 'Share your experience, give your feedback'}
            </p>
          </div>

          <div className="flex items-center sm:flex-col sm:items-end gap-1.5 text-teal-600 dark:text-teal-400">
            {/* Heart with ECG Pulse Line */}
            <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/95 dark:bg-zinc-800/95 shadow-xs border border-teal-200 dark:border-teal-700">
              <svg
                className="w-5 h-5 text-teal-600 dark:text-teal-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                <path d="M3.22 12H9.5l1.5-3 2 6.5 1.5-3.5h6.28" />
              </svg>
            </div>
            <span className="font-serif italic text-xs sm:text-sm font-semibold text-teal-700 dark:text-teal-300">
              Better Care. Together.
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          
          {/* ── ROW 1: Full Name, Phone Number, Email Address (IN ONE LINE on desktop) ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            
            {/* Full Name Card */}
            <div
              ref={nameCardRef}
              className={`scroll-mt-28 bg-white dark:bg-zinc-900 border ${errors.name ? 'border-red-500 ring-2 ring-red-500/25 bg-red-50/40 dark:bg-red-950/20' : 'border-slate-200/90 dark:border-zinc-800'} rounded-xl p-2.5 flex items-center gap-2.5 shadow-xs transition-all`}
            >
              <div className="w-8 h-8 rounded-lg bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-0.5">
                  {isUrdu ? 'مکمل نام' : 'Full Name'} <span className="text-red-500">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  aria-invalid={Boolean(errors.name)}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value)
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
                  }}
                  placeholder={isUrdu ? 'اپنا نام درج کریں' : 'Enter your full name'}
                  className="w-full text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white"
                />
                {errors.name && <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 font-semibold leading-snug">{errors.name}</p>}
              </div>
            </div>

            {/* Phone Number Card */}
            <div
              ref={phoneCardRef}
              className={`scroll-mt-28 bg-white dark:bg-zinc-900 border ${errors.phone ? 'border-red-500 ring-2 ring-red-500/25 bg-red-50/40 dark:bg-red-950/20' : 'border-slate-200/90 dark:border-zinc-800'} rounded-xl p-2.5 flex items-center gap-2.5 shadow-xs transition-all`}
            >
              <div className="w-8 h-8 rounded-lg bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Phone className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-0.5">
                  {isUrdu ? 'فون نمبر' : 'Phone Number'} <span className="text-red-500">*</span>
                </label>
                <input
                  ref={phoneInputRef}
                  type="tel"
                  dir="ltr"
                  aria-invalid={Boolean(errors.phone)}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }))
                  }}
                  placeholder="e.g. 0300-1234567"
                  className="w-full text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white"
                />
                {errors.phone && <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 font-semibold leading-snug">{errors.phone}</p>}
              </div>
            </div>

            {/* Email Address Card */}
            <div
              ref={emailCardRef}
              className={`scroll-mt-28 bg-white dark:bg-zinc-900 border ${errors.email ? 'border-red-500 ring-2 ring-red-500/25 bg-red-50/40 dark:bg-red-950/20' : 'border-slate-200/90 dark:border-zinc-800'} rounded-xl p-2.5 flex items-center gap-2.5 shadow-xs transition-all`}
            >
              <div className="w-8 h-8 rounded-lg bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Mail className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-0.5">
                  {isUrdu ? 'ای میل ایڈریس' : 'Email Address'} <span className="text-red-500">*</span>
                </label>
                <input
                  ref={emailInputRef}
                  type="email"
                  dir="ltr"
                  aria-invalid={Boolean(errors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
                  }}
                  placeholder="name@example.com"
                  className="w-full text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white"
                />
                {errors.email && <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 font-semibold leading-snug">{errors.email}</p>}
              </div>
            </div>

          </div>

          {/* ── ROW 2: Department & Visit type (IN ONE LINE) ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            
            {/* Department Card */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 flex items-center gap-2.5 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-0.5">
                  {isUrdu ? 'شعبہ' : 'Department'}
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/80 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 focus:bg-white cursor-pointer"
                >
                  <option value="Select Department">{isUrdu ? 'شعبہ منتخب کریں' : 'Select Department'}</option>
                  <option value="Emergency & Trauma (ER)">{isUrdu ? 'ایمرجنسی و ٹراما' : 'Emergency & Trauma (ER)'}</option>
                  <option value="OPD Consultation">{isUrdu ? 'او پی ڈی کنسلٹیشن' : 'OPD Consultation'}</option>
                  <option value="Cardiology">{isUrdu ? 'شعبہ امراض قلب' : 'Cardiology'}</option>
                  <option value="Gastroenterology">{isUrdu ? 'معدہ و جگر' : 'Gastroenterology'}</option>
                  <option value="Gynecology & Obstetrics">{isUrdu ? 'امراض نسواں و زچگی' : 'Gynecology & Obstetrics'}</option>
                  <option value="Pediatrics & Child Care">{isUrdu ? 'شعبہ اطفال' : 'Pediatrics & Child Care'}</option>
                  <option value="Orthopedics">{isUrdu ? 'ہڈی و جوڑ' : 'Orthopedics'}</option>
                  <option value="General Surgery">{isUrdu ? 'جنرل سرجری' : 'General Surgery'}</option>
                  <option value="Internal / Medical Specialist">{isUrdu ? 'میڈیکل اسپیشلسٹ' : 'Internal / Medical Specialist'}</option>
                  <option value="Eye / Ophthalmology">{isUrdu ? 'امراض چشم' : 'Eye / Ophthalmology'}</option>
                  <option value="ENT Specialist">{isUrdu ? 'ناک، کان، گلا' : 'ENT Specialist'}</option>
                  <option value="Dental Care">{isUrdu ? 'دانتوں کا علاج' : 'Dental Care'}</option>
                  <option value="Dermatology">{isUrdu ? 'امراض جلد' : 'Dermatology'}</option>
                  <option value="Nephrology & Dialysis">{isUrdu ? 'گردہ و ڈائیلاسز' : 'Nephrology & Dialysis'}</option>
                  <option value="Urology">{isUrdu ? 'یورولوجی' : 'Urology'}</option>
                  <option value="Neurology & Neuro Surgery">{isUrdu ? 'دماغ و اعصاب' : 'Neurology & Neuro Surgery'}</option>
                  <option value="Physiotherapy">{isUrdu ? 'فزیوتھراپی' : 'Physiotherapy'}</option>
                  <option value="Laboratory & Diagnostics">{isUrdu ? 'لیب و تشخیصی ٹیسٹ' : 'Laboratory & Diagnostics'}</option>
                  <option value="Radiology & Ultrasound">{isUrdu ? 'الٹراساؤنڈ و ایکسرے' : 'Radiology & Ultrasound'}</option>
                  <option value="Pharmacy">{isUrdu ? 'فارمیسی' : 'Pharmacy'}</option>
                  <option value="Billing & Accounts">{isUrdu ? 'بلنگ و اکاؤنٹس' : 'Billing & Accounts'}</option>
                  <option value="Inpatient Ward">{isUrdu ? 'وارڈ / داخل مریض' : 'Inpatient Ward'}</option>
                  <option value="Other">{isUrdu ? 'دیگر' : 'Other'}</option>
                </select>
              </div>
            </div>

            {/* Visit Type Card (ER, OPD, WARD, LAB, PHARMACY in ONE LINE) */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 flex items-center gap-2.5 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1">
                  {isUrdu ? 'دورے کی نوعیت' : 'Visit type'}
                </label>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {['ER', 'OPD', 'WARD', 'LAB', 'PHARMACY'].map((type) => (
                    <label key={type} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="visitType"
                        value={type}
                        checked={visitType === type}
                        onChange={() => setVisitType(type)}
                        className="w-3.5 h-3.5 text-teal-600 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                      />
                      <span className="text-[11px] sm:text-xs">{type}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* ── ROW 3: Your Experience Rating (IN ONE LINE) ── */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3 shadow-xs">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Star className="h-3.5 w-3.5 text-teal-600 fill-teal-600" />
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                {isUrdu ? 'آپ کے تجربے کی ریٹنگ' : 'Your Experience Rating'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
              {isUrdu ? 'آپ ہسپتال میں مجموعی تجربے کو کیسا درجہ دیں گے؟' : 'How would you rate your overall experience?'}
            </p>

            {/* 5 Smiley Faces in One Line */}
            <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-xl mx-auto">
              
              {/* 1. Excellent */}
              <button
                type="button"
                onClick={() => setRating('Excellent')}
                className={`flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                  rating === 'Excellent'
                    ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-950/60 shadow-xs scale-105'
                    : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  rating === 'Excellent' ? 'bg-teal-500 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 9.5h.01M16 9.5h.01" strokeWidth="2.5" />
                    <path d="M8 13.5c1.2 2 4.8 2 6 0" />
                  </svg>
                </div>
                <span className={`text-[10px] sm:text-[11px] font-bold mt-1 ${rating === 'Excellent' ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {isUrdu ? 'بہترین' : 'Excellent'}
                </span>
              </button>

              {/* 2. Good */}
              <button
                type="button"
                onClick={() => setRating('Good')}
                className={`flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                  rating === 'Good'
                    ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-950/60 shadow-xs scale-105'
                    : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  rating === 'Good' ? 'bg-teal-500 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 9h.01M16 9h.01" strokeWidth="2.5" />
                    <path d="M8.5 14.5a4 4 0 0 0 7 0" />
                  </svg>
                </div>
                <span className={`text-[10px] sm:text-[11px] font-bold mt-1 ${rating === 'Good' ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {isUrdu ? 'اچھا' : 'Good'}
                </span>
              </button>

              {/* 3. Average */}
              <button
                type="button"
                onClick={() => setRating('Average')}
                className={`flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                  rating === 'Average'
                    ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-950/60 shadow-xs scale-105'
                    : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  rating === 'Average' ? 'bg-teal-500 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 9h.01M16 9h.01" strokeWidth="2.5" />
                    <line x1="8.5" y1="15" x2="15.5" y2="15" />
                  </svg>
                </div>
                <span className={`text-[10px] sm:text-[11px] font-bold mt-1 ${rating === 'Average' ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {isUrdu ? 'مناسب' : 'Average'}
                </span>
              </button>

              {/* 4. Poor */}
              <button
                type="button"
                onClick={() => setRating('Poor')}
                className={`flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                  rating === 'Poor'
                    ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-950/60 shadow-xs scale-105'
                    : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  rating === 'Poor' ? 'bg-teal-500 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 9.5h.01M16 9.5h.01" strokeWidth="2.5" />
                    <path d="M15.5 15.5c-1.2-1.5-5.8-1.5-7 0" />
                  </svg>
                </div>
                <span className={`text-[10px] sm:text-[11px] font-bold mt-1 ${rating === 'Poor' ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {isUrdu ? 'کمزور' : 'Poor'}
                </span>
              </button>

              {/* 5. Very Poor */}
              <button
                type="button"
                onClick={() => setRating('Very Poor')}
                className={`flex flex-col items-center justify-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                  rating === 'Very Poor'
                    ? 'border-teal-500 bg-teal-50/80 dark:bg-teal-950/60 shadow-xs scale-105'
                    : 'border-slate-100 dark:border-zinc-800 hover:border-slate-200 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors ${
                  rating === 'Very Poor' ? 'bg-teal-500 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}>
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M7.5 8.5 9 9.5M16.5 8.5 15 9.5" />
                    <path d="M8.5 11h.01M15.5 11h.01" strokeWidth="2.5" />
                    <path d="M16 16c-1.5-2-6.5-2-8 0" />
                  </svg>
                </div>
                <span className={`text-[10px] sm:text-[11px] font-bold mt-1 ${rating === 'Very Poor' ? 'text-teal-700 dark:text-teal-300' : 'text-slate-600 dark:text-slate-400'}`}>
                  {isUrdu ? 'انتہائی مایوس کن' : 'Very Poor'}
                </span>
              </button>

            </div>
          </div>

          {/* ── ROW 4: What issue are you facing? & Would you recommend? (STRICT SINGLE LINE FOR ALL LABELS) ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
            
            {/* What issue are you facing? Card (7.5 of 12 for ample text width to guarantee strictly 1 line) */}
            <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3 shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 rounded-md bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <Wrench className="h-3 w-3" />
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isUrdu ? 'آپ کو کس مسئلے کا سامنا ہے؟ (تمام منتخب کریں)' : 'What issue are you facing? (Select all that apply)'}
                </span>
              </div>

              {/* Checkboxes in 2 Columns with ample horizontal room so all text stays strictly on 1 line */}
              <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-0.5">
                {/* Column 1 */}
                <div className="space-y-1.5 shrink-0">
                  {issueOptionsCol1.map((opt) => (
                    <label key={opt} className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={issues.includes(opt)}
                        onChange={() => toggleIssue(opt)}
                        className="w-3.5 h-3.5 rounded text-teal-600 accent-teal-600 focus:ring-teal-500 cursor-pointer shrink-0"
                      />
                      <span className="text-[11px] sm:text-xs leading-none whitespace-nowrap">{opt}</span>
                    </label>
                  ))}
                </div>

                {/* Column 2 - Strict single line for Emergency not handled effectively & Facility / equipment not working */}
                <div className="space-y-1.5 min-w-0">
                  {issueOptionsCol2.map((opt) => (
                    <label key={opt} className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={issues.includes(opt)}
                        onChange={() => toggleIssue(opt)}
                        className="w-3.5 h-3.5 rounded text-teal-600 accent-teal-600 focus:ring-teal-500 cursor-pointer shrink-0"
                      />
                      <span className="text-[11px] sm:text-xs leading-none whitespace-nowrap">{opt}</span>
                    </label>
                  ))}
                  
                  {/* Other: ______ line (Everything in 1 Line) */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <input
                      type="checkbox"
                      checked={Boolean(otherIssue.trim())}
                      onChange={(e) => {
                        if (!e.target.checked) setOtherIssue('')
                      }}
                      className="w-3.5 h-3.5 rounded text-teal-600 accent-teal-600 focus:ring-teal-500 cursor-pointer shrink-0"
                    />
                    <span className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">Other:</span>
                    <input
                      type="text"
                      value={otherIssue}
                      onChange={(e) => setOtherIssue(e.target.value)}
                      placeholder="specify here..."
                      className="flex-1 min-w-[100px] text-[11px] px-1.5 py-0.5 border-b border-slate-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:border-teal-500 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Would you recommend our hospital to others? Card (4 of 12, compact, no extra subtext) */}
            <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-5 h-5 rounded-md bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <ThumbsUp className="h-3 w-3" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isUrdu ? 'کیا آپ دوسروں کو سفارش کریں گے؟' : 'Would you recommend our hospital to others?'}
                  </span>
                </div>

                {/* Yes, No, Maybe Radio Buttons (IN ONE LINE) */}
                <div className="flex items-center gap-4 pt-2 pb-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {['Yes', 'No', 'Maybe'].map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="recommend"
                        value={opt}
                        checked={recommend === opt}
                        onChange={() => setRecommend(opt)}
                        className="w-3.5 h-3.5 text-teal-600 accent-teal-600 focus:ring-teal-500 cursor-pointer"
                      />
                      <span className="whitespace-nowrap text-xs">{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* ── ROW 5: Describe your experience (Optional) ── */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl p-2.5 sm:p-3 shadow-xs">
            <div className="flex items-center gap-1.5 mb-1">
              <div className="w-5 h-5 rounded-md bg-[#E6F8F5] dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <MessageSquare className="h-3 w-3" />
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isUrdu ? 'اپنے تجربے کی تفصیل لکھیں (اختیاری)' : 'Describe your experience (Optional)'}
              </span>
            </div>

            <div className="relative">
              <textarea
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isUrdu
                    ? 'آپ کا فیڈبیک ہماری خدمات کو بہتر بنانے میں مدد کرتا ہے...'
                    : 'Your feedback helps us improve our services'
                }
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white resize-none"
              />
              <div className="text-right text-[10px] text-slate-400 font-mono mt-0.5">
                {description.length}/500
              </div>
            </div>
          </div>

          {/* ── Validation Error Alert with Quick Jump Button ── */}
          {(errors.name || errors.phone || errors.email) && (
            <div
              role="alert"
              className="rounded-xl p-2.5 sm:p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-red-700 dark:text-red-300 text-xs"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <span>
                  {isUrdu
                    ? 'براہ کرم اوپر سرخ نشان زدہ ضروری خانے درست کریں۔'
                    : `Please fix the highlighted required field${Object.values(errors).filter(Boolean).length > 1 ? 's' : ''} above before submitting.`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const first = errors.name ? 'name' : errors.phone ? 'phone' : 'email'
                  scrollToField(first)
                }}
                className="inline-flex items-center gap-1 self-start sm:self-auto px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-900/50 hover:bg-red-200 dark:hover:bg-red-900 text-red-700 dark:text-red-200 font-bold text-[11px] transition-colors cursor-pointer shrink-0"
              >
                <ArrowUp className="h-3 w-3" />
                <span>{isUrdu ? 'غلط خانے پر جائیں' : 'Go to field'}</span>
              </button>
            </div>
          )}

          {/* ── ROW 6: Bottom Action Bar (IN ONE LINE, NO READY BANNER) ── */}
          <div className="rounded-xl p-2.5 sm:p-3 bg-[#EAF8F5] dark:bg-teal-950/50 border border-[#CCEAE4] dark:border-teal-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            
            {/* Left: Confidentiality Shield Notice */}
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="text-[11px] sm:text-xs">
                {isUrdu
                  ? 'آپ کی رائے مکمل طور پر خفیہ ہے اور صرف معیارِ علاج کو بہتر بنانے کے لیے استعمال کی جائے گی۔'
                  : 'Your feedback is confidential and will be used only to improve our services.'}
              </span>
            </div>

            {/* Right: Submit Button */}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2 rounded-xl bg-[#008272] hover:bg-[#007062] active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isSubmitting ? (isUrdu ? 'جی میل کھل رہا ہے...' : 'Opening Gmail...') : (isUrdu ? 'فیڈبیک جمع کروائیں' : 'Submit Feedback')}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  )
}
