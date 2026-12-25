'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  ShieldCheck,
  KeyRound,
  UserPlus,
  Users,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  History,
  Lock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import {
  DEFAULT_ROLE_DEFINITIONS,
  PERMISSION_CATALOG,
  validatePasswordStrength,
  type PermissionKey,
  type RoleDefinition,
  type RolePermissionsMatrix,
} from '@/lib/auth/rbac'

interface StaffAccountRow {
  id: string
  username: string
  email: string
  name: string
  role: string
  isActive: boolean
  tokenVersion: number
  customPermissions?: { grant?: string[]; revoke?: string[] }
  effectivePermissions: string[]
  lastLoginAt?: string | null
}

interface AuditEntry {
  id: string
  timestamp: string
  actorName: string
  actorRole: string
  action: string
  target: string
  details: string
  ip?: string
}

export function StaffSecurityManager() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [currentStaff, setCurrentStaff] = useState<any>(null)
  const [canManageUsers, setCanManageUsers] = useState(false)
  const [canManagePermissions, setCanManagePermissions] = useState(false)
  const [canResetPasswords, setCanResetPasswords] = useState(false)
  const [canViewAudit, setCanViewAudit] = useState(false)

  const [accounts, setAccounts] = useState<StaffAccountRow[]>([])
  const [roles, setRoles] = useState<RoleDefinition[]>(DEFAULT_ROLE_DEFINITIONS)
  const [roleMatrix, setRoleMatrix] = useState<RolePermissionsMatrix | null>(null)
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([])

  // Progressive disclosure keeps daily view simple
  const [showMatrix, setShowMatrix] = useState(false)
  const [showAudit, setShowAudit] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showAddRole, setShowAddRole] = useState(false)
  const [newRoleLabel, setNewRoleLabel] = useState('')
  const [newRoleRank, setNewRoleRank] = useState('45')
  const [newRoleDesc, setNewRoleDesc] = useState('')
  const [resetTarget, setResetTarget] = useState<StaffAccountRow | null>(null)
  const [resetPass, setResetPass] = useState('')
  const [overrideTarget, setOverrideTarget] = useState<StaffAccountRow | null>(null)

  // Self-password change
  const [curPass, setCurPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')

  // Create user
  const [uName, setUName] = useState('')
  const [uUsername, setUUsername] = useState('')
  const [uEmail, setUEmail] = useState('')
  const [uRole, setURole] = useState<string>('reception')
  const [uPass, setUPass] = useState('')

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 5000)
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await safeApiFetch('/api/admin/staff-rbac', {
        method: 'GET',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders(),
      })
      if (res.ok && res.data?.success) {
        setCurrentStaff(res.data.currentStaff)
        setCanManageUsers(Boolean(res.data.canManageUsers))
        setCanManagePermissions(Boolean(res.data.canManagePermissions))
        setCanResetPasswords(Boolean(res.data.canResetPasswords))
        setCanViewAudit(Boolean(res.data.canViewAudit))
        setAccounts(res.data.accounts || [])
        setRoles(Array.isArray(res.data.roles) && res.data.roles.length > 0 ? res.data.roles : DEFAULT_ROLE_DEFINITIONS)
        setRoleMatrix(res.data.roleMatrix || null)
        setAuditLog(res.data.auditLog || [])
      } else {
        flash(res.data?.error || 'Could not load staff security settings.', 'err')
      }
    } catch {
      flash('Network error loading security settings.', 'err')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function postRbac(payload: Record<string, any>) {
    setSaving(true)
    try {
      const res = await safeApiFetch('/api/admin/staff-rbac', {
        method: 'POST',
        credentials: 'include',
        headers: getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      })
      if (!res.ok || !res.data?.success) {
        flash(res.data?.error || res.error || 'Action failed.', 'err')
        return null
      }
      flash(res.data.message || 'Saved successfully.')
      await loadData()
      return res.data
    } finally {
      setSaving(false)
    }
  }

  async function handleSelfPassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPass !== confirmPass) {
      flash('New passwords do not match.', 'err')
      return
    }
    const check = validatePasswordStrength(newPass)
    if (!check.valid) {
      flash(check.errors[0] || 'Password too weak.', 'err')
      return
    }
    const out = await postRbac({ action: 'self_change_password', currentPassword: curPass, newPassword: newPass })
    if (out) {
      setCurPass('')
      setNewPass('')
      setConfirmPass('')
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    const check = validatePasswordStrength(uPass)
    if (!check.valid) {
      flash(check.errors[0] || 'Password too weak.', 'err')
      return
    }
    const out = await postRbac({
      action: 'create_user',
      name: uName.trim(),
      username: uUsername.trim(),
      email: uEmail.trim() || undefined,
      role: uRole,
      password: uPass,
    })
    if (out) {
      setUName(''); setUUsername(''); setUEmail(''); setUPass(''); setURole('reception'); setShowCreateForm(false)
    }
  }

  function roleLabelOf(roleKey: string) {
    return roles.find((r) => r.key === roleKey)?.label || roleKey
  }

  function roleShortOf(roleKey: string) {
    return roles.find((r) => r.key === roleKey)?.short || roleKey
  }

  function toggleRolePermission(role: string, perm: PermissionKey) {
    if (!roleMatrix || role === 'super_admin') return
    if (role === 'viewer' && perm !== 'appointments.view' && perm !== 'security.view_audit') return
    const cur = new Set(roleMatrix[role] || [])
    if (cur.has(perm)) cur.delete(perm)
    else cur.add(perm)
    setRoleMatrix({ ...roleMatrix, [role]: Array.from(cur) })
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault()
    if (!newRoleLabel.trim()) return
    const out = await postRbac({
      action: 'create_role',
      label: newRoleLabel.trim(),
      short: newRoleLabel.trim().slice(0, 16),
      rank: Math.max(5, Math.min(99, parseInt(newRoleRank, 10) || 45)),
      description: newRoleDesc.trim() || 'Custom hospital hierarchy role',
      permissions: ['appointments.view'],
    })
    if (out) {
      setNewRoleLabel(''); setNewRoleRank('45'); setNewRoleDesc(''); setShowAddRole(false)
    }
  }

  const strength = validatePasswordStrength(newPass)
  const groupedPerms = PERMISSION_CATALOG.reduce<Record<string, typeof PERMISSION_CATALOG>>((acc, p) => {
    acc[p.group] = acc[p.group] || []
    acc[p.group]!.push(p)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Staff Accounts, Roles & Password Security</span>
          </div>
          <h2 className="text-lg font-extrabold text-white mt-1">
            Permissions Hierarchy & Password Management
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 max-w-2xl">
            Manage who can pause appointments, hide doctors or departments, edit receipts, restore backups, or change passwords. Every reset immediately logs out old sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-semibold text-slate-200 hover:bg-[#1a2944] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          <span>Refresh</span>
        </button>
      </div>

      {msg && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-2',
            msg.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
          )}
        >
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* 1. Change My Password (Available to every signed-in staff user) */}
      <form onSubmit={handleSelfPassword} className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <KeyRound className="w-4 h-4" />
            <span>Change My Password</span>
          </div>
          {currentStaff && (
            <span className="text-[11px] font-mono text-slate-400">
              Signed in: {currentStaff.email} ({roleShortOf(currentStaff.role)})
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="password"
            value={curPass}
            onChange={(e) => setCurPass(e.target.value)}
            placeholder="Current password"
            className="px-3 py-2.5 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
            required
          />
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password (12+ chars, Aa1!)"
            className="px-3 py-2.5 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
            required
          />
          <input
            type="password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="Confirm new password"
            className="px-3 py-2.5 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
            required
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={cn(
                    'w-6 h-1.5 rounded-full',
                    newPass && strength.score >= lvl
                      ? strength.score >= 4 ? 'bg-emerald-500' : strength.score >= 2 ? 'bg-amber-400' : 'bg-rose-500'
                      : 'bg-[#1f3050]'
                  )}
                />
              ))}
            </div>
            <span>{newPass ? (strength.valid ? 'Strong password' : strength.errors[0]) : 'Use 12+ chars with upper, lower, number & symbol'}</span>
          </div>

          <button
            type="submit"
            disabled={saving || !curPass || !newPass || !confirmPass}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Update Password
          </button>
        </div>
      </form>

      {/* 2. Staff Accounts Ledger (Authorized Staff Only) */}
      {canManageUsers && (
        <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
              <Users className="w-4 h-4" />
              <span>Staff Accounts ({accounts.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{showCreateForm ? 'Close Form' : 'Add Staff Account'}</span>
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateUser} className="p-4 rounded-xl bg-[#0B1221] border border-[#1E3050] grid grid-cols-1 md:grid-cols-5 gap-3">
              <input value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Full name *" required className="px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white" />
              <input value={uUsername} onChange={(e) => setUUsername(e.target.value)} placeholder="Username *" required className="px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white font-mono" />
              <input value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email (optional)" className="px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white" />
              <select value={uRole} onChange={(e) => setURole(e.target.value)} className="px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white">
                {roles.map((r) => (
                  <option key={r.key} value={r.key}>{r.label} (Rank {r.rank})</option>
                ))}
              </select>
              <input type="password" value={uPass} onChange={(e) => setUPass(e.target.value)} placeholder="Password (12+ Aa1!)" required className="px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white" />
              <div className="md:col-span-5 flex justify-end">
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                  Create Account
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[#17243B]">
            {accounts.map((acc) => (
              <div key={acc.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">{acc.name}</span>
                    <span className="font-mono text-[11px] text-slate-400">@{acc.username}</span>
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold border', acc.isActive ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/10 text-rose-300 border-rose-500/30')}>
                      {acc.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {acc.email} · {acc.effectivePermissions.length} permissions
                    {acc.lastLoginAt ? ` · Last login: ${new Date(acc.lastLoginAt).toLocaleString()}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={acc.role}
                    disabled={saving || (acc.role === 'super_admin' && currentStaff?.role !== 'super_admin')}
                    onChange={(e) => postRbac({ action: 'update_user', userId: acc.id, role: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-[11px] text-white"
                  >
                    {roles.map((r) => (
                      <option key={r.key} value={r.key}>{r.short} ({r.rank})</option>
                    ))}
                  </select>

                  {canResetPasswords && (
                    <button
                      type="button"
                      onClick={() => { setResetTarget(acc); setResetPass('') }}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 text-[11px] font-semibold hover:bg-amber-500/20 cursor-pointer"
                    >
                      Reset Password
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setOverrideTarget(overrideTarget?.id === acc.id ? null : acc)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-slate-300 text-[11px] font-semibold hover:bg-[#1a2944] cursor-pointer"
                  >
                    Overrides
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      if (!confirm(`${acc.isActive ? 'Disable' : 'Reactivate'} ${acc.name}?`)) return
                      postRbac({ action: 'toggle_active', userId: acc.id, isActive: !acc.isActive })
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer',
                      acc.isActive
                        ? 'border-rose-500/30 text-rose-300 hover:bg-rose-500/10'
                        : 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                    )}
                  >
                    {acc.isActive ? 'Disable' : 'Enable'}
                  </button>
                </div>

                {/* Inline password reset drawer */}
                {resetTarget?.id === acc.id && (
                  <div className="w-full pt-2 flex flex-wrap items-center gap-2">
                    <input
                      type="password"
                      value={resetPass}
                      onChange={(e) => setResetPass(e.target.value)}
                      placeholder="New strong password (12+ chars, Aa1!)"
                      className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-[#131d31] border border-amber-500/40 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        const res = await postRbac({ action: 'reset_password', userId: acc.id, newPassword: resetPass })
                        if (res) { setResetTarget(null); setResetPass('') }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Save & Log Out User
                    </button>
                    <button type="button" onClick={() => setResetTarget(null)} className="px-2.5 py-2 text-xs text-slate-400 cursor-pointer">
                      Cancel
                    </button>
                  </div>
                )}

                {/* Per-user custom permission overrides */}
                {overrideTarget?.id === acc.id && acc.role !== 'super_admin' && (
                  <div className="w-full mt-2 p-3 rounded-xl bg-[#0B1221] border border-[#1E3050] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-300">
                      Quick Per-User Exceptions (defaults come from {roleLabelOf(acc.role)})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                      {PERMISSION_CATALOG.filter((p) => !p.key.startsWith('staff.')).map((p) => {
                        const active = acc.effectivePermissions.includes(p.key)
                        return (
                          <label key={p.key} className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => {
                                const grants = new Set(acc.customPermissions?.grant || [])
                                const revokes = new Set(acc.customPermissions?.revoke || [])
                                if (active) { grants.delete(p.key); revokes.add(p.key) }
                                else { revokes.delete(p.key); grants.add(p.key) }
                                postRbac({
                                  action: 'update_user',
                                  userId: acc.id,
                                  role: acc.role,
                                  customPermissions: { grant: Array.from(grants), revoke: Array.from(revokes) },
                                })
                              }}
                              className="accent-sky-500"
                            />
                            <span className="truncate">{p.label}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Collapsible Advanced Role Permissions Matrix */}
      {canManagePermissions && roleMatrix && (
        <div className="rounded-2xl bg-[#060A14] border border-[#17243B] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMatrix((v) => !v)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-[#0b1323] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
              <Lock className="w-4 h-4" />
              <span>Advanced Permissions Matrix (Role Hierarchy)</span>
            </div>
            {showMatrix ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {showMatrix && (
            <div className="px-5 pb-5 space-y-5 border-t border-[#17243B] pt-4">
              {/* Insertable & Adjustable Custom Hierarchy Roles */}
              <div className="p-4 rounded-xl bg-[#0B1221] border border-[#1E3050] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Hierarchy Roles & Ranks (Adjustable & Insertable)</div>
                    <p className="text-[11px] text-slate-400">Higher rank = higher authority (Super Admin is 100). Add custom roles like OPD Supervisor or Billing Officer anytime.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddRole((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B4F9E] hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {showAddRole ? 'Close' : '+ Add Role Tier'}
                  </button>
                </div>

                {showAddRole && (
                  <form onSubmit={handleCreateRole} className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-1">
                    <input value={newRoleLabel} onChange={(e) => setNewRoleLabel(e.target.value)} placeholder="Role Name (e.g. OPD Supervisor) *" required className="md:col-span-4 px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white" />
                    <input type="number" min={5} max={99} value={newRoleRank} onChange={(e) => setNewRoleRank(e.target.value)} placeholder="Rank (5-99)" className="md:col-span-2 px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white tabular-nums" />
                    <input value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} placeholder="Short description" className="md:col-span-4 px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white" />
                    <button type="submit" disabled={saving} className="md:col-span-2 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                      Insert Role
                    </button>
                  </form>
                )}

                <div className="divide-y divide-[#16243E]">
                  {roles.map((r) => (
                    <div key={r.key} className="py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono font-bold tabular-nums">#{r.rank}</span>
                        <span className="font-bold text-white">{r.label}</span>
                        <span className="text-slate-500 font-mono">({r.key})</span>
                        {!r.isBuiltIn && <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">Custom</span>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {r.key !== 'super_admin' && (
                          <>
                            <input
                              type="number"
                              min={5}
                              max={99}
                              defaultValue={r.rank}
                              onBlur={(e) => {
                                const nextRank = Math.max(5, Math.min(99, parseInt(e.target.value, 10) || r.rank))
                                if (nextRank !== r.rank) postRbac({ action: 'update_role', key: r.key, rank: nextRank })
                              }}
                              title="Edit hierarchy rank (5–99)"
                              className="w-16 px-2 py-1 rounded bg-[#131d31] border border-[#21355a] text-white text-center tabular-nums"
                            />
                            {!r.isBuiltIn && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Delete custom role '${r.label}'?`)) postRbac({ action: 'delete_role', key: r.key })
                                }}
                                className="px-2 py-1 rounded border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E3050] text-slate-400">
                      <th className="text-left py-2 pr-3 font-semibold min-w-[210px]">Permission</th>
                      {roles.map((r) => (
                        <th key={r.key} className="text-center py-2 px-2 font-semibold whitespace-nowrap">{r.short}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132037]">
                    {Object.entries(groupedPerms).map(([grp, items]) => (
                      <React.Fragment key={grp}>
                        <tr className="bg-[#0B1221]">
                          <td colSpan={roles.length + 1} className="py-1.5 px-2 text-[10px] uppercase tracking-wider font-bold text-sky-400">
                            {grp}
                          </td>
                        </tr>
                        {items.map((perm) => (
                          <tr key={perm.key} className="hover:bg-[#0D1629]">
                            <td className="py-2 pr-3 text-slate-200">{perm.label}</td>
                            {roles.map((r) => {
                              const locked = r.key === 'super_admin' || (r.key === 'viewer' && perm.key !== 'appointments.view' && perm.key !== 'security.view_audit')
                              const checked = (roleMatrix[r.key] || []).includes(perm.key)
                              return (
                                <td key={r.key} className="text-center py-2 px-2">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={locked}
                                    onChange={() => toggleRolePermission(r.key, perm.key)}
                                    className="accent-emerald-500 w-3.5 h-3.5 disabled:opacity-40 cursor-pointer"
                                  />
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (confirm('Reset all role permissions to hospital defaults?')) postRbac({ action: 'reset_role_matrix' })
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#21355a] text-xs font-semibold text-slate-300 hover:bg-[#131d31] cursor-pointer"
                >
                  Reset Defaults
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => postRbac({ action: 'update_role_matrix', roleMatrix })}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Save Role Matrix
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Collapsible Security Audit Log */}
      {canViewAudit && (
        <div className="rounded-2xl bg-[#060A14] border border-[#17243B] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAudit((v) => !v)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-[#0b1323] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <History className="w-4 h-4 text-sky-400" />
              <span>Security & Changes Audit Log ({auditLog.length})</span>
            </div>
            {showAudit ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {showAudit && (
            <div className="px-5 pb-5 border-t border-[#17243B] pt-3 max-h-80 overflow-y-auto divide-y divide-[#132037] text-[11px]">
              {auditLog.length === 0 ? (
                <p className="text-slate-400 py-4 text-center">No security events logged yet.</p>
              ) : (
                auditLog.map((e) => (
                  <div key={e.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sky-400 font-bold">{e.action}</span>
                      <span className="text-slate-400"> · {e.actorName} ({e.actorRole}) → </span>
                      <span className="text-white">{e.target}</span>
                      {e.details && <span className="text-slate-500"> · {e.details}</span>}
                    </div>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {new Date(e.timestamp).toLocaleString('en-US', { timeZone: 'Asia/Karachi' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
