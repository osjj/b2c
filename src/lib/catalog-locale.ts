import { buildCategoryPagePath } from './category-pagination'
import { cache } from 'react'
import type { AppLocale } from '@/i18n/routing'
import { prisma } from '@/lib/prisma'
import { publishedFrench } from '@/lib/localized-content'
import { getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'

export { publishedFrench }
export const productTranslation = {
  where: publishedFrench,
  select: {
    name: true, description: true, specifications: true, content: true,
    metaTitle: true, metaDescription: true, metaKeywords: true, ogTitle: true, ogDescription: true,
  },
} as const
export const categoryTranslation = {
  where: publishedFrench, select: { name: true, description: true, metaTitle: true, metaDescription: true },
} as const
export const imageTranslation = { where: publishedFrench, select: { alt: true } } as const
export const collectionTranslation = {
  where: publishedFrench, select: { name: true, description: true },
} as const

export function frVisibilityFilter(locale: AppLocale) {
  return locale === 'fr' ? { isActive: true, translations: { some: publishedFrench } } : {}
}

export function catalogLocales(hasFrench: boolean): AppLocale[] {
  return hasFrench ? ['en', 'fr'] : ['en']
}

/** Queries select just the localizable columns, so IDs, stock, SKU and USD amounts stay authoritative. */
export function overlayTranslation<Fields extends object, Row extends { translations: Fields[] }>(
  row: Row, locale: AppLocale,
): Omit<Row, 'translations'> {
  const { translations, ...base } = row
  return { ...base, ...(locale === 'fr' ? translations[0] : {}) }
}

export function localizeProductImage<Row extends { alt: string | null; translations: { alt: string | null }[] }>(
  row: Row, locale: AppLocale,
) {
  const { translations, ...image } = row
  return { ...image, alt: locale === 'fr' ? translations[0]?.alt ?? null : image.alt }
}

export function storefrontProduct<Row extends { specifications: unknown; translations: object[] }>(row: Row, locale: AppLocale) {
  const product = overlayTranslation(row, locale)
  return {
    ...product,
    specifications: product.specifications == null ? null : getStorefrontVisibleProductSpecifications(product.specifications)
      .map(({ key, name, value }) => key === undefined ? { name, value } : { key, name, value }),
  }
}

/** Variants are selected by the source keys/values. Translated option labels are display-only. */
export function translatedVariantOptions(source: unknown, translation: unknown) {
  const values: Record<string, string> = {}
  const labels: Record<string, string> = {}
  if (!source || !translation || typeof source !== 'object' || typeof translation !== 'object' ||
    Array.isArray(source) || Array.isArray(translation)) return { values, labels }
  const sourceKeys = Object.keys(source)
  const translatedEntries = Object.entries(translation)
  const unmatchedKeys = sourceKeys.filter(key => !Object.hasOwn(translation, key))
  const unmatchedLabels = translatedEntries.filter(([key]) => !sourceKeys.includes(key))
  for (const key of sourceKeys) {
    // Stored translations normally preserve machine keys. A single renamed option is unambiguous.
    const entry = translatedEntries.find(([label]) => label === key) ??
      (unmatchedKeys.length === 1 && unmatchedLabels.length === 1 ? unmatchedLabels[0] : undefined)
    if (!entry || !['string', 'number', 'boolean'].includes(typeof entry[1])) continue
    values[key] = String(entry[1])
    if (entry[0] !== key) labels[key] = entry[0]
  }
  return { values, labels }
}

type HierarchyNode = { id: string; parentId: string | null; slug: string; translated: boolean }

/** Count an active product once in each active ancestor, including unpublished intermediate nodes. */
export function categoryCoverage(nodes: HierarchyNode[], directCounts: Map<string | null, number>) {
  const byId = new Map(nodes.map(node => [node.id, node]))
  const rollupCounts = new Map<string, number>()
  const children = new Map<string, string[]>()
  for (const node of nodes) {
    if (node.parentId) {
      const siblings = children.get(node.parentId) ?? []
      siblings.push(node.id)
      children.set(node.parentId, siblings)
    }
    const count = (directCounts.get(node.id) ?? 0) +
      (node.slug === 'other-supplies' ? directCounts.get(null) ?? 0 : 0)
    if (!count) continue
    let ancestor: HierarchyNode | undefined = node
    const seen = new Set<string>()
    while (ancestor && !seen.has(ancestor.id)) {
      seen.add(ancestor.id)
      rollupCounts.set(ancestor.id, (rollupCounts.get(ancestor.id) ?? 0) + count)
      ancestor = ancestor.parentId ? byId.get(ancestor.parentId) : undefined
    }
  }
  const hasTranslatedAncestors = (node: HierarchyNode) => {
    let parentId = node.parentId
    const seen = new Set<string>([node.id])
    while (parentId !== null) {
      if (seen.has(parentId)) return false
      seen.add(parentId)
      const parent = byId.get(parentId)
      if (!parent || !parent.translated) return false
      parentId = parent.parentId
    }
    return true
  }
  const visibleIds = new Set(nodes.filter(node => node.translated && rollupCounts.has(node.id) &&
    hasTranslatedAncestors(node)).map(node => node.id))
  return { visibleIds, rollupCounts, children }
}

export async function readFrenchCategoryVisibility() {
  const [categories, counts] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, parentId: true, slug: true, translations: { where: publishedFrench, select: { id: true } } },
    }),
    prisma.product.groupBy({
      by: ['categoryId'], where: frVisibilityFilter('fr'), _count: { _all: true },
    }),
  ])
  const coverage = categoryCoverage(
    categories.map(row => ({ ...row, translated: row.translations.length > 0 })),
    new Map(counts.map(row => [row.categoryId, row._count._all])),
  )
  const slugs = new Map(categories.map(row => [row.id, row.slug]))
  const paths = new Map(categories.filter(row => coverage.visibleIds.has(row.id)).map(row => [
    row.id, buildCategoryPagePath(row.slug, row.parentId ? slugs.get(row.parentId) : undefined),
  ]))
  return { ...coverage, paths }
}

export const getFrenchCategoryVisibility = cache(readFrenchCategoryVisibility)
