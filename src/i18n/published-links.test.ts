import assert from 'node:assert/strict'
import test from 'node:test'
import { canShowStorefrontLink } from './published-links'

test('localized catalog and editorial links require a published destination, including nested categories', () => {
  const published = new Set(['/products/gloves', '/categories/work/gloves'])
  for (const path of ['/products/gloves?size=M', '/fr/categories/work/gloves/#sizes', '/es/categories/work/gloves/#sizes', '/quote', '/solutions']) {
    assert.equal(canShowStorefrontLink(path, published), true, path)
  }
  for (const path of ['/products/missing', '/fr/blog/draft', '/es/blog/draft', '/cases/withheld', '/solutions/missing', '/categories/misc/empty']) {
    assert.equal(canShowStorefrontLink(path, published), false, path)
  }
})

test('archive pagination is present only when translated results cover the requested page', () => {
  const published = new Set(['/blog?page=2', '/categories/gloves'])
  assert.equal(canShowStorefrontLink('/fr/blog?sort=recent&page=2#articles', published), true)
  assert.equal(canShowStorefrontLink('/es/blog?sort=recent&page=2#articles', published), true)
  assert.equal(canShowStorefrontLink('/fr/blog?page=3', published), false)
  assert.equal(canShowStorefrontLink('/es/blog?page=3', published), false)
  assert.equal(canShowStorefrontLink('/categories/gloves?page=2', published), false)
  assert.equal(canShowStorefrontLink('/es/products?page=2', published), false)
  assert.equal(canShowStorefrontLink('/es/products?sort=name&page=2', new Set(['/products?page=2'])), true)
})
