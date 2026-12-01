import assert from 'node:assert/strict'
import test from 'node:test'
import { canShowStorefrontLink } from './published-links'

test('French catalog and editorial links require a published destination, including nested categories', () => {
  const published = new Set(['/products/gloves', '/categories/work/gloves'])
  for (const path of ['/products/gloves?size=M', '/fr/categories/work/gloves/#sizes', '/quote', '/solutions']) {
    assert.equal(canShowStorefrontLink(path, published), true, path)
  }
  for (const path of ['/products/missing', '/fr/blog/draft', '/cases/withheld', '/solutions/missing', '/categories/misc/empty']) {
    assert.equal(canShowStorefrontLink(path, published), false, path)
  }
})
