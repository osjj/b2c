import assert from 'node:assert/strict'
import test from 'node:test'
import { getCategorySeoContent } from './category-seo-content'
import { resolveChildCategoryMetadata } from './child-category-metadata'

const old = {
  slug: 'safety-boots',
  metaTitle: 'Bottes de sécurité pour les sites industriels',
  metaDescription: 'Bottes de sécurité pour le travail sur les sites industriels. Comparez les modèles montant à la cheville et les modèles à mi-mollet.',
}
const { metaTitle, metaDescription } = getCategorySeoContent({ slug: old.slug, name: 'Bottes' }, null, 'fr')
const commercial = { metaTitle, metaDescription }

test('replaces legacy French defaults and blank fields with the procurement copy', () => {
  assert.match(commercial.metaTitle, /en gros/i)
  assert.deepEqual(resolveChildCategoryMetadata(old, commercial, 'fr'), commercial)
  assert.deepEqual(resolveChildCategoryMetadata({ ...old, metaTitle: ' ', metaDescription: null }, commercial, 'fr'), commercial)
})

test('future CMS edits take precedence independently for each metadata field', () => {
  assert.deepEqual(resolveChildCategoryMetadata({ ...old, metaTitle: 'Titre édité' }, commercial, 'fr'),
    { ...commercial, metaTitle: 'Titre édité' })
  assert.deepEqual(resolveChildCategoryMetadata({ ...old, metaDescription: 'Résumé édité' }, commercial, 'fr'),
    { ...commercial, metaDescription: 'Résumé édité' })
})

test('identical text on a different category or locale is not treated as a stale translation', () => {
  const original = { metaTitle: old.metaTitle, metaDescription: old.metaDescription }
  assert.deepEqual(resolveChildCategoryMetadata({ ...old, slug: 'safety-rain-boots' }, commercial, 'fr'), original)
  assert.deepEqual(resolveChildCategoryMetadata(old, commercial, 'en'), original)
})

const rainBootDefaults = {
  fr: {
    metaTitle: 'Bottes de sécurité imperméables en PVC',
    metaDescription: 'Bottes de pluie de sécurité et bottes de type Wellington en PVC imperméable pour les équipes travaillant en milieu humide.',
  },
  es: {
    metaTitle: 'Botas de seguridad de PVC para la lluvia',
    metaDescription: 'Consulte botas impermeables de PVC tipo Wellington para el trabajo bajo la lluvia. Compare la altura de la caña y las opciones con puntera de acero.',
  },
}

for (const locale of ['fr', 'es'] as const) {
  test(`only exact ${locale} safety rain boot defaults yield to the localized wholesale metadata`, () => {
    const defaults = rainBootDefaults[locale]
    const category = { slug: 'safety-rain-boots', ...defaults }
    const { metaTitle, metaDescription } = getCategorySeoContent({ ...category, name: 'PVC' }, null, locale)
    const current = { metaTitle, metaDescription }
    assert.match(metaTitle, /S4.+S5/)
    assert.deepEqual(resolveChildCategoryMetadata(category, current, locale), current)
    assert.deepEqual(resolveChildCategoryMetadata({ ...category, metaTitle: 'PVC 2027' }, current, locale),
      { ...current, metaTitle: 'PVC 2027' })
    assert.deepEqual(resolveChildCategoryMetadata({ ...category, metaDescription: 'PVC 2027' }, current, locale),
      { ...current, metaDescription: 'PVC 2027' })
    assert.deepEqual(resolveChildCategoryMetadata({ ...category, slug: 'safety-boots' }, current, locale), defaults)
    assert.deepEqual(resolveChildCategoryMetadata(category, current, locale === 'fr' ? 'es' : 'fr'), defaults)
  })
}
