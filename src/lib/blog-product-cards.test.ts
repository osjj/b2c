import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getArticleProductSlugs, getArticleProductSlots, getArticleProductSpecs, getArticleQuoteQuantity,
} from './blog-product-cards'

test('only canonical product paths are candidates, in editorial order without duplicates', () => {
  const urls = ['/products/boot-3', '/products/boot-3', 'https://elsewhere.test/products/gloves',
    '/products/a?option=1', '/categories/foot-protection', '/products/helmet']
  assert.deepEqual(getArticleProductSlugs(urls.map(href => ({ href, label: 'link' }))), ['boot-3', 'helmet'])
})

test('show the same selected specifications with French or Spanish labels and stable keys', () => {
  const fields = ['EN 388 Performance Level', 'Coating', 'Available Sizes']
  const data = [
    { name: 'Enduction', value: 'PU' },
    { name: 'Niveau de performance EN 388', value: '4X43D' },
    { key: 'available_sizes', name: 'Tailles', value: 'S, M' },
    { name: 'Couleur', value: 'Gris' },
  ]
  assert.deepEqual(getArticleProductSpecs(data, fields), [data[1], data[0], data[2]])
  const spanish = [
    { name: 'Recubrimiento', value: 'PU' },
    { name: 'Nivel de rendimiento EN 388', value: '4X43D' },
    { name: 'Tallas disponibles', value: 'S, M' },
    { name: 'Costo', value: 'hidden' },
  ]
  assert.deepEqual(getArticleProductSpecs(spanish, fields), [spanish[1], spanish[0], spanish[2]])
})

test('private specifications, unrecognized fields and supplier URLs stay off cards and downloads', () => {
  const data = [
    { name: 'Identifiant de l’offre 1688', value: '12345' },
    { key: 'purchase_price', name: 'Material', value: 'hidden' },
    { name: 'Supplier cost', value: 'hidden' },
    { name: 'Model', value: 'https://example.com' },
    { name: 'Color', value: '  ' },
    { name: 'Matériau', value: 'PVC' },
  ]
  assert.deepEqual(getArticleProductSpecs(data), [data[5]])
  assert.deepEqual(getArticleProductSpecs(null), [])
})

test('pick a valid quantity, never interpret mixed cartons as individual units', () => {
  for (const value of ['1 pair', '1 paire', '1 par']) {
    assert.equal(getArticleQuoteQuantity([
      { key: 'package', name: 'Package', value: '12 pairs per pack' },
      { key: 'minimumOrder', name: 'MOQ', value },
    ], [{ minQuantity: 1 }, { minQuantity: 961 }]), 1)
  }
  const tiers = [{ minQuantity: 200 }, { minQuantity: 50 }]
  assert.equal(getArticleQuoteQuantity([], tiers), 50)
  assert.equal(getArticleQuoteQuantity([{ name: 'Minimum Order', value: '100 packages' }], tiers), 100)
  assert.equal(getArticleQuoteQuantity([{ name: 'MOQ', value: '1688 pcs' }], []), 1688)
  assert.equal(getArticleQuoteQuantity([{ name: 'Commande minimale', value: '100 paquets' }], tiers), 100)
  assert.equal(getArticleQuoteQuantity([{ name: 'QMC (Quantité minimale de commande)', value: '1 000 paires' }], []), 1000)
  assert.equal(getArticleQuoteQuantity([{ name: 'Cantidad mínima de pedido', value: '120 pares' }], tiers), 120)
  assert.equal(getArticleQuoteQuantity([{ name: 'Pedido mínimo', value: '10 a 20 cajas' }], tiers), null)
  assert.equal(getArticleQuoteQuantity([{ name: 'MOQ', value: '10 to 20 cartons' }], tiers), null)
})

test('product cards only follow body blocks away from the category callout and end resources', () => {
  const blocks = Array.from({ length: 100 }, () => ({ type: 'header' }))
  for (const index of [25, 40, 75, 92]) blocks[index].type = 'paragraph'
  assert.deepEqual(getArticleProductSlots(blocks), [25, 75])
  assert.deepEqual(getArticleProductSlots(blocks.slice(0, 8)), [])
})

test('the pricing guide keeps its price note and copyable quotation together', () => {
  const blocks = Array.from({ length: 43 }, () => ({ type: 'paragraph' }))
  for (const i of [11, 30, 35]) blocks[i].type = 'header'
  for (const i of [32, 33]) blocks[i].type = 'quote'
  assert.deepEqual(getArticleProductSlots(blocks), [9, 31])
  assert.deepEqual(getArticleProductSlots(blocks, 'safety-shoes-factory-price'), [10, 34])
})
