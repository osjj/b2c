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
    label: { en: 'Pad Printing', fr: 'Tampographie', es: 'Tampografía' },
    summary: {
      en: 'Durable ink transfer for curved ABS and HDPE safety helmet shells.',
      fr: 'Transfert d’encre durable adapté aux calottes courbées ABS et PEHD.',
      es: 'Transferencia de tinta duradera para carcasas curvas de cascos ABS y HDPE.',
    },
  },
  decal: {
    id: 'decal',
    label: { en: 'Industrial Decal', fr: 'Autocollant industriel', es: 'Calcomanía industrial' },
    summary: {
      en: 'Multi-color or reflective weatherproof labels approved for helmet shells.',
      fr: 'Étiquettes résistantes aux intempéries, multicolores ou réfléchissantes, compatibles casque.',
      es: 'Etiquetas impermeables multicolores o reflectantes aprobadas para carcasas de casco.',
    },
  },
  'heat-transfer': {
    id: 'heat-transfer',
    label: { en: 'Heat Transfer', fr: 'Transfert thermique', es: 'Transferencia térmica' },
    summary: {
      en: 'Crisp fine-detail logos on hi-vis mesh, jackets, and knitted glove backs.',
      fr: 'Logos nets et précis sur gilets haute visibilité, vestes et dos de gants tricotés.',
      es: 'Logotipos nítidos de alto detalle en chalecos de alta visibilidad, chaquetas y dorso de guantes tejidos.',
    },
  },
  'screen-print': {
    id: 'screen-print',
    label: { en: 'Screen Print', fr: 'Sérigraphie', es: 'Serigrafía' },
    summary: {
      en: 'Cost-effective high-opacity branding for 1–3 color bulk orders.',
      fr: 'Marquage économique et couvrant pour séries en volume (1 à 3 couleurs).',
      es: 'Marcaje económico de alta opacidad para pedidos al por mayor de 1 a 3 colores.',
    },
  },
  embroidery: {
    id: 'embroidery',
    label: { en: 'Embroidery', fr: 'Broderie', es: 'Bordado' },
    summary: {
      en: 'Textured, industrial-wash durable stitching for heavy work jackets.',
      fr: 'Finition texturée et résistante au lavage industriel pour vestes de travail.',
      es: 'Costura texturizada y resistente al lavado industrial para chaquetas de trabajo pesado.',
    },
  },
}

