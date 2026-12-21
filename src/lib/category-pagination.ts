import { buildPageTitle } from './seo-title'
import { nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'

export const CATEGORY_PAGE_SIZE = 12
const MAX_PRISMA_OFFSET = 2_147_483_647
// Prisma's skip argument is a signed 32-bit integer. A valid category page
// must keep (page - 1) * the fixed twelve-product page size within that range.
export const MAX_CATEGORY_PAGE = Math.floor(MAX_PRISMA_OFFSET / CATEGORY_PAGE_SIZE) + 1

export function getCategoryPageTranslations(
  path: string,
  page: number,
  category: {
    availableLocales: AppLocale[]
    frenchProductCount?: number
    localeProductCounts?: Partial<Record<NonDefaultLocale, number>>
  },
) {
  const counts: Partial<Record<NonDefaultLocale, number>> = {
    ...(category.frenchProductCount !== undefined ? { fr: category.frenchProductCount } : {}),
    ...category.localeProductCounts,
  }
  const availableLocales: AppLocale[] = ['en']
  const alternatePaths: Partial<Record<AppLocale, string | null>> = { en: path }
  for (const lang of nonDefaultLocales) {
    const published = category.availableLocales.includes(lang)
    const count = counts[lang] ?? 0
    const hasSamePage = published && page <= Math.ceil(count / CATEGORY_PAGE_SIZE)
    if (hasSamePage) availableLocales.push(lang)
    alternatePaths[lang] = hasSamePage ? path : published ? path + '?page=1' : null
  }
  return { availableLocales, alternatePaths }
}

function isCategoryPage(page: number): boolean {
  return Number.isSafeInteger(page) && page > 0 && page <= MAX_CATEGORY_PAGE
}

export function normalizeCategoryPage(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return 1
  const page = Number(value)
  return isCategoryPage(page) ? page : 1
}

export function buildCategoryPagePath(slug: string, parentSlug?: string | null, page = 1): string {
  const path = parentSlug ? `/categories/${parentSlug}/${slug}` : `/categories/${slug}`
  return isCategoryPage(page) && page > 1 ? `${path}?page=${page}` : path
}

export function buildCategoryPageTitle(title: string, page = 1, locale: AppLocale = 'en'): string {
  if (!isCategoryPage(page) || page < 2) return buildPageTitle(title, { locale })
  const suffix = locale === 'es' ? ` - Página ${page}` : ` - Page ${page}`
  // Reserve the suffix before title truncation, so long curated titles still
  // identify the requested page in search results.
  const pageTitle = `${buildPageTitle(title, { locale, includeBrand: false, maxLength: 60 - suffix.length })}${suffix}`
  return buildPageTitle(pageTitle, { locale })
}
