import {defineRouting} from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
})

export type Locale = (typeof routing.locales)[number]
export type AppLocale = Locale

declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale
    Messages: typeof import('../messages/en').default
  }
}
