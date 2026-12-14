import type { BlogCommercialLink } from './blog-commercial-links'
import { getStorefrontVisibleProductSpecifications } from './product-specification-visibility'

export function getArticleProductSlugs(links: BlogCommercialLink[]) {
  const slugs = links.flatMap(({ href }) => {
    const match = /^\/products\/([a-z0-9-]+)$/.exec(href)
    return match ? [match[1]] : []
  })
  return [...new Set(slugs)]
}

// Some published French specifications predate language-independent field keys.
// Whitelist both labels. Never include arbitrary catalog fields in the downloadable sheet.
const aliases: Record<string, string[]> = {
  'Model Number': ['Model', 'Numéro de modèle', 'Modèle'],
  'Material': ['Matériau', 'Matériaux', 'Matière'],
  'Upper Material': ['Matériau de la tige'],
  'Outsole Material': ['Matériau de la semelle extérieure'],
  'Toe Type': ['Toe Style', 'Type d’embout'],
  'Lens Material': ['Matériau des verres', 'Matériau de la lentille'],
  'Frame Material': ['Matériau de la monture'],
  'Coating': ['Enduction', 'Palm Coating', 'Enduction de la paume'],
  'Liner Material': ['Matériaux du support', 'Matériau de la doublure'],
  'Available Sizes': ['Tailles disponibles', 'Sizes', 'Tailles'],
  'Size': ['Taille'],
  'Size / Length': ['Taille / Longueur'],
  'Nominal Total Length': ['Longueur totale nominale'],
  'EN 388 Performance Level': ['Niveau de performance EN 388'],
  'Standards': ['Normes'],
  'SKU Option': ['Variante de référence'],
  'Type': ['Product Type', 'Type de produit'],
  'Color': ['Couleur', 'Color Options', 'Couleurs disponibles'],
  'Weight': ['Poids'],
  'Packing': ['Packaging', 'Package', 'Conditionnement', 'Emballage'],
  'MOQ': ['Minimum Order', 'Minimum Order Quantity', 'QMC', 'Commande minimale',
    'Quantité minimale de commande', 'QMC (Quantité minimale de commande)'],
}

const defaultFields = [
  'Model Number', 'Material', 'Upper Material', 'Toe Type', 'Outsole Material', 'Coating',
  'Lens Material', 'Frame Material', 'Available Sizes', 'Size', 'Color', 'Weight', 'Dimensions',
  'Type', 'Packing', 'MOQ',
]

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s_-]/g, '')
}

export function getArticleProductSpecs(specifications: unknown, fields = defaultFields) {
  const visible = getStorefrontVisibleProductSpecifications(specifications)
    .filter(spec => spec.value.trim() && !/1688/i.test(spec.name) && !/1688\.com|https?:\/\//i.test(spec.value))
  return fields.flatMap(field => {
    const keys = [field, ...(aliases[field] ?? [])].map(normalize)
    const spec = visible.find(item => keys.includes(normalize(item.key?.trim() || item.name)))
    return spec ? [spec] : []
  })
}

export function getArticleQuoteQuantity(specifications: unknown, tiers: { minQuantity: number }[]) {
  const [moq] = getArticleProductSpecs(specifications, ['MOQ'])
  const count = moq?.value.trim().match(/^(\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+|\d+)(?:\s+(?:pcs|pièces|pieces|packages|paquets|pairs|paires))?$/i)
  // A carton range or a mixed-unit quantity needs confirmation on the product page.
  if (moq && !count) return null
  const minimum = Number(count?.[1].replace(/[,\s]/g, '') ?? 1)
  if (!Number.isSafeInteger(minimum) || minimum < 1) return null
  return Math.max(minimum, tiers.length ? Math.min(...tiers.map(tier => tier.minQuantity)) : 1)
}

export function getArticleProductSlots(blocks: ReadonlyArray<{ type: string }>) {
  if (blocks.length < 12) return []
  // Leave space for the category callout at 40% and the resource section at the end.
  return [[0.23, 0.33], [0.72, 0.88]].flatMap(([start, end]) => {
    const index = blocks.findIndex((block, i) =>
      i >= Math.floor(blocks.length * start) && i < Math.floor(blocks.length * end)
      && ['paragraph', 'list', 'table'].includes(block.type))
    return index < 0 ? [] : [index]
  })
}
