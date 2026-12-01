import type { AppLocale } from '@/i18n/routing'
import { unstable_cache } from 'next/cache'
import { getCollectionProducts } from '@/actions/collections'
import { getSolutions } from '@/actions/solutions'
import { HOME_CACHE_SECONDS, HOME_CACHE_TAGS } from '@/lib/home-cache'

// Let query failures reject. Returning a timeout/null fallback here would cache
// a missing section and could replace the last successful ISR page.
export const getHomeFeaturedProducts = unstable_cache(
  (locale: AppLocale = 'en') => getCollectionProducts('best-sellers', 5, locale),
  ['home-featured-products-v2'],
  { revalidate: HOME_CACHE_SECONDS, tags: [HOME_CACHE_TAGS.products] },
)

export const getHomeSolutions = unstable_cache(
  (locale: AppLocale = 'en') => getSolutions({ activeOnly: true, limit: 5 }, locale),
  ['home-solutions-v2'],
  { revalidate: HOME_CACHE_SECONDS, tags: [HOME_CACHE_TAGS.solutions] },
)
