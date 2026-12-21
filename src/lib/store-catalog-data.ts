import 'server-only'
import type { Prisma } from '@prisma/client'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { AppLocale } from '@/i18n/routing'
import { STOREFRONT_CATALOG_TAG } from '@/i18n/revalidate'
import { catalogLocales, categoryCoverage, frVisibilityFilter, publishedFrench } from '@/lib/catalog-locale'
import { getCatalogSort, type CatalogSortValue } from '@/lib/catalog-sort'
import { prisma } from '@/lib/prisma'
import { PRODUCTS_PAGE_SIZE } from '@/lib/products-pagination'
import { getNavigationCategories } from '@/modules/home-new/lib/navigation-data'

const catalogCache = { revalidate: 300, tags: [STOREFRONT_CATALOG_TAG] }

// No slug keys. A single small taxonomy serves the directory, page metadata,
// nested routes, language switcher and the IDs used to roll up each listing.
const readTaxonomy = unstable_cache(async () => {
  const [rows, translations, counts] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.categoryTranslation.findMany({
      where: { ...publishedFrench, category: { isActive: true } },
      select: { categoryId: true, name: true, description: true, metaTitle: true, metaDescription: true },
    }),
    prisma.product.groupBy({
      by: ['categoryId'], where: frVisibilityFilter('fr'), _count: { _all: true },
    }),
  ])
  return { rows, translations, counts }
}, ['store-catalog-taxonomy-v1'], catalogCache)

export const getCatalogCategories = cache(async (locale: AppLocale) => {
  const { rows, translations, counts } = await readTaxonomy()
  const french = new Map(translations.map(({ categoryId, ...text }) => [categoryId, text]))
  const { visibleIds, rollupCounts, children } = categoryCoverage(
    rows.map(row => ({ ...row, translated: french.has(row.id) })),
    new Map(counts.map(row => [row.categoryId, row._count._all])),
  )
  const visible = rows.filter(row => locale === 'en' || visibleIds.has(row.id)).map(row => ({
    ...row,
    ...(locale === 'fr' && french.get(row.id)),
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  }))
  const byId = new Map(visible.map(row => [row.id, row]))
  const childrenFor = (id: string) => (children.get(id) ?? []).flatMap(child => byId.get(child) ?? [])

  return visible.map(row => {
    const parent = row.parentId ? byId.get(row.parentId) : undefined
    // Match getCategorySubtreeIds. English uses two levels. French rolls up
    // every active descendant, including those without their own public page.
    const direct = children.get(row.id) ?? []
    const ids = new Set([row.id, ...direct])
    for (const id of locale === 'fr' ? ids : direct) {
      for (const child of children.get(id) ?? []) ids.add(child)
    }
    return {
      ...row,
      subtreeIds: [...ids],
      availableLocales: catalogLocales(visibleIds.has(row.id)),
      frenchProductCount: rollupCounts.get(row.id) ?? 0,
      parent: parent ? { ...parent, children: childrenFor(parent.id) } : null,
      children: childrenFor(row.id),
    }
  })
})

export async function getCatalogCategoryBySlug(slug: string, locale: AppLocale) {
  const category = (await getCatalogCategories(locale)).find(row => row.slug === slug)
  if (!category || (category.parentId && !category.parent)) return null
  return category
}

type CardFilters = {
  categoryId?: string
  ids?: string[]
  slugs?: string[]
  requireImage?: boolean
  usageScenes?: string[]
  includeCategory?: boolean
  orderBy?: 'featured'
  limit: number
}

type Scope = { categoryIds: string[]; includeUncategorized?: boolean }

function listingFilter(locale: AppLocale, scope?: Scope, search?: string): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true, ...frVisibilityFilter(locale) }
  if (scope) {
    const categoryId = { in: scope.categoryIds }
    if (scope.includeUncategorized) where.AND = [{ OR: [{ categoryId }, { categoryId: null }] }]
    else where.categoryId = categoryId
  }
  if (search) where.OR = [
    locale === 'fr'
      ? { translations: { some: { ...publishedFrench, name: { contains: search, mode: 'insensitive' } } } }
      : { name: { contains: search, mode: 'insensitive' } },
    { sku: { contains: search, mode: 'insensitive' } },
  ]
  return where
}

