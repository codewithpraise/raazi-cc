'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Phone, ExternalLink, X, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DialogConfig {
  type: 'emergency' | 'external' | 'default'
  titleEn: string
  titleUr: string
  descEn: string
  descUr: string
  confirmTextEn?: string
  confirmTextUr?: string
  cancelTextEn?: string
  cancelTextUr?: string
  onConfirm: () => void
  isUrdu?: boolean
}

interface ConfirmationContextType {
  confirm: (config: Omit<DialogConfig, 'isUrdu'>) => void
  confirmEmergency: (phoneNumber: string, isUrdu?: boolean) => void
  confirmExternal: (url: string, portalNameEn: string, portalNameUr: string, isUrdu?: boolean) => void
}

const ConfirmationContext = createContext<ConfirmationContextType | null>(null)

export function useConfirmation() {
  const context = useContext(ConfirmationContext)
  if (!context) {
    throw new Error('useConfirmation must be used within a ConfirmationProvider')
  }
  return context
}

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogConfig | null>(null)

  const confirm = (config: Omit<DialogConfig, 'isUrdu'>) => {
    const isUrdu = typeof window !== 'undefined' && window.location.pathname.startsWith('/ur')
    setDialog({ ...config, isUrdu })
  }

  const confirmEmergency = (phoneNumber: string, isUrdu?: boolean) => {
    confirm({
      type: 'emergency',
      titleEn: 'Connect to 24/7 Emergency Dispatch?',
      titleUr: 'چوبیس گھنٹے ایمرجنسی ڈیسک سے فوری رابطہ کریں؟',
      descEn: `You are about to dial the Al-Khidmat Raazi Emergency Hotline at ${phoneNumber}. Emergency care, children's emergency, and ambulance dispatch are available 24/7.`,
      descUr: `آپ الخدمت رازی ہسپتال کی چوبیس گھنٹے ایمرجنسی ہیلپ لائن ${phoneNumber} پر رابطہ کرنے لگے ہیں۔ ایمبولینس اور فوری طبی امداد کے لیے عملہ ہمہ وقت تیار ہے۔`,
      confirmTextEn: `Call ${phoneNumber} Now`,
      confirmTextUr: `ابھی کال کریں (${phoneNumber})`,
      cancelTextEn: 'Cancel',
      cancelTextUr: 'منسوخ کریں',
      onConfirm: () => {
        window.location.href = `tel:${phoneNumber.replace(/[^0-9]/g, '')}`
      },
    })
  }

  const confirmExternal = (url: string, portalNameEn: string, portalNameUr: string, isUrdu?: boolean) => {
    confirm({
      type: 'external',
      titleEn: `Open ${portalNameEn}?`,
      titleUr: `کیا آپ ${portalNameUr} کھولنا چاہتے ہیں؟`,
      descEn: `You are navigating to the official verified external portal (${url}). It will open safely in a new browser tab.`,
      descUr: `آپ باضابطہ تصدیق شدہ پورٹل (${portalNameUr}) پر جانے لگے ہیں۔ یہ نئی ونڈو میں کھلے گا۔`,
      confirmTextEn: 'Proceed to Portal →',
      confirmTextUr: 'پورٹل پر جائیں ←',
      cancelTextEn: 'Stay on Raazi',
      cancelTextUr: 'یہیں رہیں',
      onConfirm: () => {
        window.open(url, '_blank', 'noopener,noreferrer')
      },
    })
  }

  const handleClose = () => {
    setDialog(null)
  }

  const handleConfirmAction = () => {
    if (dialog) {
      dialog.onConfirm()
      setDialog(null)
    }
  }

  const isUrdu = dialog?.isUrdu ?? false

  return (
    <ConfirmationContext.Provider value={{ confirm, confirmEmergency, confirmExternal }}>
      {children}

      <AnimatePresence>
        {dialog && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0"
              onClick={handleClose}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'relative w-full max-w-md rounded-3xl bg-white dark:bg-[#121216] border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-7 z-10',
                isUrdu && 'text-right'
              )}
              role="alertdialog"
              aria-modal="true"
            >
              {/* Close Icon */}
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-4 end-4 p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
                aria-label={isUrdu ? 'بند کریں' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>

              {/* Icon Emblem */}
              <div
                className={cn(
                  'w-12 h-12 rounded-2xl flex items-center justify-center mb-4',
                  dialog.type === 'emergency'
                    ? 'bg-red-100 dark:bg-red-950/80 text-[#C8102E] shadow-[0_0_20px_rgba(200,16,46,0.25)]'
                    : 'bg-blue-100 dark:bg-sky-950/80 text-[#0B4F9E] dark:text-sky-400 shadow-[0_0_20px_rgba(11,79,158,0.25)]'
                )}
              >
                {dialog.type === 'emergency' ? (
                  <Phone className="w-6 h-6 animate-pulse" />
                ) : (
                  <ExternalLink className="w-6 h-6" />
                )}
              </div>

              {/* Title */}
              <h3
                className={cn(
                  'text-lg sm:text-xl font-bold text-neutral-900 dark:text-white leading-snug',
                  isUrdu ? 'font-urdu-heading text-lg sm:text-xl' : 'font-heading tracking-tight'
                )}
              >
                {isUrdu ? dialog.titleUr : dialog.titleEn}
              </h3>

              {/* Description */}
              <p
                className={cn(
                  'mt-2 text-xs sm:text-sm text-neutral-600 dark:text-zinc-300 leading-relaxed',
                  isUrdu ? 'font-urdu text-xs sm:text-sm' : ''
                )}
              >
                {isUrdu ? dialog.descUr : dialog.descEn}
              </p>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  className={cn(
                    'flex-1 py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md',
                    dialog.type === 'emergency'
                      ? 'btn-emergency bg-[#C8102E] hover:bg-[#FF1744] text-white'
                      : 'btn-blue bg-[#0B4F9E] hover:bg-[#1A6ED8] text-white',
                    isUrdu ? 'font-urdu-heading text-xs' : 'font-heading'
                  )}
                >
                  {dialog.type === 'emergency' ? (
                    <Phone className="w-4 h-4 shrink-0" />
                  ) : (
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isUrdu
                      ? dialog.confirmTextUr || 'تصدیق کریں'
                      : dialog.confirmTextEn || 'Confirm'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className={cn(
                    'py-3 px-4 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-zinc-800 font-semibold text-xs sm:text-sm transition-colors',
                    isUrdu ? 'font-urdu text-xs' : ''
                  )}
                >
                  {isUrdu
                    ? dialog.cancelTextUr || 'منسوخ'
                    : dialog.cancelTextEn || 'Cancel'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ConfirmationContext.Provider>
  )
}
