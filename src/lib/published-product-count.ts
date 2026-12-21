import { getCatalogCount } from '@/lib/store-catalog-data'
import { resolveProductsPageLocales } from '@/lib/products-pagination'
import { nonDefaultLocales, type AppLocale } from '@/i18n/routing'

export async function getProductsPageLocales(page: number): Promise<AppLocale[]> {
  if (page === 1) return ['en', ...nonDefaultLocales]
  const counts = await Promise.all(
    nonDefaultLocales.map(async locale => [locale, await getCatalogCount(locale, undefined)] as const),
  )
  return resolveProductsPageLocales(page, Object.fromEntries(counts))
}
