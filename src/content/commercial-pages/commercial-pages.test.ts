import assert from 'node:assert/strict'
import test from 'node:test'
import { getBlogCommercialLinks } from '../../lib/blog-commercial-links'
import { PPE_LOGO_ITEMS } from '../../lib/ppe-logo-preview/presets'
import { storefrontStaticPaths } from '../../lib/storefront-static-paths'
import { commercialSlugs, getCommercialContent } from './index'

for (const locale of ['en', 'fr', 'es'] as const) {
  const copy = getCommercialContent(locale)
  test(`${locale} buying guides link to wholesale while selection guides link to the catalog`, () => {
    for (const slug of ['bulk-construction-ppe-procurement', 'contractor-ppe-supplier-bulk-checklist', 'ppe-sample-approval-pre-shipment-checklist']) {
      const card = getBlogCommercialLinks(slug, locale)?.featuredCategory
      assert.equal(card?.href, '/wholesale-ppe')
      assert.equal(card?.source, `blog-${slug}`)
    }
    for (const slug of ['construction-ppe-checklist', 'contractor-ppe-kit-checklist', 'mining-ppe-checklist-by-task', 'open-pit-vs-underground-mining-ppe']) {
      assert.equal(getBlogCommercialLinks(slug, locale)?.featuredCategory?.href, '/products')
    }
  })

  test(`${locale} logo preview uses the OEM minimums, distinct from standard helmets`, () => {
    const samples = copy['oem-custom-ppe'].samples.rows
    const helmet = copy['wholesale-ppe'].categories.rows.find(row => row[3] === 'head')
    assert.ok(helmet)
    assert.notEqual(helmet[1], samples[0][1])
    for (const [id, index] of [['safety-helmet', 0], ['hi-vis-vest', 1], ['work-gloves', 3]] as const) {
      const preview = PPE_LOGO_ITEMS.find(item => item.id === id)
      assert.equal(preview?.typicalMoq[locale], samples[index][1], id)
    }
  })

  test(`${locale} commercial pages have localized metadata, distinct FAQs and registered links`, () => {
    for (const slug of commercialSlugs) {
      const page = copy[slug]
      assert.ok(storefrontStaticPaths.has('/' + slug))
      if (locale !== 'en') {
        const english = getCommercialContent('en')[slug]
        assert.notEqual(page.metaTitle, english.metaTitle)
        assert.notEqual(page.metaDescription, english.metaDescription)
      }
      assert.ok(page.faqs.length >= 5 && page.faqs.length <= 6)
      assert.equal(new Set(page.faqs.map(item => item.question)).size, page.faqs.length)
      assert.ok(page.faqs.every(item => item.question.trim() && item.answer.trim()))
    }
  })

  test(`${locale} procurement tables cover all product links, shipping terms and inspection stages`, () => {
    const wholesale = copy['wholesale-ppe']
    const oem = copy['oem-custom-ppe']
    const quality = copy['quality-certifications']
    assert.deepEqual(wholesale.categories.rows.map(row => row[3]).sort(), ['body', 'eye', 'fall', 'foot', 'hand', 'head'])
    assert.deepEqual(wholesale.loading.rows.map(row => row[0]), ['20GP', '40HQ'])
    assert.deepEqual(wholesale.terms.rows.map(row => row[0]), ['EXW', 'FOB', 'CIF', 'DDP'])
    assert.equal(oem.marking.rows.length, 4)
    assert.equal(oem.process.items.length, 4)
    assert.deepEqual(quality.process.items.map(item => item.title.split(' ')[0]), ['IQC', 'IPQC', 'OQC'])
  })
}
