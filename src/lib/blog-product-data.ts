import 'server-only'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { publishedLocale } from '@/lib/localized-content'
import { prisma } from '@/lib/prisma'
import { getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'

// The article controls order and placement. Query only its named products,
// any explicitly requested variants, and the fields used for a quote or sheet.
export async function getArticleProducts(
  placements: ReadonlyArray<{ slug: string; variantSku?: string }>,
  locale: AppLocale,
  requireImage: boolean,
) {
  if (!placements.length) return []
  const skus = placements.flatMap(item => item.variantSku ? [item.variantSku] : [])
  const translated = isNonDefaultLocale(locale) && publishedLocale(locale)
  const visible = translated ? { translations: { some: translated } } : {}
  const where = {
    slug: { in: placements.map(item => item.slug) },
    isActive: true,
    ...(requireImage && { images: { some: {} } }),
    ...visible,
  }
  const [rows, variants] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true, slug: true, sku: true, name: true, price: true, specifications: true,
        translations: translated && { where: translated, select: { name: true, specifications: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        priceTiers: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, minQuantity: true, maxQuantity: true, price: true, sortOrder: true },
        },
        // Hidden variants must still prevent an invalid base-product quote.
        _count: { select: { variants: true } },
      },
    }),
    skus.length ? prisma.productVariant.findMany({
      where: { product: where, sku: { in: skus }, ...visible },
      select: {
        id: true, productId: true, sku: true, name: true, price: true,
        translations: translated && { where: translated, select: { name: true } },
      },
    }) : [],
  ])

  return rows.flatMap(row => {
    const text = translated ? row.translations[0] : row
    if (!text) return []
    return [{
      id: row.id, slug: row.slug, sku: row.sku, name: text.name, price: Number(row.price),
      specifications: getStorefrontVisibleProductSpecifications(text.specifications),
      image: row.images[0]?.url,
      priceTiers: row.priceTiers.map(tier => ({ ...tier, price: Number(tier.price) })),
      hasOptions: row._count.variants > 0,
      variants: variants.flatMap(variant => {
        if (variant.productId !== row.id) return []
        const name = translated ? variant.translations[0]?.name : variant.name
        return name === undefined ? [] : [{ id: variant.id, sku: variant.sku, name, price: Number(variant.price) }]
      }),
    }]
  })
}
