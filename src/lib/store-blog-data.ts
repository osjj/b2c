import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { getPublishedSolutionCards } from '@/actions/solutions'
import { BLOG_POSTS_TAG } from '@/i18n/revalidate'
import type { AppLocale } from '@/i18n/routing'
import { HOME_CACHE_TAGS } from '@/lib/home-cache'
import { publishedFrench } from '@/lib/localized-content'
import { prisma } from '@/lib/prisma'
import { getStoreBlogPageConfig, getStoreBlogTotalPages } from '@/lib/store-blog-pagination'

const postCache = { revalidate: 300, tags: [BLOG_POSTS_TAG] }

function publishedPosts(locale: AppLocale) {
  return { isPublished: true, ...(locale === 'fr' && { translations: { some: publishedFrench } }) }
}

// Share the French count across metadata, the language switch and pagination.
const getPostCount = cache(unstable_cache(
  async (locale: AppLocale) => prisma.blogPost.count({ where: publishedPosts(locale) }),
  ['blog-count-v1'],
  postCache,
))

export async function getBlogPageLocales(page: number): Promise<AppLocale[]> {
  return page === 1 || page <= getStoreBlogTotalPages(await getPostCount('fr')) ? ['en', 'fr'] : ['en']
}

const getPostCards = unstable_cache(async (locale: AppLocale, page: number) => {
  const { skip, take } = getStoreBlogPageConfig(page)
  const rows = await prisma.blogPost.findMany({
    where: publishedPosts(locale),
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    skip,
    take,
    select: {
      id: true,
      slug: true,
      coverImage: true,
      publishedAt: true,
      createdAt: true,
      title: true,
      excerpt: true,
      translations: locale === 'fr' && { where: publishedFrench, select: { title: true, excerpt: true } },
    },
  })
  return rows.flatMap(row => {
    const text = locale === 'fr' ? row.translations[0] : row
    if (!text) return []
    return [{
      id: row.id, slug: row.slug, coverImage: row.coverImage, title: text.title, excerpt: text.excerpt,
      // Next's data cache serializes via JSON. Keep hits and misses identical.
      date: (row.publishedAt ?? row.createdAt).toISOString(),
    }]
  })
}, ['blog-cards-v1'], postCache)

export async function getPublishedBlogPage(locale: AppLocale, page: number) {
  const count = getPostCount(locale)
  // Only page one is always valid. Check other pages before creating a cache key or a DB offset.
  if (page > 1 && page > getStoreBlogTotalPages(await count)) return null
  const [total, cards] = await Promise.all([count, getPostCards(locale, page)])
  return { total, posts: cards.map(card => ({ ...card, date: new Date(card.date) })) }
}

// All solution writes, including translation changes, already expire this tag.
export const getBlogSolutionCards = unstable_cache(
  (locale: AppLocale) => getPublishedSolutionCards(locale),
  ['store-solution-cards-v2'],
  { revalidate: 300, tags: [HOME_CACHE_TAGS.solutions] },
)
