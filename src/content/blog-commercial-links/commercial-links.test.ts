import assert from 'node:assert/strict'
import test from 'node:test'
import { getBlogCommercialLinks } from '@/lib/blog-commercial-links'
import { commercialLinks as english } from './en'
import { commercialLinks as french } from './fr'
import { commercialLinks as spanish } from './es'

const featuredByTopic = {
  'reflective-rainwear-bulk-buying-guide': 'body-protection/rainwear',
  'bulk-ppe-receiving-inspection-checklist': 'hand-protection',
  'construction-gloves-selection-guide': 'hand-protection/cut-resistant-gloves',
  'mining-work-gloves-maintenance-material-handling': 'hand-protection/nitrile-coated-gloves',
  'mining-maintenance-welding-cutting-grinding-ppe': 'hand-protection/welding-gloves',
  'mining-quarry-safety-boots-guide': 'foot-protection/safety-boots',
  'construction-safety-footwear-guide': 'foot-protection/safety-shoes',
  'high-visibility-clothing-construction': 'body-protection/hi-vis-workwear',
  'heavy-equipment-operator-ppe-checklist': 'body-protection/safety-vests',
  'mining-high-visibility-workwear-guide': 'body-protection/flame-resistant-coveralls',
  'scaffolding-ppe-checklist': 'fall-protection/safety-harness',
  'construction-respiratory-protection': 'respiratory-protection/half-face-respirators',
}

test('English, French and Spanish buyer guides feature the relevant category and preserve quote attribution', () => {
  for (const [slug, category] of Object.entries(featuredByTopic)) {
    for (const locale of ['en', 'fr', 'es'] as const) {
      const links = getBlogCommercialLinks(slug, locale)
      assert.ok(links?.featuredCategory, slug)
      assert.equal(links.featuredCategory.href, `/categories/${category}`, slug)
      assert.equal(links.featuredCategory.source, `blog-${slug}`)
      assert.equal(links.cta.href, '/quote')
      assert.equal(links.cta.source, `blog-${slug}`)
    }
    assert.notEqual(english[slug].featuredCategory?.title, french[slug].featuredCategory?.title)
    assert.notEqual(english[slug].featuredCategory?.title, spanish[slug].featuredCategory?.title)
  }
})

test('shortlists use distinct product links and canonical destinations in all locales', () => {
  for (const articles of [english, french, spanish]) {
    for (const [slug, links] of Object.entries(articles)) {
      const productPaths = links.products.map(product => product.href)
      assert.ok(productPaths.length >= 2, slug)
      assert.ok(productPaths.every(path => /^\/products\/[a-z0-9-]+$/.test(path)), slug)
      assert.equal(new Set(productPaths).size, productPaths.length, slug)
      assert.ok(!productPaths.includes('/products/industrial-white-fiberglass-frp-safety-helmet'), slug)
      const categories = links.categories.map(link => link.href)
      assert.equal(new Set(categories).size, categories.length, slug)
      assert.ok(!categories.includes('/categories/head-protection/face-shields'), slug)
    }
    const welding = articles['mining-maintenance-welding-cutting-grinding-ppe']
    assert.ok(welding.products.slice(0, 2).every(product => product.href.includes('welding-gloves')))
    const receiving = articles['bulk-ppe-receiving-inspection-checklist']
    assert.ok(receiving.categories.some(link => link.href === '/categories/body-protection/disposable-coveralls'))
    const demolition = articles['demolition-concrete-cutting-ppe-checklist']
    assert.ok(!demolition.products.some(product => product.href.includes('coverall-for-food')))
  }
})

test('receiving checklist separates the mid-article packing example from the glove shortlist', () => {
  const slug = 'bulk-ppe-receiving-inspection-checklist'
  for (const locale of ['en', 'fr', 'es'] as const) {
    const links = getBlogCommercialLinks(slug, locale)
    assert.equal(links?.inlineCategory?.href, '/categories/body-protection/disposable-coveralls')
    assert.equal(links?.inlineCategory?.source, `blog-${slug}`)
    assert.equal(links?.featuredCategory?.href, '/categories/hand-protection')
  }
})

test('safety shoe pricing guide compares two models before the wholesale order card in each language', () => {
  const slug = 'safety-shoes-factory-price'
  const titles = new Set<string>()
  const quoteLabels = new Set<string>()
  for (const locale of ['en', 'fr', 'es'] as const) {
    const links = getBlogCommercialLinks(slug, locale)
    assert.ok(links?.inlineCategory && links.featuredCategory, locale)
    assert.equal(links.inlineCategory.href, '/categories/foot-protection/safety-shoes')
    assert.equal(links.featuredCategory.href, '/wholesale-ppe')
    assert.equal(links.solution.href, '/solutions/construction-site-ppe-solution')
    assert.deepEqual(links.products.map(product => product.href), [
      '/products/s3-black-cowhide-steel-toe-safety-shoes',
      '/products/grey-yellow-mesh-steel-toe-safety-shoes',
    ])
    assert.ok(links.resources?.some(link => link.href === '/tools/footwear-size-allocation'))
    assert.equal(links.cta.href, '/quote')
    assert.match(links.cta.label, /100.*300/)
    for (const link of [links.inlineCategory, links.featuredCategory, ...links.products, links.cta]) {
      assert.equal(link.source, `blog-${slug}`)
    }
    titles.add(links.inlineCategory.title)
    quoteLabels.add(links.cta.label)
  }
  assert.equal(titles.size, 3)
  assert.equal(quoteLabels.size, 3)
})