export const PPE_LOGO_ITEMS: readonly PpeLogoItemPreset[] = [
  {
    id: 'safety-helmet',
    name: { en: 'Safety Helmet', fr: 'Casque de chantier', es: 'Casco de seguridad' },
    shortName: { en: 'Hard Hat', fr: 'Casque', es: 'Casco' },
    subtitle: {
      en: 'ABS / HDPE shell · Front & side logo',
      fr: 'Coque ABS / PEHD · Logo frontal & latéral',
      es: 'Carcasa ABS / HDPE · Logotipo frontal y lateral',
    },
    spriteUrl: '/tools/logo-preview/helmet-sprite.webp',
    previewImageUrl: '/tools/logo-preview/helmet-preview.webp',
    previewImageAlt: {
      en: 'Custom safety helmet with company logo front crown and side shell placement mockup',
      fr: 'Aperçu casque de chantier personnalisé avec logo entreprise en face avant et côté',
      es: 'Vista previa de casco de seguridad personalizado con logotipo frontal y lateral',
    },
    categoryHref: '/categories/head-protection',
    typicalMoq: { en: '500–1,000 units', fr: '500 à 1 000 unités', es: '500–1000 unidades' },
    complianceNote: {
      en: 'Avoid solvent-based paints on ABS/HDPE shells. Confirm pad-printing ink or approved decals keep ANSI Z89.1 / EN 397 markings clear.',
      fr: 'Évitez les peintures à solvants sur les coques ABS/PEHD. Confirmez une encre de tampographie ou un adhésif homologué sans masquer les marquages ANSI Z89.1 / EN 397.',
      es: 'Evite pinturas con solventes en carcasas ABS/HDPE. Confirme tinta de tampografía o calcomanías aprobadas sin cubrir los marcados ANSI Z89.1 / EN 397.',
    },
    colors: [
      { id: 'white', label: { en: 'White', fr: 'Blanc', es: 'Blanco' }, swatch: '#F2F2EE', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'yellow', label: { en: 'Safety Yellow', fr: 'Jaune sécurité', es: 'Amarillo seguridad' }, swatch: '#F5C400', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'blue', label: { en: 'Royal Blue', fr: 'Bleu roi', es: 'Azul rey' }, swatch: '#1D5CC6', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'red', label: { en: 'Safety Red', fr: 'Rouge sécurité', es: 'Rojo seguridad' }, swatch: '#C9262B', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'front',
        view: 'front',
        label: { en: 'Front crown', fr: 'Face avant', es: 'Frente' },
        defaultBox: { x: 50, y: 40, width: 22, height: 14 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 58 },
      },
      {
        id: 'side',
        view: 'front',
        label: { en: 'Side shell', fr: 'Côté coque', es: 'Lateral' },
        defaultBox: { x: 67, y: 45, width: 16, height: 11 },
        bounds: { minX: 24, maxX: 76, minY: 28, maxY: 60 },
      },
    ],
    methods: ['pad-printing', 'decal'],
  },
  {
    id: 'hi-vis-vest',
    name: { en: 'Hi-Vis Safety Vest', fr: 'Gilet haute visibilité', es: 'Chaleco de alta visibilidad' },
    shortName: { en: 'Safety Vest', fr: 'Gilet HV', es: 'Chaleco AV' },
    subtitle: {
      en: 'Class 2 reflective · Chest & back print',
      fr: 'Classe 2 réfléchissant · Poitrine & dos',
      es: 'Reflectante Clase 2 · Pecho y espalda',
    },
    spriteUrl: '/tools/logo-preview/vest-sprite.webp',
    backSpriteUrl: '/tools/logo-preview/vest-back-sprite.webp',
    previewImageUrl: '/tools/logo-preview/vest-preview.webp',
    previewImageAlt: {
      en: 'Hi-vis safety vest logo mockup showing left chest and back placement clear of reflective tape',
      fr: 'Maquette gilet haute visibilité avec emplacement logo poitrine gauche hors bandes réfléchissantes',
      es: 'Maqueta de chaleco de alta visibilidad con logotipo en pecho izquierdo y espalda fuera de las cintas reflectantes',
    },
    categoryHref: '/categories/body-protection/safety-vests',
    typicalMoq: { en: '100–500 units', fr: '100 à 500 unités', es: '100–500 unidades' },
    complianceNote: {
      en: 'Keep custom prints clear of retroreflective tape strips so background fluorescent fabric continues to satisfy EN ISO 20471 / ANSI 107.',
      fr: 'Placez le logo hors des bandes rétroréfléchissantes afin de préserver la surface fluorescente requise par EN ISO 20471 / ANSI 107.',
      es: 'Mantenga la impresión fuera de las cintas retrorreflectantes para conservar la superficie fluorescente exigida por EN ISO 20471 / ANSI 107.',
    },
    colors: [
      { id: 'yellow', label: { en: 'Fluorescent Yellow', fr: 'Jaune fluo', es: 'Amarillo fluorescente' }, swatch: '#D9F22E', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'orange', label: { en: 'Hi-Vis Orange', fr: 'Orange fluo', es: 'Naranja fluorescente' }, swatch: '#FF6B1A', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'navy', label: { en: 'Navy Blue', fr: 'Bleu marine', es: 'Azul marino' }, swatch: '#1B2B48', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'two-tone', label: { en: 'Lime / Navy Two-Tone', fr: 'Bicolore jaune / marine', es: 'Bicolor lima / marino' }, swatch: '#D9F22E', secondarySwatch: '#1B2B48', col: 1, row: 1, recommendedTextColor: '#111827' },
    ],
    placements: [
      {
        id: 'left-chest',
        view: 'front',
        label: { en: 'Left chest', fr: 'Poitrine gauche', es: 'Pecho izquierdo' },
        defaultBox: { x: 60, y: 38, width: 16, height: 10 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 66 },
      },
      {
        id: 'right-chest',
        view: 'front',
        label: { en: 'Right chest', fr: 'Poitrine droite', es: 'Pecho derecho' },
        defaultBox: { x: 40, y: 38, width: 16, height: 10 },
        bounds: { minX: 28, maxX: 72, minY: 22, maxY: 66 },
      },
      {
        id: 'back-center',
        view: 'back',
        label: { en: 'Back center', fr: 'Dos centré', es: 'Espalda centro' },
        defaultBox: { x: 50, y: 32, width: 32, height: 18 },
        bounds: { minX: 28, maxX: 72, minY: 16, maxY: 50 },
      },
    ],
    methods: ['heat-transfer', 'screen-print'],
  },
  {
    id: 'hi-vis-jacket',
    name: { en: 'Hi-Vis Work Jacket', fr: 'Veste de travail HV', es: 'Chaqueta de trabajo alta visibilidad' },
    shortName: { en: 'Reflective Jacket', fr: 'Veste HV', es: 'Chaqueta AV' },
    subtitle: {
      en: 'Two-tone outerwear · Embroidery or transfer',
      fr: 'Veste bicolore · Broderie ou transfert',
      es: 'Chaqueta bicolor · Bordado o transferencia',
    },
    spriteUrl: '/tools/logo-preview/jacket-sprite.webp',
    backSpriteUrl: '/tools/logo-preview/jacket-back-sprite.webp',
    previewImageUrl: '/tools/logo-preview/jacket-preview.webp',
    previewImageAlt: {
      en: 'Reflective hi-vis work jacket showing chest and upper back workwear logo placement',
      fr: 'Veste de travail haute visibilité avec emplacements logo poitrine et haut du dos',
      es: 'Chaqueta de trabajo de alta visibilidad con ubicaciones de logotipo en pecho y espalda superior',
    },
    categoryHref: '/categories/body-protection/hi-vis-workwear',
    typicalMoq: { en: '300–500 pcs', fr: '300 à 500 pièces', es: '300–500 unidades' },
    complianceNote: {
      en: 'On waterproof taped-seam or FR jackets, confirm heat-seal backing or FR-rated thread before choosing direct chest embroidery.',
      fr: 'Sur les vestes étanches à coutures soudées ou ignifugées, validez un transfert thermosoudé ou un fil ignifugé avant de broder la poitrine.',
      es: 'En chaquetas impermeables con costuras selladas o ignífugas (FR), confirme respaldo termosellado o hilo ignífugo antes de bordar directamente en el pecho.',
    },
    colors: [
      { id: 'orange', label: { en: 'Hi-Vis Orange', fr: 'Orange fluo', es: 'Naranja fluorescente' }, swatch: '#FF6200', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'yellow', label: { en: 'Fluorescent Yellow', fr: 'Jaune fluo', es: 'Amarillo fluorescente' }, swatch: '#D9F22E', col: 1, row: 0, recommendedTextColor: '#111827' },
      { id: 'navy', label: { en: 'Deep Navy', fr: 'Bleu marine', es: 'Azul marino' }, swatch: '#1A2742', col: 0, row: 1, recommendedTextColor: '#FFFFFF' },
      { id: 'royal', label: { en: 'Royal Blue', fr: 'Bleu roi', es: 'Azul rey' }, swatch: '#1B56B8', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'left-chest',
        view: 'front',
        label: { en: 'Left chest', fr: 'Poitrine gauche', es: 'Pecho izquierdo' },
        defaultBox: { x: 60, y: 37, width: 16, height: 10 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 56 },
      },
      {
        id: 'right-chest',
        view: 'front',
        label: { en: 'Right chest', fr: 'Poitrine droite', es: 'Pecho derecho' },
        defaultBox: { x: 40, y: 37, width: 16, height: 10 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 56 },
      },
      {
        id: 'back',
        view: 'back',
        label: { en: 'Upper back', fr: 'Haut du dos', es: 'Espalda superior' },
        defaultBox: { x: 50, y: 36, width: 30, height: 16 },
        bounds: { minX: 30, maxX: 70, minY: 24, maxY: 48 },
      },
    ],
    methods: ['embroidery', 'heat-transfer', 'screen-print'],
  },
  {
    id: 'work-gloves',
    name: { en: 'Coated Work Gloves', fr: 'Gants de travail enduits', es: 'Guantes de trabajo recubiertos' },
    shortName: { en: 'Work Gloves', fr: 'Gants', es: 'Guantes' },
    subtitle: {
      en: 'Nitrile / cut liner · Back-of-hand OEM mark',
      fr: 'Nitrile / anti-coupure · Marquage dos de main',
      es: 'Nitrilo / anticorte · Marcaje OEM en dorso',
    },
    spriteUrl: '/tools/logo-preview/gloves-sprite.webp',
    previewImageUrl: '/tools/logo-preview/gloves-preview.webp',
    previewImageAlt: {
      en: 'OEM coated work gloves showing back-of-hand and wrist cuff custom logo branding area',
      fr: 'Gants de travail enduits OEM avec zone de marquage logo sur le dos de la main et le poignet',
      es: 'Guantes de trabajo recubiertos OEM con área de marcaje de logotipo en dorso y puño',
    },
    categoryHref: '/categories/hand-protection',
    typicalMoq: { en: '1,200–6,000 pairs', fr: '1 200 à 6 000 paires', es: '1200–6000 pares' },
    complianceNote: {
      en: 'Keep back-of-hand artwork compact to prevent cracking on stretch knit liners and reserve space for mandatory EN 388 / size markings.',
      fr: 'Gardez le visuel compact pour éviter les craquelures sur le tricot extensible et réservez la zone dédiée aux marquages EN 388 et taille.',
      es: 'Mantenga el arte compacto en el dorso para evitar grietas en el tejido elástico y reserve espacio para el marcado obligatorio EN 388 y la talla.',
    },
    colors: [
      { id: 'grey', label: { en: 'Grey / Black Nitrile', fr: 'Gris / Nitrile noir', es: 'Gris / Nitrilo negro' }, swatch: '#9EA4AB', col: 0, row: 0, recommendedTextColor: '#111827' },
      { id: 'blue', label: { en: 'Royal Blue / Black', fr: 'Bleu roi / Noir', es: 'Azul rey / Negro' }, swatch: '#2160C4', col: 1, row: 0, recommendedTextColor: '#FFFFFF' },
      { id: 'yellow', label: { en: 'Hi-Vis Yellow / Black', fr: 'Jaune fluo / Noir', es: 'Amarillo fluo / Negro' }, swatch: '#E8EE2A', col: 0, row: 1, recommendedTextColor: '#111827' },
      { id: 'red', label: { en: 'Safety Red / Black', fr: 'Rouge sécurité / Noir', es: 'Rojo seguridad / Negro' }, swatch: '#CC2930', col: 1, row: 1, recommendedTextColor: '#FFFFFF' },
    ],
    placements: [
      {
        id: 'back-hand',
        view: 'front',
        label: { en: 'Back of hand', fr: 'Dos de la main', es: 'Dorso de la mano' },
        defaultBox: { x: 52, y: 62, width: 21, height: 12 },
        bounds: { minX: 34, maxX: 68, minY: 46, maxY: 75 },
      },
      {
        id: 'cuff',
        view: 'front',
        label: { en: 'Wrist cuff', fr: 'Poignet', es: 'Puño' },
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
  es: ['SEGURIDAD', 'SUPERVISOR', 'VISITANTE', 'CONTRATISTA', 'OBRA'],
}

export function getPpeLogoItem(id: string | undefined): PpeLogoItemPreset {
  return PPE_LOGO_ITEMS.find(item => item.id === id) ?? PPE_LOGO_ITEMS[0]
}

export function getSpriteBackgroundPosition(color: Pick<PpeColorOption, 'col' | 'row'>): string {
  return `${color.col === 1 ? '100%' : '0%'} ${color.row === 1 ? '100%' : '0%'}`
}
