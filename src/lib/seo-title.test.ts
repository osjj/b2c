import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPageTitle } from './seo-title'

test('buildPageTitle appends the brand when it still fits', () => {
  assert.equal(buildPageTitle('All Products'), 'All Products | Laifappe')
})

test('buildPageTitle avoids duplicating the brand name', () => {
  assert.equal(buildPageTitle('FAQ | Laifappe'), 'FAQ | Laifappe')
})

test('buildPageTitle falls back to the base title when brand suffix would overflow', () => {
  const result = buildPageTitle('Safety Equipment Procurement Tool for Manufacturing Teams')

  assert.equal(result.includes('| Laifappe'), false)
  assert.equal(result.length <= 60, true)
})

test('buildPageTitle truncates long dynamic titles on a clean phrase boundary', () => {
  const result = buildPageTitle(
    'Industrial Cut Resistant Nitrile Palm-Coated Anti-Slip Safety Work Gloves for Manufacturing and Warehousing'
  )

  assert.equal(result.endsWith('...'), false)
  assert.equal(result.length <= 60, true)
  assert.equal(/\b(?:and|for|of|with)$/i.test(result), false)
})

test('buildPageTitle avoids a partial final word when cutting a product name', () => {
  assert.equal(
    buildPageTitle('6kV Insulated Anti-Puncture Safety Shoes with Quick-Lace Dial'),
    '6kV Insulated Anti-Puncture Safety Shoes with Quick-Lace'
  )
})

test('buildPageTitle removes a dangling ampersand after truncation', () => {
  assert.equal(
    buildPageTitle('Flame-Retardant Reflective Worker Coveralls for Mining & Quarrying'),
    'Flame-Retardant Reflective Worker Coveralls for Mining'
  )
})

test('French titles remove dangling French stopwords only when truncating', () => {
  assert.equal(buildPageTitle('Bottes de sécurité pour les équipes', { locale: 'fr', includeBrand: false, maxLength: 27 }), 'Bottes de sécurité')
  assert.equal(buildPageTitle('Bottes de sécurité avec', { locale: 'fr', includeBrand: false }), 'Bottes de sécurité avec')
  assert.equal(buildPageTitle('Guide technique', { locale: 'fr' }), 'Guide technique | Laifappe')
})

test('Spanish titles remove dangling Spanish prepositions and punctuation when truncating', () => {
  assert.equal(
    buildPageTitle('Guantes anticorte para mecánica, con protección contra impactos de TPR y palma recubierta', { locale: 'es' }),
    'Guantes anticorte para mecánica, con protección',
  )
  assert.equal(
    buildPageTitle('Guantes de seguridad, para construcción pesada', { locale: 'es', includeBrand: false, maxLength: 27 }),
    'Guantes de seguridad',
  )
  assert.equal(buildPageTitle('Casco de seguridad contra', { locale: 'es', includeBrand: false }), 'Casco de seguridad contra')
  assert.equal(buildPageTitle('Guía técnica', { locale: 'es' }), 'Guía técnica | Laifappe')
})
