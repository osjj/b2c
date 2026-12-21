import {defineRouting} from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['en', 'fr', 'es'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
})

export type Locale = (typeof routing.locales)[number]
export type AppLocale = Locale
export const nonDefaultLocales = ['fr', 'es'] as const
export type NonDefaultLocale = (typeof nonDefaultLocales)[number]

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'en' || value === 'fr' || value === 'es'
}

export function isNonDefaultLocale(value: unknown): value is NonDefaultLocale {
  return value === 'fr' || value === 'es'
}

export function normalizeAppLocale(value: unknown): AppLocale {
  return isAppLocale(value) ? value : 'en'
}

declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale
    Messages: typeof import('../messages/en').default
  }
}
