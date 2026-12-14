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
