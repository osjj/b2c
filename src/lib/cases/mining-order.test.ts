import assert from 'node:assert/strict'
import test from 'node:test'
import { miningOrderLines, miningOrderSlug } from './mining-order'
import { SOUTH_AFRICA_LINK_CASE_SLUG, SOUTH_AFRICA_PROCUREMENT_LINKS } from './south-africa-contextual-links'

const items = SOUTH_AFRICA_PROCUREMENT_LINKS.map(item => ({ ...item, note: '' })).reverse()

test('mining case excerpts select the relevant published lines independently of their order or language', () => {
  assert.equal(miningOrderSlug, SOUTH_AFRICA_LINK_CASE_SLUG)
  assert.deepEqual(miningOrderLines('wholesale', items).map(item => item.quantity), [1200, 500, 200])
  assert.deepEqual(miningOrderLines('oem', items).map(item => item.name), ['Safety helmets', 'Workwear'])
  const translated = items.map(item => item.name === 'Safety rain boots'
    ? { ...item, name: 'Bottes de sécurité', quantity: 240, unit: 'paires' }
    : item)
  assert.deepEqual(miningOrderLines('footwear', translated).map(({ name, quantity, unit }) => [name, quantity, unit]), [
    ['Bottes de sécurité', 240, 'paires'], ['Safety shoes', 200, 'pairs'],
  ])
})

test('missing product references suppress the affected example instead of guessing quantities', () => {
  const withoutBoots = items.filter(item => item.name !== 'Safety rain boots')
  assert.deepEqual(miningOrderLines('footwear', withoutBoots), [])
  assert.deepEqual(miningOrderLines('wholesale', withoutBoots), [])
  assert.equal(miningOrderLines('oem', withoutBoots).length, 2)
  assert.deepEqual(miningOrderLines('oem', []), [])
})
