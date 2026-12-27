import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_QUOTE_QUANTITY } from '../lib/quote-quantity'

test('quote list keeps a saved quantity until corrected and rejects overflow without losing other rows', async t => {
  const first = { productId: 'a', name: 'Gloves', quantity: 1, image: '', price: 1 }
  const second = { ...first, productId: 'b', quantity: 10000 }
  let saved = JSON.stringify({ version: 0, state: { items: [first, second] } })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  const localStorage = {
    getItem: (key: string) => key === 'quote-storage' ? saved : null,
    setItem: (_key: string, value: string) => { saved = value },
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage },
  })

  const { useQuoteStore } = await import('./quote')
  const { getState } = useQuoteStore
  const { updateQuantity, addItem, getTotalItems } = getState()
  assert.deepEqual(getState().items, [first, second])
  updateQuantity(first.productId, 15000)
  assert.equal(getTotalItems(), 25000)

  const before = getState().items
  assert.equal(addItem({ ...first, quantity: MAX_QUOTE_QUANTITY - 15000 }), true)
  assert.equal(before[0].quantity, 15000)
  assert.equal(getState().items[0].quantity, MAX_QUOTE_QUANTITY)
  const atLimit = saved
  assert.equal(addItem(first), false)
  assert.equal(addItem({ ...second, quantity: 0.5 }), false)
  assert.equal(addItem({ ...second, productId: 'c', quantity: MAX_QUOTE_QUANTITY + 1 }), false)
  updateQuantity(second.productId, MAX_QUOTE_QUANTITY + 1)
  assert.equal(saved, atLimit)
  assert.deepEqual(getState().items, [{ ...first, quantity: MAX_QUOTE_QUANTITY }, second])
  assert.equal(addItem({ ...first, variantId: 'other' }), true)
  assert.equal(getState().items.length, 3)
})
