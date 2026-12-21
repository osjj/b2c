import { isNonDefaultLocale, nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'

export function publishedLocale(locale: NonDefaultLocale) {
  return { locale, status: 'PUBLISHED' as const }
}

export const publishedTranslations = {
  locale: { in: [...nonDefaultLocales] as string[] },
  status: 'PUBLISHED' as const,
}

export const publishedFrench = publishedLocale('fr')

/** The caller selects only translated fields (plus optional locale) filtered by publishedTranslations. */
export function projectPublishedContent<T extends object, B extends { translations: T[] }>(
  record: B,
  locale: AppLocale,
) {
  const { translations, ...base } = record
  const byLocale = new Map<NonDefaultLocale, Record<string, unknown>>()
  for (const item of translations) {
    const { locale: itemLocale = 'fr', ...fields } = item as Record<string, unknown>
    if (isNonDefaultLocale(itemLocale)) {
      byLocale.set(itemLocale, fields)
    }
  }
  const availableLocales: AppLocale[] = ['en', ...nonDefaultLocales.filter(lang => byLocale.has(lang))]
  if (isNonDefaultLocale(locale)) {
    const translated = byLocale.get(locale)
    if (!translated) return null
    return { ...base, ...(translated as Omit<T, 'locale'>), availableLocales }
  }
  return { ...base, availableLocales }
}
