import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { before, test } from 'node:test'
import { build } from 'esbuild'
import sharp from 'sharp'

const nodeRequire = createRequire(resolve('package.json'))
let bundledRoute: string

before(async () => {
  const result = await build({
    entryPoints: ['src/app/api/ai/generate-image/route.ts'],
    bundle: true,
    write: false,
    platform: 'node',
    packages: 'external',
    external: ['@/lib/auth'],
    define: {
      'process.env.OPENAI_API_ENDPOINT': JSON.stringify('https://images.example.test'),
      'process.env.OPENAI_API_KEY': JSON.stringify('test-key'),
    },
  })
  bundledRoute = result.outputFiles[0].text
})

async function post(body: object, { role = 'ADMIN', status = 200 } = {}) {
  const calls: Request[] = []
  const fetch: typeof globalThis.fetch = async (url, init) => {
    calls.push(new Request(url, init))
    return Response.json(status === 200 ? { data: [{ b64_json: 'cG5n' }] } : { error: 'Unavailable' }, { status })
  }
  const auth = async () => ({ user: { role } })
  const route = { exports: {} as { POST: (request: Request) => Promise<Response> } }
  new Function('require', 'module', 'exports', 'fetch', bundledRoute)(
    (name: string) => name === '@/lib/auth' ? { auth } : nodeRequire(name), route, route.exports, fetch,
  )
  const response = await route.exports.POST(new Request('http://localhost/api/ai/generate-image', {
    method: 'POST', body: JSON.stringify({ prompt: 'Product photo', ...body }),
  }))
  return { response, calls }
}

test('prompt-only generation defaults to GPT Image 2 with the requested count', async () => {
  const { response, calls } = await post({ count: 1 })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { success: true, images: ['data:image/png;base64,cG5n'] })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://images.example.test/v1/images/generations')
  assert.equal(calls[0].headers.get('authorization'), 'Bearer test-key')
  const body = await calls[0].json()
  assert.equal(body.model, 'gpt-image-2')
  assert.equal(body.n, 1)
  assert.equal(body.size, '1024x1024')
  assert.equal(body.response_format, undefined)
})

test('GPT Image 1.5 edits carry both reference files in their original order', async () => {
  const image = sharp({ create: { width: 2, height: 2, channels: 3, background: 'blue' } })
  const png = await image.png().toBuffer()
  const webp = await image.webp().toBuffer()
  const referenceImages = [
    `data:image/png;base64,${png.toString('base64')}`,
    `data:image/webp;base64,${webp.toString('base64')}`,
  ]
  const { response, calls } = await post({ model: 'gpt-image-1.5', referenceImages, count: 2, aspectRatio: '2:3' })
  assert.equal(response.status, 200)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://images.example.test/v1/images/edits')
  const form = await calls[0].formData()
  assert.equal(form.get('model'), 'gpt-image-1.5')
  assert.equal(form.get('prompt'), 'Product photo')
  assert.equal(form.get('n'), '2')
  assert.equal(form.get('size'), '1024x1536')
  const files = form.getAll('image[]')
  assert.equal(files.length, 2)
  for (const [index, file] of files.entries()) {
    assert.ok(file instanceof File)
    const base64 = Buffer.from(await file.arrayBuffer()).toString('base64')
    assert.equal(`data:${file.type};base64,${base64}`, referenceImages[index])
  }
})

test('non-admin and invalid requests never reach a provider', async () => {
  const denied = await post({}, { role: 'USER' })
  assert.equal(denied.response.status, 401)
  assert.equal(denied.calls.length, 0)
  for (const body of [
    { model: 'gpt-5.4' },
    { model: 'gpt-image-1.5', aspectRatio: '21:9' },
    { count: 0 },
    { referenceImages: ['data:image/png;base64,!!!'] },
    { referenceImages: ['data:image/png;base64,bm90YW5pbWFnZQ=='] },
  ]) {
    const { response, calls } = await post(body)
    assert.equal(response.status, 400)
    assert.equal(calls.length, 0)
  }
})

test('an upstream failure does not trigger a fallback request', async () => {
  const { response, calls } = await post({ model: 'gpt-image-1.5' }, { status: 503 })
  assert.equal(response.ok, false)
  assert.equal((await response.json()).success, false)
  assert.equal(calls.length, 1)
  assert.equal((await calls[0].json()).model, 'gpt-image-1.5')
})
