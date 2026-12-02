import 'server-only'


import { requireAdmin } from '@/lib/auth-utils'
import { frenchListWhere, frenchStatusSelection, type FrenchListFilter } from '@/lib/admin/french-list-filter'
import { prisma } from '@/lib/prisma'
import type { AppLocale } from '@/i18n/routing'
import { publishedFrench } from '@/lib/localized-content'

import { toAdminCaseView } from './types'
import { localizeCase, publishedCaseFilter, publicCaseSelect } from './publication'
export { publishedCaseFilter } from './publication'
import type { AdminCaseView } from './types'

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
