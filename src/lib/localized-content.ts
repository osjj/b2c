import type { AppLocale } from '@/i18n/routing'

export const publishedFrench = { locale: 'fr', status: 'PUBLISHED' } as const

/** The caller selects only translated fields and filters the relation by publishedFrench. */
export function projectPublishedContent<T extends object, B extends { translations: T[] }>(
  record: B,
  locale: AppLocale,
) {
  const { translations, ...base } = record
  const translated = translations[0]
  const availableLocales: AppLocale[] = translated ? ['en', 'fr'] : ['en']
  if (locale === 'fr' && !translated) return null
  return { ...base, ...(locale === 'fr' ? translated : {}), availableLocales }
}
