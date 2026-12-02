import { revalidatePath, revalidateTag } from 'next/cache'
import { routing } from './routing'

/** Invalidate concrete App Router cache entries, including the rewritten English path. */
export function revalidateStorefrontPath(path: string, type?: 'layout' | 'page') {
  if (/^\/(?:products|categories|blog|solutions|cases)(?:\/|$)/.test(path)) {
    revalidateTag('published-fr-paths', { expire: 0 })
  }
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${path === '/' ? '' : path}`, type)
  }
}
