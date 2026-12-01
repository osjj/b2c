import assert from 'node:assert/strict'
import test from 'node:test'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { prisma } from '@/lib/prisma'

function request(body: unknown) {
  return new NextRequest('http://localhost/api/tools/ai-quote', { method: 'POST', body: JSON.stringify(body) })
}

test('French AI quote rewrites the retrieval query and returns published French candidates with USD base prices', async t => {
  const prompts: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    if (url.endsWith('/embeddings')) {
      assert.equal(body.input, 'construction safety helmets')
      return Response.json({ data: [{ embedding: [0, 1] }] })
    }
    prompts.push(body.messages[0].content[0].text)
    return Response.json({ choices: [{ message: { content: prompts.length === 1
      ? 'construction safety helmets'
      : JSON.stringify([{ productId: 'published', quantity: 2, reason: 'Adapté au chantier.' }, { productId: 'draft', quantity: 3 }]) } }] })
  })
  const originalQuery = prisma.$queryRaw
  t.after(() => { prisma.$queryRaw = originalQuery })
  prisma.$queryRaw = (async (query: { sql: string }) => {
    assert.match(query.sql, /JOIN product_translations pt ON pt.product_id = p.id AND pt.locale = 'fr' AND pt.status = 'PUBLISHED'/)
    assert.match(query.sql, /WHERE p."isActive" = true/)
    assert.match(query.sql, /pt.name AS name/)
    return [{ id: 'published', name: 'Casque de chantier', description: null, price: '10.49', sku: 'M3',
      category_name: null, usage_scenes: [], image: null, similarity: 1 }]
  }) as typeof prisma.$queryRaw
  const result = await POST(request({ locale: 'fr', currency: 'EUR', description: 'Des casques pour un chantier' }))
  assert.equal(result.status, 200)
  const payload = await result.json()
  assert.equal(payload.currency, 'EUR')
  assert.equal(payload.baseCurrency, 'USD')
  assert.deepEqual(payload.items.map((item: { name: string; price: number }) => [item.name, item.price]), [['Casque de chantier', 10.49]])
  assert.match(prompts[1], /written in French/)
  assert.equal(payload.items[0].reason, 'Adapté au chantier.')
})

test('AI quote rejects unsupported currency and short French descriptions before retrieval', async () => {
  for (const [body, code] of [
    [{ locale: 'fr', currency: 'GBP', description: 'Casques' }, 'invalidOptions'],
    [{ locale: 'fr', description: 'x' }, 'invalidDescription'],
  ] as const) {
    const result = await POST(request(body))
    const payload = await result.json()
    assert.equal(result.status, 400)
    assert.equal(payload.errorCode, code)
    assert.match(payload.error, /Sélectionnez|Décrivez/)
  }
})
