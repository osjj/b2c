import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { AppLocale } from '@/i18n/routing'
import { getLocaleCategoryVisibility, publishedLocale } from '@/lib/catalog-locale'
import { prisma } from '@/lib/prisma'

const fields = { id: true, name: true, slug: true, parentId: true, isActive: true, sortOrder: true } as const
const query = { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } as const

async function readCategories(locale: AppLocale) {
  if (locale === 'en') return prisma.category.findMany({ ...query, select: fields })

  const [coverage, rows] = await Promise.all([
    getLocaleCategoryVisibility(locale),
    prisma.category.findMany({
      ...query,
      select: { ...fields, translations: { where: publishedLocale(locale), select: { name: true } } },
    }),
  ])
  return rows.flatMap(({ translations, ...row }) => {
    const translated = translations[0]
    return translated && coverage.visibleIds.has(row.id) ? [{ ...row, name: translated.name }] : []
  })
}

// The menu and homepage cards need the same ordered tree, without product
// totals, SEO fields, or the admin category editor's nested relation payload.
const readNavigationTree = unstable_cache(async (locale: AppLocale) => {
  const rows = await readCategories(locale)
  const byId = new Map(rows.map(row => [row.id, row]))
  const children = new Map<string, typeof rows>()
  for (const row of rows) {
    if (!row.parentId) continue
    const siblings = children.get(row.parentId) ?? []
    siblings.push(row)
    children.set(row.parentId, siblings)
  }
  return rows.map(row => ({
    ...row,
    parent: row.parentId ? byId.get(row.parentId) ?? null : null,
    children: children.get(row.id) ?? [],
  }))
}, ['storefront-navigation-v1'], { revalidate: 300, tags: ['storefront-navigation'] })

// Share an in-flight cold read between the header and the catalog sidebar.
export const getNavigationCategories = cache(readNavigationTree)
