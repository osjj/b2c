import assert from 'node:assert/strict'
import test from 'node:test'
import { extractTocFromContent, getBlogSectionLinks, slugifyHeading } from './blog-toc'
import { rewriteInternalAttributionLinksInHtml } from './seo-links'
import { formatDate } from './utils'

test('French ToC anchors fold accents and ligatures, including case and combining marks', () => {
  assert.equal(slugifyHeading('Œuvre et Æther à Montréal'), 'oeuvre-et-aether-a-montreal')
  const headings = ['Sécurité', 'Se\u0301curite\u0301', 'Securite']
  const toc = extractTocFromContent({ blocks: headings.map(text => ({ type: 'header', data: { level: 2, text } })) })
  assert.deepEqual(toc.map(item => item.id), ['securite', 'securite-2', 'securite-3'])
})

test('storefront dates use the requested locale and preserve the English default', () => {
  const day = new Date(2026, 4, 14, 12)
  assert.equal(formatDate(day, 'fr'), '14 mai 2026')
  assert.equal(formatDate(day.toISOString()), 'May 14, 2026')
})

const slug = 'construction-respiratory-protection'
const heading = { type: 'header', id: '9zfqjer64r', data: { level: 2, text: 'Verifique la aprobación de NIOSH' } }
const original = '#check-the-niosh-approval-before-ordering'

test('both Spanish NIOSH links follow the shared block even if the translated heading changes', () => {
  const source = `<a href="${original}">Verifique</a> <a class="guide" href='${original}'>Volver</a>`
  for (const text of [heading.data.text, 'Antes de hacer el pedido']) {
    const content = { blocks: [{ ...heading, data: { ...heading.data, text } }] }
    const links = getBlogSectionLinks(slug, 'es', content)
    const rewrite = (html: string) => rewriteInternalAttributionLinksInHtml(html, 'es', undefined, links)
    const expected = source.replaceAll(original, '#blog-section:9zfqjer64r')
    assert.equal(rewrite(source), expected)
    assert.equal(rewrite(expected), expected)
    assert.equal(extractTocFromContent(content)[0].id, slugifyHeading(text))
    const other = `<a data-href="${original}" href="#other">Otro</a><a href="https://example.org/${original}">Ext</a><!-- <a href="${original}"> -->`
    assert.equal(rewrite(other), other)
  }
})

test('both French NIOSH references resolve to the same section as their Spanish equivalents', () => {
  const fr = { ...heading, data: { level: 2, text: 'Vérifier l’homologation NIOSH avant de commander' } }
  const links = getBlogSectionLinks(slug, 'fr', { blocks: [fr] })
  const html = `<a href="${original}">Vérifier</a> <a href="${original}">Voir plus haut</a>`
  const expected = html.replaceAll(original, '#blog-section:9zfqjer64r')
  assert.equal(rewriteInternalAttributionLinksInHtml(html, 'fr', undefined, links), expected)
  assert.equal(rewriteInternalAttributionLinksInHtml(expected, 'fr', undefined, links), expected)
  assert.equal(getBlogSectionLinks('another-guide', 'fr', { blocks: [fr] }), undefined)
})

test('NIOSH fragment fallback requires the translated article and a unique H2 target', () => {
  const content = { blocks: [heading] }
  assert.equal(getBlogSectionLinks(slug, 'en', content), undefined)
  assert.equal(getBlogSectionLinks('another-guide', 'es', content), undefined)
  for (const blocks of [[], [heading, heading], [{ ...heading, id: 'other' }], [{ ...heading, data: { level: 3 } }]]) {
    assert.equal(getBlogSectionLinks(slug, 'es', { blocks }), undefined)
    assert.equal(getBlogSectionLinks(slug, 'fr', { blocks }), undefined)
  }
})

const oshaSlug = 'osha-ppe-requirements-construction'
const oshaSections = [
  ['20252026-osha-proper-fit-rule-effective-dates-compliance-checklist', 'e6r8x2xaj8'],
  ['where-are-a-worksites-minimum-ppe-requirements-posted', 'cpoj00fn2s'],
  ['the-legal-framework-where-construction-ppe-requirements-come-from', '1mfxe23h4z'],
]
const oshaHeadings = oshaSections.map(([, id]) => ({ type: 'header', id, data: { level: 2, text: 'Sección' } }))

test('the three Spanish OSHA links resolve by block ID regardless of heading order', () => {
  const content = { blocks: [...oshaHeadings].reverse() }
  const links = getBlogSectionLinks(oshaSlug, 'es', content)
  const rewrite = (html: string) => rewriteInternalAttributionLinksInHtml(html, 'es', undefined, links)
  assert.equal(links?.size, 3)
  for (const [fragment, id] of oshaSections) {
    const expected = `<a href="#blog-section:${id}">Ver</a>`
    assert.equal(rewrite(`<a href="#${fragment}">Ver</a>`), expected)
    assert.equal(rewrite(expected), expected)
    const external = `<a href="https://example.com/#${fragment}">Otra página</a>`
    assert.equal(rewrite(external), external)
  }
  assert.equal(getBlogSectionLinks(oshaSlug, 'en', content), undefined)
  assert.equal(getBlogSectionLinks(oshaSlug, 'fr', content), undefined)
  assert.equal(getBlogSectionLinks(slug, 'es', content), undefined)
})

test('an ambiguous or missing OSHA section leaves other valid targets available', () => {
  const [first, second, third] = oshaHeadings
  const blocks = [first, first, { ...second, data: { ...second.data, level: 3 } }, third]
  const links = getBlogSectionLinks(oshaSlug, 'es', { blocks })
  assert.deepEqual([...links ?? []], [[oshaSections[2][0], 'blog-section:1mfxe23h4z']])
  assert.equal(getBlogSectionLinks(oshaSlug, 'es', null), undefined)
})
