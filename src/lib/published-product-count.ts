import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { publishedFrench } from '@/lib/localized-content'
import { resolveProductsPageLocales } from '@/lib/products-pagination'
import type { AppLocale } from '@/i18n/routing'

const frenchProductCount = cache(async () => prisma.product.count({
  where: { isActive: true, translations: { some: publishedFrench } },
}))

export async function getProductsPageLocales(page: number): Promise<AppLocale[]> {
  return resolveProductsPageLocales(page, await frenchProductCount())
}
