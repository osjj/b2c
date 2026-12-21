import type { AppLocale } from '@/i18n/routing'
import en from '@/messages/en/content.json'
import fr from '@/messages/fr/content.json'
import es from '@/messages/es/content.json'

const procurementBriefs = {
  footwear: {
    source: 'construction-footwear-guide',
    products: [
      { label: 'firstProduct', href: '/products/breathable-low-cut-safety-shoes-with-steel-toe' },
      { label: 'secondProduct', href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant' },
      { label: 'thirdProduct', href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial' },
    ],
  },
  mining: {
    source: 'mining-quarry-solution',
    products: [
      { label: 'firstProduct', href: '/products/mining-safety-helmet-headlamp-mount' },
      { label: 'secondProduct', href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work' },
      { label: 'thirdProduct', href: '/products/s3-sr-slip-resistant-steel-toe-antistatic-safety-shoes' },
    ],
  },
} as const

export type ProcurementBriefKind = keyof typeof procurementBriefs

export function getProcurementBrief(kind: ProcurementBriefKind, locale: AppLocale = 'en') {
  const copy = (locale === 'fr' ? fr : locale === 'es' ? es : en).procurement[kind]
  const brief = procurementBriefs[kind]
  return {
    source: brief.source,
    checks: [copy.markings, copy.verification],
    products: brief.products.map(product => ({ href: product.href, label: copy[product.label] })),
    message: copy.message,
  }
}

export function getProcurementInquiryMessage(source: string, locale: AppLocale = 'en') {
  const kind = (Object.keys(procurementBriefs) as ProcurementBriefKind[]).find(key => procurementBriefs[key].source === source)
  return kind ? getProcurementBrief(kind, locale).message : undefined
}
