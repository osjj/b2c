import test from 'node:test'
import assert from 'node:assert/strict'
import { projectPublishedContent } from './localized-content'

const source = { id: 'technical-guide', title: 'Safety helmets', excerpt: 'English only' }
const translated = { title: 'Casques de chantier', excerpt: null }
const spanish = { locale: 'es', title: 'Cascos de seguridad', excerpt: 'Solo español' }

test('an absent published translation leaves English available and omits French and Spanish', () => {
  const record = { ...source, translations: [] }
  assert.deepEqual(projectPublishedContent(record, 'en'), { ...source, availableLocales: ['en'] })
  assert.equal(projectPublishedContent(record, 'fr'), null)
  assert.equal(projectPublishedContent(record, 'es'), null)
})

test('French and Spanish replace selected content fields independently while preserving stable IDs', () => {
  const record = { ...source, translations: [translated] }
  assert.deepEqual(projectPublishedContent(record, 'en'), { ...source, availableLocales: ['en', 'fr'] })
  assert.deepEqual(projectPublishedContent(record, 'fr'), {
    id: source.id, ...translated, availableLocales: ['en', 'fr'],
  })
  assert.equal(projectPublishedContent(record, 'es'), null)
  assert.deepEqual(record, { ...source, translations: [translated] })

  const multi = { ...source, translations: [{ locale: 'fr', ...translated }, spanish] }
  assert.deepEqual(projectPublishedContent(multi, 'en'), { ...source, availableLocales: ['en', 'fr', 'es'] })
  assert.deepEqual(projectPublishedContent(multi, 'es'), {
    id: source.id, title: spanish.title, excerpt: spanish.excerpt, availableLocales: ['en', 'fr', 'es'],
  })
})
