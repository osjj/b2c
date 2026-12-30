import assert from 'node:assert/strict'
import test from 'node:test'
import { getQuoteMinimum, MAX_QUOTE_QUANTITY, parseQuoteQuantity, quotePriceBands } from './quote-quantity'

test('quote minimum preserves the unit in all three locales without assuming pairs', () => {
  for (const value of ['1 pair', '1 paire', '1 par']) {
    assert.deepEqual(getQuoteMinimum([{ key: 'minimumOrder', name: 'MOQ', value }]),
      { minimumQuantity: 1, isPair: true })
  }
  for (const value of ['15000 pairs', '15,000 pairs', '15\u202f000 paires', '15 000 pares']) {
    assert.deepEqual(getQuoteMinimum([{ key: 'minimumOrder', name: 'MOQ', value }]),
      { minimumQuantity: 15000, isPair: true })
  }
  assert.deepEqual(parseQuoteQuantity('10000'), { minimumQuantity: 10000, isPair: false })
  assert.equal(parseQuoteQuantity(String(MAX_QUOTE_QUANTITY))?.minimumQuantity, 2147483647)
})

test('free text, ambiguous quantities and unsupported numbers cannot set the minimum', () => {
  assert.equal(getQuoteMinimum([{ name: 'Minimum order', value: '10000' }]), null)
  assert.equal(getQuoteMinimum([{ key: 'packing', name: 'Packaging', value: '12 pairs' }]), null)
  for (const value of ['', '0', '12.5', '-3', '1,00', '12 pairs per pack', '10000 or 15000', '2147483648']) {
    assert.equal(parseQuoteQuantity(value), null, value)
  }
})

test('quote bands hide unavailable quantities without changing stored pricing or later tiers', () => {
  const tiers = [
    { minQuantity: 1, maxQuantity: 9999, price: 3 },
    { minQuantity: 10000, maxQuantity: 19999, price: 2 },
    { minQuantity: 20000, maxQuantity: null, price: 1 },
  ]
  const original = structuredClone(tiers)
  assert.deepEqual(quotePriceBands(tiers, 15000), [{ ...tiers[1], minQuantity: 15000 }, tiers[2]])
  assert.deepEqual(quotePriceBands(tiers, 9999)[0], { ...tiers[0], minQuantity: 9999 })
  assert.deepEqual(quotePriceBands(tiers, 1), original)
  assert.deepEqual(tiers, original)
})
