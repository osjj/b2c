import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import test from 'node:test'
import { PrismaClient } from '@prisma/client'
import { build } from 'esbuild'

const url = process.env.MAILBOX_TEST_DATABASE_URL || process.env.COMMERCE_TEST_DATABASE_URL
const nodeRequire = createRequire(import.meta.url)

test('French admin actions guard access, publish and withdraw a reviewed translation tree and invalidate both languages', { skip: !url }, async () => {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname))
  const db = new PrismaClient({ datasourceUrl: url })
  const state = { admin: false, invalidations: [], db }
  const mocks = {
    '@/lib/auth-utils': 'export function requireAdmin(){if(!require("fixture").admin)throw new Error("DENIED")}',
    '@/lib/prisma': 'export const prisma = require("fixture").db',
    './prisma': 'export const prisma = require("fixture").db',
    'next/cache': 'export function revalidatePath(path){require("fixture").invalidations.push(path)}; export const revalidateTag = revalidatePath',
    'next/server': 'export function after(){throw new Error("Tests cannot submit to external services")}',
    '@/lib/openai': 'export function generateText(){throw new Error("Unexpected translation request")}',
  }
  const bundle = await build({
    entryPoints: ['src/actions/admin/french-translations.ts'], bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
    plugins: [{ name: 'isolated-admin', setup(plugin) {
      plugin.onResolve({ filter: /^fixture$/ }, ({ path }) => ({ path, external: true }))
      plugin.onResolve({ filter: /.*/ }, ({ path }) => path in mocks ? { path, namespace: 'mock' } : undefined)
      plugin.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: mocks[path], loader: 'js' }))
    } }],
  })
  const actionModule = { exports: {} }
  new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(actionModule, actionModule.exports, name => name === 'fixture' ? state : nodeRequire(name))
  const { getFrenchTranslation, saveFrenchTranslation, generateFrenchTranslation, setFrenchTranslationStatus } = actionModule.exports
  const slug = 'qa-editor-' + randomUUID()
  const otherSlug = slug + '-untranslated'
  try {
    const product = await db.product.create({ data: { name: 'Work gloves', price: 12, slug, images: { create: { url: '/sample.jpg', alt: 'Red' } } }, include: { images: true } })
    const other = await db.product.create({ data: { name: 'Second product', price: 9, slug: otherSlug } })
    const actions = [
      () => getFrenchTranslation('product', product.id), () => generateFrenchTranslation('product', product.id),
      () => saveFrenchTranslation('product', product.id, null), () => setFrenchTranslationStatus('product', [product.id], 'PUBLISHED'),
    ]
    for (const action of actions) await assert.rejects(action(), /DENIED/)
    state.admin = true
    const imageId = product.images[0].id
    const input = { fields: { name: 'Gants de travail', ['image:' + imageId + ':alt']: 'Rouge' }, expectedUpdatedAt: null, status: 'DRAFT' }
    const saved = await saveFrenchTranslation('product', product.id, input)
    assert.equal(saved.ok, true)
    assert.equal(saved.editor.status, 'DRAFT')
    assert.equal((await saveFrenchTranslation('product', product.id, input)).ok, false)
    assert.equal((await generateFrenchTranslation('product', product.id)).ok, true, 'existing reviewed rows need no model request')
    const ids = [product.id, product.id, other.id]
    assert.deepEqual(await setFrenchTranslationStatus('product', ids, 'PUBLISHED'), { ok: true, updated: 1 })
    const where = { productId_locale: { productId: product.id, locale: 'fr' } }
    assert.equal((await db.productTranslation.findUnique({ where })).status, 'PUBLISHED')
    assert.equal((await db.productImageTranslation.findFirst({ where: { productImageId: imageId } })).status, 'PUBLISHED')
    const path = '/products/' + slug
    assert.ok(['/en' + path, '/fr' + path, '/sitemap.xml', 'published-fr-paths'].every(item => state.invalidations.includes(item)))
    assert.deepEqual(await setFrenchTranslationStatus('product', ids, 'PUBLISHED'), { ok: true, updated: 0 })
    state.invalidations.length = 0
    assert.deepEqual(await setFrenchTranslationStatus('product', ids, 'DRAFT'), { ok: true, updated: 1 })
    assert.ok(state.invalidations.includes('/fr' + path), 'withdrawal invalidates the previously visible URL')
    assert.equal((await db.productTranslation.findUnique({ where })).name, 'Gants de travail')
    assert.equal(await db.productTranslation.count({ where: { productId: other.id } }), 0)
  } finally {
    await db.product.deleteMany({ where: { slug: { in: [slug, otherSlug] } } })
    await db.$disconnect()
  }
})
