import type { Locale } from '@/i18n/routing'
import { getToolCopy } from './tool-copy'

export type ToolRecommendationId =
  | 'ai-quote'
  | 'ppe-calculator'
  | 'size-guide'
  | 'compliance-checker'
  | 'hard-hat-class-decoder'
  | 'ppe-logo-preview'

export interface ToolRecommendation {
  id: ToolRecommendationId
  href: string
  title: string
  description: string
  cta: string
  eyebrow: string
}

function getToolCatalog(locale: Locale): Record<ToolRecommendationId, ToolRecommendation> {
  const { labels } = getToolCopy(locale)
  return {
    'ai-quote': {
      id: 'ai-quote',
      href: '/tools/ai-quote',
      title: labels.aiQuoteGenerator,
      description: labels.turnSiteConditionsHazardsAndWorkerRolesInto,
      cta: labels.buildAQuote,
      eyebrow: labels.procurement,
    },
    'ppe-calculator': {
      id: 'ppe-calculator',
      href: '/tools/ppe-calculator',
      title: labels.ppeQuantityCalculator,
      description: labels.estimateMonthlyUsageReplacementCyclesAndBudgetNeeds,
      cta: labels.planQuantities,
      eyebrow: labels.planning,
    },
    'size-guide': {
      id: 'size-guide',
      href: '/tools/size-guide',
      title: labels.safetyBootSizeGuide,
      description: labels.convertUsEuUkCnAndJpSizing,
      cta: labels.checkSizing,
      eyebrow: labels.reference,
    },
    'compliance-checker': {
      id: 'compliance-checker',
      href: '/tools/compliance-checker',
      title: labels.safetyFootwearLabelDecoder,
      description: labels.decodeAstmF2413AndEnIso20345Markings,
      cta: labels.decodeLabels,
      eyebrow: labels.compliance,
    },
    'hard-hat-class-decoder': {
      id: 'hard-hat-class-decoder',
      href: '/tools/hard-hat-class-decoder',
      title: labels.hardHatClassDecoder2,
      description: labels.decodeTypeIVsTypeIiAndClass3,
      cta: labels.decodeHardHats,
      eyebrow: labels.reference,
    },
    'ppe-logo-preview': {
      id: 'ppe-logo-preview',
      href: '/tools/ppe-logo-preview',
      title: labels.ppeCustomLogoPreviewTitle,
      description: labels.ppeLogoPreviewRecDesc,
      cta: labels.previewLogoOnPpe,
      eyebrow: labels.ppeLogoPreviewRecEyebrow,
    },
  }
}

const FALLBACK_ORDER: ToolRecommendationId[] = [
  'ai-quote',
  'ppe-calculator',
  'size-guide',
  'compliance-checker',
  'hard-hat-class-decoder',
]

