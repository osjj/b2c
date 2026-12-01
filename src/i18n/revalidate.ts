import { revalidatePath } from 'next/cache'
import { routing } from './routing'

/** Invalidate concrete App Router cache entries, including the rewritten English path. */
export function revalidateStorefrontPath(path: string, type?: 'layout' | 'page') {
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${path === '/' ? '' : path}`, type)
  }
}
