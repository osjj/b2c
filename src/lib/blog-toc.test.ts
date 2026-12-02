import assert from 'node:assert/strict'
import test from 'node:test'
import { extractTocFromContent, slugifyHeading } from './blog-toc'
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
