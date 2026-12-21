import assert from 'node:assert/strict'
import test from 'node:test'
import { productTranslationLabel, productTranslationSource } from './product-translation-source'

const slug = 'a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile'
const tests = [
  { name: 'EN388 Tear Rating', value: '4' },
  { name: 'EN388 Cut (Coup Test) Rating', value: '5' },
]

test('ES removes sourcing evidence before translation, preserving other public fields and FR', () => {
  const fields = ['Price Evidence', 'Product URL', 'Offer ID', '1688 Offer ID']
    .map(name => ({ name, value: 'internal' }))
  const product = { name: 'Helmet', slug: 'helmet', specifications: [
    ...fields, { key: 'offer_id', name: 'Reference', value: 'internal' }, ...tests,
  ] }
  assert.deepEqual(productTranslationSource(product, 'es').specifications, tests)
  assert.deepEqual(productTranslationSource(product, 'fr').specifications, product.specifications)
  assert.equal(productTranslationSource({ ...product, specifications: null }, 'es').specifications, null)
})

test('ES omits disputed glove ratings only for L-9160 and keeps distinct EN388 tests', () => {
  const product = { slug, name: 'A5 Cut-Resistant Gloves', specifications: [
    { name: 'Cut Resistance Level', value: '5' },
    { name: 'ANSI/ISEA Cut Level', value: '4' }, ...tests,
  ] }
  assert.deepEqual(productTranslationSource(product, 'es'), { name: 'Cut-Resistant Gloves', specifications: tests })
  assert.equal(productTranslationLabel('Impact A5 Gloves', slug, 'es'), 'Impact Gloves')
  assert.equal(productTranslationLabel(null, slug, 'es'), null)
  const { name, specifications } = product
  assert.deepEqual(productTranslationSource(product, 'fr'), { name, specifications })
  assert.deepEqual(productTranslationSource({ ...product, slug: 'other' }, 'es'), { name, specifications })
})
