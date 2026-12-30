'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { safeApiFetch } from '@/lib/api-client'
import {
  CalendarClock,
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Stethoscope,
  Building,
  KeyRound,
  LayoutTemplate,
} from 'lucide-react'

interface ScheduleLoginClientProps {
  redirectTarget?: string | null
}

export function ScheduleLoginClient({ redirectTarget }: ScheduleLoginClientProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isStudio, setIsStudio] = useState<boolean>(
    Boolean(redirectTarget && redirectTarget.includes('content-studio'))
  )

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('content-studio')) {
      setIsStudio(true)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      setError('Please provide both staff email and password.')
      return
    }

    setLoading(true)
    setError(null)

    const target = redirectTarget || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('redirect') : null)

    try {
      const result = await safeApiFetch<{ success: boolean; error?: string; redirectTo?: string; user?: any; token?: string }>(
        '/api/admin/schedule/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password, redirect: target }),
        }
      )

      const data = result.data
      if (!result.ok || !data?.success) {
        setError(result.error || data?.error || 'Authentication failed. Please verify your staff credentials.')
        setLoading(false)
        return
      }

      // Persist UI metadata and signed expiring Bearer token ONLY (never plaintext password!)
      if (typeof window !== 'undefined') {
        const sessionPayload = {
          authenticated: true,
          email: email.trim(),
          role: data?.user?.role || 'viewer',
          user: data?.user,
          timestamp: Date.now(),
        }
        sessionStorage.setItem('raazi_admin_session', JSON.stringify(sessionPayload))
        if (data?.token) {
          sessionStorage.setItem('raazi_staff_bearer', data.token)
        }
        if (data?.user?.id) {
          sessionStorage.setItem('raazi_staff_id', String(data.user.id))
        }
      }

      // Success: execute full window navigation to intended destination with freshly established cookies
      let dest = (data.redirectTo || target || '').trim()
      if (!dest) {
        dest = isStudio ? '/raazi-operations/content-studio' : '/raazi-operations/schedule-manager'
      }
      if (!dest.startsWith('/')) {
        dest = '/' + dest
      }
      dest = dest.replace(/^\/raazi-operations\/admin\//, '/raazi-operations/')
      dest = dest.replace(/^\/admin\//, '/raazi-operations/')
      if (dest === '/admin' || dest === '/raazi-operations/admin' || dest === '/raazi-operations') {
        dest = isStudio ? '/raazi-operations/content-studio' : '/raazi-operations/schedule-manager'
      }
      dest = dest.replace(/\/+/g, '/')
      window.location.href = dest
    } catch (err: any) {
      setError(err?.message || 'Network connection failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#070B14] flex flex-col justify-between items-center px-4 py-8 relative overflow-hidden select-none">
      {/* Subtle ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-[#0B4F9E]/20 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[#C8102E]/10 blur-3xl pointer-events-none -z-10" />

      {/* Top Bar Header */}
      <header className="w-full max-w-5xl flex items-center justify-between pb-6 border-b border-zinc-800/80">
        <Link href="/" className="flex items-center gap-3.5 group">
          <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white p-1 border border-zinc-700/60 flex items-center justify-center shadow-lg">
            <Image
              src="/media/branding/alkhidmat-raazi-hospital-logo.png"
              alt="Al-Khidmat Raazi Hospital"
              width={36}
              height={36}
              className="object-contain"
              priority
              unoptimized
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black tracking-wider text-white uppercase group-hover:text-sky-400 transition-colors">
                Al-Khidmat Raazi Hospital
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-800/50">
                Rawalpindi
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium font-urdu tracking-wide">
              الخدمت رازی ہسپتال راولپنڈی — شیڈول مینجمنٹ پورٹل
            </p>
          </div>
        </Link>

        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400 bg-zinc-900/80 px-3 py-1.5 rounded-xl border border-zinc-800">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Restricted Staff Gateway</span>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="w-full max-w-md my-auto py-6">
        <div className="bg-[#0C1424]/90 backdrop-blur-xl border border-zinc-800/90 rounded-2xl shadow-2xl shadow-black/80 p-8 sm:p-9 relative">
          {/* Card Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B4F9E]/20 border border-[#0B4F9E]/40 text-[#60A5FA] text-xs font-semibold mb-4">
            {isStudio ? (
              <>
                <LayoutTemplate className="w-3.5 h-3.5 text-sky-400" />
                <span>Website Content Studio (Visual CMS)</span>
              </>
            ) : (
              <>
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Consultant Schedule Manager</span>
              </>
            )}
          </div>

          {/* Heading */}
          <div className="space-y-1 mb-6">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-between">
              <span>{isStudio ? 'Visual CMS Portal' : 'Schedule Portal'}</span>
              <span className="text-base font-normal font-urdu text-zinc-400">{isStudio ? 'کنٹینٹ اسٹوڈیو' : 'لاگ ان پورٹل'}</span>
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {isStudio
                ? 'Authorized administrative login for visual website content, page management, and leadership profiles.'
                : 'Specialized portal for doctor OPD clinic rosters, operating days, and timings management.'}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff-login-email" className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
                <span>Staff Email Address</span>
                <span className="text-[10px] text-zinc-500 font-normal">ای میل ایڈریس</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="staff-login-email"
                  name="email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin or admin@alkhidmatraazi.com"
                  autoComplete="username"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-[#070B14]/80 border border-zinc-700/80 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-login-password" className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
                <span>Password</span>
                <span className="text-[10px] text-zinc-500 font-normal">پاس ورڈ</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="staff-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-[#070B14]/80 border border-zinc-700/80 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-white transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0B4F9E] to-[#1D4ED8] hover:from-[#0a468c] hover:to-[#1e40af] text-white font-bold text-sm shadow-lg shadow-blue-950/60 border border-blue-400/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Access...</span>
                  </>
                ) : (
                  <>
                    <span>{isStudio ? 'Access Website Content Studio' : 'Access Schedule Portal'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Access Scope Info Box */}
          <div className="mt-6 pt-5 border-t border-zinc-800/80">
            <div className="flex items-start gap-2.5 text-[11px] text-zinc-400 leading-relaxed bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/60">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-zinc-300">
                  {isStudio ? 'Content Studio Access:' : 'Restricted Access Scope:'}
                </span>{' '}
                {isStudio
                  ? 'This portal authorizes verified staff and editors to modify visual website content, leadership profiles, and published pages.'
                  : 'This portal grants exclusive permission to update doctor operating days, OPD clinic timings, and schedule notes. Access to website content, collections, and server settings is strictly firewalled.'}
              </div>
            </div>
          </div>

          {/* Full Administrator Link */}
          <div className="mt-4 text-center">
            <Link
              href="/raazi-operations/login?redirect=%2Fraazi-operations%2Fcontent-studio"
              prefetch={false}
              className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors inline-flex items-center gap-1.5"
            >
              <span>Hospital IT Director or Content Admin?</span>
              <span className="text-blue-400 underline underline-offset-2">Main CMS Login →</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer Note */}
      <footer className="w-full max-w-5xl pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400">
        <div>
          Raazi Hospital Rawalpindi &copy; {new Date().getFullYear()} — Clinical Operations & IT Division
        </div>
        <div className="flex items-center gap-4 text-zinc-400">
          <span>Confidential Healthcare System</span>
          <span>&bull;</span>
          <span>Security Protocol Tier-2</span>
        </div>
      </footer>
    </div>
  )
}

