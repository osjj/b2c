'use server'

import { prisma } from '@/lib/prisma'
import type { AppLocale } from '@/i18n/routing'
import { projectPublishedContent, publishedFrench } from '@/lib/localized-content'

export async function getPublishedBlogPosts({ skip = 0, take = 12 } = {}, locale: AppLocale = 'en') {
  const where = { isPublished: true, ...(locale === 'fr' && { translations: { some: publishedFrench } }) }
  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        coverImage: true,
        publishedAt: true,
        createdAt: true,
        translations: { where: publishedFrench, select: { title: true, excerpt: true } },
      },
    }),
    prisma.blogPost.count({ where }),
  ])

  return { posts: posts.flatMap((post) => projectPublishedContent(post, locale) ?? []), total }
}

export async function getBlogPostBySlug(slug: string, locale: AppLocale = 'en') {
  const post = await prisma.blogPost.findFirst({
    where: { slug, isPublished: true, ...(locale === 'fr' && { translations: { some: publishedFrench } }) },
    include: {
      translations: {
        where: publishedFrench,
        select: { title: true, excerpt: true, content: true, seoTitle: true, seoDescription: true, seoKeywords: true },
      },
    },
  })
  return post && projectPublishedContent(post, locale)
}
