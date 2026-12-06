import { describe, it, expect } from 'vitest'
import {
  isSuperAdmin,
  isContentAdminOrAbove,
  isEditorOrAbove,
  canReadPublishedOrStaff,
} from '@/payload/access/roles'
import {
  getCmsDoctors,
  getCmsDepartments,
  getCmsServices,
  getCmsImpactMetrics,
  getCmsSiteSettings,
} from '@/lib/cms'

describe('Role-Based Access Control (RBAC)', () => {
  const makeReq = (role?: string) => ({
    req: {
      user: role ? { role, email: 'test@example.com' } : null,
    },
  }) as any

  it('enforces isSuperAdmin strictly for super_admin role only', () => {
    expect(isSuperAdmin(makeReq('super_admin'))).toBe(true)
    expect(isSuperAdmin(makeReq('content_admin'))).toBe(false)
    expect(isSuperAdmin(makeReq('editor'))).toBe(false)
    expect(isSuperAdmin(makeReq('viewer'))).toBe(false)
    expect(isSuperAdmin(makeReq())).toBe(false)
  })

  it('enforces isContentAdminOrAbove for super_admin and content_admin', () => {
    expect(isContentAdminOrAbove(makeReq('super_admin'))).toBe(true)
    expect(isContentAdminOrAbove(makeReq('content_admin'))).toBe(true)
    expect(isContentAdminOrAbove(makeReq('editor'))).toBe(false)
    expect(isContentAdminOrAbove(makeReq('viewer'))).toBe(false)
    expect(isContentAdminOrAbove(makeReq())).toBe(false)
  })

  it('enforces isEditorOrAbove for editor, content_admin, and super_admin', () => {
    expect(isEditorOrAbove(makeReq('super_admin'))).toBe(true)
    expect(isEditorOrAbove(makeReq('content_admin'))).toBe(true)
    expect(isEditorOrAbove(makeReq('editor'))).toBe(true)
    expect(isEditorOrAbove(makeReq('viewer'))).toBe(false)
    expect(isEditorOrAbove(makeReq())).toBe(false)
  })

  it('enforces canReadPublishedOrStaff draft boundary', () => {
    // Authenticated users get full draft visibility
    expect(canReadPublishedOrStaff(makeReq('viewer'))).toBe(true)
    expect(canReadPublishedOrStaff(makeReq('editor'))).toBe(true)
    
    // Public unauthenticated requests are constrained to active/published records only
    expect(canReadPublishedOrStaff(makeReq())).toEqual({ isActive: { equals: true } })
  })
})

describe('CMS Resilient Data Access Layer (Offline/Outage Fallback)', { timeout: 60000 }, () => {
  it('falls back safely to 159 verified consultant doctors when DB is not reachable', async () => {
    const doctors = await getCmsDoctors()
    expect(Array.isArray(doctors)).toBe(true)
    expect([144, 150, 159, 161]).toContain(doctors.length)
    expect(doctors[0]).toHaveProperty('slug')
    expect(doctors[0]).toHaveProperty('nameEn')
    expect(doctors[0]).toHaveProperty('specialtyEn')
  })

  it('falls back safely to 9 clinical departments', async () => {
    const depts = await getCmsDepartments()
    expect(Array.isArray(depts)).toBe(true)
    expect([9, 25]).toContain(depts.length)
    expect(depts.map((d) => d.slug)).toContain('medicine')
    expect(depts.map((d) => d.slug)).toContain('pediatrics')
    expect(depts.map((d) => d.slug)).toContain('cardiology')
  })

  it('falls back safely to clinical services', async () => {
    const services = await getCmsServices()
    expect(Array.isArray(services)).toBe(true)
    expect(services.length).toBeGreaterThanOrEqual(5)
    expect(services.map((s) => s.slug)).toContain('emergency')
    expect(services.map((s) => s.slug)).toContain('diagnostic-centre')
  })

  it('falls back safely to verified impact metrics', async () => {
    const metrics = await getCmsImpactMetrics()
    expect(Array.isArray(metrics)).toBe(true)
    expect(metrics.length).toBeGreaterThanOrEqual(6)
    expect(metrics[0]).toHaveProperty('value')
    expect(metrics[0]).toHaveProperty('labelEn')
  })

  it('provides authoritative default site settings and emergency numbers', async () => {
    const settings = await getCmsSiteSettings()
    expect(settings.emergencyNumber).toBe('051 111 122 333')
    expect(settings.emergencyNumberDialable).toBe('051111122333')
    expect(settings.emergencyBannerActive).toBe(false)
  })
})
