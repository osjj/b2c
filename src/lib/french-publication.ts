import { revalidatePath } from 'next/cache'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { prisma } from './prisma'
import { publishedFrench } from './localized-content'
import { readFrenchCategoryVisibility } from './catalog-locale'
import { localizeCase, publishedCaseFilter, publicCaseSelect } from './cases/publication'
import { collectFrenchPublicationPaths, frenchIndexNowUrls, scheduleIndexNowUrls, type FrenchPublicationPaths } from './indexnow-auto'

export type PublicationKind = 'product' | 'category' | 'blog' | 'case' | 'solution'
type PublicationSnapshot = FrenchPublicationPaths & { kind: PublicationKind; ids: string[] }
const sections = {product: 'products', category: 'categories', blog: 'blog', case: 'cases', solution: 'solutions'} as const
const translated = { some: publishedFrench }

async function readDetailPaths(kind: PublicationKind, ids: string[]) {
  const id = { in: ids }
  const select = { slug: true }
  let rows: { slug: string }[]
  switch (kind) {
    case 'product':
      rows = await prisma.product.findMany({ where: { id, isActive: true, translations: translated }, select })
      break
    case 'blog':
      rows = await prisma.blogPost.findMany({ where: { id, isPublished: true, translations: translated }, select })
      break
    case 'solution':
      rows = await prisma.solution.findMany({ where: { id, isActive: true, translations: translated,
        slug: { not: 'ppe-safety-equipment-for-construction-sites' } }, select })
      break
    case 'case': {
      const records = await prisma.caseStudy.findMany({ where: { id, ...publishedCaseFilter(), translations: translated }, select: publicCaseSelect })
      rows = records.filter(record => localizeCase(record, 'fr') !== null)
      break
    }
    case 'category':
      return []
  }
  return rows.map(row => '/' + sections[kind] + '/' + row.slug)
}

/** Read live state on each side of a write. A request-scoped or tagged cache could conceal withdrawal. */
export async function captureFrenchPublication(kind: PublicationKind, ids: string[]): Promise<PublicationSnapshot> {
  const [paths, details] = await Promise.all([
    kind === 'category' || kind === 'product' ? readFrenchCategoryVisibility().then(result => result.paths) : new Map<string, string>(),
    readDetailPaths(kind, ids),
  ])
  return { kind, ids, categories: [...paths.values()], details: kind === 'category'
    ? ids.flatMap(id => paths.has(id) ? [paths.get(id)!] : []) : details }
}

type PublicationEffects = {
  invalidate?: (paths: string[], kind: PublicationKind) => void | Promise<void>
  notify?: (urls: string[]) => void | Promise<void>
}

/** Next request entry point for admin and authenticated CLI cache notifications. */
export async function refreshFrenchPublicationPaths(kind: PublicationKind, paths: string[], options: PublicationEffects = {}) {
  if (!paths.length) return
  if (options.invalidate) await options.invalidate(paths, kind)
  else {
    const hubs = ['/' + sections[kind], ...(kind === 'product' ? ['/categories'] : [])]
    for (const path of new Set([...hubs, ...paths])) revalidateStorefrontPath(path)
    revalidateStorefrontPath('/', 'layout')
    revalidatePath('/sitemap.xml')
    if (kind === 'product' || kind === 'solution') {
      const { invalidateHomeCache } = await import('./home-cache')
      invalidateHomeCache(kind === 'product' ? 'products' : 'solutions')
    }
  }
  const urls = frenchIndexNowUrls(paths)
  if (options.notify) await options.notify(urls)
  else scheduleIndexNowUrls(urls)
}

/** Re-read after commit. A CLI supplies its authenticated revalidation transport. */
export async function finishFrenchPublication(before: PublicationSnapshot, options: PublicationEffects = {}) {
  const current = await captureFrenchPublication(before.kind, before.ids)
  const paths = collectFrenchPublicationPaths(before, current)
  await refreshFrenchPublicationPaths(before.kind, paths, options)
  return paths
}

/** Index notifications are best effort and must never turn a committed admin mutation into a failed save. */
export async function watchFrenchPublication(kind: PublicationKind, ids: string[]) {
  try {
    const before = await captureFrenchPublication(kind, ids)
    return async () => {
      try { await finishFrenchPublication(before) }
      catch { console.error('[publication] Unable to refresh French publication URLs after save') }
    }
  } catch {
    console.error('[publication] Unable to capture French publication URLs before save')
    return async () => {}
  }
}
