import type { Locale } from '@/i18n/routing'
import type { CommercialContent } from './types'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'

const pages: Record<Locale, CommercialContent> = { en, fr, es }

export function getCommercialContent(locale: Locale) {
  return pages[locale]
}

export { commercialSlugs } from './types'
export type { CommercialContent, CommercialSlug, ReferenceTable, Steps, TextBlock } from './types'
