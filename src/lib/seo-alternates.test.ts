import assert from 'node:assert/strict'
import test from 'node:test'
import { buildLocalizedAlternates, localizedOpenGraph } from './seo-alternates'

const baseUrl = 'https://www.laifappe.com'
test('English canonical stays unprefixed and every published locale counterpart points back', () => {
  const en = buildLocalizedAlternates({ pathname: '/blog/sample', locale: 'en', baseUrl })
  const fr = buildLocalizedAlternates({ pathname: '/fr/blog/sample/', locale: 'fr', baseUrl })
  const es = buildLocalizedAlternates({ pathname: '/es/blog/sample/', locale: 'es', baseUrl })
  assert.deepEqual(en.languages, {
    en: baseUrl + '/blog/sample',
    fr: baseUrl + '/fr/blog/sample',
    es: baseUrl + '/es/blog/sample',
    'x-default': en.canonical,
  })
  assert.deepEqual(fr.languages, en.languages)
  assert.deepEqual(es.languages, en.languages)
  assert.equal(fr.canonical, fr.languages.fr)
  assert.equal(es.canonical, es.languages.es)
  assert.deepEqual(localizedOpenGraph('fr', fr.languages), { locale: 'fr_FR', alternateLocale: ['en_US', 'es_ES'] })
  assert.deepEqual(localizedOpenGraph('es', es.languages), { locale: 'es_ES', alternateLocale: ['en_US', 'fr_FR'] })
})

test('an English-only detail has no French HTML or Open Graph alternate', () => {
  const { languages } = buildLocalizedAlternates({ pathname: '/products/sample', locale: 'en', availableLocales: ['en'], baseUrl })
  assert.deepEqual(Object.keys(languages), ['en', 'x-default'])
  assert.deepEqual(localizedOpenGraph('en', languages), { locale: 'en_US', alternateLocale: [] })
})

test('localized canonical preserves pagination, removes fragments, and normalizes locale roots', () => {
  const fr = buildLocalizedAlternates({ pathname: '/blog?page=2#items', locale: 'fr', baseUrl })
  assert.equal(fr.canonical, baseUrl + '/fr/blog?page=2')
  assert.equal(buildLocalizedAlternates({ pathname: '/', locale: 'fr', baseUrl }).canonical, baseUrl + '/fr')
  assert.equal(buildLocalizedAlternates({ pathname: '/', locale: 'es', baseUrl }).canonical, baseUrl + '/es')
  assert.equal(buildLocalizedAlternates({ pathname: '/en/', locale: 'en', baseUrl }).canonical, baseUrl + '/')
  assert.throws(() => buildLocalizedAlternates({ pathname: '//example.com', locale: 'en', baseUrl }))
})
