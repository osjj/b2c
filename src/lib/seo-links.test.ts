import test from 'node:test'
import assert from 'node:assert/strict'

import {
  normalizeInternalAttributionLink,
  parseStoredAttributionSource,
  rewriteInternalAttributionLinksInHtml,
} from './seo-links'

test('normalizeInternalAttributionLink removes a source-only query', () => {
  assert.deepEqual(
    normalizeInternalAttributionLink('/quote?source=blog-construction-ppe-checklist'),
    {
      href: '/quote',
      source: 'blog-construction-ppe-checklist',
    },
  )
})

test('normalizeInternalAttributionLink preserves meaningful parameters and a hash', () => {
  assert.deepEqual(
    normalizeInternalAttributionLink('/tools/example?mode=compact&source=blog-guide#result'),
    {
      href: '/tools/example?mode=compact#result',
      source: 'blog-guide',
    },
  )
})

test('normalizeInternalAttributionLink applies a fallback to a clean internal link', () => {
  assert.deepEqual(
    normalizeInternalAttributionLink('/products/safety-helmet', 'blog-guide'),
    {
      href: '/products/safety-helmet',
      source: 'blog-guide',
    },
  )
})

test('normalizeInternalAttributionLink leaves external and protocol-relative URLs unchanged', () => {
  assert.deepEqual(
    normalizeInternalAttributionLink('https://example.com/?source=partner', 'fallback'),
    { href: 'https://example.com/?source=partner' },
  )
  assert.deepEqual(
    normalizeInternalAttributionLink('//example.com/?source=partner', 'fallback'),
    { href: '//example.com/?source=partner' },
  )
  assert.deepEqual(
    normalizeInternalAttributionLink('/\\example.com/?source=partner', 'fallback'),
    { href: '/\\example.com/?source=partner' },
  )
})

test('rewriteInternalAttributionLinksInHtml emits a clean href and data-source', () => {
  assert.equal(
    rewriteInternalAttributionLinksInHtml(
      '<p><a href="/tools/example?mode=compact&amp;source=blog-guide#result" target="_blank">Open</a></p>',
    ),
    '<p><a href="/tools/example?mode=compact#result" target="_blank" data-source="blog-guide">Open</a></p>',
  )
})

test('rewriteInternalAttributionLinksInHtml safely escapes apostrophes', () => {
  assert.equal(
    rewriteInternalAttributionLinksInHtml(
      `<a href="/buyers'guide?source=blog-guide">Open</a>`,
    ),
    '<a href="/buyers&#39;guide" data-source="blog-guide">Open</a>',
  )
})

test('rewriteInternalAttributionLinksInHtml preserves single-quoted attributes', () => {
  assert.equal(
    rewriteInternalAttributionLinksInHtml(
      "<a href='/quote?source=blog-guide'>Open</a>",
    ),
    "<a href='/quote' data-source='blog-guide'>Open</a>",
  )
})

test('parseStoredAttributionSource accepts recent valid data and rejects stale data', () => {
  const now = 2_000_000
  const recent = JSON.stringify({ source: 'blog-guide', capturedAt: now - 1_000 })
  const stale = JSON.stringify({ source: 'blog-guide', capturedAt: now - 31 * 60 * 1_000 })

  assert.equal(parseStoredAttributionSource(recent, now), 'blog-guide')
  assert.equal(parseStoredAttributionSource(stale, now), undefined)
  assert.equal(parseStoredAttributionSource('{not-json', now), undefined)
})

