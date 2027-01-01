'use client'

import { useState, useEffect } from 'react'

export interface DoorstepServiceCard {
  id: string
  tagEn: string
  tagUr: string
  titleEn: string
  titleUr: string
  descEn: string
  descUr: string
  phone?: string
  whatsapp: string
  image?: string
}

export const DEFAULT_DOORSTEP_CARDS: DoorstepServiceCard[] = [
  {
    id: 'elab',
    tagEn: 'Raazi E-Lab',
    tagUr: 'رازی ای-لیب',
    titleEn: 'Home Sampling',
    titleUr: 'ہوم سیمپلنگ',
    descEn: 'Certified phlebotomists collect lab samples from your residence with sterile hospital cold-chain standards.',
    descUr: 'ماہر فلیبوٹومسٹ آپ کے گھر سے خون اور دیگر ٹیسٹوں کے نمونے محفوظ طریقے سے حاصل کرتے ہیں۔',
    whatsapp: '0301-1106666',
    image: '/media/gallery/raazi-hospital-main-entry.webp',
  },
  {
    id: 'pharmacy',
    tagEn: 'Raazi E-Pharmacy',
    tagUr: 'رازی ای-فارمیسی',
    titleEn: 'Medicine Home Delivery',
    titleUr: 'ادویات کی ہوم ڈلیوری',
    descEn: 'Genuine, temperature-controlled medications dispensed by licensed clinical pharmacists directly to your home.',
    descUr: 'مستند اور تصدیق شدہ ادویات کی گھر پر محفوظ ترسیل',
    whatsapp: '0301-1106666',
    image: '/media/gallery/raazi-hospital-exterior-facade.webp',
  },
  {
    id: 'diagnostic',
    tagEn: 'Raazi Diagnostics',
    tagUr: 'رازی ڈائیگنوسٹکس',
    titleEn: 'Diagnostic Tele-Assistance',
    titleUr: 'تشخیصی رہنمائی و رابطہ',
    descEn: 'Clinical triage, test preparation guidance, and diagnostic appointment coordination.',
    descUr: 'رپورٹس کی تشریح اور ہسپتال اپائنٹمنٹ میں رہنمائی۔',
    phone: '03111-1100330 Ext: 365',
    whatsapp: '0301-1106666',
    image: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
  },
]

const CMS_DRAFT_KEYS = ['raazi_content_studio_draft_v2', 'raazi_content_studio_draft'] as const
const STUDIO_FETCH_TTL_MS = 15_000

let cachedStudio: Record<string, any> | null = null
let lastFetchedAt = 0
let inFlightPromise: Promise<Record<string, any> | null> | null = null
const listeners = new Set<(data: Record<string, any> | null) => void>()

function sanitizeStudioBranding(val: any, key = ''): any {
  if (typeof val === 'string') {
    if (/(url|href|link|email|slug|id|image|logo|video|path|phone|whatsapp|facebook|youtube|instagram|linkedin|tiktok)/i.test(key)) {
      return val
    }
    if (/^(https?:\/\/|mailto:|\/)/i.test(val.trim()) || val.includes('@')) {
      return val
    }
    const trimmed = val.trim()
    if (
      key === 'visionStatementEn' &&
      trimmed === 'A 250-bed tertiary care healthcare landmark on Chandni Chowk, Satellite Town, delivering compassionate clinical excellence to every patient regardless of financial means.'
    ) {
      return 'A Hospital with excellent professional services to community in accordance with the principles of Islam.'
    }
    if (
      key === 'visionStatementUr' &&
      trimmed === 'چاندنی چوک سیٹلائٹ ٹاؤن راولپنڈی میں ۲۵۰ بستروں پر مشتمل جدید تدریسی ہسپتال جہاں مالی حیثیت سے قطع نظر ہر مریض کو اعلیٰ ترین علاج فراہم کیا جاتا ہے۔'
    ) {
      return 'اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔'
    }
    if (
      key === 'missionHeadlineUr' &&
      trimmed === '۲۰ سالہ قابلِ اعتماد شفا، جدید سرجری اور شریعہ کے مطابق زکوٰۃ نگہداشت'
    ) {
      return 'معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا'
    }
    if (
      key === 'footerMissionEn' &&
      trimmed === 'Delivering compassionate, clinical excellence through modern medical technology and Shariah-compliant Zakat assistance to the people of Rawalpindi and Islamabad.'
    ) {
      return 'To provide quality healthcare services at an affordable cost (not for profit)'
    }
    if (
      key === 'footerVisionEn' &&
      trimmed === 'To be the premier humanitarian teaching hospital, recognized for patient-centered compassion, advanced surgical care, and ethical healthcare leadership.'
    ) {
      return 'A Hospital with excellent professional services to community in accordance with the principles of Islam.'
    }
    return val
      .replace(/(?<![/@.\w-])Al-[Kk]hidmat\b(?![\w.])/g, 'Alkhidmat')
      .replace(/(?<![/@.\w-])Al\s+Khidmat\s+Raazi\b(?![\w.])/g, 'Alkhidmat Raazi')
      .replace(/(?<![/@.\w-])AL-KHIDMAT\b(?![\w.])/g, 'ALKHIDMAT')
      .replace(/\b159\+?\s+(verified\s+consultants?|PM&DC\s+recognized)/gi, '$1')
  }
  if (Array.isArray(val)) return val.map((item) => sanitizeStudioBranding(item, key))
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeStudioBranding(v, k)
    }
    return out
  }
  return val
}