function cardOrder(sort: CatalogSortValue | 'featured'): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'featured': return [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }]
    case 'catalog': return [{ sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }]
    case 'newest': return [{ createdAt: 'desc' }, { id: 'asc' }]
    case 'name': return [{ name: 'asc' }, { id: 'asc' }]
    default: return [{ price: getCatalogSort(sort).priceDirection }, { id: 'asc' }]
  }
}

// Only card fields cross the database connection. No descriptions, content,
// specifications, source data, inventory or translation bodies are needed.
async function readCards(
  where: Prisma.ProductWhereInput, locale: AppLocale, sort: CatalogSortValue | 'featured',
  take: number, skip = 0, includeCategory = false,
) {
  const select = {
    id: true, slug: true, name: true, isActive: true, isFeatured: true, price: true, comparePrice: true,
    categoryId: includeCategory,
    translations: locale === 'fr' && { where: publishedFrench, select: { name: true } },
    _count: locale === 'fr' && { select: { variants: true } },
    images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
    priceTiers: {
      orderBy: { sortOrder: 'asc' },
      select: { id: true, minQuantity: true, maxQuantity: true, price: true, sortOrder: true },
    },
  } as const
  const [rows, categories] = await Promise.all([
    locale === 'fr' && sort === 'name'
      ? prisma.productTranslation.findMany({
        where: { ...publishedFrench, product: where },
        select: { product: { select } }, skip, take,
        orderBy: [{ name: 'asc' }, { productId: 'asc' }],
      }).then(rows => rows.map(row => row.product))
      : prisma.product.findMany({ where, select, skip, take, orderBy: cardOrder(sort) }),
    includeCategory ? getNavigationCategories(locale) : [],
  ])
  const names = new Map(categories.map(row => [row.id, row.name]))
  return rows.flatMap(row => {
    const name = locale === 'fr' ? row.translations[0]?.name : row.name
    if (name === undefined) return []
    const categoryName = row.categoryId && names.get(row.categoryId)
    return [{
      id: row.id, slug: row.slug, name, isActive: row.isActive, isFeatured: row.isFeatured,
      requiresVariantSelection: locale === 'fr' && row._count.variants > 0,
      category: categoryName ? { name: categoryName } : null,
      images: row.images,
      price: Number(row.price),
      comparePrice: row.comparePrice === null ? null : Number(row.comparePrice),
      priceTiers: row.priceTiers.map(tier => ({ ...tier, price: Number(tier.price) })),
    }]
  })
}

export type CatalogProduct = Awaited<ReturnType<typeof readCards>>[number]

// Fixed editorial selections and related products do not need a total count.
export const getCatalogProductCards = unstable_cache(async (filters: CardFilters, locale: AppLocale) => {
  const where = listingFilter(locale)
  if (filters.categoryId) where.categoryId = filters.categoryId
  if (filters.ids) where.id = { in: filters.ids }
  if (filters.slugs) where.slug = { in: filters.slugs }
  if (filters.usageScenes) where.usageScenes = { hasSome: filters.usageScenes }
  if (filters.requireImage) where.images = { some: {} }
  return readCards(where, locale, filters.orderBy ?? 'catalog', filters.limit, 0, filters.includeCategory)
}, ['store-catalog-selected-v2'], catalogCache)

export const getCatalogCount = cache(unstable_cache(
  async (locale: AppLocale, scope?: Scope) => prisma.product.count({ where: listingFilter(locale, scope) }),
  ['store-catalog-count-v1'], catalogCache,
))

const getCatalogCards = unstable_cache(
  async (locale: AppLocale, page: number, sort: CatalogSortValue, scope?: Scope) =>
    readCards(listingFilter(locale, scope), locale, sort, PRODUCTS_PAGE_SIZE, (page - 1) * PRODUCTS_PAGE_SIZE),
  ['store-catalog-page-v2'], catalogCache,
)

export async function getCatalogListing({
  locale, page, sort, scope, search,
}: { locale: AppLocale; page: number; sort: CatalogSortValue; scope?: Scope; search?: string }) {
  const limit = PRODUCTS_PAGE_SIZE
  const skip = (page - 1) * limit
  const where = listingFilter(locale, scope, search)
  // Never persist user searches or create cache entries for out-of-range pages.
  const count = search ? prisma.product.count({ where }) : getCatalogCount(locale, scope)
  const cards = page > 1 && skip >= await count ? [] : search
    ? readCards(where, locale, sort, limit, skip)
    : getCatalogCards(locale, page, sort, scope)
  const [total, products] = await Promise.all([count, cards])
  return { products, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
}
