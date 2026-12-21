import assert from 'node:assert/strict'
import test from 'node:test'
import { chargeTotals, commerceSelectionSchema, formatStoredMoney } from './commerce'

test('commerce selections default from the requested locale and support explicit overrides', () => {
  assert.deepEqual(commerceSelectionSchema.parse({}), { locale: 'en', currency: 'USD' })
  assert.deepEqual(commerceSelectionSchema.parse({ locale: 'fr' }), { locale: 'fr', currency: 'EUR' })
  assert.deepEqual(commerceSelectionSchema.parse({ locale: 'es' }), { locale: 'es', currency: 'USD' })
  assert.equal(commerceSelectionSchema.parse({ locale: 'fr', currency: 'USD' }).currency, 'USD')
  assert.equal(commerceSelectionSchema.parse({ locale: 'es', currency: 'EUR' }).currency, 'EUR')
  assert.equal(commerceSelectionSchema.safeParse({ currency: 'CAD' }).success, false)
})

test('line totals reconcile exactly after conversion, free shipping uses the base USD threshold', () => {
  const priced = chargeTotals([{ price: 12.34, quantity: 3 }], 0.92)
  assert.deepEqual(priced, { lines: [{ price: 11.35, total: 34.05 }], subtotal: 34.05, shippingFee: 9.2, total: 43.25 })
  assert.equal(chargeTotals([{ price: 100, quantity: 1 }], 0.92).shippingFee, 0)
  assert.equal(chargeTotals([{ price: 99.99, quantity: 1 }], 0.92).shippingFee, 9.2)
  assert.match(formatStoredMoney('34.05', 'fr', 'EUR'), /34,05/)
  assert.throws(() => chargeTotals([{price: 10, quantity: 0}], 1), RangeError)
})
