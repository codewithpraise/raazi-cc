'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ShieldAlert, Lock, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react'
import { safeApiFetch } from '@/lib/api-client'

interface AdminAuthGuardProps {
  children: React.ReactNode
  portalName?: string
  requiredRoles?: string[]
}

export function AdminAuthGuard({
  children,
  portalName = 'Administrative Console',
  requiredRoles,
}: AdminAuthGuardProps) {
  const [status, setStatus] = useState<'checking' | 'authorized' | 'unauthorized'>('checking')
  const [staffUser, setStaffUser] = useState<any | null>(null)

  useEffect(() => {
    let isMounted = true

    async function checkAuth() {
      // Zero-Trust Security Policy:
      // NEVER authorize purely from client-side sessionStorage or forgeable gate cookies.
      // Always verify cryptographically signed HttpOnly/Bearer session token with the server first.
      const bearerToken =
        typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_bearer') : null

      try {
        const result = await safeApiFetch<{ authenticated?: boolean; staff?: any }>(
          '/api/appointments/staff/me',
          {
            method: 'GET',
            cache: 'no-store',
            credentials: 'include',
            headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
          }
        )

        const data = result.data

        if (result.ok && data?.authenticated && data?.staff) {
          // Strict RBAC check against server-verified role
          if (requiredRoles && requiredRoles.length > 0) {
            const userRole = data.staff.role || 'viewer'
            if (!requiredRoles.includes(userRole) && userRole !== 'super_admin') {
              if (isMounted) {
                setStatus('unauthorized')
                const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
                if (userRole === 'schedule_manager' && currentPath.includes('content-studio')) {
                  window.location.replace('/raazi-operations/schedule-manager?denied=content-studio')
                }
              }
              return
            }
          }

          if (isMounted) {
            setStaffUser(data.staff)
            setStatus('authorized')
            if (typeof window !== 'undefined') {
              sessionStorage.setItem(
                'raazi_admin_session',
                JSON.stringify({
                  authenticated: true,
                  user: data.staff,
                  timestamp: Date.now(),
                })
              )
            }
          }
          return
        }
      } catch {
        // Fail closed on network/verification error
      }

      // Not authenticated — wipe any stale client storage and force redirect to login
      if (isMounted) {
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.removeItem('raazi_admin_session')
            sessionStorage.removeItem('raazi_staff_bearer')
            sessionStorage.removeItem('raazi_staff_auth_key')
            sessionStorage.removeItem('raazi_staff_role')
          } catch {}
        }
        setStatus('unauthorized')
        const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''
        const loginUrl = `/raazi-operations/login?redirect=${encodeURIComponent(currentPath)}`
        setTimeout(() => {
          if (typeof window !== 'undefined') {
            window.location.replace(loginUrl)
          }
        }, 300)
      }
    }

    checkAuth()
    return () => {
      isMounted = false
    }
  }, [requiredRoles])

  if (status === 'authorized') {
    return <>{children}</>
  }

  const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''
  const loginUrl = `/raazi-operations/login?redirect=${encodeURIComponent(currentPath)}`

  return (
    <div className="min-h-screen w-full bg-[#070B14] flex flex-col justify-between items-center px-4 py-8 relative overflow-hidden select-none">
      {/* Background ambient security glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-[#0B4F9E]/20 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[#C8102E]/10 blur-3xl pointer-events-none -z-10" />

      {/* Top Header */}
      <header className="w-full max-w-4xl flex items-center justify-between pb-6 border-b border-zinc-800/80">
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
              <span className="text-sm font-black tracking-tight text-white">Al-Khidmat Raazi Hospital</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-[#C8102E]/20 text-[#f87171] border border-[#C8102E]/40">
                Staff Security
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-mono">Rawalpindi · Not-for-Profit</p>
          </div>
        </Link>
        <span className="text-xs text-zinc-400 font-mono">Operations Gate</span>
      </header>

      {/* Security Check Card */}
      <main className="w-full max-w-md my-auto py-12">
        <div className="rounded-3xl bg-[#0D1526]/90 border border-zinc-800/80 p-8 shadow-2xl backdrop-blur-xl text-center space-y-6">
          {status === 'checking' ? (
            <>
              <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center mx-auto text-sky-400 animate-pulse">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
              <div className="space-y-2">
                <h1 className="text-lg font-bold text-white tracking-tight">Verifying Staff Authorization</h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Authenticating administrative credentials for <span className="text-sky-300 font-semibold">{portalName}</span>...
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400 animate-bounce">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-950/60 border border-rose-800/50 text-rose-300 text-[11px] font-semibold tracking-wide uppercase">
                  <Lock className="w-3 h-3" /> Protected Operational Route
                </div>
                <h1 className="text-lg font-bold text-white tracking-tight">Staff Authorization Required</h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Access to <span className="text-slate-200 font-semibold">{portalName}</span> is restricted to authorized hospital personnel. Redirecting to staff login portal...
                </p>
              </div>
              <div className="pt-2">
                <a
                  href={loginUrl}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#0B4F9E] to-sky-600 hover:from-[#0d5bb5] hover:to-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-950/40 transition-all cursor-pointer"
                >
                  <span>Enter Staff Credentials</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-4xl pt-6 border-t border-zinc-800/80 text-center">
        <p className="text-[11px] text-zinc-400">
          Al-Khidmat Raazi Hospital Rawalpindi · Authorized Operations Portal · Confidential System
        </p>
      </footer>
    </div>
  )
}
