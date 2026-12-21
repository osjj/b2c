import { revalidatePath } from 'next/cache'
import { nonDefaultLocales, type NonDefaultLocale } from '@/i18n/routing'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { prisma } from './prisma'
import { publishedLocale } from './localized-content'
import { readLocaleCategoryVisibility } from './catalog-locale'
import { localizeCase, publishedCaseFilter, publicCaseSelect } from './cases/publication'
import { collectFrenchPublicationPaths, localeIndexNowUrls, scheduleIndexNowUrls, type FrenchPublicationPaths } from './indexnow-auto'

export type PublicationKind = 'product' | 'category' | 'blog' | 'case' | 'solution'
type PublicationSnapshot = FrenchPublicationPaths & { kind: PublicationKind; ids: string[]; locale: NonDefaultLocale }
const sections = {product: 'products', category: 'categories', blog: 'blog', case: 'cases', solution: 'solutions'} as const

async function readDetailPaths(kind: PublicationKind, ids: string[], locale: NonDefaultLocale) {
  const translated = { some: publishedLocale(locale) }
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
      rows = records.filter(record => localizeCase(record, locale) !== null)
      break
    }
    case 'category':
      return []
  }
  return rows.map(row => '/' + sections[kind] + '/' + row.slug)
}

/** Read live state on each side of a write. A request-scoped or tagged cache could conceal withdrawal. */
export async function captureLocalePublication(kind: PublicationKind, ids: string[], locale: NonDefaultLocale = 'fr'): Promise<PublicationSnapshot> {
  const [paths, details] = await Promise.all([
    kind === 'category' || kind === 'product' ? readLocaleCategoryVisibility(locale).then(result => result.paths) : new Map<string, string>(),
    readDetailPaths(kind, ids, locale),
  ])
  return { kind, ids, locale, categories: [...paths.values()], details: kind === 'category'
    ? ids.flatMap(id => paths.has(id) ? [paths.get(id)!] : []) : details }
}

export async function captureFrenchPublication(kind: PublicationKind, ids: string[]): Promise<PublicationSnapshot> {
  return captureLocalePublication(kind, ids, 'fr')
}

type PublicationEffects = {
  invalidate?: (paths: string[], kind: PublicationKind, locale: NonDefaultLocale) => void | Promise<void>
  notify?: (urls: string[]) => void | Promise<void>
}

/** Next request entry point for admin and authenticated CLI cache notifications. */
export async function refreshLocalePublicationPaths(
  kind: PublicationKind,
  paths: string[],
  options: PublicationEffects = {},
  locale: NonDefaultLocale = 'fr',
) {
  if (!paths.length) return
  if (options.invalidate) await options.invalidate(paths, kind, locale)
  else {
    const hubs = ['/' + sections[kind], ...(kind === 'product' ? ['/categories'] : [])]
    for (const path of new Set([...hubs, ...paths])) revalidateStorefrontPath(path, undefined, locale)
    revalidateStorefrontPath('/', 'layout', locale)
    revalidatePath('/sitemap.xml')
    if (kind === 'product' || kind === 'solution') {
      const { invalidateHomeCache } = await import('./home-cache')
      invalidateHomeCache(kind === 'product' ? 'products' : 'solutions')
    }
  }
  const urls = localeIndexNowUrls(paths, locale)
  if (options.notify) await options.notify(urls)
  else scheduleIndexNowUrls(urls)
}

export async function refreshFrenchPublicationPaths(kind: PublicationKind, paths: string[], options: PublicationEffects = {}) {
  return refreshLocalePublicationPaths(kind, paths, options, 'fr')
}

/** Re-read after commit. A CLI supplies its authenticated revalidation transport. */
export async function finishLocalePublication(before: PublicationSnapshot, options: PublicationEffects = {}) {
  const current = await captureLocalePublication(before.kind, before.ids, before.locale)
  const paths = collectFrenchPublicationPaths(before, current)
  await refreshLocalePublicationPaths(before.kind, paths, options, before.locale)
  return paths
}

export async function finishFrenchPublication(before: PublicationSnapshot, options: PublicationEffects = {}) {
  return finishLocalePublication(before, options)
}

/** Index notifications are best effort and must never turn a committed admin mutation into a failed save. */
export async function watchFrenchPublication(kind: PublicationKind, ids: string[]) {
  try {
    const snapshots = await Promise.all(nonDefaultLocales.map(locale => captureLocalePublication(kind, ids, locale)))
    return async () => {
      for (const before of snapshots) {
        try { await finishLocalePublication(before) }
        catch { console.error(`[publication] Unable to refresh ${before.locale} publication URLs after save`) }
      }
    }
  } catch {
    console.error('[publication] Unable to capture localized publication URLs before save')
    return async () => {}
  }
}
