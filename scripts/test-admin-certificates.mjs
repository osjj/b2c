// Exercise both real route handlers without credentials, a database, or network access.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const file = {
  id: '3c133bf0-e8f1-4801-8fe2-84008a079513', filename: '报告.pdf', contentType: 'application/pdf',
  sizeBytes: 3, storageProvider: 'fixture', sha256: 'private-digest',
}
const shop = { kind: 'product', id: 'p1' }
const common = { kind: 'common', id: 'p1' }
const state = { user: null, admin: false, enabled: true, reads: 0, file, link: null, version: 1 }
const db = {
  user: { findFirst: async ({ where }) => {
    assert.deepEqual(where, { id: 'owner', role: 'ADMIN' })
    return state.admin ? { id: where.id } : null
  } },
  internalCertificateFile: { findFirst: async ({ where }) => {
    state.reads++
    assert.deepEqual(where, { id: file.id, removedAt: null })
    return state.file
  } },
  internalCertificate: {
    count: async () => 1,
    findMany: async ({ where, select }) => {
      assert.equal(where.archived, false)
      assert.deepEqual(where.products, { some: { productId: shop.id } })
      assert.equal(select.files.where.removedAt, null)
      assert.equal(select.files.select.storageProvider, undefined)
      return [{
        id: 'cert1', version: 1, archived: false, name: 'Test report', model: 'A', standard: '',
        number: '', expiresAt: null, notes: '', files: [file],
        products: [{ product: { id: shop.id, name: 'One', sku: 'SKU-1' } }],
        common: [{ product: { id: common.id, nameZh: '二', internalNumber: 'REF-2' } }],
      }]
    },
    updateMany: async ({ where }) => {
      assert.equal(where.archived, false)
      return { count: where.version === state.version ? 1 : 0 }
    },
    findUniqueOrThrow: async () => ({ _count: { products: 1, common: 0 } }),
    findFirst: async () => ({ files: [] }),
  },
  certificateCommonProductLink: { create: async ({ data }) => { state.link = data } },
  $transaction: async work => typeof work === 'function' ? work(db) : Promise.all(work),
}
const mocks = {
  'server-only': '',
  '@/lib/auth-utils': 'export const getCurrentUser = async () => state.user',
  '@/lib/prisma': 'export const prisma = db',
  '@/lib/quotation/feature': 'export const isQuotationWorkbenchEnabled = () => state.enabled',
  '@/lib/certificates/storage': 'export const certificateDisposition = (_, save) => save ? "attachment" : "inline"; export const readCertificateFile = async () => Buffer.from("PDF")',
}
const compiled = await build({
  stdin: {
    contents: "export { POST } from './src/app/api/admin/certificates/route'; export { GET } from './src/app/api/admin/certificates/files/[id]/route'",
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
  plugins: [{ name: 'private-fixtures', setup(plugin) {
    plugin.onResolve({ filter: /.*/ }, ({ path }) => {
      if (path === './storage') return { path: '@/lib/certificates/storage', namespace: 'fixture' }
      if (Object.hasOwn(mocks, path)) return { path, namespace: 'fixture' }
    })
    plugin.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({
      contents: mocks[path] + (path.endsWith('/storage') ? ';export function storeCertificateFiles(){ throw Error("unexpected write") } export function discardCertificateFiles(){}' : ''),
    }))
  } }],
})
const handler = { exports: {} }
new Function('require', 'module', 'exports', 'state', 'db', compiled.outputFiles[0].text)(
  createRequire(import.meta.url), handler, handler.exports, state, db,
)
const { GET, POST } = handler.exports
const url = 'https://admin.invalid/api/admin/certificates'
const read = (suffix = '') => GET(new Request(url + '/files/' + file.id + suffix), { params: Promise.resolve({ id: file.id }) })
const post = (input, site = 'same-origin') => POST(new Request(url, {
  method: 'POST', headers: {
    'X-Certificate-Request': '1', 'Sec-Fetch-Site': site,
    ...(input instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
  },
  body: input instanceof FormData ? input : JSON.stringify(input),
}))
const list = { action: 'list', target: shop }
for (const [user, status] of [[null, 401], [{ id: 'buyer', role: 'CUSTOMER' }, 403], [{ id: 'owner', role: 'ADMIN' }, 403]]) {
  state.user = user
  for (const response of [await read(), await read('?download=1'), await post(list), await post(new FormData())]) {
    assert.equal(response.status, status)
    assert.match(response.headers.get('cache-control'), /no-store/)
  }
}
assert.equal(state.reads, 0)
state.admin = true
assert.equal((await post(list, 'cross-site')).status, 403)
assert.equal((await read('?objectKey=public')).status, 404)
for (const suffix of ['', '?download=1']) {
  const result = await read(suffix)
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('content-disposition'), suffix ? 'attachment' : 'inline')
  assert.equal(result.headers.get('x-content-type-options'), 'nosniff')
  assert.match(result.headers.get('cache-control'), /private, no-store/)
  assert.equal(await result.text(), 'PDF')
}
state.file = null
assert.equal((await read()).status, 404)
const result = await (await post(list)).json()
assert.deepEqual(result.data.items[0].products.map(row => row.kind), ['product', 'common'])
assert.doesNotMatch(JSON.stringify(result), /storageProvider|sha256|private-digest/)
const link = { action: 'link', id: 'cert1', version: 1, linked: true, target: common }
state.enabled = false
assert.equal((await post(link)).status, 403)
assert.equal((await post({ action: 'products', kind: 'common' })).status, 403)
state.enabled = true
assert.equal((await post({ ...link, version: 2 })).status, 409)
assert.equal(state.link, null)
assert.equal((await post(link)).status, 200)
assert.deepEqual(state.link, { certificateId: 'cert1', productId: common.id })
const save = new FormData()
const input = {
  name: 'A', standard: '', notes: '', number: '', model: '', expiresAt: null,
  products: [shop], keepFileIds: [file.id], id: 'cert1', version: 1,
}
save.set('data', JSON.stringify(input))
assert.equal((await post(save)).status, 409, 'foreign attachment ID')
save.set('data', JSON.stringify({ ...input, products: [common, common] }))
assert.equal((await post(save)).status, 400, 'duplicate link')
console.info('Certificate access, private responses, both product types, feature gate, stale writes and attachment ownership passed.')