function notifyListeners(next: Record<string, any> | null) {
  const clean = next ? sanitizeStudioBranding(next) : null
  cachedStudio = clean
  for (const listener of listeners) {
    try {
      listener(clean)
    } catch {}
  }
}

function readLocalSavedStudio(): Record<string, any> | null {
  if (typeof window === 'undefined') return null
  for (const key of CMS_DRAFT_KEYS) {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed
      }
    } catch {}
  }
  return null
}

function parseSavedTimestamp(obj: any): number {
  const ts = obj?.savedAt ? Date.parse(String(obj.savedAt)) : NaN
  return Number.isFinite(ts) ? ts : 0
}

/**
 * Push an updated studio snapshot immediately into memory and notify all live subscribers.
 */
export function publishLiveStudioSnapshot(payload: Record<string, any>) {
  if (!payload || typeof payload !== 'object') return
  lastFetchedAt = Date.now()
  notifyListeners(payload)
}

/**
 * Deduplicated live fetch for `/api/public/content-studio`.
 * Ensures all sections on a page share one uncached HTTP request.
 */
export async function fetchLiveStudioContent(force = false): Promise<Record<string, any> | null> {
  if (typeof window === 'undefined') return null
  const now = Date.now()
  if (!force && cachedStudio && now - lastFetchedAt < STUDIO_FETCH_TTL_MS) {
    return cachedStudio
  }
  if (!force && inFlightPromise) {
    return inFlightPromise
  }

  inFlightPromise = fetch(`/api/public/content-studio?t=${Date.now()}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      const serverData = json?.data || json
      if (serverData && typeof serverData === 'object' && Object.keys(serverData).length > 0) {
        lastFetchedAt = Date.now()
        const localData = readLocalSavedStudio()
        const merged =
          localData && parseSavedTimestamp(localData) > parseSavedTimestamp(serverData)
            ? localData
            : serverData
        notifyListeners(merged)
        return merged
      }
      const fallbackLocal = readLocalSavedStudio()
      if (fallbackLocal) {
        notifyListeners(fallbackLocal)
        return fallbackLocal
      }
      return cachedStudio
    })
    .catch(() => cachedStudio)
    .finally(() => {
      inFlightPromise = null
    })

  return inFlightPromise
}

/**
 * React hook subscribing any public component/page to live Content Studio updates.
 */
export function useLiveStudioContent(): Record<string, any> | null {
  const [studio, setStudio] = useState<Record<string, any> | null>(() => cachedStudio)

  useEffect(() => {
    listeners.add(setStudio)
    fetchLiveStudioContent(false)

    const onCmsEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail
      if (detail && typeof detail === 'object') {
        publishLiveStudioSnapshot(detail)
      } else {
        fetchLiveStudioContent(true)
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key && (CMS_DRAFT_KEYS as readonly string[]).includes(e.key) && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue)
          if (parsed && typeof parsed === 'object') {
            publishLiveStudioSnapshot(parsed)
          }
        } catch {}
      }
    }

    window.addEventListener('raazi_cms_updated', onCmsEvent)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(setStudio)
      window.removeEventListener('raazi_cms_updated', onCmsEvent)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return studio
}

/**
 * Splits a combined phone + extension string (e.g. "0311 1100330 Ext: 365") cleanly.
 */
export function splitPhoneAndExt(raw?: string | null): { phone: string; ext: string } {
  const value = String(raw || '').trim()
  if (!value) return { phone: '', ext: '' }
  const match = value.match(/^(.*?)(?:\s*(?:[,|/\-–]\s*)?\b(ext\.?\s*:?\s*[a-z0-9-]+))$/i)
  if (match) {
    return {
      phone: (match[1] ?? '').trim(),
      ext: (match[2] ?? '').replace(/^ext\.?\s*:?\s*/i, 'Ext: ').trim(),
    }
  }
  return { phone: value, ext: '' }
}

/**
 * Converts a display phone string into a safe `tel:` href.
 */
export function formatTelHref(raw?: string | null): string {
  const { phone } = splitPhoneAndExt(raw)
  const digits = phone.replace(/[^+\d]/g, '')
  return digits ? `tel:${digits}` : '#'
}

/**
 * Converts a Pakistani phone or WhatsApp link/number into a safe `https://wa.me/...` URL.
 */
export function formatWhatsAppHref(raw?: string | null): string {
  const value = String(raw || '').trim()
  if (!value) return '#'
  if (/^https?:\/\//i.test(value)) return value
  let digits = value.replace(/\D/g, '')
  if (!digits) return '#'
  if (digits.startsWith('0092')) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length >= 10) digits = `92${digits.slice(1)}`
  else if (!digits.startsWith('92') && digits.length === 10 && digits.startsWith('3')) digits = `92${digits}`
  return `https://wa.me/${digits}`
}

/**
 * Extracts a human-readable phone display string from a number or wa.me URL.
 */
export function formatWhatsAppDisplay(rawUrlOrNum?: string | null, fallback = '0300-5551943'): string {
  const value = String(rawUrlOrNum || '').trim()
  if (!value) return fallback
  if (!/^https?:\/\//i.test(value)) return value
  const m = value.match(/wa\.me\/(\d+)/i)
  if (!m) return fallback
  const d = m[1] ?? ''
  if (!d) return fallback
  if (d.startsWith('923') && d.length === 12) {
    return `0${d.slice(2, 5)}-${d.slice(5)}`
  }
  if (d.startsWith('92') && d.length >= 10) {
    return `0${d.slice(2)}`
  }
  return d
}

/**
 * Resolves live doorstep cards from Content Studio with clean fallback merge per card id/index.
 */
export function resolveDoorstepCards(studio: Record<string, any> | null | undefined): DoorstepServiceCard[] {
  const liveCards = Array.isArray(studio?.doorstepCards) ? studio.doorstepCards : []
  if (liveCards.length === 0) return DEFAULT_DOORSTEP_CARDS

  return liveCards.map((live: any, idx: number) => {
    const def =
      DEFAULT_DOORSTEP_CARDS.find((d) => d.id === live?.id) ??
      DEFAULT_DOORSTEP_CARDS[idx] ??
      DEFAULT_DOORSTEP_CARDS[0]!
    return {
      id: String(live?.id || def.id || `card-${idx}`),
      tagEn: typeof live?.tagEn === 'string' && live.tagEn.trim() ? live.tagEn : def.tagEn,
      tagUr: typeof live?.tagUr === 'string' && live.tagUr.trim() ? live.tagUr : def.tagUr,
      titleEn: typeof live?.titleEn === 'string' && live.titleEn.trim() ? live.titleEn : def.titleEn,
      titleUr: typeof live?.titleUr === 'string' && live.titleUr.trim() ? live.titleUr : def.titleUr,
      descEn: typeof live?.descEn === 'string' && live.descEn.trim() ? live.descEn : def.descEn,
      descUr: typeof live?.descUr === 'string' && live.descUr.trim() ? live.descUr : def.descUr,
      phone: live?.phone !== undefined ? String(live.phone) : def.phone,
      whatsapp: live?.whatsapp !== undefined ? String(live.whatsapp) : def.whatsapp,
      image: live?.image !== undefined ? String(live.image) : def.image,
    }
  })
}

/**
 * Reads a localized studio field when present and non-empty.
 */
export function pickStudioString(
  studio: Record<string, any> | null | undefined,
  enKey: string,
  urKey: string | null,
  isUrdu: boolean,
  fallback: string
): string {
  if (!studio) return fallback
  if (isUrdu && urKey && typeof studio[urKey] === 'string' && studio[urKey].trim()) {
    return studio[urKey]
  }
  if (!isUrdu && typeof studio[enKey] === 'string' && studio[enKey].trim()) {
    return studio[enKey]
  }
  return fallback
}
