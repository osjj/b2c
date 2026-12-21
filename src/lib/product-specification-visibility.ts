export type ProductSpecification = {
  key?: string
  name: string
  value: string
}

const HIDDEN_STOREFRONT_SPEC_KEYS = new Set([
  'cost',
  'costprice',
  'costpricetext',
  'productsource',
  'sourceprice',
  'suppliercost',
  'supplierprice',
  'source',
  'sourceurl',
  'sourcelink',
  'sourcepageurl',
  'originalsourceurl',
  'alibabasourceurl',
  '1688sourceurl',
  'sourceurl1688',
  'notionsource',
  'purchaseprice',
])

function normalizeSpecificationName(name: string): string {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

// Legacy translations may have only a display name, without the source key.
const PROCUREMENT_LABELS = new Set([
  'Price Evidence', 'Product URL', 'Offer ID', '1688 Offer ID',
  'Justificatif du prix', 'URL du produit', 'Identifiant de l’offre', 'Identifiant de l’offre 1688',
  'Respaldo del precio', 'URL del producto', 'ID de la oferta', 'ID de la oferta 1688',
].map(normalizeSpecificationName))

function isProcurementField(spec: ProductSpecification) {
  return [spec.name, spec.key ?? ''].some(field =>
    PROCUREMENT_LABELS.has(normalizeSpecificationName(field.replace(/'/g, '’'))))
}

function isProductSpecification(value: unknown): value is ProductSpecification {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  return typeof candidate.name === 'string' && typeof candidate.value === 'string'
    && (candidate.key === undefined || typeof candidate.key === 'string')
}

export function findProductSpecificationValue(
  specifications: ProductSpecification[],
  names: readonly string[],
): string | undefined {
  const keys = new Set(names.map(normalizeSpecificationName))
  const keyed = specifications.find(spec => spec.key && keys.has(normalizeSpecificationName(spec.key)))
  if (keyed) return keyed.value

  // Older English records predate machine-readable specification keys.
  return specifications.find(spec => !spec.key?.trim() && keys.has(normalizeSpecificationName(spec.name)))?.value
}

function getBaseSpecifications(
  specifications: unknown
): ProductSpecification[] {
  if (!Array.isArray(specifications)) {
    return []
  }

  return specifications
    .filter(isProductSpecification)
    .filter((specification) => {
      const normalizedName = normalizeSpecificationName(specification.name)
      return !HIDDEN_STOREFRONT_SPEC_KEYS.has(normalizedName)
        && !HIDDEN_STOREFRONT_SPEC_KEYS.has(normalizeSpecificationName(specification.key ?? ''))
    })
}

export function getStorefrontVisibleProductSpecifications(specifications: unknown): ProductSpecification[] {
  return getBaseSpecifications(specifications).filter(spec => !isProcurementField(spec))
}

/** The editor validates JSON by position. Keep the original shape for existing
 * translations containing legacy fields, without sending them to new drafts. */
export function getTranslationSourceSpecifications(specifications: unknown, existing?: unknown) {
  if (Array.isArray(existing) && existing.some(spec => isProductSpecification(spec) && isProcurementField(spec))) {
    return getBaseSpecifications(specifications)
  }
  return getStorefrontVisibleProductSpecifications(specifications)
}
