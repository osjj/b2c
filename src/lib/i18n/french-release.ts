import manifest from '../../../docs/i18n/fr-release-batches.json'
import type { Prisma } from '@prisma/client'

export const frenchEntityKinds = ['product', 'category', 'collection', 'blog', 'case', 'solution'] as const
export type FrenchEntity = typeof frenchEntityKinds[number]
export type ReleaseBatch = 1 | 2 | 3

export function isFrenchExcluded(kind: FrenchEntity, slug: string) {
  return kind === 'blog' && (manifest.skipFr.blog.includes(slug) ||
    manifest.skipFr.blogSlugPrefixes.some(prefix => slug.startsWith(prefix)))
}

export function frenchReleaseBatch(kind: FrenchEntity, slug: string, rootCategory = false): ReleaseBatch | null {
  if (isFrenchExcluded(kind, slug)) return null
  if (kind === 'category' && rootCategory && manifest.batch1.activeRootCategories) return 1
  if (kind !== 'category' && kind !== 'case' && manifest.batch1[kind].includes(slug)) return 1
  if (manifest.batch2.remaining.includes(kind)) return 2
  return manifest.batch3.remaining.includes(kind) ? 3 : null
}

export async function findFrenchReleaseTargets(
  db: Prisma.TransactionClient,
  filter: {batch?: ReleaseBatch; entity?: FrenchEntity; slug?: string},
) {
  const select = { id: true, slug: true }
  const slug = filter.slug
  const result: {kind: FrenchEntity; id: string; slug: string; batch: ReleaseBatch}[] = []
  for (const kind of filter.entity ? [filter.entity] : frenchEntityKinds) {
    let rows: {id: string; slug: string; parentId?: string | null}[]
    switch (kind) {
      case 'category':
        rows = await db.category.findMany({where: {slug, isActive: true}, select: {...select, parentId: true}})
        break
      case 'product':
        rows = await db.product.findMany({where: {slug, isActive: true}, select})
        break
      case 'collection':
        rows = await db.collection.findMany({where: {slug, isActive: true}, select})
        break
      case 'blog':
        rows = await db.blogPost.findMany({where: {slug, isPublished: true}, select})
        break
      case 'solution':
        rows = await db.solution.findMany({where: {slug, isActive: true, NOT: {slug: 'ppe-safety-equipment-for-construction-sites'}}, select})
        break
      case 'case':
        rows = await db.caseStudy.findMany({where: {slug, status: 'PUBLISHED', publicationApproved: true, publishedAt: {lte: new Date()}}, select})
        break
    }
    for (const row of rows) {
      const batch = frenchReleaseBatch(kind, row.slug, row.parentId === null)
      if (batch && (!filter.batch || filter.batch === batch)) result.push({kind, id: row.id, slug: row.slug, batch})
    }
  }
  return result.sort((a, b) => a.batch - b.batch || a.kind.localeCompare(b.kind) || a.slug.localeCompare(b.slug))
}
