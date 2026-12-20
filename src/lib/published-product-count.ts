import { getCatalogCount } from '@/lib/store-catalog-data'
import { resolveProductsPageLocales } from '@/lib/products-pagination'
import type { AppLocale } from '@/i18n/routing'

export async function getProductsPageLocales(page: number): Promise<AppLocale[]> {
  return page === 1 ? ['en', 'fr'] : resolveProductsPageLocales(page, await getCatalogCount('fr', undefined))
}
