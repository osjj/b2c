import assert from 'node:assert/strict'
import test from 'node:test'
import { Prisma } from '@prisma/client'
import { getLinkedVariantPriceChange } from './admin-product-pricing'
import { calculateTierPrice, getTierSavingsReference } from './pricing'

test('catalog starting prices do not hide volume savings against the first band', () => {
  const tiers = [{ minQuantity: 961, price: 0.18 }, { minQuantity: 1, price: 0.20 }]
  assert.equal(getTierSavingsReference(tiers, 0.18), 0.20)
  assert.equal(getTierSavingsReference(tiers, 0.25), 0.25)
  assert.equal(getTierSavingsReference([], 0.18), 0.18)
})

test('a sole variant at the previous base follows an edit in both preview and persistence', () => {
  for (const price of [0.22, new Prisma.Decimal('0.22')]) {
    const variant = { id: 'single', price }
    const nextBase = 0.18
    const change = getLinkedVariantPriceChange([variant], 0.22, nextBase)
    assert.deepEqual(change, { id: variant.id, price: nextBase })
    assert.equal(Number(variant.price), 0.22)
    const tiers = [
      { id: 'first', minQuantity: 1, maxQuantity: 960, price: 0.20, sortOrder: 0 },
      { id: 'next', minQuantity: 961, maxQuantity: null, price: 0.18, sortOrder: 1 },
    ]
    const offset = change.price - nextBase
    assert.equal(calculateTierPrice(tiers, 960, nextBase) + offset, 0.20)
    assert.equal(calculateTierPrice(tiers, 961, nextBase) + offset, 0.18)
  }
})

test('do not rewrite independent, unchanged, absent or multiple options', () => {
  const samePrice = { id: 'small', price: 2 }
  const independent = { id: 'large', price: 3.36 }
  assert.equal(getLinkedVariantPriceChange([], 2, 3), null)
  assert.equal(getLinkedVariantPriceChange([samePrice], 2, 2), null)
  assert.equal(getLinkedVariantPriceChange([independent], 2, 3), null)
  assert.equal(getLinkedVariantPriceChange([samePrice, independent], 2, 3), null)
  assert.equal(getLinkedVariantPriceChange([samePrice, { id: 'medium', price: 2 }], 2, 3), null)
})
