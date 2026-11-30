import type { Category, ProductImage } from '@prisma/client'
import type { JSX } from 'react'

import { getProductAvailability } from '@/lib/product-seo'
import { COMPANY_NAME } from '@/lib/company'
import { WHITE_FRP_HELMET_SKU } from '@/lib/frp-helmet-procurement'
import type { PriceTier } from '@/lib/pricing'
import { getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'

type OrderTier = Pick<PriceTier, 'minQuantity' | 'maxQuantity' | 'price'>

interface ProductForJsonLd {
  name: string
  slug: string
  description: string | null
  sku: string | null
  price: number
  comparePrice: number | null
  images: ProductImage[]
  category: Category | null
  stock: number
  variants: Array<{ stock: number }>
  specifications?: unknown
}

interface ProductJsonLdProps {
  product: ProductForJsonLd
  baseUrl: string
  priceValidUntil?: string
  orderTiers?: OrderTier[]
}

const DEFAULT_PRICE_VALID_UNTIL = '2027-12-31'

export function buildProductJsonLd(
  product: ProductForJsonLd,
  baseUrl: string,
  priceValidUntil?: string,
  orderTiers: OrderTier[] = [],
): Record<string, unknown> {
  const isWhiteFrpHelmet = product.sku === WHITE_FRP_HELMET_SKU
  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    url: `${baseUrl}/products/${product.slug}`,
    priceCurrency: 'USD',
    price: product.price,
    availability: getProductAvailability(product),
    seller: {
      '@type': 'Organization',
      name: COMPANY_NAME,
    },
  }

  if (priceValidUntil || !isWhiteFrpHelmet) {
    offer.priceValidUntil = priceValidUntil ?? DEFAULT_PRICE_VALID_UNTIL
  }
  if (!isWhiteFrpHelmet && product.comparePrice && product.comparePrice > product.price) {
    offer.priceSpecification = {
      '@type': 'PriceSpecification',
      price: product.price,
      priceCurrency: 'USD',
      valueAddedTaxIncluded: false,
    }
  }

  const specs = isWhiteFrpHelmet ? getStorefrontVisibleProductSpecifications(product.specifications) : []
  const material = specs.find((spec) => spec.name.toLowerCase() === 'material')?.value
  const color = specs.find((spec) => spec.name.toLowerCase() === 'color')?.value
  const offers = isWhiteFrpHelmet && product.variants.length === 0 && orderTiers.length > 0
    ? [...orderTiers].sort((a, b) => a.minQuantity - b.minQuantity).map((tier) => ({
        ...offer,
        price: tier.price,
        eligibleQuantity: {
          '@type': 'QuantitativeValue',
          minValue: tier.minQuantity,
          ...(tier.maxQuantity !== null && { maxValue: tier.maxQuantity }),
          unitCode: 'H87',
          unitText: 'helmet',
        },
      }))
    : offer

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.map((image) => image.url),
    sku: product.sku,
    ...(!isWhiteFrpHelmet && { mpn: product.sku }),
    ...(material && { material }),
    ...(color && { color }),
    brand: {
      '@type': 'Brand',
      name: 'Laifappe',
    },
    category: product.category?.name,
    url: `${baseUrl}/products/${product.slug}`,
    offers,
  }
}

export function ProductJsonLd({
  product,
  baseUrl,
  priceValidUntil,
  orderTiers,
}: ProductJsonLdProps): JSX.Element {
  const jsonLd = buildProductJsonLd(product, baseUrl, priceValidUntil, orderTiers)

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
    />
  )
}
