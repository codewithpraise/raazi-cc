'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck, Lock, User, ArrowRight, X, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { safeApiFetch } from '@/lib/api-client'

interface StealthStaffAccessModalProps {
  locale: string
}

export function StealthStaffAccessModal({ locale }: StealthStaffAccessModalProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [staffId, setStaffId] = useState('')
  const [passkey, setPasskey] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const clickCountRef = useRef(0)
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null)

  // 1. Gesture Trigger: 5 rapid clicks within 2.5s on elements with [data-staff-trigger="true"]
  useEffect(() => {
    function handleGlobalClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null
      const trigger = target?.closest('[data-staff-trigger="true"]')
      if (!trigger) return

      clickCountRef.current += 1

      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current)
      }

      if (clickCountRef.current >= 5) {
        clickCountRef.current = 0
        setIsOpen(true)
        setError(null)
        setStaffId('')
        setPasskey('')
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('close-all-menus'))
        }
        return
      }

      clickTimerRef.current = setTimeout(() => {
        clickCountRef.current = 0
      }, 2500)
    }

    // 2. Keyboard Hotkey: Ctrl+Shift+A or Cmd+Shift+A
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault()
        setIsOpen(true)
        setError(null)
        setStaffId('')
        setPasskey('')
      }
    }

    window.addEventListener('click', handleGlobalClick)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('click', handleGlobalClick)
      window.removeEventListener('keydown', handleKeyDown)
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current)
    }
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const trimmedId = staffId.trim()
      const trimmedPasskey = passkey.trim()

      if (!trimmedId) {
        setError('Staff / Employee ID is required')
        return
      }
      if (!trimmedPasskey) {
        setError('Authorization password / passkey is required')
        return
      }

      setLoading(true)
      setError(null)

      try {
        // Authenticate with the staff login gateway
        const result = await safeApiFetch('/api/appointments/staff/login', {
          method: 'POST',
          body: JSON.stringify({
            staffId: trimmedId,
            password: trimmedPasskey,
          }),
        })

        const data = result.data

        if (!result.ok || !data?.success) {
          setError(data?.error || result.error || 'Invalid hospital staff credentials. Access denied.')
          setLoading(false)
          return
        }

        // Store signed Bearer token metadata cleanly (never plaintext passwords)
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('raazi_staff_auth_key')
          sessionStorage.setItem('raazi_staff_id', trimmedId)
          sessionStorage.setItem('raazi_staff_name', data.staff?.name || trimmedId)
          sessionStorage.setItem('raazi_staff_role', data.staff?.role || 'reception')
          if (data.token) {
            sessionStorage.setItem('raazi_staff_bearer', data.token)
          }
          document.cookie = `raazi_staff_id=${encodeURIComponent(trimmedId)}; path=/; max-age=604800; SameSite=Lax`
        }

        setIsOpen(false)
        router.push(locale === 'ur' ? '/ur/clinical-reception-portal' : '/clinical-reception-portal')
      } catch (err: any) {
        setError(err.message || 'Authentication error')
      } finally {
        setLoading(false)
      }
    },
    [staffId, passkey, locale, router]
  )

  const handleFillDemo = () => {
    setStaffId('reception-01')
    setError(null)
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-[#0e1626] border border-blue-900/60 shadow-2xl p-6 sm:p-7 text-white max-h-[calc(100dvh-2rem)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800/60 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-[#38bdf8]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Hospital Staff Access Portal
            </h2>
            <p className="text-xs text-neutral-400">
              Al-Khidmat Raazi Hospital Rawalpindi
            </p>
          </div>
        </div>

        <p className="text-xs text-neutral-300 leading-relaxed mb-5 border-l-2 border-blue-500 pl-3">
          Authorized personnel only. Enter your Staff ID and secure passkey to open the real-time Daily Clinic Operational Roster.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Staff ID Field */}
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Staff / Employee ID
            </label>
            <div className="relative">
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                placeholder="e.g. reception-01, nurse-station, or staff"
                autoFocus
                className="w-full px-4 py-2.5 rounded-xl bg-[#090d16] border border-neutral-700 focus:border-[#38bdf8] focus:ring-2 focus:ring-[#38bdf8]/30 text-sm text-white placeholder-neutral-500 transition-all outline-none pl-10"
              />
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Password / Passkey Field */}
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Staff Authorization Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter authorized password..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#090d16] border border-neutral-700 focus:border-[#38bdf8] focus:ring-2 focus:ring-[#38bdf8]/30 text-sm text-white placeholder-neutral-500 transition-all outline-none pl-10 pr-10"
              />
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 p-1 text-neutral-400 hover:text-white transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0061af] to-[#0B4F9E] hover:from-[#0070c9] hover:to-[#0d5cb8] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span>Verifying credentials...</span>
            ) : (
              <>
                <span>Sign In to Operational Roster</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
