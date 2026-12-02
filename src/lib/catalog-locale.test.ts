import assert from 'node:assert/strict'
import test from 'node:test'
import { categoryCoverage, frVisibilityFilter, localizeProductImage, translatedVariantOptions } from './catalog-locale'

test('French visibility requires a published translation on an active product', () => {
  assert.deepEqual(frVisibilityFilter('en'), {})
  assert.deepEqual(frVisibilityFilter('fr'), {
    isActive: true, translations: { some: { locale: 'fr', status: 'PUBLISHED' } },
  })
  assert.deepEqual(localizeProductImage({ id: 'img', alt: 'English alt', translations: [] }, 'fr'), { id: 'img', alt: null })
})

test('translated parents include active products several levels deep while empty, untranslated or orphaned categories stay hidden', () => {
  const nodes = [
    { id: 'root', parentId: null, slug: 'root', translated: true },
    { id: 'child', parentId: 'root', slug: 'child', translated: true },
    { id: 'middle', parentId: 'root', slug: 'middle', translated: false },
    { id: 'leaf', parentId: 'middle', slug: 'leaf', translated: true },
    { id: 'empty', parentId: null, slug: 'empty', translated: true },
    { id: 'other', parentId: null, slug: 'other-supplies', translated: true },
  ]
  const { visibleIds, rollupCounts } = categoryCoverage(nodes, new Map<string | null, number>([['child', 1], ['leaf', 2], [null, 1]]))
  assert.deepEqual([...visibleIds], ['root', 'child', 'other'])
  assert.equal(rollupCounts.get('root'), 3)
  assert.equal(rollupCounts.get('child'), 1)
  assert.equal(rollupCounts.get('other'), 1)
})

test('variant text changes independently of canonical selection keys and option values', () => {
  assert.deepEqual(translatedVariantOptions({ color: 'Green' }, { Couleur: 'Verte' }), {
    labels: { color: 'Couleur' }, values: { color: 'Verte' },
  })
  assert.deepEqual(translatedVariantOptions({ color: 'Red', size: 'XL' }, { color: 'Rouge', size: 'XL' }), {
    labels: {}, values: { color: 'Rouge', size: 'XL' },
  })
})
