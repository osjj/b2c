import type { Prisma } from '@prisma/client'
import type { AppLocale } from '@/i18n/routing'
import { publishedFrench } from '@/lib/localized-content'
import { caseViewSchema, hasCasePrivateImages, toCaseView } from './types'

/** A database-level whitelist, in addition to the runtime output projection. */
export const publicCaseSelect = {
  id: true, slug: true, title: true, summary: true, country: true, industry: true,
  cooperationDate: true, buyerProfile: true, coverImage: true, coverAlt: true,
  procurement: true, customization: true, sections: true, timeline: true, gallery: true,
  relatedLinks: true, featured: true, sortOrder: true, seoTitle: true, seoDescription: true,
  version: true, publishedAt: true, createdAt: true, updatedAt: true,
  translations: {
    where: publishedFrench,
    select: {
      title: true, summary: true, country: true, industry: true, buyerProfile: true,
      coverAlt: true, procurement: true, customization: true, sections: true, timeline: true,
      gallery: true, relatedLinks: true, seoTitle: true, seoDescription: true,
    },
  },
} satisfies Prisma.CaseStudySelect

export function publishedCaseFilter(now = new Date()): Prisma.CaseStudyWhereInput {
  return { status: 'PUBLISHED', publicationApproved: true, publishedAt: { lte: now } }
}

export function localizeCase(record: Prisma.CaseStudyGetPayload<{ select: typeof publicCaseSelect }>, locale: AppLocale) {
  const english = toCaseView(record)
  if (hasCasePrivateImages(english)) return null
  const translation = record.translations[0]
  const french = translation && caseViewSchema.safeParse({ ...english, ...translation })
  const published = french?.success && !hasCasePrivateImages(french.data) ? french.data : null
  const selected = locale === 'fr' ? published : english
  const availableLocales: AppLocale[] = published ? ['en', 'fr'] : ['en']
  return selected && { ...selected, availableLocales }
}
