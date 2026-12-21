import test from 'node:test'
import assert from 'node:assert/strict'

import { defaultCurrencySettings } from '@/lib/currency/config'
import { formatMoney } from '@/lib/currency/money'
import { getSchemaMoney } from '@/lib/currency/schema-money'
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

test('unpublished French options cannot fall back to parent stock in the public offer', () => {
  const product = { ...baseProduct, stock: 5, requiresVariantSelection: true }
  const hidden = buildProductJsonLd(product, 'https://www.laifappe.com', undefined, [], 'fr')
  const visible = buildProductJsonLd({ ...product, variants: [{ stock: 2 }] }, 'https://www.laifappe.com', undefined, [], 'fr')
  assert.ok(isRecord(hidden.offers) && isRecord(visible.offers))
  assert.equal(hidden.offers.availability, 'https://schema.org/OutOfStock')
  assert.equal(visible.offers.availability, 'https://schema.org/InStock')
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

test('French offers and comparison prices use the localized URL and the SSR display exchange rate', () => {
  const settings = { ...defaultCurrencySettings, rates: { USD: 1 as const, EUR: 0.937 }, roundingDecimals: 3 }
  const data = buildProductJsonLd({ ...baseProduct, price: 25.55, comparePrice: 29.99 }, 'https://www.laifappe.com', undefined, [], 'fr', settings)
  assert.ok(isRecord(data.offers))
  assert.equal(data.url, 'https://www.laifappe.com/fr/products/test-safety-shoes')
  assert.equal(data.offers.url, data.url)
  assert.equal(data.offers.priceCurrency, 'EUR')
  assert.equal(data.offers.price, 23.94)
  assert.equal(data.offers.priceValidUntil, undefined)
  assert.ok(isRecord(data.offers.priceSpecification))
  assert.equal(data.offers.priceSpecification.price, data.offers.price)
  assert.equal(data.offers.priceSpecification.priceCurrency, data.offers.priceCurrency)
  assert.equal(new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR', minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(data.offers.price as number),
    formatMoney(25.55, { locale: 'fr', currency: 'EUR', rate: settings.rates.EUR, roundingDecimals: 3 }))
})

test('French tiered helmet offers retain thresholds and H87 with a French unit label', () => {
  const product = { ...baseProduct, sku: WHITE_FRP_HELMET_SKU }
  const tiers = [{ minQuantity: 10, maxQuantity: null, price: 22.5 }]
  const data = buildProductJsonLd(product, 'https://www.laifappe.com/fr', '2027-01-05', tiers, 'fr')
  assert.ok(Array.isArray(data.offers))
  assert.deepEqual(data.offers[0].eligibleQuantity, { '@type': 'QuantitativeValue', minValue: 10, unitCode: 'H87', unitText: 'casque' })
  assert.equal(data.offers[0].priceValidUntil, '2027-01-05')
  assert.equal(data.offers[0].price, 20.7)
  assert.equal(data.offers[0].priceCurrency, 'EUR')
  assert.equal(data.offers[0].url, 'https://www.laifappe.com/fr/products/test-safety-shoes')
})

test('machine-readable prices retain exact precision when a JSON number cannot represent the result', () => {
  const settings = { ...defaultCurrencySettings, roundingDecimals: 20 }
  assert.deepEqual(getSchemaMoney('1200.00000000000000000001', 'en', settings), { priceCurrency: 'USD', price: '1200.00000000000000000001' })
  assert.deepEqual(getSchemaMoney('1.005', 'en', defaultCurrencySettings), { priceCurrency: 'USD', price: 1.01 })
})
