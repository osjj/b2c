import type { Metadata, ResolvingMetadata } from 'next'
import { getSiteUrl } from '@/lib/site-url'
import { getPathname } from './navigation'
import { getLocaleParams, type LocalePageProps } from './params'
import type { Locale } from './routing'

export function getPageUrl(path: string, locale: Locale) {
  return new URL(getPathname({ href: path, locale }), getSiteUrl()).href
}

/** Base for storefront page URLs embedded in JSON-LD. Assets still use the site origin. */
export function getStorefrontBaseUrl(locale: Locale) {
  return getPageUrl('/', locale).replace(/\/$/, '')
}

export function getPageAlternates(path: string, locale: Locale, availableLocales: readonly Locale[] = ['en', 'fr']) {
  return {
    canonical: getPageUrl(path, locale),
    languages: Object.fromEntries([...availableLocales.map(lang => [lang, getPageUrl(path, lang)]), ['x-default', getPageUrl(path, 'en')]]),
  }
}

/** Give a static page locale-specific URLs without consulting request headers. */
export function createPageMetadata(path: string, source: Metadata | ((locale: Locale) => Metadata | Promise<Metadata>)) {
  return async function generateMetadata({ params }: LocalePageProps, parent: ResolvingMetadata): Promise<Metadata> {
    const { locale } = await getLocaleParams(params)
    const metadata = typeof source === 'function' ? await source(locale) : source
    const alternates = getPageAlternates(path, locale)
    const inherited = metadata.openGraph ? undefined : (await parent).openGraph
    const openGraph: Metadata['openGraph'] = metadata.openGraph ?? {
      type: 'website',
      siteName: inherited?.siteName,
      title: inherited?.title?.absolute,
      description: inherited?.description,
      images: inherited?.images,
    }
    return {
      ...metadata,
      alternates,
      openGraph: { ...openGraph, url: alternates.canonical, locale: locale === 'en' ? 'en_US' : 'fr' },
    }
  }
}
