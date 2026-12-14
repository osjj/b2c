import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { complianceInquiry, EXAMPLES, footwearLabelReport } from './compliance-checker/inquiry'
import { calculatorInquiry } from './ppe-calculator/inquiry'

const id = randomUUID()
const createdAt = Date.now()
const hat = { key: 'hard-hat', usage: 25, price: 12.5, pack: 5 }
const plan: Parameters<typeof calculatorInquiry.save>[0] = {
  headcount: 50, role: 'construction', shift: 'single', exposure: 'medium',
  currency: 'EUR', annual: false, roundingDecimals: 2, priceDate: '2026-10-03', items: [hat],
}
const label = 'EN ISO 20345:2022 S3 SRC XYZ'
const calculator = { version: 1, tool: 'ppe-calculator', id, createdAt, input: plan }
const checker = { version: 1, tool: 'compliance-checker', id, createdAt, input: label }

test('buyer plan uses the selected horizon, edited price, pack rounding, currency and enabled items only', () => {
  const monthly = calculatorInquiry.restore(JSON.stringify(calculator), id, 'en')
  assert.ok(monthly)
  assert.match(monthly, /50 workers.*Construction.*Single shift.*Medium/)
  assert.match(monthly, /Monthly purchase/)
  assert.match(monthly, /Hard hat.*5 pieces \(packs of 5\)/)
  assert.match(monthly, /62\.50.*EUR.*2026-10-03/)
  assert.doesNotMatch(monthly, /earplug|glove|boot/i)

  const annual = calculatorInquiry.restore(JSON.stringify({ ...calculator, input: { ...plan, annual: true } }), id, 'fr')
  assert.ok(annual)
  assert.match(annual, /Achat annuel/)
  assert.match(annual, /30 pièces \(lots de 5\)/)
  assert.match(annual, /375,00.*EUR/)
  assert.doesNotMatch(annual, /USD|monthly|purchase/i)
})

test('reject empty, inapplicable, duplicate, malformed or unsafe planner data without partial requests', () => {
  for (const patch of [
    { headcount: 0 }, { annual: 'no' }, { role: 'unlisted' }, { shift: 'night' }, { exposure: '' },
    { roundingDecimals: -1 }, { currency: 'GBP' }, { priceDate: '2026-02-30' }, { items: [] },
    { items: [hat, hat] }, { items: [{ ...hat, key: 'welding-gloves' }] }, { items: [{ ...hat, key: '__proto__' }] },
    { items: [{ ...hat, price: -1 }] }, { items: [{ ...hat, usage: 0 }] }, { items: [{ ...hat, pack: 1.5 }] },
    { items: [{ ...hat, price: 1e308 }] }, { message: 'injected quote' },
  ]) {
    const raw = JSON.stringify({ ...calculator, input: { ...plan, ...patch } })
    assert.equal(calculatorInquiry.restore(raw, id, 'en'), null)
  }
})

test('RFQ retains the copied report including warnings, unresolved codes, original text and limits in both locales', () => {
  for (const locale of ['fr', 'en'] as const) {
    const report = footwearLabelReport(label, locale)
    const message = complianceInquiry.restore(JSON.stringify(checker), id, locale)
    assert.ok(message?.endsWith(report))
    assert.ok(report.includes(label))
    assert.match(report, /SRC.*(conflict|conflit)/)
    assert.match(report, /20345:2022 · S3/)
    assert.match(report, /20345:2022: XYZ/)
    assert.match(report, /certification/)
    assert.match(footwearLabelReport(EXAMPLES[0], locale), /Example label|Exemple d’étiquette/)
  }
  assert.doesNotMatch(footwearLabelReport('S3 ABC', 'fr'), /year unspecified/)
  assert.match(footwearLabelReport('ASTM F2413-18 M I/75 C/75 EH PR', 'fr'), /2 500 lbf/)
})

test('wrong tool, wrong ID, malformed, stale, future, unmatched and oversized drafts recover without prefill', () => {
  const raw = JSON.stringify(checker)
  assert.equal(complianceInquiry.restore(raw, randomUUID(), 'en'), null)
  assert.equal(complianceInquiry.restore(raw, id, 'en', createdAt - 1), null)
  assert.equal(complianceInquiry.restore(raw, id, 'en', createdAt + 7200000), null)
  assert.ok(complianceInquiry.restore(raw, id, 'en', createdAt + 7199999))
  for (const value of [null, '{', 'x'.repeat(32001), JSON.stringify(calculator), JSON.stringify({ ...checker, version: 2 }),
    JSON.stringify({ ...checker, message: 'untrusted' }), JSON.stringify({ ...checker, input: 'NOTACODE' }),
    JSON.stringify({ ...checker, input: label + ' X'.repeat(2700) }),
  ]) assert.equal(complianceInquiry.restore(value, id, 'fr'), null)
  assert.throws(() => complianceInquiry.save(label + ' X'.repeat(2700), 'fr'), /6 000/)
  assert.throws(() => complianceInquiry.save(label + 'A'.repeat(6000), 'en'), /6,000/)
})

test('save independent session drafts, never put raw plans or labels in URLs, and detect denied or silent storage', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const store = new Map<string, string>()
  const sessionStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
  }
  try {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { crypto: { randomUUID }, sessionStorage } })
    for (const [href, tool, inquiry] of [
      [calculatorInquiry.save(plan, 'fr'), 'ppe-calculator', calculatorInquiry],
      [complianceInquiry.save(label, 'en'), 'compliance-checker', complianceInquiry],
    ] as const) {
      const url = new URL(href, 'https://www.laifappe.com')
      assert.equal(url.pathname, '/quote')
      assert.deepEqual([...url.searchParams.keys()], ['source', 'tool', 'draft'])
      assert.equal(url.searchParams.get('tool'), tool)
      assert.equal(url.searchParams.get('source'), `tool-${tool}`)
      const savedId = url.searchParams.get('draft')
      assert.ok(savedId)
      assert.ok(inquiry.restore(inquiry.read(savedId), savedId, 'fr'))
    }
    assert.equal(store.size, 2)
    sessionStorage.setItem = () => {}
    assert.throws(() => calculatorInquiry.save(plan, 'en'), /tab storage/)
    sessionStorage.setItem = () => { throw new Error('blocked') }
    assert.throws(() => complianceInquiry.save(label, 'fr'), /stockage de session/)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})
