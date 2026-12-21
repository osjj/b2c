import { CATEGORY_PAGE_SIZE, MAX_CATEGORY_PAGE } from './category-pagination'
import { nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'

export const PRODUCTS_PAGE_SIZE = CATEGORY_PAGE_SIZE

export function buildProductsPagePath(page = 1): string {
  return Number.isSafeInteger(page) && page > 1 && page <= MAX_CATEGORY_PAGE
    ? `/products?page=${page}`
    : '/products'
}

export function resolveProductsPageLocales(
  page: number,
  counts: number | Partial<Record<NonDefaultLocale, number>>,
): AppLocale[] {
  if (typeof counts === 'number') {
    const frenchPages = Math.ceil(Math.max(0, counts) / PRODUCTS_PAGE_SIZE)
    return page <= 1 || page <= frenchPages ? ['en', 'fr'] : ['en']
  }
  return [
    'en',
    ...nonDefaultLocales.filter(locale => {
      const pages = Math.ceil(Math.max(0, counts[locale] ?? 0) / PRODUCTS_PAGE_SIZE)
      return page <= 1 || page <= pages
    }),
  ]
}
