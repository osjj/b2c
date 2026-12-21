import { JsonLd } from './json-ld'
import type { AppLocale } from '@/i18n/routing'
import { COMPANY_NAME } from '@/lib/company'

interface ArticleJsonLdProps {
  locale?: AppLocale
  type?: 'Article' | 'BlogPosting' | 'TechArticle'
  headline: string
  description: string
  url: string
  image?: string | null
  datePublished: Date
  dateModified: Date
  authorName?: string
  publisherName?: string
  publisherLogoUrl?: string
}

export function ArticleJsonLd({
  type = 'Article',
  locale = 'en',
  headline,
  description,
  url,
  image,
  datePublished,
  dateModified,
  authorName,
  publisherName = COMPANY_NAME,
  publisherLogoUrl,
}: ArticleJsonLdProps) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': type,
    inLanguage: locale,
    headline,
    description,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    url,
    image: image ? [new URL(image, new URL(url).origin).href] : undefined,
    datePublished: datePublished.toISOString(),
    dateModified: dateModified.toISOString(),
    author: {
      '@type': 'Organization',
      name: authorName ?? (locale === 'fr' ? 'Équipe Laifappe' : locale === 'es' ? 'Equipo Laifappe' : 'Laifappe Team'),
    },
    publisher: {
      '@type': 'Organization',
      name: publisherName,
      logo: publisherLogoUrl
        ? {
            '@type': 'ImageObject',
            url: publisherLogoUrl,
          }
        : undefined,
    },
  }

  return <JsonLd data={jsonLd} />
}