test('French rich text prefixes only supported pages, without losing query, anchor or attribution', () => {
  const paths = new Set(['/products/casque'])
  const source = '<p><a href="/products/casque?size=4&amp;source=guide#details" data-source="old">Lire</a> <a href="/fr/faq/">FAQ</a></p>'
  const html = rewriteInternalAttributionLinksInHtml(source, 'fr', paths)
  assert.equal(html, '<p><a href="/fr/products/casque?size=4#details" data-source="guide">Lire</a> <a href="/fr/faq/">FAQ</a></p>')
  assert.equal(rewriteInternalAttributionLinksInHtml(html, 'fr', paths), html)
  assert.equal(rewriteInternalAttributionLinksInHtml('<a href="/en/tools/size-guide?ref=a%20b#measure">', 'fr', paths), '<a href="/fr/tools/size-guide?ref=a%20b#measure">')
  assert.equal(rewriteInternalAttributionLinksInHtml('<a href="/">', 'fr', paths), '<a href="/fr">')
})

test('unpublished and formerly prefixed links go to the English article with one explicit fallback marker', () => {
  const original = '<a href="/fr/blog/guide?source=old&amp;topic=epi#q" hreflang="fr" data-fallback-locale="fr" data-fallback-locale="en">Guide</a>'
  const fallback = rewriteInternalAttributionLinksInHtml(original, 'fr', new Set())
  assert.equal(fallback, '<a href="/blog/guide?topic=epi#q" hreflang="en" data-fallback-locale="en" data-source="old">Guide</a>')
  assert.equal(rewriteInternalAttributionLinksInHtml(fallback, 'fr', new Set()), fallback)
  assert.equal(rewriteInternalAttributionLinksInHtml(fallback, 'fr', new Set(['/blog/guide'])), '<a href="/fr/blog/guide?topic=epi#q" data-source="old">Guide</a>')
})

test('rich text skips extensionless downloads, files, API, anchors, nonpublic and external paths', () => {
  for (const href of ['/downloads/template', '/downloads/check.xlsx', '/files/data.pdf', '/api/orders', '/admin', '/account/private', '/unknown', '#scope', '?page=2', '//example.net/a', 'https://example.net/a', 'mailto:sales@example.net', 'javascript:void(0)', '/\n//[']) {
    const html = '<a href="' + href + '">Link</a>'
    assert.equal(rewriteInternalAttributionLinksInHtml(html, 'fr', new Set()), html, href)
  }
})

test('HTML rewriting respects real href attributes, quoted delimiters and raw-text elements', () => {
  const source = '<!-- <a href="/faq"> --><code data-html=\'<a href="/faq">\'></code><script>const a = \'<a href="/faq">\'</script><a title="x > y" data-href="/a" HREF=/contact>Contact</a>'
  const expected = source.replace('HREF=/contact', 'href="/fr/contact"')
  assert.equal(rewriteInternalAttributionLinksInHtml(source, 'fr', new Set()), expected)
})

test('unverified blog and category pagination falls back until the requested French page is known', () => {
  const source = '<a href="/categories/boots?view=grid&amp;page=2#items">Page</a>'
  assert.match(rewriteInternalAttributionLinksInHtml(source, 'fr', new Set(['/categories/boots'])), /href="\/categories\/boots\?view=grid&amp;page=2#items" hreflang="en"/)
  assert.match(rewriteInternalAttributionLinksInHtml(source, 'fr', new Set(['/categories/boots?page=2'])), /href="\/fr\/categories\/boots\?view=grid&amp;page=2#items"/)
  assert.match(rewriteInternalAttributionLinksInHtml('<a href="/blog?page=2">', 'fr'), /hreflang="en"/)
})

test('Spanish links localize the RFQ landing page and verified product pages only', () => {
  const html = '<a href="/downloads/construction-ppe-rfq-template">RFQ</a><a href="/downloads/template.xlsx">XLSX</a>'
  assert.equal(rewriteInternalAttributionLinksInHtml(html, 'es'), html.replace('/downloads/construction', '/es/downloads/construction'))
  const page = '<a href="/products?page=2">'
  assert.match(rewriteInternalAttributionLinksInHtml(page, 'es'), /hreflang="en"/)
  assert.equal(rewriteInternalAttributionLinksInHtml(page, 'es', new Set(['/products?page=2'])), '<a href="/es/products?page=2">')
})
