import assert from 'node:assert/strict'
import test from 'node:test'
import { categorySeoPages as enCategories } from '@/content/category-seo/en'
import { categorySeoPages as frCategories } from '@/content/category-seo/fr'
import { commercialLinks as enLinks } from '@/content/blog-commercial-links/en'
import { commercialLinks as frLinks } from '@/content/blog-commercial-links/fr'
import { extractCatalogSignals, getCategorySeoContent } from './category-seo-content'
import { getBlogCommercialLinks } from './blog-commercial-links'
import { getProcurementBrief, getProcurementInquiryMessage } from './procurement-brief'
import { USAGE_SCENES, formatUsageSceneLabel } from './usage-scenes'

function destinations(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(destinations)
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, item]) =>
    /href$/i.test(key) && typeof item === 'string' ? [item] : destinations(item),
  )
}

test('French editorial catalog and commercial content keeps the same slugs and destinations', () => {
  assert.deepEqual(Object.keys(frCategories).sort(), Object.keys(enCategories).sort())
  assert.deepEqual(Object.keys(frLinks).sort(), Object.keys(enLinks).sort())

  for (const [slug, en] of Object.entries(enCategories)) {
    const fr = getCategorySeoContent({ slug, name: slug }, undefined, 'fr')
    assert.notEqual(fr.leadTitle, en.leadTitle, slug)
    assert.deepEqual(destinations(fr), destinations(en), slug)
    assert.equal(fr.faqs.length, en.faqs.length, slug)
  }
  for (const slug of Object.keys(enLinks)) {
    const en = getBlogCommercialLinks(slug)!
    const fr = getBlogCommercialLinks(slug, 'fr')!
    assert.deepEqual(destinations(fr), destinations(en), slug)
    assert.equal(fr.cta.source, en.cta.source)
    assert.notEqual(fr.cta.label, en.cta.label, slug)
  }
})

test('French catalog signals and usage scenes use public PPE terminology', () => {
  assert.ok(extractCatalogSignals(['Gants en nitrile', 'Casque de chantier'], 'fr').includes('Gants en nitrile'))
  assert.deepEqual(extractCatalogSignals(['Référence 101'], 'fr'), [])
  assert.match(getCategorySeoContent({ name: 'Accessoires', slug: 'nouveaux-modeles' }, undefined, 'fr').metaDescription, /Accessoires/)
  assert.equal(formatUsageSceneLabel('height-work'), 'Height Work')
  assert.equal(formatUsageSceneLabel('height-work', 'fr'), 'Travail en hauteur')
  for (const scene of USAGE_SCENES) assert.ok(formatUsageSceneLabel(scene, 'fr'))
})

test('localized procurement links preserve product identities and supply a matching quote prefill', () => {
  for (const kind of ['footwear', 'mining'] as const) {
    const en = getProcurementBrief(kind)
    const fr = getProcurementBrief(kind, 'fr')
    assert.deepEqual(destinations(fr), destinations(en))
    assert.notDeepEqual(fr.checks, en.checks)
    assert.notEqual(fr.products[0].label, en.products[0].label)
    assert.equal(getProcurementInquiryMessage(fr.source, 'fr'), fr.message)
    assert.equal(getProcurementInquiryMessage(en.source), en.message)
    assert.match(fr.message, /devis/)
  }
  assert.equal(getProcurementInquiryMessage('unknown', 'fr'), undefined)
})
