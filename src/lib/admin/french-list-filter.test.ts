import assert from 'node:assert/strict'
import test from 'node:test'
import { frenchListWhere, frenchStatusSelection, parseFrenchListFilter } from './french-list-filter'

test('admin filters distinguish missing French rows from drafts and published translations', () => {
  assert.deepEqual(frenchListWhere('all'), {})
  assert.deepEqual(frenchListWhere('untranslated'), { translations: { none: { locale: 'fr' } } })
  for (const status of ['DRAFT', 'PUBLISHED'] as const) {
    assert.deepEqual(frenchListWhere(status), { translations: { some: { locale: 'fr', status } } })
    assert.equal(parseFrenchListFilter(status), status)
  }
  assert.equal(parseFrenchListFilter('untranslated'), 'untranslated')
  assert.deepEqual(frenchStatusSelection, { where: { locale: 'fr' }, select: { status: true } })
})

test('an absent or unknown filter retains the full English admin catalog', () => {
  for (const value of [undefined, '', 'en', 'ARCHIVED']) assert.equal(parseFrenchListFilter(value), 'all')
})
