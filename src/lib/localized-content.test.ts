import test from 'node:test'
import assert from 'node:assert/strict'
import { projectPublishedContent } from './localized-content'

const source = { id: 'technical-guide', title: 'Safety helmets', excerpt: 'English only' }
const translated = { title: 'Casques de chantier', excerpt: null }

test('an absent published translation leaves English available and omits French', () => {
  const record = { ...source, translations: [] }
  assert.deepEqual(projectPublishedContent(record, 'en'), { ...source, availableLocales: ['en'] })
  assert.equal(projectPublishedContent(record, 'fr'), null)
})

test('French replaces all selected content fields while English and stable IDs are preserved', () => {
  const record = { ...source, translations: [translated] }
  assert.deepEqual(projectPublishedContent(record, 'en'), { ...source, availableLocales: ['en', 'fr'] })
  assert.deepEqual(projectPublishedContent(record, 'fr'), {
    id: source.id, ...translated, availableLocales: ['en', 'fr'],
  })
  assert.deepEqual(record, { ...source, translations: [translated] })
})
