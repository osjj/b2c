import type { TranslationStatus } from '@prisma/client'
import { isNonDefaultLocale, type NonDefaultLocale } from '@/i18n/routing'

export type FrenchListFilter = 'all' | 'untranslated' | TranslationStatus
export const frenchStatusLabels = { all: '全部', untranslated: '未翻译', DRAFT: '草稿', PUBLISHED: '已发布' } as const
export const translationLocaleLabels: Record<NonDefaultLocale, string> = { fr: '法语', es: '西语' }

export function parseTranslationLocale(value?: string): NonDefaultLocale {
  return isNonDefaultLocale(value) ? value : 'fr'
}

export function parseFrenchListFilter(value?: string): FrenchListFilter {
  if (value === 'untranslated' || value === 'DRAFT' || value === 'PUBLISHED') return value
  return 'all'
}

export function frenchListWhere(filter: FrenchListFilter, locale: NonDefaultLocale = 'fr') {
  if (filter === 'all') return {}
  if (filter === 'untranslated') return { translations: { none: { locale } } }
  return { translations: { some: { locale, status: filter } } }
}

export function localeStatusSelection(locale: NonDefaultLocale = 'fr') {
  return { where: { locale }, select: { status: true } } as const
}

export const frenchStatusSelection = localeStatusSelection('fr')
