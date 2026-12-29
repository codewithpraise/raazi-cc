'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertCircle, RotateCcw, Home, PhoneCall } from 'lucide-react'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    // In production, log error identifier or digest to monitoring without leaking stack traces to the DOM
    if (process.env.NODE_ENV !== 'production') {
      console.error('Unhandled route error:', error)
    }
  }, [error])

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 rounded-3xl p-8 sm:p-10 shadow-xl text-center">
        {/* Medical / Alert Emblem */}
        <div className="w-16 h-16 rounded-2xl bg-brand-red-50 dark:bg-brand-red-950/40 border border-brand-red-200 dark:border-brand-red-800 flex items-center justify-center mx-auto mb-6 text-brand-red-700 dark:text-brand-red-400">
          <AlertCircle className="w-8 h-8" />
        </div>

        <span className="text-xs font-bold uppercase tracking-wider text-brand-red-700 dark:text-brand-red-400 mb-2 block">
          Clinical Portal Notice
        </span>

        <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-3">
          Temporary Service Interruption
        </h2>

        <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed mb-6">
          An unexpected condition occurred while loading this section. Our digital technical desk has logged this incident. Patient care and emergency units remain fully operational 24/7.
        </p>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-neutral-900 dark:text-white text-xs font-semibold transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Return to Homepage</span>
          </Link>
        </div>

        {/* Emergency Assistance Direct Dial */}
        <div className="pt-6 border-t border-neutral-100 dark:border-zinc-800/80">
          <p className="text-xs text-neutral-500 dark:text-zinc-400 mb-2">
            In case of medical emergency or urgent patient coordination:
          </p>
          <a
            href="tel:051111122333"
            className="inline-flex items-center justify-center gap-2 text-xs font-bold text-brand-red-700 dark:text-brand-red-400 hover:underline"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Emergency UAN: (051) 111-122-333</span>
          </a>
        </div>
      </div>
    </div>
  )
}
