import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { nonDefaultLocales, type NonDefaultLocale } from '@/i18n/routing'
import { publishedPathsCacheTag } from '@/i18n/revalidate'
import { publishedLocale } from '@/lib/localized-content'
import { prisma } from '@/lib/prisma'
import { getLocaleCategoryVisibility } from '@/lib/catalog-locale'
import { listPublishedCases } from '@/lib/cases/data'
import { getStoreBlogTotalPages } from '@/lib/store-blog-pagination'
import { CATEGORY_PAGE_SIZE } from '@/lib/category-pagination'
import { PRODUCTS_PAGE_SIZE } from '@/lib/products-pagination'

function pagePaths(path: string, pageCount: number) {
  return Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => path + '?page=' + (index + 2))
}

function createLocalePathsReader(locale: NonDefaultLocale) {
  const published = { some: publishedLocale(locale) }
  return unstable_cache(async () => {
    const [products, categories, posts, solutions, cases] = await Promise.all([
      prisma.product.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
      getLocaleCategoryVisibility(locale),
      prisma.blogPost.findMany({ where: { isPublished: true, translations: published }, select: { slug: true } }),
      prisma.solution.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
      listPublishedCases(locale),
    ])
    return [
      ...pagePaths('/products', Math.ceil(products.length / PRODUCTS_PAGE_SIZE)),
      ...products.map(row => '/products/' + row.slug),
      ...Array.from(categories.paths).flatMap(([id, path]) => {
        return [path, ...pagePaths(path, Math.ceil((categories.rollupCounts.get(id) ?? 0) / CATEGORY_PAGE_SIZE))]
      }),
      ...pagePaths('/blog', getStoreBlogTotalPages(posts.length)),
      ...posts.map(row => '/blog/' + row.slug),
      ...solutions.filter(row => row.slug !== 'ppe-safety-equipment-for-construction-sites').map(row => '/solutions/' + row.slug),
      ...cases.map(row => '/cases/' + row.slug),
    ]
  }, ['published-locale-paths-v3', locale], { tags: [publishedPathsCacheTag(locale)], revalidate: 300 })
}

const readers = Object.fromEntries(
  nonDefaultLocales.map(locale => [locale, createLocalePathsReader(locale)]),
) as Record<NonDefaultLocale, () => Promise<string[]>>

export const getPublishedLocalePaths = cache(async (locale: NonDefaultLocale) => {
  try {
    return new Set(await readers[locale]())
  } catch {
    console.error(`[i18n] Unable to read published ${locale} paths, falling back to empty set.`)
    return new Set<string>()
  }
})

export const getPublishedFrPaths = cache(() => getPublishedLocalePaths('fr'))
