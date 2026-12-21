import frManifest from '../../../docs/i18n/fr-release-batches.json'
import esManifest from '../../../docs/i18n/es-release-batches.json'
import type { NonDefaultLocale } from '@/i18n/routing'
import type { Prisma } from '@prisma/client'

export const frenchEntityKinds = ['product', 'category', 'collection', 'blog', 'case', 'solution'] as const
export const localizedEntityKinds = frenchEntityKinds
export type FrenchEntity = typeof frenchEntityKinds[number]
export type LocalizedEntity = FrenchEntity
export type ReleaseBatch = 1 | 2 | 3

type ReleaseManifest = {
  batch1: {
    activeRootCategories: boolean
    product: string[]
    collection: string[]
    solution: string[]
    blog: string[]
  }
  batch2: { remaining: string[] }
  batch3: { remaining: string[] }
  skip: { blog: string[]; blogSlugPrefixes: string[] }
}

const manifests: Record<NonDefaultLocale, ReleaseManifest> = {
  fr: { ...frManifest, skip: frManifest.skipFr },
  es: esManifest,
}

export function isLocaleExcluded(kind: LocalizedEntity, slug: string, locale: NonDefaultLocale = 'fr') {
  const skip = manifests[locale].skip
  return kind === 'blog' && (skip.blog.includes(slug) ||
    skip.blogSlugPrefixes.some(prefix => slug.startsWith(prefix)))
}

export function isFrenchExcluded(kind: FrenchEntity, slug: string) {
  return isLocaleExcluded(kind, slug, 'fr')
}

export function localeReleaseBatch(kind: LocalizedEntity, slug: string, rootCategory = false, locale: NonDefaultLocale = 'fr'): ReleaseBatch | null {
  if (isLocaleExcluded(kind, slug, locale)) return null
  const manifest = manifests[locale]
  if (kind === 'category' && rootCategory && manifest.batch1.activeRootCategories) return 1
  if (kind !== 'category' && kind !== 'case' && manifest.batch1[kind].includes(slug)) return 1
  if (manifest.batch2.remaining.includes(kind)) return 2
  return manifest.batch3.remaining.includes(kind) ? 3 : null
}

export function frenchReleaseBatch(kind: FrenchEntity, slug: string, rootCategory = false): ReleaseBatch | null {
  return localeReleaseBatch(kind, slug, rootCategory, 'fr')
}

export async function findLocaleReleaseTargets(
  db: Prisma.TransactionClient,
  filter: {batch?: ReleaseBatch; entity?: LocalizedEntity; slug?: string},
  locale: NonDefaultLocale = 'fr',
) {
  const select = { id: true, slug: true }
  const slug = filter.slug
  const result: {kind: LocalizedEntity; id: string; slug: string; batch: ReleaseBatch}[] = []
  for (const kind of filter.entity ? [filter.entity] : localizedEntityKinds) {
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
      const batch = localeReleaseBatch(kind, row.slug, row.parentId === null, locale)
      if (batch && (!filter.batch || filter.batch === batch)) result.push({kind, id: row.id, slug: row.slug, batch})
    }
  }
  return result.sort((a, b) => a.batch - b.batch || a.kind.localeCompare(b.kind) || a.slug.localeCompare(b.slug))
}

export async function findFrenchReleaseTargets(
  db: Prisma.TransactionClient,
  filter: {batch?: ReleaseBatch; entity?: FrenchEntity; slug?: string},
) {
  return findLocaleReleaseTargets(db, filter, 'fr')
}
