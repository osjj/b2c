import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_CATEGORY_PAGE } from './category-pagination'
import {
  buildProductsPagePath,
  PRODUCTS_PAGE_SIZE,
  resolveProductsPageLocales,
} from './products-pagination'

test('products listing pages build distinct self-canonical pagination paths', () => {
  assert.equal(buildProductsPagePath(), '/products')
  assert.equal(buildProductsPagePath(1), '/products')
  assert.equal(buildProductsPagePath(2), '/products?page=2')
  assert.equal(buildProductsPagePath(3), '/products?page=3')
  for (const invalid of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, MAX_CATEGORY_PAGE + 1]) {
    assert.equal(buildProductsPagePath(invalid), '/products')
  }
})

test('products listing pages only advertise alternates with a corresponding page', () => {
  assert.equal(PRODUCTS_PAGE_SIZE, 12)
  assert.deepEqual(resolveProductsPageLocales(1, 0), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(1, 27), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(2, 27), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(3, 27), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(4, 27), ['en'])
  assert.deepEqual(resolveProductsPageLocales(2, 12), ['en'])
  assert.deepEqual(resolveProductsPageLocales(2, 13), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(1, { fr: 0, es: 0 }), ['en', 'fr', 'es'])
  assert.deepEqual(resolveProductsPageLocales(2, { fr: 13, es: 5 }), ['en', 'fr'])
  assert.deepEqual(resolveProductsPageLocales(2, { fr: 5, es: 13 }), ['en', 'es'])
  assert.deepEqual(resolveProductsPageLocales(2, { fr: 25, es: 25 }), ['en', 'fr', 'es'])
})
