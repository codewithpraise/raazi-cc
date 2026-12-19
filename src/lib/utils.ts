import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'
import { getCanonicalSiteUrl } from '@/lib/seo'

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        'text-urdu-xs',
        'text-urdu-sm',
        'text-urdu-base',
        'text-urdu-lg',
        'text-urdu-xl',
        'text-urdu-2xl',
        'text-urdu-3xl',
      ],
      'text-color': [
        'text-emergency',
        {
          'text-brand-red': [
            '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950',
          ],
        },
        {
          'text-brand-blue': [
            '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950',
          ],
        },
      ],
    },
  },
})

/** Merge Tailwind class names with conflict resolution */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs))
}

/** Format phone number for tel: links (remove spaces/dashes) */
export function formatTelLink(phone: string): string {
  return `tel:${phone.replace(/[\s\-\(\)]/g, '')}`
}

/** Format a date string in locale-appropriate format */
export function formatDate(dateString: string, locale: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-PK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

/** Truncate text to n words */
export function truncateWords(text: string, maxWords: number): string {
  const words = text.split(/\s+/)
  if (words.length <= maxWords) return text
  return words.slice(0, maxWords).join(' ') + '…'
}

/** Get initials from a name (for avatar fallbacks) */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')
}

/** Check if a URL is external */
export function isExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url, 'http://localhost')
    return parsed.origin !== 'http://localhost'
  } catch {
    return false
  }
}

/** Build a patient-friendly location string */
export function buildLocationString(
  parts: { building?: string; floor?: string; room?: string },
  locale: string
): string {
  const separator = locale === 'ur' ? '، ' : ', '
  return Object.values(parts)
    .filter(Boolean)
    .join(separator)
}

/** Map day code to display name */
export const DAY_NAMES: Record<string, { en: string; ur: string }> = {
  mon: { en: 'Monday', ur: 'پیر' },
  tue: { en: 'Tuesday', ur: 'منگل' },
  wed: { en: 'Wednesday', ur: 'بدھ' },
  thu: { en: 'Thursday', ur: 'جمعرات' },
  fri: { en: 'Friday', ur: 'جمعہ' },
  sat: { en: 'Saturday', ur: 'ہفتہ' },
  sun: { en: 'Sunday', ur: 'اتوار' },
}

/** Safe environment variable accessor */
export function getEnv(key: string): string {
  const value = process.env[key]
  if (!value) {
    console.warn(`[ENV] Missing environment variable: ${key}`)
    return ''
  }
  return value
}

/** Generate absolute URL */
export function absoluteUrl(path: string): string {
  const base = getCanonicalSiteUrl()
  return `${base}${path}`
}

/** Strip HTML tags from a string (for meta descriptions) */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}

/** Slugify a string */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}
