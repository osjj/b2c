import type { BlogCommercialLink } from './blog-commercial-links'
import { getStorefrontVisibleProductSpecifications } from './product-specification-visibility'
import { getQuoteMinimum, parseQuoteQuantity } from './quote-quantity'

export function getArticleProductSlugs(links: BlogCommercialLink[]) {
  const slugs = links.flatMap(({ href }) => {
    const match = /^\/products\/([a-z0-9-]+)$/.exec(href)
    return match ? [match[1]] : []
  })
  return [...new Set(slugs)]
}

// Some published specifications predate language-independent field keys.
// Allow only recognized labels in the downloadable sheet.
const aliases: Record<string, string[]> = {
  'Model Number': ['Model', 'Numéro de modèle', 'Modèle', 'Número de modelo', 'Modelo'],
  'Material': ['Matériau', 'Matériaux', 'Matière', 'Materiales'],
  'Upper Material': ['Matériau de la tige', 'Material superior', 'Material del empeine'],
  'Outsole Material': ['Matériau de la semelle extérieure', 'Material de la suela'],
  'Toe Type': ['Toe Style', 'Type d’embout', 'Tipo de puntera'],
  'Lens Material': ['Matériau des verres', 'Matériau de la lentille', 'Material del lente', 'Material de la lente'],
  'Frame Material': ['Matériau de la monture', 'Material del marco', 'Material de la montura'],
  'Coating': ['Enduction', 'Palm Coating', 'Enduction de la paume', 'Recubrimiento', 'Recubrimiento de palma'],
  'Liner Material': ['Matériaux du support', 'Matériau de la doublure', 'Material del soporte', 'Material del forro'],
  'Available Sizes': ['Tailles disponibles', 'Sizes', 'Tailles', 'Tallas disponibles', 'Tallas'],
  'Size': ['Taille', 'Talla'],
  'Size / Length': ['Taille / Longueur', 'Talla / Longitud'],
  'Nominal Total Length': ['Longueur totale nominale', 'Longitud total nominal'],
  'EN 388 Performance Level': ['Niveau de performance EN 388', 'Nivel de rendimiento EN 388'],
  'Standards': ['Normes', 'Normas'],
  'SKU Option': ['Variante de référence', 'Opción de SKU'],
  'Type': ['Product Type', 'Type de produit', 'Tipo', 'Tipo de producto'],
  'Color': ['Couleur', 'Color Options', 'Couleurs disponibles', 'Colores disponibles'],
  'Weight': ['Poids', 'Peso'],
  'Packing': ['Packaging', 'Package', 'Conditionnement', 'Emballage', 'Empaque', 'Embalaje'],
  'MOQ': ['Minimum Order', 'Minimum Order Quantity', 'QMC', 'Commande minimale',
    'Quantité minimale de commande', 'QMC (Quantité minimale de commande)',
    'Pedido mínimo', 'Cantidad mínima de pedido', 'CMP'],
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
  const count = getQuoteMinimum(specifications) ?? (moq && parseQuoteQuantity(moq.value))
  // A carton range or a mixed-unit quantity needs confirmation on the product page.
  if (moq && !count) return null
  const minimum = count?.minimumQuantity ?? 1
  return Math.max(minimum, tiers.length ? Math.min(...tiers.map(tier => tier.minQuantity)) : 1)
}

export function getArticleProductSlots(blocks: ReadonlyArray<{ type: string }>, slug?: string) {
  if (blocks.length < 12) return []
  // Leave space for the category callout at 40% and the resource section at the end.
  return [[0.23, 0.33], [0.72, 0.88]].flatMap(([start, end]) => {
    const eligible = (block: { type: string }, i: number) =>
      i >= Math.floor(blocks.length * start) && i < Math.floor(blocks.length * end)
      && ['paragraph', 'list', 'table'].includes(block.type)
    // Keep the pricing caveat and the RFQ template with their introductions.
    if (slug === 'safety-shoes-factory-price') {
      const endOfSection = blocks.findIndex((block, i) =>
        eligible(block, i) && blocks[i + 1]?.type === 'header')
      if (endOfSection >= 0) return [endOfSection]
    }
    const index = blocks.findIndex(eligible)
    return index < 0 ? [] : [index]
  })
}
