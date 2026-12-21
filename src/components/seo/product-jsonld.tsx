import type { Category, ProductImage } from '@prisma/client'
import type { JSX } from 'react'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { defaultCurrencySettings, type CurrencySettings } from '@/lib/currency/config'
import { getSchemaMoney } from '@/lib/currency/schema-money'
import { JsonLd } from './json-ld'

import { getProductAvailability } from '@/lib/product-seo'
import { COMPANY_NAME } from '@/lib/company'
import { WHITE_FRP_HELMET_SKU } from '@/lib/frp-helmet-procurement'
import type { PriceTier } from '@/lib/pricing'
import { findProductSpecificationValue, getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'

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
  locale?: AppLocale
  settings?: CurrencySettings
  priceValidUntil?: string
  orderTiers?: OrderTier[]
}

export function buildProductJsonLd(
  product: ProductForJsonLd,
  baseUrl: string,
  priceValidUntil?: string,
  orderTiers: OrderTier[] = [],
  locale: AppLocale = 'en',
  settings: CurrencySettings = defaultCurrencySettings,
): Record<string, unknown> {
  const siteOrigin = new URL(baseUrl).origin
  const localizedBase = isNonDefaultLocale(locale) ? `${siteOrigin}/${locale}` : siteOrigin
  const isWhiteFrpHelmet = product.sku === WHITE_FRP_HELMET_SKU
  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    url: `${localizedBase}/products/${product.slug}`,
    ...getSchemaMoney(product.price, locale, settings),
    availability: getProductAvailability(product),
    seller: {
      '@type': 'Organization',
      name: COMPANY_NAME,
    },
  }

  if (priceValidUntil) offer.priceValidUntil = priceValidUntil
  if (!isWhiteFrpHelmet && product.comparePrice && product.comparePrice > product.price) {
    offer.priceSpecification = {
      '@type': 'PriceSpecification',
      ...getSchemaMoney(product.price, locale, settings),
      valueAddedTaxIncluded: false,
    }
  }

  const specs = isWhiteFrpHelmet ? getStorefrontVisibleProductSpecifications(product.specifications) : []
  const material = findProductSpecificationValue(specs, ['material'])
  const color = findProductSpecificationValue(specs, ['color'])
  const offers = isWhiteFrpHelmet && product.variants.length === 0 && orderTiers.length > 0
    ? [...orderTiers].sort((a, b) => a.minQuantity - b.minQuantity).map((tier) => ({
        ...offer,
        ...getSchemaMoney(tier.price, locale, settings),
        eligibleQuantity: {
          '@type': 'QuantitativeValue',
          minValue: tier.minQuantity,
          ...(tier.maxQuantity !== null && { maxValue: tier.maxQuantity }),
          unitCode: 'H87',
          unitText: locale === 'fr' ? 'casque' : locale === 'es' ? 'casco' : 'helmet',
        },
      }))
    : offer

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.map((image) => new URL(image.url, siteOrigin).href),
    sku: product.sku,
    ...(!isWhiteFrpHelmet && { mpn: product.sku }),
    ...(material && { material }),
    ...(color && { color }),
    brand: {
      '@type': 'Brand',
      name: 'Laifappe',
    },
    category: product.category?.name,
    url: `${localizedBase}/products/${product.slug}`,
    offers,
  }
}

export function ProductJsonLd({
  product,
  baseUrl,
  locale,
  settings,
  priceValidUntil,
  orderTiers,
}: ProductJsonLdProps): JSX.Element {
  const jsonLd = buildProductJsonLd(product, baseUrl, priceValidUntil, orderTiers, locale, settings)

  return <JsonLd data={jsonLd} />
}
