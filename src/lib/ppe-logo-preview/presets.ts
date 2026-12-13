import type { Locale } from '@/i18n/routing'

export type PpeLogoItemId = 'safety-helmet' | 'hi-vis-vest' | 'hi-vis-jacket' | 'work-gloves'

export type BrandingMethodId = 'pad-printing' | 'decal' | 'heat-transfer' | 'screen-print' | 'embroidery'

export type ArtworkTextColor = '#111827' | '#FFFFFF' | '#1D4ED8'

export type PpeViewSide = 'front' | 'back'

export interface PlacementZone {
  id: string
  view: PpeViewSide
  label: Record<Locale, string>
  /** Default box center and size in percentage (0..100) of the 1:1 preview frame */
  defaultBox: { x: number; y: number; width: number; height: number }
  /** Safe drag boundary in percentage (0..100) of the 1:1 preview frame */
  bounds: { minX: number; maxX: number; minY: number; maxY: number }
}

export interface PpeColorOption {
  id: string
  label: Record<Locale, string>
  swatch: string
  secondarySwatch?: string
  /** 2x2 sprite grid position (0 or 1) */
  col: 0 | 1
  row: 0 | 1
  /** Default legible text color for this shell/fabric */
  recommendedTextColor: ArtworkTextColor
}

export interface BrandingMethodOption {
  id: BrandingMethodId
  label: Record<Locale, string>
  summary: Record<Locale, string>
}

export interface PpeLogoItemPreset {
  id: PpeLogoItemId
  name: Record<Locale, string>
  shortName: Record<Locale, string>
  subtitle: Record<Locale, string>
  spriteUrl: string
  backSpriteUrl?: string
  previewImageUrl: string
  previewImageAlt: Record<Locale, string>
  categoryHref: string
  typicalMoq: Record<Locale, string>
  complianceNote: Record<Locale, string>
  colors: readonly PpeColorOption[]
  placements: readonly PlacementZone[]
  methods: readonly BrandingMethodId[]
}

export const BRANDING_METHODS: Record<BrandingMethodId, BrandingMethodOption> = {
  'pad-printing': {
    id: 'pad-printing',
    label: { en: 'Pad Printing', fr: 'Tampographie' },
    summary: {
      en: 'Durable ink transfer for curved ABS and HDPE safety helmet shells.',
      fr: 'Transfert d’encre durable adapté aux calottes courbées ABS et PEHD.',
    },
  },
  decal: {
    id: 'decal',
    label: { en: 'Industrial Decal', fr: 'Autocollant industriel' },
    summary: {
      en: 'Multi-color or reflective weatherproof labels approved for helmet shells.',
      fr: 'Étiquettes résistantes aux intempéries, multicolores ou réfléchissantes, compatibles casque.',
    },
  },
  'heat-transfer': {
    id: 'heat-transfer',
    label: { en: 'Heat Transfer', fr: 'Transfert thermique' },
    summary: {
      en: 'Crisp fine-detail logos on hi-vis mesh, jackets, and knitted glove backs.',
      fr: 'Logos nets et précis sur gilets haute visibilité, vestes et dos de gants tricotés.',
    },
  },
  'screen-print': {
    id: 'screen-print',
    label: { en: 'Screen Print', fr: 'Sérigraphie' },
    summary: {
      en: 'Cost-effective high-opacity branding for 1–3 color bulk orders.',
      fr: 'Marquage économique et couvrant pour séries en volume (1 à 3 couleurs).',
    },
  },
  embroidery: {
    id: 'embroidery',
    label: { en: 'Embroidery', fr: 'Broderie' },
    summary: {
      en: 'Textured, industrial-wash durable stitching for heavy work jackets.',
      fr: 'Finition texturée et résistante au lavage industriel pour vestes de travail.',
    },
  },
}

