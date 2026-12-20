'use server'

import { prisma } from '@/lib/prisma'
import type { AppLocale } from '@/i18n/routing'
import { projectPublishedContent, publishedFrench } from '@/lib/localized-content'

export async function getBlogPostBySlug(slug: string, locale: AppLocale = 'en') {
  const post = await prisma.blogPost.findFirst({
    where: { slug, isPublished: true, ...(locale === 'fr' && { translations: { some: publishedFrench } }) },
    include: {
      translations: {
        where: publishedFrench,
        // English metadata only needs to know if a French alternate exists.
        select: locale === 'fr'
          ? { title: true, excerpt: true, content: true, seoTitle: true, seoDescription: true, seoKeywords: true }
          : { id: true },
      },
    },
  })
  return post && projectPublishedContent(post, locale)
}
