import { getStorefrontVisibleProductSpecifications } from './product-specification-visibility'

// QuoteItem.quantity is a PostgreSQL Int. Keep B2B inquiries independent of retail stock.
export const MAX_QUOTE_QUANTITY = 2_147_483_647

export type QuoteMinimum = { minimumQuantity: number; isPair: boolean }

export function parseQuoteQuantity(value: string) {
  const match = value.trim().match(/^(\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+|\d+)(?:\s+(pcs|pièces|pieces|piezas|unidades|packages|paquets|paquetes|pairs?|paires?|par(?:es)?))?$/i)
  if (!match) return null
  const minimumQuantity = Number(match[1].replace(/[,\s]/g, ''))
  if (minimumQuantity < 1 || minimumQuantity > MAX_QUOTE_QUANTITY) return null
  return { minimumQuantity, isPair: /^(pairs?|paires?|par(?:es)?)$/i.test(match[2] ?? '') }
}

// Only an explicit machine key is authoritative. Free text can refer to a pack,
// a mixed order or custom branding rather than the minimum for this product.
export function getQuoteMinimum(specifications: unknown): QuoteMinimum | null {
  const spec = getStorefrontVisibleProductSpecifications(specifications)
    .find(item => item.key === 'minimumOrder')
  return spec ? parseQuoteQuantity(spec.value) : null
}

// Stored price bands must start at one. Only project the part buyers can request.
export function quotePriceBands<T extends { minQuantity: number; maxQuantity: number | null }>(
  tiers: T[], minimum: number,
) {
  if (minimum <= 1) return tiers
  return tiers
    .filter(tier => tier.maxQuantity === null || tier.maxQuantity >= minimum)
    .map(tier => ({ ...tier, minQuantity: Math.max(minimum, tier.minQuantity) }))
}
