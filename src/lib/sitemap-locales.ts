import type { MetadataRoute } from 'next'
import { nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'
import { buildLocalizedAlternates } from './seo-alternates'

export type SitemapLocaleDates = Partial<Record<NonDefaultLocale, Date | undefined>>

export function sitemapLanguageEntries(
  entry: MetadataRoute.Sitemap[number],
  baseUrl: string,
  localized: boolean | SitemapLocaleDates,
  frenchUpdatedAt?: Date,
): MetadataRoute.Sitemap {
  const pathname = new URL(entry.url).pathname
  const localeMap: SitemapLocaleDates = typeof localized === 'boolean'
    ? (localized ? { fr: frenchUpdatedAt } : {})
    : localized
  const activeNonDefault = nonDefaultLocales.filter(locale => Object.hasOwn(localeMap, locale))
  const availableLocales: AppLocale[] = ['en', ...activeNonDefault]
  const { languages } = buildLocalizedAlternates({ pathname, locale: 'en', availableLocales, baseUrl })
  const english = { ...entry, alternates: { languages } }
  if (!activeNonDefault.length) return [english]
  return [
    english,
    ...activeNonDefault.map(locale => {
      const updatedAt = localeMap[locale]
      const lastModified = updatedAt && entry.lastModified
        ? new Date(Math.max(new Date(entry.lastModified).getTime(), updatedAt.getTime()))
        : updatedAt ?? entry.lastModified
      return { ...english, url: languages[locale], lastModified }
    }),
  ]
}
