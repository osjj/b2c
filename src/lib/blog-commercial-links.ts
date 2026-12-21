import type { AppLocale } from '@/i18n/routing'
import { commercialLinks as en } from '@/content/blog-commercial-links/en'
import { commercialLinks as fr } from '@/content/blog-commercial-links/fr'
import { commercialLinks as es } from '@/content/blog-commercial-links/es'
import { normalizeInternalAttributionLink } from '@/lib/seo-links'

export interface BlogCommercialLink {
  href: string
  label: string
  source?: string
}

export interface BlogFeaturedCategoryCard {
  eyebrow: string
  title: string
  description: string
  highlights: string[]
  href: string
  ctaLabel: string
  source?: string
}

export interface BlogCommercialLinks {
  solution: BlogCommercialLink
  categories: BlogCommercialLink[]
  products: BlogCommercialLink[]
  cta: BlogCommercialLink
  resources?: BlogCommercialLink[]
  featuredCategory?: BlogFeaturedCategoryCard
  inlineCategory?: BlogFeaturedCategoryCard
}

function normalizeBlogCommercialLink(
  link: BlogCommercialLink,
  source: string,
): BlogCommercialLink {
  return {
    ...link,
    ...normalizeInternalAttributionLink(link.href, source),
  }
}

export function getBlogCommercialLinks(slug: string, locale: AppLocale = 'en'): BlogCommercialLinks | undefined {
  const links = (locale === 'fr' ? fr : locale === 'es' ? es : en)[slug]

  if (!links) {
    return undefined
  }

  const source = `blog-${slug}`
  const normalizeCard = (card?: BlogFeaturedCategoryCard) =>
    card && { ...card, ...normalizeInternalAttributionLink(card.href, source) }

  return {
    solution: normalizeBlogCommercialLink(links.solution, source),
    categories: links.categories.map((link) => normalizeBlogCommercialLink(link, source)),
    products: links.products.map((link) => normalizeBlogCommercialLink(link, source)),
    cta: normalizeBlogCommercialLink(links.cta, source),
    resources: links.resources?.map((link) => normalizeBlogCommercialLink(link, source)),
    featuredCategory: normalizeCard(links.featuredCategory),
    inlineCategory: normalizeCard(links.inlineCategory),
  }
}
