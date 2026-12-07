import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { publishedFrench } from '@/lib/localized-content'
import { prisma } from '@/lib/prisma'
import { getCategories } from '@/actions/categories'
import { listPublishedCases } from '@/lib/cases/data'
import { getStoreBlogTotalPages } from '@/lib/store-blog-pagination'
import { buildCategoryPagePath, CATEGORY_PAGE_SIZE } from '@/lib/category-pagination'
import { PRODUCTS_PAGE_SIZE } from '@/lib/products-pagination'

const published = { some: publishedFrench }
function pagePaths(path: string, pageCount: number) {
  return Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => path + '?page=' + (index + 2))
}

const readPaths = unstable_cache(async () => {
  const [products, categories, posts, solutions, cases] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
    getCategories({ includeProductRollupCount: true }, 'fr'),
    prisma.blogPost.findMany({ where: { isPublished: true, translations: published }, select: { slug: true } }),
    prisma.solution.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
    listPublishedCases('fr'),
  ])
  return [
    ...pagePaths('/products', Math.ceil(products.length / PRODUCTS_PAGE_SIZE)),
    ...products.map(row => '/products/' + row.slug),
    ...categories.flatMap(row => {
      const path = buildCategoryPagePath(row.slug, row.parent?.slug)
      return [path, ...pagePaths(path, Math.ceil((row.productRollupCount ?? 0) / CATEGORY_PAGE_SIZE))]
    }),
    ...pagePaths('/blog', getStoreBlogTotalPages(posts.length)),
    ...posts.map(row => '/blog/' + row.slug),
    ...solutions.filter(row => row.slug !== 'ppe-safety-equipment-for-construction-sites').map(row => '/solutions/' + row.slug),
    ...cases.map(row => '/cases/' + row.slug),
  ]
}, ['published-fr-paths-v2'], { tags: ['published-fr-paths'], revalidate: 300 })

export const getPublishedFrPaths = cache(async () => {
  try {
    return new Set(await readPaths())
  } catch {
    console.error('[i18n] Unable to read published French paths, falling back to empty set.')
    return new Set<string>()
  }
})
