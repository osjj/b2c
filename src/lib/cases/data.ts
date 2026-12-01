import 'server-only'

import type { Prisma } from '@prisma/client'

import { requireAdmin } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'
import type { AppLocale } from '@/i18n/routing'
import { publishedFrench } from '@/lib/localized-content'

import { caseViewSchema, hasCasePrivateImages, toAdminCaseView, toCaseView } from './types'
import type { AdminCaseView } from './types'

/** A database-level whitelist, in addition to the runtime output projection. */
const publicCaseSelect = {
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

function localizeCase(record: Prisma.CaseStudyGetPayload<{ select: typeof publicCaseSelect }>, locale: AppLocale) {
  const english = toCaseView(record)
  if (hasCasePrivateImages(english)) return null
  const translation = record.translations[0]
  const french = translation && caseViewSchema.safeParse({ ...english, ...translation })
  const published = french?.success && !hasCasePrivateImages(french.data) ? french.data : null
  const selected = locale === 'fr' ? published : english
  const availableLocales: AppLocale[] = published ? ['en', 'fr'] : ['en']
  return selected && { ...selected, availableLocales }
}

export async function listPublishedCases(locale: AppLocale = 'en') {
  const records = await prisma.caseStudy.findMany({
    where: { ...publishedCaseFilter(), ...(locale === 'fr' && { translations: { some: publishedFrench } }) },
    select: publicCaseSelect,
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' }],
  })
  // Fail closed even if a direct DB write bypasses the publication validator.
  return records.flatMap((record) => localizeCase(record, locale) ?? [])
}

export async function getPublishedCase(slug: string, locale: AppLocale = 'en') {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return null
  const record = await prisma.caseStudy.findFirst({
    where: { ...publishedCaseFilter(), slug, ...(locale === 'fr' && { translations: { some: publishedFrench } }) },
    select: publicCaseSelect,
  })
  if (!record) return null
  return localizeCase(record, locale)
}

export async function listAdminCases(): Promise<AdminCaseView[]> {
  await requireAdmin()
  const records = await prisma.caseStudy.findMany({ orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }] })
  return records.map(toAdminCaseView)
}

export async function getAdminCase(id: string): Promise<AdminCaseView | null> {
  await requireAdmin()
  if (!id || id.length > 200) return null
  const record = await prisma.caseStudy.findUnique({ where: { id } })
  return record ? toAdminCaseView(record) : null
}
