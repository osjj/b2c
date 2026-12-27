import 'server-only'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { calculateTierPrice } from './pricing'
import { getQuoteMinimum, MAX_QUOTE_QUANTITY } from './quote-quantity'

type RequestedItem = { productId: string; variantId?: string | null; quantity: number }
export class UnavailableItemError extends Error {}

// Cart, order and quote responses must never include raw sourcing specifications.
export const commerceProductPreview = {
  select: { id: true, name: true, slug: true, sku: true, price: true, images: { take: 1 } },
} as const satisfies Prisma.ProductDefaultArgs

/** Resolve identity, publication, names and USD prices together from the same catalog snapshot. */
export async function resolveCommerceItems(
  items: RequestedItem[], locale: AppLocale, client: Pick<Prisma.TransactionClient, 'product'> = prisma, omitUnavailable = false,
  purpose: 'cart' | 'quote' = 'cart',
) {
  const isLocalized = isNonDefaultLocale(locale)
  const published = isLocalized ? { locale, status: 'PUBLISHED' as const } : { locale: 'fr', status: 'PUBLISHED' as const }
  const products = await client.product.findMany({
    where: { id: { in: [...new Set(items.map(item => item.productId))] }, isActive: true,
      ...(isLocalized && { translations: { some: published } }) },
    select: {
      id: true, slug: true, name: true, sku: true, price: true,
      specifications: purpose === 'quote',
      translations: { where: published, select: { name: true } },
      _count: { select: { variants: true } },
      images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
      priceTiers: { select: { id: true, minQuantity: true, maxQuantity: true, price: true, sortOrder: true } },
      variants: { where: isLocalized ? { translations: { some: published } } : {},
        select: { id: true, name: true, price: true, sku: true, stock: true, translations: { where: published, select: { name: true } } } },
    },
  })
  const byId = new Map(products.map(product => [product.id, product]))
  return items.flatMap(item => {
    const product = byId.get(item.productId)
    if (!product || !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      if (omitUnavailable) return []
      throw new UnavailableItemError()
    }
    const variant = item.variantId ? product.variants.find(row => row.id === item.variantId) : undefined
    if (!variant && (item.variantId || (isLocalized && product._count.variants > 0))) {
      if (omitUnavailable) return []
      throw new UnavailableItemError()
    }
    const base = Number(product.price)
    // Only the unlocalized, server-owned key can set a quote minimum. Keep
    // previously saved quantities visible for the buyer to correct explicitly.
    const minimum = purpose === 'quote' ? getQuoteMinimum(product.specifications) : null
    if (purpose === 'quote' && !omitUnavailable &&
        (item.quantity < (minimum?.minimumQuantity ?? 1) || item.quantity > MAX_QUOTE_QUANTITY)) {
      throw new UnavailableItemError()
    }
    const tiers = product.priceTiers.map(tier => ({ ...tier, price: Number(tier.price) }))
    const tierPrice = calculateTierPrice(tiers, item.quantity, base)
    const price = Math.max(0, Number((tierPrice + Number(variant?.price ?? product.price) - base).toFixed(2)))
    return { productId: product.id, slug: product.slug, variantId: variant?.id, quantity: item.quantity, price,
      ...minimum,
      name: isLocalized ? (variant ?? product).translations[0].name : (variant ?? product).name,
      sku: variant?.sku ?? product.sku ?? '', image: product.images[0]?.url ?? '' }
  })
}
