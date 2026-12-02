import type { MetadataRoute } from 'next'
import { buildLocalizedAlternates } from './seo-alternates'

export function sitemapLanguageEntries(entry: MetadataRoute.Sitemap[number], baseUrl: string, french: boolean, frenchUpdatedAt?: Date): MetadataRoute.Sitemap {
  const pathname = new URL(entry.url).pathname
  const availableLocales = french ? ['en', 'fr'] as const : ['en'] as const
  const { languages } = buildLocalizedAlternates({ pathname, locale: 'en', availableLocales, baseUrl })
  const english = { ...entry, alternates: { languages } }
  if (!french) return [english]
  const frenchLastModified = frenchUpdatedAt && entry.lastModified
    ? new Date(Math.max(new Date(entry.lastModified).getTime(), frenchUpdatedAt.getTime()))
    : frenchUpdatedAt ?? entry.lastModified
  return [english, { ...english, url: languages.fr, lastModified: frenchLastModified }]
}
