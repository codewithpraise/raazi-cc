'use client'

/**
 * Real, honest in-browser acceptance notifications (zero fake SMS promises).
 * Supports Web Notification API + gentle Web Audio chime + localStorage sync
 * across tabs whenever hospital reception accepts, declines, or expires a request.
 */

export function supportsBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && typeof Notification !== 'undefined'
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!supportsBrowserNotifications()) return 'unsupported'
  try {
    return Notification.permission
  } catch {
    return 'unsupported'
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!supportsBrowserNotifications()) return 'unsupported'
  try {
    if (Notification.permission === 'granted') return 'granted'
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

export function playSoftAcceptanceChime(tone: 'accepted' | 'alert' = 'accepted'): void {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    if (tone === 'accepted') {
      // Pleasant ascending triad chime (C5 -> E5 -> G5)
      osc.frequency.setValueAtTime(523.25, ctx.currentTime)
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.11)
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.22)
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.55)
    } else {
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      osc.frequency.setValueAtTime(392, ctx.currentTime + 0.12)
      gain.gain.setValueAtTime(0.07, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    }
  } catch {}
}

export function fireAcceptanceNotification(opts: {
  reference: string
  status: string
  tokenNumber?: string | null
  doctorName?: string
  departmentName?: string
  buildingCode?: string | null
  reason?: string | null
  isUrdu?: boolean
  playSound?: boolean
}): boolean {
  const isAccepted = opts.status === 'confirmed' || opts.status === 'checked_in'
  const isExpired = opts.status === 'expired'
  const isDeclined = opts.status === 'rejected'

  if (opts.playSound !== false) {
    playSoftAcceptanceChime(isAccepted ? 'accepted' : 'alert')
  }

  if (!supportsBrowserNotifications() || Notification.permission !== 'granted') {
    return false
  }

  try {
    const title = isAccepted
      ? opts.isUrdu
        ? `اپوائنٹمنٹ منظور! ٹوکن ${opts.tokenNumber || ''}`
        : `Booking Accepted! Token ${opts.tokenNumber || 'Issued'}`
      : isExpired
        ? opts.isUrdu
          ? `درخواست کی مدت ختم (${opts.reference})`
          : `Request Expired (${opts.reference})`
        : isDeclined
          ? opts.isUrdu
            ? `درخواست مسترد (${opts.reference})`
            : `Request Declined (${opts.reference})`
          : `Appointment Update (${opts.reference})`

    const body = isAccepted
      ? opts.isUrdu
        ? `${opts.doctorName || 'OPD'} · ${opts.buildingCode ? `${opts.buildingCode} · ` : ''}ریفرنس ${opts.reference} — برائے مہربانی وقت سے ۱۵ منٹ پہلے تشریف لائیں۔`
        : `${opts.doctorName || 'OPD'}${opts.buildingCode ? ` · ${opts.buildingCode}` : ''} · Ref ${opts.reference}. Please arrive 15 min early.`
      : isExpired
        ? opts.isUrdu
          ? 'مقررہ وقت گزرنے کی وجہ سے درخواست ختم ہوگئی۔ نیا وقت بک کریں۔'
          : 'Your requested slot time passed before reception accepted it. Please book a new slot.'
        : opts.reason || `Status updated to ${opts.status.replace(/_/g, ' ')}.`

    const notif = new Notification(title, {
      body,
      icon: '/media/branding/alkhidmat-raazi-hospital-logo.png',
      tag: `raazi-appt-${opts.reference}-${opts.status}`,
    })
    notif.onclick = () => {
      try {
        window.focus()
        notif.close()
      } catch {}
    }
    return true
  } catch {
    return false
  }
}

export function syncLocalBookingHistoryRecord(
  publicReference: string,
  patch: Record<string, unknown>
): void {
  if (typeof window === 'undefined' || !publicReference) return
  try {
    const raw = localStorage.getItem('raazi_appointment_history')
    if (!raw) return
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return
    const next = list.map((item: any) =>
      item && String(item.public_reference || '').toUpperCase() === publicReference.toUpperCase()
        ? { ...item, ...patch }
        : item
    )
    localStorage.setItem('raazi_appointment_history', JSON.stringify(next))
  } catch {}
}

export function formatRelativeMinutes(targetIso: string, nowMs: number = Date.now()): {
  label: string
  urgent: boolean
  past: boolean
  minutesLeft: number
} {
  const ts = new Date(targetIso).getTime()
  if (Number.isNaN(ts)) return { label: '', urgent: false, past: false, minutesLeft: 9999 }
  const diffMin = Math.round((ts - nowMs) / 60000)
  if (diffMin < 0) {
    const ago = Math.abs(diffMin)
    if (ago < 60) return { label: `${ago}m past`, urgent: true, past: true, minutesLeft: diffMin }
    const h = Math.floor(ago / 60)
    return { label: `${h}h past`, urgent: true, past: true, minutesLeft: diffMin }
  }
  if (diffMin === 0) return { label: 'Starting now', urgent: true, past: false, minutesLeft: 0 }
  if (diffMin < 60) return { label: `In ${diffMin}m`, urgent: diffMin <= 30, past: false, minutesLeft: diffMin }
  const h = Math.floor(diffMin / 60)
  const m = diffMin % 60
  if (h < 24) return { label: m > 0 ? `In ${h}h ${m}m` : `In ${h}h`, urgent: false, past: false, minutesLeft: diffMin }
  const d = Math.floor(h / 24)
  return { label: `In ${d}d`, urgent: false, past: false, minutesLeft: diffMin }
}
