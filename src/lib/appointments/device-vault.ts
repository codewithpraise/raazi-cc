/**
 * Raazi Hospital Rawalpindi — Phase 2 Appointment System
 * Cryptographic Device Vault & Ethical Telemetry Engine
 * 
 * Architecture Principles:
 * 1. Zero Invasive Tracking: No canvas drawing, audio context perturbation, or font fingerprinting.
 * 2. High-Entropy Determinism: Generates a stable, cryptographically random Device ID stored in localStorage.
 * 3. Purpose Limitation: Telemetry is strictly utilized for patient safety, arrival detection, and clinical triage.
 * 4. Transparent & Clearable: Patients can permanently purge their device vault from the UI at any time.
 */

export interface ClientTelemetryInsights {
  deviceId: string
  deviceType: 'mobile' | 'tablet' | 'desktop'
  browserFamily: string
  osFamily: string
  screenResolution: string
  preferredLocale: 'en' | 'ur'
  isOnline: boolean
  visitCount: number
  clientTimestamp: string
}

const DEVICE_ID_KEY = 'raazi_device_id_v1'
const VISIT_COUNT_KEY = 'raazi_visit_count_v1'

/**
 * Retrieves the persistent high-entropy device ID or securely creates a new one.
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') {
    return 'server_environment'
  }

  try {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY)
    if (!deviceId) {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        deviceId = `rz_dev_${crypto.randomUUID()}`
      } else {
        deviceId = `rz_dev_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
      }
      localStorage.setItem(DEVICE_ID_KEY, deviceId)
    }
    return deviceId
  } catch {
    return `rz_dev_ephemeral_${Date.now()}`
  }
}

/**
 * Increments and returns the anonymized local consultation count.
 */
export function incrementVisitCount(): number {
  if (typeof window === 'undefined') return 1
  try {
    const raw = localStorage.getItem(VISIT_COUNT_KEY)
    const count = (raw ? parseInt(raw, 10) : 0) + 1
    localStorage.setItem(VISIT_COUNT_KEY, String(count))
    return count
  } catch {
    return 1
  }
}

/**
 * Detects device category, operating system, and browser without invasive profiling.
 */
export function getClientTelemetryInsights(locale: string = 'en'): ClientTelemetryInsights {
  const deviceId = getOrCreateDeviceId()

  if (typeof window === 'undefined') {
    return {
      deviceId,
      deviceType: 'desktop',
      browserFamily: 'Server/Node',
      osFamily: 'Server',
      screenResolution: '1920x1080',
      preferredLocale: locale === 'ur' ? 'ur' : 'en',
      isOnline: true,
      visitCount: 1,
      clientTimestamp: new Date().toISOString(),
    }
  }

  // Device Category
  const ua = navigator.userAgent || ''
  const isMobile = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
  const isTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua)
  const deviceType: 'mobile' | 'tablet' | 'desktop' = isTablet
    ? 'tablet'
    : isMobile
    ? 'mobile'
    : 'desktop'

  // OS Family
  let osFamily = 'Unknown OS'
  if (/Windows/i.test(ua)) osFamily = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(ua)) osFamily = 'macOS'
  else if (/iPhone|iPad|iPod/i.test(ua)) osFamily = 'iOS'
  else if (/Android/i.test(ua)) osFamily = 'Android'
  else if (/Linux/i.test(ua)) osFamily = 'Linux'

  // Browser Family
  let browserFamily = 'Web Browser'
  if (/Edg\//i.test(ua)) browserFamily = 'Microsoft Edge'
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserFamily = 'Chrome'
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserFamily = 'Safari'
  else if (/Firefox\//i.test(ua)) browserFamily = 'Firefox'

  // Screen resolution
  const width = window.screen?.width || window.innerWidth || 0
  const height = window.screen?.height || window.innerHeight || 0
  const screenResolution = `${width}x${height}`

  // Visit Count
  let visitCount = 1
  try {
    const raw = localStorage.getItem(VISIT_COUNT_KEY)
    visitCount = raw ? parseInt(raw, 10) : 1
  } catch {}

  return {
    deviceId,
    deviceType,
    browserFamily,
    osFamily,
    screenResolution,
    preferredLocale: locale === 'ur' ? 'ur' : 'en',
    isOnline: navigator.onLine ?? true,
    visitCount,
    clientTimestamp: new Date().toISOString(),
  }
}

/**
 * Purges the device vault and all stored appointment history.
 */
export function purgeDeviceVault(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(DEVICE_ID_KEY)
    localStorage.removeItem(VISIT_COUNT_KEY)
    localStorage.removeItem('raazi_appointment_history')
  } catch (err) {
    console.error('Failed to purge device vault:', err)
  }
}
