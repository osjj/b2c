import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { publishedFrench } from '@/lib/localized-content'
import { prisma } from '@/lib/prisma'
import { getCategories } from '@/actions/categories'
import { listPublishedCases } from '@/lib/cases/data'
import { buildCategoryPagePath } from '@/lib/category-pagination'

const published = { some: publishedFrench }
const readPaths = unstable_cache(async () => {
  const [products, categories, posts, solutions, cases] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
    getCategories({}, 'fr'),
    prisma.blogPost.findMany({ where: { isPublished: true, translations: published }, select: { slug: true } }),
    prisma.solution.findMany({ where: { isActive: true, translations: published }, select: { slug: true } }),
    listPublishedCases('fr'),
  ])
  return [
    ...products.map(row => '/products/' + row.slug),
    ...categories.map(row => buildCategoryPagePath(row.slug, row.parent?.slug)),
    ...posts.map(row => '/blog/' + row.slug),
    ...solutions.filter(row => row.slug !== 'ppe-safety-equipment-for-construction-sites').map(row => '/solutions/' + row.slug),
    ...cases.map(row => '/cases/' + row.slug),
  ]
}, ['published-fr-paths-v1'], { tags: ['published-fr-paths'], revalidate: 300 })

export const getPublishedFrPaths = cache(async () => new Set(await readPaths()))
