import 'server-only'


import { requireAdmin } from '@/lib/auth-utils'
import { frenchListWhere, localeStatusSelection, type FrenchListFilter } from '@/lib/admin/french-list-filter'
import { prisma } from '@/lib/prisma'
import { isNonDefaultLocale, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'
import { publishedLocale } from '@/lib/localized-content'

import { caseViewSchema, hasCasePrivateImages, toAdminCaseView } from './types'
import { localizeCase, publishedCaseFilter, publicCaseSelect } from './publication'
export { publishedCaseFilter } from './publication'
import type { AdminCaseView } from './types'

const archiveOrder = [
  { featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' },
] as const

export async function listPublishedCases(locale: AppLocale = 'en') {
  const records = await prisma.caseStudy.findMany({
    where: { ...publishedCaseFilter(), ...(isNonDefaultLocale(locale) && { translations: { some: publishedLocale(locale) } }) },
    select: publicCaseSelect,
    orderBy: [...archiveOrder],
  })
  // Fail closed even if a direct DB write bypasses the publication validator.
  return records.flatMap((record) => localizeCase(record, locale) ?? [])
}

// Fetch gallery only to enforce the same private-image rule as the detail page.
const cardFields = {
  id: true, slug: true, title: true, summary: true, country: true, industry: true,
  cooperationDate: true, coverImage: true, coverAlt: true, procurement: true, featured: true, gallery: true,
} as const
const cardSchema = caseViewSchema.pick(cardFields)
export type CaseCard = ReturnType<typeof cardSchema.parse>

export async function listPublishedCaseCards(locale: AppLocale): Promise<CaseCard[]> {
  const translation = isNonDefaultLocale(locale) ? publishedLocale(locale) : null
  const records = await prisma.caseStudy.findMany({
    where: { ...publishedCaseFilter(), ...(translation && { translations: { some: translation } }) },
    select: {
      ...cardFields,
      translations: translation ? {
        where: translation,
        select: {
          title: true, summary: true, country: true, industry: true, coverAlt: true,
          procurement: true, gallery: true,
        },
      } : false,
    },
    orderBy: [...archiveOrder],
  })
  return records.flatMap(row => {
    // Check the original cover and gallery before overlaying a translated gallery.
    const base = cardSchema.safeParse({ ...row, cooperationDate: row.cooperationDate?.toISOString().slice(0, 10) ?? '' })
    if (!base.success || hasCasePrivateImages(base.data)) return []
    if (!translation) return [base.data]
    const translated = row.translations[0]
    if (!translated) return []
    const card = cardSchema.safeParse({ ...base.data, ...translated })
    return card.success && !hasCasePrivateImages(card.data) ? [card.data] : []
  })
}

export async function getPublishedCase(slug: string, locale: AppLocale = 'en') {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return null
  const record = await prisma.caseStudy.findFirst({
    where: { ...publishedCaseFilter(), slug, ...(isNonDefaultLocale(locale) && { translations: { some: publishedLocale(locale) } }) },
    select: publicCaseSelect,
  })
  if (!record) return null
  return localizeCase(record, locale)
}

export async function listAdminCases(frStatus: FrenchListFilter = 'all', locale: NonDefaultLocale = 'fr') {
  await requireAdmin()
  const records = await prisma.caseStudy.findMany({
    where: frenchListWhere(frStatus, locale), include: { translations: localeStatusSelection(locale) },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  })
  return records.map(record => ({ ...toAdminCaseView(record), frStatus: record.translations[0]?.status ?? null }))
}

export async function getAdminCase(id: string): Promise<AdminCaseView | null> {
  await requireAdmin()
  if (!id || id.length > 200) return null
  const record = await prisma.caseStudy.findUnique({ where: { id } })
  return record ? toAdminCaseView(record) : null
}
