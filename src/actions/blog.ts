'use server'

import { prisma } from '@/lib/prisma'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { projectPublishedContent, publishedLocale, publishedTranslations } from '@/lib/localized-content'

const alternates = { where: publishedTranslations, select: { locale: true } } as const

export async function getBlogPostBySlug(slug: string, locale: AppLocale = 'en') {
  const where = { slug, isPublished: true }
  if (isNonDefaultLocale(locale)) {
    // Read only the requested article body. The other translations supply
    // locale codes for hreflang and the language switch, never their JSON.
    const translated = await prisma.blogPostTranslation.findFirst({
      where: { ...publishedLocale(locale), blogPost: where },
      select: {
        title: true, excerpt: true, content: true, seoTitle: true, seoDescription: true, seoKeywords: true,
        blogPost: { omit: { content: true }, include: { translations: alternates } },
      },
    })
    if (!translated) return null
    const { blogPost, ...text } = translated
    return projectPublishedContent({ ...blogPost, ...text }, locale)
  }

  const post = await prisma.blogPost.findFirst({ where, include: { translations: alternates } })
  return post && projectPublishedContent(post, locale)
}
