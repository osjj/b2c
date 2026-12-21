import type { Locale } from '@/i18n/routing'

const DEFAULT_BRAND = 'Laifappe'
const DEFAULT_MAX_TITLE_LENGTH = 60

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

export function truncateTitle(value: string, maxLength: number, locale: Locale = 'en'): string {
  if (value.length <= maxLength) {
    return value
  }

  const candidate = value.slice(0, maxLength).trim()
  const lastCharacterIsPartial = value.length > maxLength && !/\s/.test(value[maxLength] || '')
  const wordBoundary = lastCharacterIsPartial ? candidate.lastIndexOf(' ') : candidate.length
  const safeCutoff = wordBoundary > 0 ? wordBoundary : candidate.length

  const trailingStopwords = locale === 'fr'
    ? /(?:^|\s+)(?:(?:de|du|des|le|la|les|un|une|pour|et|ou|avec|en|sur|par|au|aux)(?:\s+|$))+$/iu
    : locale === 'es'
    ? /(?:^|\s+)(?:(?:de|del|el|la|los|las|un|una|unos|unas|para|por|con|contra|sin|sobre|entre|desde|hasta|hacia|bajo|ante|según|en|y|o|e|u|a|al)(?:\s+|$))+$/iu
    : /\b(?:a|an|and|by|for|from|in|of|on|or|the|to|with)$/i
  return candidate
    .slice(0, safeCutoff)
    .replace(/[&|/:;,\-\u2013\u2014]+$/g, '')
    .trimEnd()
    .replace(trailingStopwords, '')
    .replace(/[&|/:;,\-\u2013\u2014]+$/g, '')
    .trim()
}

type BuildPageTitleOptions = {
  locale?: Locale
  brand?: string
  includeBrand?: boolean
  maxLength?: number
}

export function buildPageTitle(
  value: string,
  {
    brand = DEFAULT_BRAND,
    locale = 'en',
    includeBrand = true,
    maxLength = DEFAULT_MAX_TITLE_LENGTH,
  }: BuildPageTitleOptions = {}
): string {
  const title = normalizeWhitespace(value)

  if (!title) {
    return brand
  }

  if (!includeBrand || title.toLowerCase().includes(brand.toLowerCase())) {
    return truncateTitle(title, maxLength, locale)
  }

  const withBrand = `${title} | ${brand}`
  if (withBrand.length <= maxLength) {
    return withBrand
  }

  return truncateTitle(title, maxLength, locale)
}
