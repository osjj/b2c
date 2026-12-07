import { CATEGORY_PAGE_SIZE, MAX_CATEGORY_PAGE } from './category-pagination'
import type { AppLocale } from '@/i18n/routing'

export const PRODUCTS_PAGE_SIZE = CATEGORY_PAGE_SIZE

export function buildProductsPagePath(page = 1): string {
  return Number.isSafeInteger(page) && page > 1 && page <= MAX_CATEGORY_PAGE
    ? `/products?page=${page}`
    : '/products'
}

export function resolveProductsPageLocales(page: number, frenchProductCount: number): AppLocale[] {
  const frenchPages = Math.ceil(Math.max(0, frenchProductCount) / PRODUCTS_PAGE_SIZE)
  return page <= 1 || page <= frenchPages ? ['en', 'fr'] : ['en']
}
