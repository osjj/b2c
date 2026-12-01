import test from 'node:test'
import assert from 'node:assert/strict'

import { buildProductJsonLd } from './product-jsonld'
import { getFrpHelmetProcurementSpecs, WHITE_FRP_HELMET_SKU } from '@/lib/frp-helmet-procurement'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const baseProduct = {
  name: 'Test Safety Shoes',
  slug: 'test-safety-shoes',
  description: 'Protective footwear for industrial work.',
  sku: 'TEST-001',
  price: 29.99,
  comparePrice: null,
  images: [],
  category: null,
  stock: 0,
  variants: [],
}

test('buildProductJsonLd includes stock-derived Offer availability', () => {
  const inStockJsonLd = buildProductJsonLd(
    { ...baseProduct, stock: 5 },
    'https://www.laifappe.com'
  )
  const outOfStockJsonLd = buildProductJsonLd(baseProduct, 'https://www.laifappe.com')

  assert.ok(isRecord(inStockJsonLd.offers))
  assert.ok(isRecord(outOfStockJsonLd.offers))
  assert.equal(inStockJsonLd.offers.availability, 'https://schema.org/InStock')
  assert.equal(outOfStockJsonLd.offers.availability, 'https://schema.org/OutOfStock')
})

test('buildProductJsonLd does not invent policy, review, or rating data', () => {
  const jsonLd = buildProductJsonLd(baseProduct, 'https://www.laifappe.com')

  assert.ok(isRecord(jsonLd.offers))
  assert.equal('shippingDetails' in jsonLd.offers, false)
  assert.equal('hasMerchantReturnPolicy' in jsonLd.offers, false)
  assert.equal('review' in jsonLd, false)
  assert.equal('aggregateRating' in jsonLd, false)
})

test('the white FRP catalogue offer uses the same quantity breaks and unit prices as the purchase panel', () => {
  const product = {
    ...baseProduct,
    sku: WHITE_FRP_HELMET_SKU,
    price: 24.99,
    comparePrice: 32,
    specifications: [
      { name: 'Material', value: 'Fiberglass Reinforced Plastic (FRP)' },
      { name: 'Color', value: 'White' },
      { name: 'Source URL', value: 'private-source' },
    ],
  }
  const tiers = [
    { minQuantity: 100, maxQuantity: null, price: 18.50 },
    { minQuantity: 1, maxQuantity: 9, price: 24.99 },
    { minQuantity: 10, maxQuantity: 49, price: 22.50 },
    { minQuantity: 50, maxQuantity: 99, price: 20.00 },
  ]
  const data = buildProductJsonLd(product, 'https://www.laifappe.com', undefined, tiers)
  assert.ok(Array.isArray(data.offers))
  assert.deepEqual(data.offers.map(({ eligibleQuantity, price }) => [
    eligibleQuantity.minValue, eligibleQuantity.maxValue, eligibleQuantity.unitCode, price,
  ]), [
    [1, 9, 'H87', 24.99], [10, 49, 'H87', 22.5], [50, 99, 'H87', 20], [100, undefined, 'H87', 18.5],
  ])
  assert.equal(getFrpHelmetProcurementSpecs(data.offers[0].eligibleQuantity.minValue)[0].value, '1 helmet')
  assert.equal(data.color, 'White')
  assert.equal(data.material, 'Fiberglass Reinforced Plastic (FRP)')
  assert.doesNotMatch(JSON.stringify(data), /mpn|priceValidUntil|shippingDetails|deliveryLeadTime|temperature|VideoObject|private-source/i)

  const other = buildProductJsonLd({ ...product, sku: 'OTHER-HELMET' }, 'https://www.laifappe.com', undefined, tiers)
  assert.ok(isRecord(other.offers))
  assert.equal(other.offers.eligibleQuantity, undefined)
  assert.equal(other.mpn, 'OTHER-HELMET')
  assert.equal(other.color, undefined)
})

test('missing order tiers do not imply a documented minimum or OEM order quantity', () => {
  assert.equal(getFrpHelmetProcurementSpecs(null).some((item) => item.name === 'Standard order minimum'), false)
  const result = buildProductJsonLd({ ...baseProduct, sku: WHITE_FRP_HELMET_SKU }, 'https://www.laifappe.com')
  assert.ok(isRecord(result.offers))
  assert.equal(result.offers.eligibleQuantity, undefined)
})

test('FRP product JSON-LD reads translated material and color by stable key', () => {
  const data = buildProductJsonLd({
    ...baseProduct,
    sku: WHITE_FRP_HELMET_SKU,
    specifications: [
      { name: 'Color', value: 'legacy fallback' },
      { key: 'material', name: 'Matière', value: 'Fibre de verre' },
      { key: 'color', name: 'Couleur', value: 'Blanc' },
      { key: 'purchase_price', name: 'Prix d’achat', value: 'private cost' },
    ],
  }, 'https://www.laifappe.com')
  assert.equal(data.color, 'Blanc')
  assert.equal(data.material, 'Fibre de verre')
  assert.doesNotMatch(JSON.stringify(data), /private cost/)
})
