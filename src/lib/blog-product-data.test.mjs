import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const bundle = await build({
  entryPoints: ['src/lib/blog-product-data.ts'],
  bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
  external: ['@/lib/prisma'],
})

function fixture(productRead, variantRead) {
  const prisma = { product: { findMany: productRead }, productVariant: { findMany: variantRead } }
  const compiled = { exports: {} }
  const load = id => id === '@/lib/prisma' ? { prisma } : id === 'server-only' ? {} : require(id)
  new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(compiled, compiled.exports, load)
  return compiled.exports.getArticleProducts
}

const item = {
  id: '1', slug: 'gloves', name: 'Gloves', price: '6.00', sku: 'G',
  specifications: [{ name: 'Cost', value: 'private' }, { name: 'Color', value: 'Blue' }],
  images: [{ url: '/image.jpg' }], priceTiers: [{ price: '4.50' }], _count: { variants: 2 },
}

test('article cards batch English slugs without detail bodies, translation rows or extra variant reads', async () => {
  let reads = 0
  const read = fixture(async ({ where, select }) => {
    reads++
    assert.deepEqual(where, { slug: { in: ['gloves', 'boots'] }, isActive: true, images: { some: {} } })
    assert.equal(select.translations, false)
    assert.equal(select.images.take, 1)
    for (const key of ['cost', 'source', 'description', 'content', 'attributeValues', 'variants']) {
      assert.equal(select[key], undefined)
    }
    return [item]
  })
  assert.deepEqual(await read([], 'en', true), [])
  const [card] = await read([{ slug: 'gloves' }, { slug: 'boots' }], 'en', true)
  assert.equal(reads, 1)
  assert.equal(card.hasOptions, true)
  assert.equal(card.priceTiers[0].price, 4.5)
  assert.equal(card.image, '/image.jpg')
  assert.deepEqual(card.specifications, [{ name: 'Color', value: 'Blue' }])
})

for (const [locale, name, color] of [['fr', 'Gants', 'Bleu'], ['es', 'Guantes', 'Azul']]) {
  test(`curated cards keep published ${locale} text, specific variant SKU, ownership and base option protection`, async () => {
    const published = { locale, status: 'PUBLISHED' }
    const read = fixture(async ({ where, select }) => {
      assert.deepEqual(where, { slug: { in: ['gloves'] }, isActive: true, translations: { some: published } })
      assert.deepEqual(select.translations.where, published)
      return [{ ...item, translations: [{ name, specifications: null }] }, { ...item, translations: [] }]
    }, async ({ where, select }) => {
      assert.deepEqual(where.sku, { in: ['G-1'] })
      assert.equal(where.product.isActive, true)
      assert.deepEqual(where.translations.some, published)
      assert.deepEqual(select.translations.where, published)
      const variant = { id: 'v', sku: 'G-1', productId: '1', price: '6.50', translations: [{ name: color }] }
      return [variant, { ...variant, translations: [] }, { ...variant, productId: 'other' }]
    })
    const cards = await read([{ slug: 'gloves', variantSku: 'G-1' }], locale, false)
    assert.equal(cards.length, 1)
    assert.equal(cards[0].name, name)
    assert.equal(cards[0].hasOptions, true)
    assert.deepEqual(cards[0].specifications, [])
    assert.deepEqual(cards[0].variants, [{ id: 'v', sku: 'G-1', name: color, price: 6.5 }])
  })
}
