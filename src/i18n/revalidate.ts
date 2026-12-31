import { revalidatePath, revalidateTag } from 'next/cache'
import { miningOrderPath, miningOrderPlacements } from '@/lib/cases/mining-order'
import { nonDefaultLocales, routing, type NonDefaultLocale } from './routing'

export function publishedPathsCacheTag(locale: NonDefaultLocale) {
  return `published-${locale}-paths`
}

export const BLOG_POSTS_TAG = 'published-blog-posts'
export const STOREFRONT_CATALOG_TAG = 'storefront-catalog'

/** Invalidate concrete App Router cache entries, including the rewritten English path. */
export function revalidateStorefrontPath(path: string, type?: 'layout' | 'page', locale?: NonDefaultLocale) {
  if (/^\/(?:products|categories|blog|solutions|cases)(?:\/|$)/.test(path)) {
    const targets = locale ? [locale] : nonDefaultLocales
    for (const target of targets) {
      revalidateTag(publishedPathsCacheTag(target), { expire: 0 })
    }
  }
  // A translation change also updates alternate links in the other languages.
  if (path === '/blog') revalidateTag(BLOG_POSTS_TAG, { expire: 0 })
  if (path === '/products' || path === '/categories') {
    revalidateTag('storefront-navigation', { expire: 0 })
    revalidateTag(STOREFRONT_CATALOG_TAG, { expire: 0 })
  }
  for (const current of routing.locales) {
    revalidatePath(`/${current}${path === '/' ? '' : path}`, type)
    if (path === miningOrderPath) {
      for (const placement of Object.values(miningOrderPlacements)) {
        revalidatePath(`/${current}${placement.path}`)
      }
    }
  }
}
