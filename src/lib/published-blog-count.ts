import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { publishedFrench } from '@/lib/localized-content'
import { getStoreBlogTotalPages } from '@/lib/store-blog-pagination'
import type { AppLocale } from '@/i18n/routing'

const frenchPageCount = cache(async () => getStoreBlogTotalPages(await prisma.blogPost.count({
  where: { isPublished: true, translations: { some: publishedFrench } },
})))

export async function getBlogPageLocales(page: number): Promise<AppLocale[]> {
  return page === 1 || page <= await frenchPageCount() ? ['en', 'fr'] : ['en']
}
