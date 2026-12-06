import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { before, test } from 'node:test'
import { build } from 'esbuild'

const nodeRequire = createRequire(resolve('package.json'))
const sender = 'sales@example.test'
const recipient = 'buyer@example.test'
const boundaries = ['@/lib/auth-utils', '@/lib/admin-email-store', '@/lib/r2', 'next/cache']
let bundledRoute: string

before(async () => {
  const result = await build({
    entryPoints: ['src/app/api/admin/email/send/route.ts'],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    external: boundaries,
    define: { 'process.env.SMTP2GO_API_KEY': JSON.stringify('test-only-key') },
  })
  bundledRoute = result.outputFiles[0].text
})

function isolatedComposeRoute() {
  const sent: Record<string, unknown>[] = []
  const stored: Record<string, unknown>[] = []
  const mocks: Record<string, unknown> = {
    '@/lib/auth-utils': { requireAdmin: async () => ({ email: sender }) },
    '@/lib/admin-email-store': {
      createAdminEmailMessage: async (input: Record<string, unknown>) => { stored.push(input) },
      createPreviewText: (text: string) => text,
      normalizeEmailAddress: (address: string) => address.trim().toLowerCase(),
    },
    '@/lib/r2': {},
    'next/cache': { revalidatePath() {} },
  }
  const fetch: typeof globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://api.smtp2go.com/v3/email/send')
    assert.equal(typeof init?.body, 'string')
    sent.push(JSON.parse(init?.body as string))
    return Response.json({ request_id: 'provider-fixture' })
  }
  const route = { exports: {} as { POST: (request: Request) => Promise<Response> } }
  new Function('require', 'module', 'exports', 'fetch', bundledRoute)(
    (name: string) => mocks[name] ?? nodeRequire(name), route, route.exports, fetch,
  )

  return {
    sent,
    stored,
    post(cc?: string) {
      const form = new FormData()
      form.set('sender', sender)
      form.set('to', recipient)
      form.set('subject', 'Compose fixture')
      form.set('messageMode', 'html')
      form.set('htmlContent', '<p>Hello.</p>')
      if (cc !== undefined) form.set('cc', cc)
      return route.exports.POST(new Request('http://127.0.0.1/api/admin/email/send', { method: 'POST', body: form }))
    },
  }
}

test('compose sends and records CC separately after deduplicating all three separators', async () => {
  const { post, sent, stored } = isolatedComposeRoute()
  const response = await post('team@example.test, BUYER@example.test;dispatch@example.test\nTEAM@example.test\nmanager@example.test')
  assert.equal(response.status, 200)
  const cc = ['team@example.test', 'dispatch@example.test', 'manager@example.test']
  assert.deepEqual(sent.map(payload => ({ to: payload.to, cc: payload.cc })), [{ to: [recipient], cc }])
  assert.deepEqual(stored.map(record => ({ to: record.recipients, cc: record.cc })), [{ to: [recipient], cc }])
})

test('compose accepts omitted and whitespace-only CC', async () => {
  for (const optionalCc of [undefined, '  \r\n  ']) {
    const { post, sent, stored } = isolatedComposeRoute()
    const response = await post(optionalCc)
    assert.equal(response.status, 200)
    assert.equal(sent.length, 1)
    assert.equal(Object.hasOwn(sent[0], 'cc'), false)
    assert.deepEqual(stored.map(record => record.cc), [[]])
  }
})

test('compose rejects invalid CC before contacting the provider or saving history', async () => {
  const { post, sent, stored } = isolatedComposeRoute()
  const response = await post('team@example.test; invalid-address')
  assert.equal(response.status, 400)
  assert.ok((await response.json()).errors.cc.length > 0)
  assert.deepEqual(sent, [])
  assert.deepEqual(stored, [])
})
