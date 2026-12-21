import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { build } from 'esbuild'

// Exercise the public action and its real translation helpers without a database.
const require = createRequire(import.meta.url)
const bundle = await build({
  stdin: { contents: 'export { getProductBySlug } from "./src/actions/products"', resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
  external: [
    '@/lib/prisma', '@/lib/french-publication', '@/i18n/revalidate', '@/lib/home-cache',
    '@/lib/embeddings', '@/lib/indexnow-auto', '@/lib/auth-utils', '@/lib/product-images-write',
  ],
})

function fixture(findUnique) {
  const prisma = {
    product: { findUnique, groupBy: async () => [] },
    productSlugRedirect: { findUnique: async () => ({ productId: 'p1' }) },
    category: { findMany: async () => [] },
  }
  const actionModule = { exports: {} }
  const load = id => id === '@/lib/prisma' ? { prisma } : id.startsWith('@/') ? {} : require(id)
  new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(actionModule, actionModule.exports, load)
  return actionModule.exports.getProductBySlug
}

const published = { locale: 'fr', status: 'PUBLISHED' }
const product = {
  id: 'p1', name: 'Boot', slug: 'boot', price: '12.00', category: null,
  specifications: [{ name: 'Cost', value: 'private' }, { name: 'Color', value: 'Blue' }],
  priceTiers: [{ price: '10.00' }], images: [{ url: '/boot.jpg', alt: 'Blue boot' }],
  variants: [{ sku: 'S1', stock: 5, price: '14.00', options: { Size: 40 } }],
  attributeValues: [{ attribute: { options: [] }, textValue: 'Leather' }],
}

test('English detail reads only published locale codes on canonical and redirected slugs', async () => {
  let translations = [{ locale: 'es' }, { locale: 'fr' }]
  const read = fixture(async ({ where, include, omit }) => {
    assert.equal(where.isActive, true)
    assert.deepEqual(omit, { cost: true })
    const { translations: fields, ...relations } = include
    assert.deepEqual(fields, {
      where: { locale: { in: ['fr', 'es'] }, status: 'PUBLISHED' }, select: { locale: true },
    })
    assert.doesNotMatch(JSON.stringify(relations), /"translations":\{/)
    if (where.slug === 'old') return null
    assert.ok(where.id === 'p1' || where.slug === 'boot')
    return { ...product, translations }
  })
  const detail = await read('old', 'en')
  assert.equal(detail.slug, 'boot')
  assert.deepEqual(detail.availableLocales, ['en', 'fr', 'es'])
  assert.equal('_count' in detail, false)
  assert.deepEqual(detail.specifications, [{ name: 'Color', value: 'Blue' }])
  assert.equal(detail.variants[0].stock, 5)
  assert.equal(detail.priceTiers[0].price, 10)
  assert.equal(detail.images[0].alt, 'Blue boot')
  assert.equal(detail.attributeValues[0].textValue, 'Leather')
  translations = []
  assert.deepEqual((await read('boot', 'en')).availableLocales, ['en'])
})

test('French detail keeps publication checks, hides unavailable variants and preserves option keys', async () => {
  const read = fixture(async ({ where, include }) => {
    assert.deepEqual(where, { slug: 'boot', isActive: true, translations: { some: published } })
    assert.deepEqual(include._count.select.translations.where, { locale: 'es', status: 'PUBLISHED' })
    assert.deepEqual(include.translations.where, published)
    assert.deepEqual(include.variants.include.translations.where, published)
    return {
      ...product, translations: [{ locale: 'fr', name: 'Botte' }], attributeValues: [],
      _count: { translations: 0 },
      images: [{ ...product.images[0], translations: [{ alt: 'Botte bleue' }] }],
      variants: [
        { ...product.variants[0], translations: [{ name: 'Bleu', options: { Pointure: 40 } }] },
        { sku: 'untranslated', translations: [] },
      ],
    }
  })
  const detail = await read('boot', 'fr')
  assert.deepEqual(detail.availableLocales, ['en', 'fr'])
  assert.equal(detail.name, 'Botte')
  assert.equal(detail.images[0].alt, 'Botte bleue')
  assert.equal(detail.requiresVariantSelection, true)
  assert.deepEqual(detail.variants.map(v => v.sku), ['S1'])
  assert.deepEqual(detail.variants[0].options, { Size: 40 })
  assert.deepEqual(detail.variants[0].optionLabels, { Size: 'Pointure' })
  assert.equal(detail.variants[0].price, 14)
})

test('Spanish detail and redirects select only Spanish bodies and expose published sibling locales', async () => {
  const es = { locale: 'es', status: 'PUBLISHED' }
  const read = fixture(async ({ where, include }) => {
    assert.deepEqual(where.translations.some, es)
    assert.deepEqual(include.translations.where, es)
    assert.deepEqual(include.images.include.translations.where, es)
    assert.deepEqual(include.variants.include.translations.where, es)
    assert.deepEqual(include._count.select.translations.where, published)
    if (where.slug === 'old') return null
    assert.equal(where.id, 'p1')
    return {
      ...product, translations: [{ locale: 'es', name: 'Bota' }], attributeValues: [],
      _count: { translations: 1 },
      images: [{ ...product.images[0], translations: [{ locale: 'es', alt: 'Bota azul' }] }],
      variants: [
        { ...product.variants[0], translations: [{ locale: 'es', name: 'Azul', options: { Talla: 40 } }] },
        { sku: 'untranslated', translations: [] },
      ],
    }
  })
  const detail = await read('old', 'es')
  assert.deepEqual(detail.availableLocales, ['en', 'fr', 'es'])
  assert.equal(detail.name, 'Bota')
  assert.equal(detail.images[0].alt, 'Bota azul')
  assert.deepEqual(detail.variants.map(v => v.name), ['Azul'])
  assert.deepEqual(detail.variants[0].optionLabels, { Size: 'Talla' })
  assert.equal('_count' in detail, false)
  assert.equal('translations' in detail, false)
  const unavailable = fixture(async () => ({ ...product, translations: [{ locale: 'fr' }] }))
  assert.equal(await unavailable('boot', 'es'), null)
})
