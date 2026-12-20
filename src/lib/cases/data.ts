import 'server-only'


import { requireAdmin } from '@/lib/auth-utils'
import { frenchListWhere, frenchStatusSelection, type FrenchListFilter } from '@/lib/admin/french-list-filter'
import { prisma } from '@/lib/prisma'
import type { AppLocale } from '@/i18n/routing'
import { publishedFrench } from '@/lib/localized-content'

import { caseViewSchema, hasCasePrivateImages, toAdminCaseView } from './types'
import { localizeCase, publishedCaseFilter, publicCaseSelect } from './publication'
export { publishedCaseFilter } from './publication'
import type { AdminCaseView } from './types'

const archiveOrder = [
  { featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' },
] as const

export async function listPublishedCases(locale: AppLocale = 'en') {
  const records = await prisma.caseStudy.findMany({
    where: { ...publishedCaseFilter(), ...(locale === 'fr' && { translations: { some: publishedFrench } }) },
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
  const french = locale === 'fr'
  const records = await prisma.caseStudy.findMany({
    where: { ...publishedCaseFilter(), ...(french && { translations: { some: publishedFrench } }) },
    select: {
      ...cardFields,
      translations: french && {
        where: publishedFrench,
        select: {
          title: true, summary: true, country: true, industry: true, coverAlt: true,
          procurement: true, gallery: true,
        },
      },
    },
    orderBy: [...archiveOrder],
  })
  return records.flatMap(row => {
    // Check the original cover and gallery before overlaying a translated gallery.
    const base = cardSchema.safeParse({ ...row, cooperationDate: row.cooperationDate?.toISOString().slice(0, 10) ?? '' })
    if (!base.success || hasCasePrivateImages(base.data)) return []
    if (!french) return [base.data]
    const translated = row.translations[0]
    if (!translated) return []
    const card = cardSchema.safeParse({ ...base.data, ...translated })
    return card.success && !hasCasePrivateImages(card.data) ? [card.data] : []
  })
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

export async function listAdminCases(frStatus: FrenchListFilter = 'all') {
  await requireAdmin()
  const records = await prisma.caseStudy.findMany({
    where: frenchListWhere(frStatus), include: { translations: frenchStatusSelection },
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