const BLOG_TOOL_OVERRIDES: Record<string, ToolRecommendationId[]> = {
  'ppe-sample-approval-pre-shipment-checklist': [
    'ppe-logo-preview',
    'ppe-calculator',
    'size-guide',
  ],
  'construction-safety-footwear-guide': [
    'size-guide',
    'compliance-checker',
    'ppe-calculator',
  ],
  'construction-gloves-selection-guide': [
    'ppe-logo-preview',
    'ppe-calculator',
    'ai-quote',
  ],
  'high-visibility-clothing-construction': [
    'ppe-logo-preview',
    'ppe-calculator',
    'ai-quote',
  ],
  'construction-respiratory-protection': [
    'ppe-calculator',
    'ai-quote',
  ],
  'construction-hard-hat-types': [
    'hard-hat-class-decoder',
    'ppe-logo-preview',
    'ppe-calculator',
  ],
  'fiberglass-vs-abs-vs-hdpe-safety-helmets': [
    'hard-hat-class-decoder',
    'ai-quote',
    'ppe-calculator',
  ],
  'type-1-vs-type-2-hard-hats': [
    'hard-hat-class-decoder',
    'ai-quote',
    'ppe-calculator',
  ],
  'class-e-vs-class-g-vs-class-c-hard-hats': [
    'hard-hat-class-decoder',
    'ai-quote',
    'ppe-calculator',
  ],
  'vented-vs-non-vented-hard-hats-construction': [
    'hard-hat-class-decoder',
    'ppe-calculator',
    'ai-quote',
  ],
  'full-brim-vs-cap-style-hard-hats-construction': [
    'hard-hat-class-decoder',
    'ppe-calculator',
    'ai-quote',
  ],
  'hard-hat-color-codes-construction-sites': [
    'hard-hat-class-decoder',
    'ppe-calculator',
    'ai-quote',
  ],
  'construction-eye-face-protection': [
    'ppe-calculator',
    'ai-quote',
  ],
  'construction-hearing-protection': [
    'ppe-calculator',
    'ai-quote',
  ],
  'osha-ppe-requirements-construction': [
    'compliance-checker',
    'ppe-calculator',
    'ai-quote',
  ],
  'bulk-construction-ppe-procurement': [
    'ai-quote',
    'ppe-calculator',
    'size-guide',
  ],
  'contractor-ppe-supplier-bulk-checklist': [
    'ai-quote',
    'ppe-calculator',
    'size-guide',
  ],
  'demolition-concrete-cutting-ppe-checklist': [
    'ppe-calculator',
    'ai-quote',
  ],
  'construction-safety-helmet-vs-hard-hat': [
    'hard-hat-class-decoder',
    'ppe-calculator',
    'ai-quote',
  ],
  'heavy-equipment-operator-ppe-checklist': [
    'ppe-calculator',
    'ai-quote',
    'size-guide',
  ],
  'construction-ppe-checklist': [
    'ppe-calculator',
    'ai-quote',
    'compliance-checker',
  ],
  'mining-ppe-checklist-by-task': [
    'ppe-calculator',
    'ai-quote',
  ],
  'mining-hearing-protection-guide': [
    'ppe-calculator',
    'ai-quote',
  ],
  'mining-silica-dust-controls-respirator-selection': [
    'ai-quote',
    'ppe-calculator',
  ],
  'mining-quarry-safety-boots-guide': [
    'size-guide',
    'compliance-checker',
    'ppe-calculator',
  ],
  'mining-safety-helmet-buyer-guide': [
    'hard-hat-class-decoder',
    'ppe-calculator',
    'ai-quote',
  ],
  'mining-work-gloves-maintenance-material-handling': [
    'ppe-calculator',
  ],
  'mining-maintenance-welding-cutting-grinding-ppe': [
    'ppe-calculator',
  ],
  'quarry-eye-face-protection-guide': [
    'ppe-calculator',
  ],
  'mining-high-visibility-workwear-guide': [
    'ppe-calculator',
  ],
  'open-pit-vs-underground-mining-ppe': [
    'ppe-calculator',
    'ai-quote',
  ],
}

const PRIORITY_BLOG_TOOL_SHORTCUTS = new Set([
  'mining-maintenance-welding-cutting-grinding-ppe',
  'mining-high-visibility-workwear-guide',
  'quarry-eye-face-protection-guide',
  'construction-safety-footwear-guide',
  'construction-gloves-selection-guide',
  'high-visibility-clothing-construction',
  'construction-respiratory-protection',
  'type-1-vs-type-2-hard-hats',
  'class-e-vs-class-g-vs-class-c-hard-hats',
  'construction-hard-hat-types',
  'hard-hat-color-codes-construction-sites',
  'construction-eye-face-protection',
  'construction-hearing-protection',
  'osha-ppe-requirements-construction',
  'bulk-construction-ppe-procurement',
  'contractor-ppe-supplier-bulk-checklist',
  'demolition-concrete-cutting-ppe-checklist',
  'construction-safety-helmet-vs-hard-hat',
  'heavy-equipment-operator-ppe-checklist',
  'mining-ppe-checklist-by-task',
  'mining-hearing-protection-guide',
  'mining-silica-dust-controls-respirator-selection',
  'mining-quarry-safety-boots-guide',
  'mining-safety-helmet-buyer-guide',
  'mining-work-gloves-maintenance-material-handling',
  'open-pit-vs-underground-mining-ppe',
])

function normalizeText(value: string) {
  return value.toLowerCase()
}

function includesAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(term))
}

function addScore(
  scores: Map<ToolRecommendationId, number>,
  id: ToolRecommendationId,
  points: number,
) {
  scores.set(id, (scores.get(id) ?? 0) + points)
}