export const PPE_LOGO_ITEMS: readonly PpeLogoItemPreset[] = [
  {
    id: 'safety-helmet',
    name: { en: 'Safety Helmet', fr: 'Casque de chantier' },
    shortName: { en: 'Hard Hat', fr: 'Casque' },
    subtitle: {
      en: 'ABS / HDPE shell · Front & side logo',
      fr: 'Coque ABS / PEHD · Logo frontal & latéral',
    },
    spriteUrl: '/tools/logo-preview/helmet-sprite.webp',
    previewImageUrl: '/tools/logo-preview/helmet-preview.webp',
    previewImageAlt: {
      en: 'Custom safety helmet with company logo front crown and side shell placement mockup',
      fr: 'Aperçu casque de chantier personnalisé avec logo entreprise en face avant et côté',
    },
    categoryHref: '/categories/head-protection',
    typicalMoq: { en: '500 pcs', fr: '500 pièces' },
    complianceNote: {
      en: 'Avoid solvent-based paints on ABS/HDPE shells. Confirm pad-printing ink or approved decals keep ANSI Z89.1 / EN 397 markings clear.',
      fr: 'Évitez les peintures à solvants sur les coques ABS/PEHD. Confirmez une encre de tampographie ou un adhésif homologué sans masquer les marquages ANSI Z89.1 / EN 397.',
    },
    colors: [
      { id: 'white', label: { en: 'White', fr: 'Blanc' }, swatch: '#F2F2EE', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'yellow', label: { en: 'Safety Yellow', fr: 'Jaune sécurité' }, swatch: '#F5C400', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'blue', label: { en: 'Royal Blue', fr: 'Bleu roi' }, swatch: '#1D5CC6', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'red', label: { en: 'Safety Red', fr: 'Rouge sécurité' }, swatch: '#C9262B', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'front',
        view: 'front',
        label: { en: 'Front crown', fr: 'Face avant' },
        defaultBox: { x: 50, y: 40, width: 22, height: 14 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 58 },
      },
      {
        id: 'side',
        view: 'front',
        label: { en: 'Side shell', fr: 'Côté coque' },
        defaultBox: { x: 67, y: 45, width: 16, height: 11 },
        bounds: { minX: 24, maxX: 76, minY: 28, maxY: 60 },
      },
    ],
    methods: ['pad-printing', 'decal'],
  },
  {
    id: 'hi-vis-vest',
    name: { en: 'Hi-Vis Safety Vest', fr: 'Gilet haute visibilité' },
    shortName: { en: 'Safety Vest', fr: 'Gilet HV' },
    subtitle: {
      en: 'Class 2 reflective · Chest & back print',
      fr: 'Classe 2 réfléchissant · Poitrine & dos',
    },
    spriteUrl: '/tools/logo-preview/vest-sprite.webp',
    backSpriteUrl: '/tools/logo-preview/vest-back-sprite.webp',
    previewImageUrl: '/tools/logo-preview/vest-preview.webp',
    previewImageAlt: {
      en: 'Hi-vis safety vest logo mockup showing left chest and back placement clear of reflective tape',
      fr: 'Maquette gilet haute visibilité avec emplacement logo poitrine gauche hors bandes réfléchissantes',
    },
    categoryHref: '/categories/body-protection/safety-vests',
    typicalMoq: { en: '500 pcs', fr: '500 pièces' },
    complianceNote: {
      en: 'Keep custom prints clear of retroreflective tape strips so background fluorescent fabric continues to satisfy EN ISO 20471 / ANSI 107.',
      fr: 'Placez le logo hors des bandes rétroréfléchissantes afin de préserver la surface fluorescente requise par EN ISO 20471 / ANSI 107.',
    },
    colors: [
      { id: 'yellow', label: { en: 'Fluorescent Yellow', fr: 'Jaune fluo' }, swatch: '#D9F22E', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'orange', label: { en: 'Hi-Vis Orange', fr: 'Orange fluo' }, swatch: '#FF6B1A', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'navy', label: { en: 'Navy Blue', fr: 'Bleu marine' }, swatch: '#1B2B48', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'two-tone', label: { en: 'Lime / Navy Two-Tone', fr: 'Bicolore jaune / marine' }, swatch: '#D9F22E', secondarySwatch: '#1B2B48', col: 1, row: 1, recommendedTextColor: '#111827' },
    ],
    placements: [
      {
        id: 'left-chest',
        view: 'front',
        label: { en: 'Left chest', fr: 'Poitrine gauche' },
        defaultBox: { x: 60, y: 38, width: 16, height: 10 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 66 },
      },
      {
        id: 'right-chest',
        view: 'front',
        label: { en: 'Right chest', fr: 'Poitrine droite' },
        defaultBox: { x: 40, y: 38, width: 16, height: 10 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 66 },
      },
      {
        id: 'back-center',
        view: 'back',
        label: { en: 'Back center', fr: 'Dos centré' },
        defaultBox: { x: 50, y: 32, width: 32, height: 18 },
        bounds: { minX: 28, maxX: 72, minY: 16, maxY: 50 },
      },
    ],
    methods: ['heat-transfer', 'screen-print'],
  },
  {
    id: 'hi-vis-jacket',
    name: { en: 'Hi-Vis Work Jacket', fr: 'Veste de travail HV' },
    shortName: { en: 'Reflective Jacket', fr: 'Veste HV' },
    subtitle: {
      en: 'Two-tone outerwear · Embroidery or transfer',
      fr: 'Veste bicolore · Broderie ou transfert',
    },
    spriteUrl: '/tools/logo-preview/jacket-sprite.webp',
    backSpriteUrl: '/tools/logo-preview/jacket-back-sprite.webp',
    previewImageUrl: '/tools/logo-preview/jacket-preview.webp',
    previewImageAlt: {
      en: 'Reflective hi-vis work jacket showing chest and upper back workwear logo placement',
      fr: 'Veste de travail haute visibilité avec emplacements logo poitrine et haut du dos',
    },
    categoryHref: '/categories/body-protection/hi-vis-workwear',
    typicalMoq: { en: '300–500 pcs', fr: '300 à 500 pièces' },
    complianceNote: {
      en: 'On waterproof taped-seam or FR jackets, confirm heat-seal backing or FR-rated thread before choosing direct chest embroidery.',
      fr: 'Sur les vestes étanches à coutures soudées ou ignifugées, validez un transfert thermosoudé ou un fil ignifugé avant de broder la poitrine.',
    },
    colors: [
      { id: 'orange', label: { en: 'Hi-Vis Orange', fr: 'Orange fluo' }, swatch: '#FF6200', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'yellow', label: { en: 'Fluorescent Yellow', fr: 'Jaune fluo' }, swatch: '#D9F22E', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'navy', label: { en: 'Deep Navy', fr: 'Bleu marine' }, swatch: '#1A2742', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'royal', label: { en: 'Royal Blue', fr: 'Bleu roi' }, swatch: '#1B56B8', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'left-chest',
        view: 'front',
        label: { en: 'Left chest', fr: 'Poitrine gauche' },
        defaultBox: { x: 60, y: 37, width: 16, height: 10 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 56 },
      },
      {
        id: 'right-chest',
        view: 'front',
        label: { en: 'Right chest', fr: 'Poitrine droite' },
        defaultBox: { x: 40, y: 37, width: 16, height: 10 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 56 },
      },
      {
        id: 'back',
        view: 'back',
        label: { en: 'Upper back', fr: 'Haut du dos' },
        defaultBox: { x: 50, y: 36, width: 30, height: 16 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 48 },
      },
    ],
    methods: ['embroidery', 'heat-transfer', 'screen-print'],
  },
  {
    id: 'work-gloves',
    name: { en: 'Coated Work Gloves', fr: 'Gants de travail enduits' },
    shortName: { en: 'Work Gloves', fr: 'Gants' },
    subtitle: {
      en: 'Nitrile / cut liner · Back-of-hand OEM mark',
      fr: 'Nitrile / anti-coupure · Marquage dos de main',
    },
    spriteUrl: '/tools/logo-preview/gloves-sprite.webp',
    previewImageUrl: '/tools/logo-preview/gloves-preview.webp',
    previewImageAlt: {
      en: 'OEM coated work gloves showing back-of-hand and wrist cuff custom logo branding area',
      fr: 'Gants de travail enduits OEM avec zone de marquage logo sur le dos de la main et le poignet',
    },
    categoryHref: '/categories/hand-protection',
    typicalMoq: { en: '1,000–3,000 pairs', fr: '1 000 à 3 000 paires' },
    complianceNote: {
      en: 'Keep back-of-hand artwork compact to prevent cracking on stretch knit liners and reserve space for mandatory EN 388 / size markings.',
      fr: 'Gardez le visuel compact pour éviter les craquelures sur le tricot extensible et réservez la zone dédiée aux marquages EN 388 et taille.',
    },
    colors: [
      { id: 'grey', label: { en: 'Grey / Black Nitrile', fr: 'Gris / Nitrile noir' }, swatch: '#9EA4AB', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'blue', label: { en: 'Royal Blue / Black', fr: 'Bleu roi / Noir' }, swatch: '#2160C4', col: 1, row: 0, recommendedTextColor: '#FFFFFF' },
      { id: 'yellow', label: { en: 'Hi-Vis Yellow / Black', fr: 'Jaune fluo / Noir' }, swatch: '#E8EE2A', col: 0, row: 1, recommendedTextColor: '#111827' },
      { id: 'red', label: { en: 'Safety Red / Black', fr: 'Rouge sécurité / Noir' }, swatch: '#CC2930', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'back-hand',
        view: 'front',
        label: { en: 'Back of hand', fr: 'Dos de la main' },
        defaultBox: { x: 52, y: 62, width: 21, height: 12 },
        bounds: { minX: 34, maxX: 68, minY: 46, maxY: 75 },
      },
      {
        id: 'cuff',
        view: 'front',
        label: { en: 'Wrist cuff', fr: 'Poignet' },
        defaultBox: { x: 53, y: 82, width: 17, height: 8 },
        bounds: { minX: 38, maxX: 66, minY: 72, maxY: 89 },
      },
    ],
    methods: ['heat-transfer', 'screen-print'],
  },
] as const

export const QUICK_ROLE_PRESETS: Record<Locale, readonly string[]> = {
  en: ['SAFETY', 'SUPERVISOR', 'VISITOR', 'CONTRACTOR', 'SECURITY'],
  fr: ['SÉCURITÉ', 'CHEF CHANTIER', 'VISITEUR', 'SOUS-TRAITANT', 'ÉQUIPE'],
}

export function getPpeLogoItem(id: string | undefined): PpeLogoItemPreset {
  return PPE_LOGO_ITEMS.find(item => item.id === id) ?? PPE_LOGO_ITEMS[0]
}

export function getSpriteBackgroundPosition(color: Pick<PpeColorOption, 'col' | 'row'>): string {
  return `${color.col === 1 ? '100%' : '0%'} ${color.row === 1 ? '100%' : '0%'}`
}
