import type { AppLocale } from '@/i18n/routing'
import { getSiteUrl } from './site-url'

const openGraphLocales = { en: 'en_US', fr: 'fr_FR', es: 'es_ES' } as const
const storefrontLocales = ['en', 'fr', 'es'] as const

export function localizedPageUrl(pathname: string, locale: AppLocale, baseUrl = getSiteUrl()) {
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) {
    throw new Error('Expected an internal storefront pathname')
  }
  const url = new URL(pathname, baseUrl)
  const logicalPath = url.pathname.replace(/^\/(?:en|fr|es)(?=\/|$)/, '').replace(/\/$/, '')
  url.pathname = (locale === 'en' ? '' : '/' + locale) + logicalPath || '/'
  url.hash = ''
  return url.href
}

export function buildLocalizedAlternates({
  pathname, locale, availableLocales = storefrontLocales, baseUrl = getSiteUrl(),
}: {
  pathname: string
  locale: AppLocale
  availableLocales?: readonly AppLocale[]
  baseUrl?: string
}) {
  const published = storefrontLocales.filter(language => availableLocales.includes(language))
  const languages: Record<string, string> = Object.fromEntries(
    published.map(language => [language, localizedPageUrl(pathname, language, baseUrl)]),
  )
  if (published.includes('en')) languages['x-default'] = languages.en
  return { canonical: localizedPageUrl(pathname, locale, baseUrl), languages }
}

export function localizedOpenGraph(locale: AppLocale, languages: Record<string, unknown>) {
  return {
    locale: openGraphLocales[locale],
    alternateLocale: storefrontLocales.filter(language => language !== locale && language in languages)
      .map(language => openGraphLocales[language]),
  }
}
