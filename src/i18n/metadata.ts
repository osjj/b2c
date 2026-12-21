import type { Metadata, ResolvingMetadata } from 'next'
import { buildLocalizedAlternates, localizedOpenGraph, localizedPageUrl } from '@/lib/seo-alternates'
import { getLocaleParams, type LocalePageProps } from './params'
import { routing, type Locale } from './routing'

export { localizedOpenGraph }

export function getPageUrl(path: string, locale: Locale) {
  return localizedPageUrl(path, locale)
}

/** Base for storefront page URLs embedded in JSON-LD. Assets still use the site origin. */
export function getStorefrontBaseUrl(locale: Locale) {
  return getPageUrl('/', locale).replace(/\/$/, '')
}

export function getPageAlternates(path: string, locale: Locale, availableLocales: readonly Locale[] = routing.locales) {
  return buildLocalizedAlternates({ pathname: path, locale, availableLocales })
}

/** Give a static page locale-specific URLs without consulting request headers. */
export function createPageMetadata(path: string, source: Metadata | ((locale: Locale) => Metadata | Promise<Metadata>)) {
  return async function generateMetadata({ params }: LocalePageProps, parent: ResolvingMetadata): Promise<Metadata> {
    const { locale } = await getLocaleParams(params)
    const metadata = typeof source === 'function' ? await source(locale) : source
    const alternates = getPageAlternates(path, locale)
    const inherited = metadata.openGraph ? undefined : (await parent).openGraph
    const title = metadata.title
    const pageTitle = typeof title === 'string' ? title : title && (
      'absolute' in title ? title.absolute : 'default' in title ? title.default : undefined
    )
    const openGraph: Metadata['openGraph'] = metadata.openGraph ?? {
      type: 'website',
      siteName: inherited?.siteName,
      title: pageTitle ?? inherited?.title?.absolute,
      description: metadata.description ?? inherited?.description,
      images: inherited?.images,
    }
    return {
      ...metadata,
      alternates,
      openGraph: { ...openGraph, url: alternates.canonical, ...localizedOpenGraph(locale, alternates.languages) },
    }
  }
}
