import type { Prisma } from '@prisma/client'
import { isNonDefaultLocale, nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'
import { publishedTranslations } from '@/lib/localized-content'
import { caseViewSchema, hasCasePrivateImages, toCaseView } from './types'

/** A database-level whitelist, in addition to the runtime output projection. */
export const publicCaseSelect = {
  id: true, slug: true, title: true, summary: true, country: true, industry: true,
  cooperationDate: true, buyerProfile: true, coverImage: true, coverAlt: true,
  procurement: true, customization: true, sections: true, timeline: true, gallery: true,
  relatedLinks: true, featured: true, sortOrder: true, seoTitle: true, seoDescription: true,
  version: true, publishedAt: true, createdAt: true, updatedAt: true,
  translations: {
    where: publishedTranslations,
    select: {
      locale: true, updatedAt: true,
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
  const publishedByLocale = new Map<NonDefaultLocale, typeof english>()
  const localeUpdatedAt: Partial<Record<NonDefaultLocale, Date>> = {}
  for (const { locale: lang = 'fr', updatedAt, ...fields } of record.translations) {
    if (!isNonDefaultLocale(lang)) continue
    const parsed = caseViewSchema.safeParse({ ...english, ...fields })
    if (parsed.success && !hasCasePrivateImages(parsed.data)) {
      publishedByLocale.set(lang, parsed.data)
      if (updatedAt) localeUpdatedAt[lang] = updatedAt
    }
  }
  const availableLocales: AppLocale[] = ['en', ...nonDefaultLocales.filter(lang => publishedByLocale.has(lang))]
  const selected = isNonDefaultLocale(locale) ? publishedByLocale.get(locale) ?? null : english
  return selected && { ...selected, availableLocales, localeUpdatedAt }
}
