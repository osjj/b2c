import assert from 'node:assert/strict'
import test from 'node:test'

import { findProductSpecificationValue, getStorefrontVisibleProductSpecifications } from './product-specification-visibility'

test('procurement metadata stays private in EN, FR and ES with or without stable keys', () => {
  const labels = [
    'Price Evidence', 'PRODUCT_URL', 'Offer-ID', '1688 Offer ID',
    'Justificatif du prix', 'URL du produit', 'Identifiant de l’offre', "Identifiant de l'offre 1688",
    'Respaldo del precio', 'URL del producto', 'ID de la oferta', 'ID de la oferta 1688',
  ]
  const ordinary = [
    { name: 'Model Number', value: 'L-9160' },
    { name: 'ANSI/ISEA Cut Level', value: '4' },
    { name: 'Product Code', value: '12345' },
  ]
  const hidden = labels.flatMap(label => [
    { name: label, value: 'private' },
    { name: 'Unrelated label', key: label, value: 'private' },
  ])
  const input = [...hidden, ...ordinary]
  assert.deepEqual(getStorefrontVisibleProductSpecifications(input), ordinary)
  assert.equal(input.length, hidden.length + ordinary.length)
})

test('hides Purchase Price while preserving ordinary storefront specifications', () => {
  const specifications = [
    { name: 'Material', value: 'PVC' },
    { name: 'Purchase Price', value: 'CNY 3.20/Pair' },
    { name: 'Minimum Order Quantity', value: '100 Pairs' },
  ]

  const visible = getStorefrontVisibleProductSpecifications(specifications)

  assert.deepEqual(visible, [
    { name: 'Material', value: 'PVC' },
    { name: 'Minimum Order Quantity', value: '100 Pairs' },
  ])
  assert.equal(specifications.length, 3)
  assert.equal(specifications[1]?.name, 'Purchase Price')
})

test('normalizes case, spaces, underscores, and hyphens for Purchase Price', () => {
  const visible = getStorefrontVisibleProductSpecifications([
    { name: 'purchase price', value: 'hidden' },
    { name: 'PURCHASE_PRICE', value: 'hidden' },
    { name: 'Purchase-Price', value: 'hidden' },
    { name: '  Purchase   Price  ', value: 'hidden' },
    { name: 'Color', value: 'Blue' },
  ])

  assert.deepEqual(visible, [{ name: 'Color', value: 'Blue' }])
})

test('preserves existing internal source-field filtering', () => {
  const visible = getStorefrontVisibleProductSpecifications([
    { name: 'Source', value: 'https://example.com/source' },
    { name: 'Source URL', value: 'https://example.com/source' },
    { name: '1688_Source_URL', value: 'https://detail.1688.com/example' },
    { name: 'Notion Source', value: 'https://notion.so/example' },
    { name: 'NOTION_SOURCE', value: 'https://notion.so/example-2' },
    { name: 'Size', value: 'One Size' },
  ])

  assert.deepEqual(visible, [{ name: 'Size', value: 'One Size' }])
})

test('returns an empty list when input is invalid or contains only hidden fields', () => {
  assert.deepEqual(getStorefrontVisibleProductSpecifications(null), [])
  assert.deepEqual(
    getStorefrontVisibleProductSpecifications([
      { name: 'Purchase Price', value: 'CNY 3.20/Pair' },
      { name: 'Source URL', value: 'https://example.com/source' },
      { name: 'Incomplete' },
    ]),
    []
  )
})

test('translated fields preserve keys, private keys and legacy private labels stay hidden', () => {
  const publicSpec = { key: 'material', name: 'Matière', value: 'PVC' }
  assert.deepEqual(getStorefrontVisibleProductSpecifications([
    { key: 'purchase_price', name: 'Prix d’achat', value: 'private cost' },
    { key: 'source-URL', name: 'Lien', value: 'private URL' },
    { key: 'other', name: 'Source URL', value: 'private URL' },
    publicSpec,
  ]), [publicSpec])
})

test('matches stable keys before display names and accepts unkeyed English specifications', () => {
  const specs = [
    { name: 'Standard', value: 'legacy' },
    { key: 'standard_reference', name: 'Norme', value: 'verified standard' },
    { key: 'label', name: 'Material', value: 'not a material' },
    { name: 'Color', value: 'Blue' },
  ]
  assert.equal(findProductSpecificationValue(specs, ['Standard reference', 'Standard']), 'verified standard')
  assert.equal(findProductSpecificationValue(specs, ['color']), 'Blue')
  assert.equal(findProductSpecificationValue(specs, ['material']), undefined)
})

test('hides procurement-only cost and source fields by English name or stable translated key', () => {
  const privateNames = ['cost', 'Cost Price', 'costPriceText', 'Product Source', 'source_price', 'supplier cost', 'Supplier-Price']
  const privateSpecs = privateNames.flatMap(key => [
    { key, name: 'Champ fournisseur', value: 'private' },
    { name: key, value: 'private' },
  ])
  assert.deepEqual(getStorefrontVisibleProductSpecifications(privateSpecs), [])
})
