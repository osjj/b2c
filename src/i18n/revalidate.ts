import { revalidatePath, revalidateTag } from 'next/cache'
import { routing } from './routing'

export const BLOG_POSTS_TAG = 'published-blog-posts'

/** Invalidate concrete App Router cache entries, including the rewritten English path. */
export function revalidateStorefrontPath(path: string, type?: 'layout' | 'page') {
  if (/^\/(?:products|categories|blog|solutions|cases)(?:\/|$)/.test(path)) {
    revalidateTag('published-fr-paths', { expire: 0 })
  }
  // Hub notifications cover both locales, including French publication and withdrawal.
  if (path === '/blog') revalidateTag(BLOG_POSTS_TAG, { expire: 0 })
  if (path === '/products' || path === '/categories') revalidateTag('storefront-navigation', { expire: 0 })
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${path === '/' ? '' : path}`, type)
  }
}
