import type { NonDefaultLocale } from '@/i18n/routing'
import { getStorefrontVisibleProductSpecifications } from '../product-specification-visibility'

const procurementFields = new Set(['priceevidence', 'producturl', 'offerid', '1688offerid'])
const disputedGlove = 'a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile'
const disputedRatings = new Set(['cutresistancelevel', 'ansi/iseacutlevel'])

/** Keep draft generation and the editor's structural checks on the same public fields. */
export function productTranslationSource(
  product: { slug: string; name: string; specifications: unknown },
  locale: NonDefaultLocale,
) {
  const { slug, name, specifications } = product
  const visible = specifications == null ? null : getStorefrontVisibleProductSpecifications(specifications)
  if (locale !== 'es') return { name, specifications: visible }

  // L-9160's title and ANSI field disagree. Retain the separate EN388 tests.
  const excluded = (field: string) => {
    const key = field.toLowerCase().replace(/[\s_-]+/g, '')
    return procurementFields.has(key) || (slug === disputedGlove && disputedRatings.has(key))
  }
  return {
    name: productTranslationLabel(name, slug, locale),
    specifications: visible?.filter(spec => !excluded(spec.name) && !excluded(spec.key ?? '')) ?? null,
  }
}

export function productTranslationLabel(text: string, slug: string, locale: NonDefaultLocale): string
export function productTranslationLabel(text: string | null, slug: string, locale: NonDefaultLocale): string | null
export function productTranslationLabel(text: string | null, slug: string, locale: NonDefaultLocale) {
  if (locale !== 'es' || slug !== disputedGlove || !text) return text
  return text.replace(/\bA5\b\s*/g, '').trim()
}
