import type { TranslationStatus } from '@prisma/client'

export type FrenchListFilter = 'all' | 'untranslated' | TranslationStatus
export const frenchStatusLabels = { all: '全部', untranslated: '未翻译', DRAFT: '草稿', PUBLISHED: '已发布' } as const

export function parseFrenchListFilter(value?: string): FrenchListFilter {
  if (value === 'untranslated' || value === 'DRAFT' || value === 'PUBLISHED') return value
  return 'all'
}

export function frenchListWhere(filter: FrenchListFilter) {
  if (filter === 'all') return {}
  if (filter === 'untranslated') return { translations: { none: { locale: 'fr' } } }
  return { translations: { some: { locale: 'fr', status: filter } } }
}

export const frenchStatusSelection = { where: { locale: 'fr' }, select: { status: true } } as const
