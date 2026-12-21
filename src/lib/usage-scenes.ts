import type { AppLocale } from '@/i18n/routing'

export const USAGE_SCENES = [
  'construction',
  'height-work',
  'steel-work',
  'falling-objects',
  'fall-protection',
  'heavy-duty',
  'impact-resistant',
  'slip-resistant',
  'cut-resistant',
  'eye-protection',
  'dusty-work',
  'wet-ground',
] as const

export type UsageScene = (typeof USAGE_SCENES)[number]

const INDUSTRY_TO_USAGE_SCENES: Record<string, UsageScene[]> = {
  CONSTRUCTION: [
    'construction',
    'height-work',
    'steel-work',
    'falling-objects',
    'fall-protection',
    'heavy-duty',
    'impact-resistant',
    'slip-resistant',
  ],
  FACTORY: [
    'heavy-duty',
    'impact-resistant',
    'cut-resistant',
    'eye-protection',
    'steel-work',
  ],
  MINING: [
    'heavy-duty',
    'dusty-work',
    'impact-resistant',
    'slip-resistant',
  ],
  ELECTRICAL: [
    'eye-protection',
    'cut-resistant',
    'impact-resistant',
  ],
  WAREHOUSE: [
    'heavy-duty',
    'slip-resistant',
    'impact-resistant',
  ],
  CHEMICAL: [
    'eye-protection',
    'cut-resistant',
    'impact-resistant',
    'dusty-work',
  ],
  FOOD_PROCESSING: [
    'wet-ground',
    'slip-resistant',
    'cut-resistant',
    'eye-protection',
  ],
  LOGISTICS: [
    'heavy-duty',
    'slip-resistant',
    'impact-resistant',
  ],
}

const frenchUsageScenes: Record<UsageScene, string> = {
  "construction": "Construction",
  "height-work": "Travail en hauteur",
  "steel-work": "Travaux de charpente métallique",
  "falling-objects": "Chutes d’objets",
  "fall-protection": "Protection antichute",
  "heavy-duty": "Travaux intensifs",
  "impact-resistant": "Résistance aux chocs",
  "slip-resistant": "Résistance au glissement",
  "cut-resistant": "Protection contre les coupures",
  "eye-protection": "Protection oculaire",
  "dusty-work": "Travail en milieu poussiéreux",
  "wet-ground": "Sols humides"
}

const spanishUsageScenes: Record<UsageScene, string> = {
  "construction": "Construcción",
  "height-work": "Trabajo en altura",
  "steel-work": "Estructuras metálicas",
  "falling-objects": "Caída de objetos",
  "fall-protection": "Protección anticaídas",
  "heavy-duty": "Trabajo pesado",
  "impact-resistant": "Resistencia a impactos",
  "slip-resistant": "Resistencia al deslizamiento",
  "cut-resistant": "Protección contra cortes",
  "eye-protection": "Protección ocular",
  "dusty-work": "Ambientes con polvo",
  "wet-ground": "Superficies húmedas"
}

export const formatUsageSceneLabel = (scene: UsageScene, locale: AppLocale = 'en'): string =>
  locale === 'fr' ? frenchUsageScenes[scene] : locale === 'es' ? spanishUsageScenes[scene] : scene
    .split('-')
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ')

export const mapIndustryToUsageScenes = (industry: string): UsageScene[] =>
  INDUSTRY_TO_USAGE_SCENES[industry] ?? []