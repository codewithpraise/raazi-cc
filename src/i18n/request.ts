import { getRequestConfig } from 'next-intl/server'
import { notFound } from 'next/navigation'

export const locales = ['en', 'ur'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

export const localeConfig: Record<Locale, { label: string; dir: 'ltr' | 'rtl'; nativeLabel: string }> = {
  en: { label: 'English', dir: 'ltr', nativeLabel: 'English' },
  ur: { label: 'Urdu', dir: 'rtl', nativeLabel: 'اردو' },
}

import enMessages from './messages/en.json'
import urMessages from './messages/ur.json'

const messagesMap = {
  en: enMessages,
  ur: urMessages,
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale
  if (!locale || !locales.includes(locale as Locale)) {
    locale = defaultLocale
  }

  const validLocale = (locale as Locale) in messagesMap ? (locale as Locale) : defaultLocale

  return {
    locale: validLocale,
    messages: messagesMap[validLocale],
  }
})
