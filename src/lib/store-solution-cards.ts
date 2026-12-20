import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPublishedSolutionCards } from '@/actions/solutions'
import type { AppLocale } from '@/i18n/routing'
import { HOME_CACHE_SECONDS, HOME_CACHE_TAGS } from '@/lib/home-cache'

// The home page, Blog and the solutions directory use the same ordered public cards.
// Both solution edits and translation changes expire this tag.
export const getStoreSolutionCards = unstable_cache(
  (locale: AppLocale) => getPublishedSolutionCards(locale),
  ['store-solution-cards-v2'],
  { revalidate: HOME_CACHE_SECONDS, tags: [HOME_CACHE_TAGS.solutions] },
)