function pickRecommendations(
  scores: Map<ToolRecommendationId, number>,
  fallback: ToolRecommendationId[],
  locale: Locale,
) {
  const ranked = [...scores.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1]
      return FALLBACK_ORDER.indexOf(a[0]) - FALLBACK_ORDER.indexOf(b[0])
    })
    .map(([id]) => id)

  const merged = [...ranked, ...fallback]
  const uniqueIds = merged.filter((id, index) => merged.indexOf(id) === index).slice(0, 3)

  const catalog = getToolCatalog(locale)
  return uniqueIds.map(id => catalog[id])
}

export function getToolRecommendationsForBlog(input: {
  slug: string
  title: string
  excerpt?: string | null
}, locale: Locale = 'en') {
  const override = BLOG_TOOL_OVERRIDES[input.slug]
  if (override) {
    const catalog = getToolCatalog(locale)
    return override.map(id => catalog[id])
  }

  const haystack = normalizeText([input.slug, input.title, input.excerpt ?? ''].join(' '))
  const scores = new Map<ToolRecommendationId, number>()

  const footwearTerms = [
    'boot',
    'boots',
    'footwear',
    'shoe',
    'shoes',
    'toe cap',
    'steel toe',
    'composite toe',
    'size',
    'sizing',
    'fit',
  ]
  const complianceTerms = [
    'astm',
    'f2413',
    'en iso',
    '20345',
    's1',
    's2',
    's3',
    'src',
    'hro',
    'eh',
    'pr',
    'label',
    'certification',
    'compliance',
  ]
  const planningTerms = [
    'ppe',
    'checklist',
    'budget',
    'quantity',
    'consumption',
    'replenishment',
    'headcount',
    'worker',
    'procurement',
    'order',
  ]
  const headProtectionTerms = [
    'hard hat',
    'helmet',
    'head protection',
    'class e',
    'class g',
    'class c',
    'type i',
    'type ii',
    'z89.1',
  ]

  if (includesAny(haystack, footwearTerms)) {
    addScore(scores, 'size-guide', 8)
    addScore(scores, 'compliance-checker', 5)
  }

  if (includesAny(haystack, complianceTerms)) {
    addScore(scores, 'compliance-checker', 8)
    addScore(scores, 'size-guide', 2)
  }

  if (includesAny(haystack, planningTerms)) {
    addScore(scores, 'ppe-calculator', 7)
    addScore(scores, 'ai-quote', 4)
  }

  if (includesAny(haystack, headProtectionTerms)) {
    addScore(scores, 'hard-hat-class-decoder', 9)
    addScore(scores, 'ppe-calculator', 2)
  }

  if (haystack.includes('construction')) {
    addScore(scores, 'ppe-calculator', 3)
    addScore(scores, 'ai-quote', 2)
  }

  return pickRecommendations(scores, [
    'ppe-calculator',
    'ai-quote',
    'compliance-checker',
    'hard-hat-class-decoder',
  ], locale)
}

export function shouldShowBlogToolShortcuts(slug: string) {
  return PRIORITY_BLOG_TOOL_SHORTCUTS.has(slug)
}

export function getToolRecommendationsForSolution(input: {
  slug: string
  title: string
  excerpt?: string | null
  usageScenes: string[]
}, locale: Locale = 'en') {
  const haystack = normalizeText(
    [input.slug, input.title, input.excerpt ?? '', input.usageScenes.join(' ')].join(' '),
  )
  const scores = new Map<ToolRecommendationId, number>()

  addScore(scores, 'ai-quote', 6)
  addScore(scores, 'ppe-calculator', 5)

  if (
    includesAny(haystack, [
      'boot',
      'boots',
      'footwear',
      'shoe',
      'shoes',
      'electrician',
      'electrical',
    ])
  ) {
    addScore(scores, 'size-guide', 6)
    addScore(scores, 'compliance-checker', 6)
  }

  if (
    includesAny(haystack, [
      'hard hat',
      'helmet',
      'head protection',
      'z89.1',
      'class e',
      'class g',
      'class c',
      'type i',
      'type ii',
    ])
  ) {
    addScore(scores, 'hard-hat-class-decoder', 8)
  }

  if (
    includesAny(haystack, [
      'astm',
      'f2413',
      'en iso',
      '20345',
      'certification',
      'compliance',
      'label',
    ])
  ) {
    addScore(scores, 'compliance-checker', 6)
  }

  return pickRecommendations(scores, [
    'ai-quote',
    'ppe-calculator',
    'compliance-checker',
  ], locale)
}
