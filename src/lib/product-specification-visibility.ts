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

export function getStorefrontVisibleProductSpecifications(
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
