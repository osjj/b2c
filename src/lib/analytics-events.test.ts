import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { pushDataLayerEvent, trackBusinessEvent } from './analytics-events'

function captureEvents(t: TestContext) {
  const dataLayer: Record<string, unknown>[] = []
  const location = new URL('https://www.laifappe.com/quote?source=buyer@example.test')
  const document = { referrer: 'https://example.test/path?source=private' }
  for (const [key, value] of Object.entries({ window: { location, dataLayer }, document })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  return dataLayer
}

const rfq = {
  event: 'rfq_form_submit',
  form_id: 'quote_request_form',
  quote_type: 'fast_rfq',
  inquiry_id: 'inquiry-id',
} as const

test('CTA labels survive without overriding GA4 acquisition, even with extra input fields', t => {
  const events = captureEvents(t)
  const reserved = { source: 'internal', medium: 'cta', campaign: 'promo' }
  const placements = [
    'page-wholesale-ppe', 'category-safety-rain-boots', 'category-safety-rain-boots-comparison',
    'blog-mining-ppe', 'tool-new-helper-2', 'Header Request Quote',
  ]
  for (const cta_source of placements) {
    trackBusinessEvent({ ...rfq, ...reserved, cta_source })
  }
  trackBusinessEvent({
    ...reserved, event: 'add_to_quote', item_id: 'boots', item_name: 'Boots',
    quantity: 20, cta_source: 'product_add_to_quote',
  })
  trackBusinessEvent({
    ...reserved, event: 'quote_submit', form_id: 'quote_list', quote_type: 'quote_list',
    has_file: false, item_count: 2,
  })
  pushDataLayerEvent({ event: 'internal_link_click', cta_source: 'tool-ppe-calculator', link_path: '/quote' })

  assert.deepEqual(events.map(event => event.cta_source), [
    ...placements, 'product_add_to_quote', undefined, 'tool-ppe-calculator',
  ])
  for (const event of events) {
    for (const key of Object.keys(reserved)) assert.ok(!(key in event), key)
  }
  assert.equal(events[0].page_location, 'https://www.laifappe.com/quote')
  assert.equal(events[0].page_referrer, 'https://example.test')
})

test('arbitrary RFQ query text and malformed or oversized placement labels stay private', t => {
  const events = captureEvents(t)
  const invalid = [
    'buyer@example.test', 'page-', 'page--ppe', 'category-foo?sku=private', 'blog-a b',
    'tool-' + 'x'.repeat(76), 'external-landing',
  ]
  for (const cta_source of invalid) trackBusinessEvent({ ...rfq, cta_source })
  assert.deepEqual(events.map(event => event.cta_source), invalid.map(() => 'other'))
  assert.doesNotMatch(JSON.stringify(events), /buyer@|private/)
})
