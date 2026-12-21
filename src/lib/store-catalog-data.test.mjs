import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const locale = require('./catalog-locale.ts')
const source = readFileSync(new URL('./store-catalog-data.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})

function fixture() {
  const cache = new Map()
  const reads = { cards: [], counts: [], categories: 0 }
  const categories = [
    ['root', null], ['child', 'root'], ['untranslated', 'child'], ['leaf', 'untranslated'], ['orphan', 'inactive'],
  ].map(([id, parentId]) => ({
    id, slug: id, parentId, name: id, isActive: true, createdAt: new Date(), updatedAt: new Date(),
  }))
  const card = {
    id: 'p1', slug: 'demo', name: 'Glove', categoryId: 'root', price: '5.20', comparePrice: null,
    images: [{ url: '/cover.jpg' }], priceTiers: [{ price: '4.30' }], isActive: true, isFeatured: false,
    translations: [{ name: 'Gant' }], _count: { variants: 1 },
  }
  const prisma = {
    category: { async findMany(query) {
      reads.categories++
      assert.deepEqual(query.where, { isActive: true })
      return categories
    } },
    categoryTranslation: { async findMany(query) {
      assert.deepEqual(query.where, { ...locale.publishedFrench, category: { isActive: true } })
      return ['root', 'child', 'leaf'].map(categoryId => ({ categoryId, name: categoryId + '-fr' }))
    } },
    product: {
      async groupBy(query) {
        assert.deepEqual(query.where, locale.frVisibilityFilter('fr'))
        return [{ categoryId: 'leaf', _count: { _all: 1 } }]
      },
      async count({ where }) { reads.counts.push(where); return 13 },
      async findMany(query) { reads.cards.push(query); return [card] },
    },
    productTranslation: { async findMany(query) { reads.cards.push(query); return [{ product: card }] } },
  }
  const mocks = {
    'server-only': {},
    '@/i18n/revalidate': { STOREFRONT_CATALOG_TAG: 'storefront-catalog' },
    react: { cache: fn => fn },
    'next/cache': { unstable_cache(fn, keys, options) {
      assert.deepEqual(options.tags, ['storefront-catalog'])
      return async (...args) => {
        const key = JSON.stringify([keys, args])
        if (!cache.has(key)) cache.set(key, JSON.stringify(await fn(...args)))
        return JSON.parse(cache.get(key))
      }
    } },
    '@/lib/catalog-locale': locale,
    '@/lib/catalog-sort': require('./catalog-sort.ts'),
    '@/lib/products-pagination': require('./products-pagination.ts'),
    '@/lib/prisma': { prisma },
    '@/modules/home-new/lib/navigation-data': {
      getNavigationCategories: async lang => [{ id: 'root', name: lang + '-category' }],
    },
  }
  const api = {}
  new Function('require', 'exports', outputText)(id => {
    if (!(id in mocks)) throw new Error('Unexpected dependency ' + id)
    return mocks[id]
  }, api)
  return { api, reads, cache }
}

test('one taxonomy covers both locales, translated ancestors and descendant rollups without slug cache keys', async () => {
  const { api, reads, cache } = fixture()
  const en = await api.getCatalogCategoryBySlug('root', 'en')
  const fr = await api.getCatalogCategoryBySlug('root', 'fr')
  assert.deepEqual(en.subtreeIds, ['root', 'child', 'untranslated'])
  assert.deepEqual(fr.subtreeIds, [...en.subtreeIds, 'leaf'])
  assert.equal(en.name, 'root')
  assert.equal(fr.name, 'root-fr')
  assert.equal(fr.children[0].name, 'child-fr')
  assert.equal(fr.frenchProductCount, 1)
  assert.ok(fr.updatedAt instanceof Date)
  assert.equal((await api.getCatalogCategoryBySlug('child', 'fr')).parent.name, 'root-fr')
  assert.equal(await api.getCatalogCategoryBySlug('leaf', 'fr'), null)
  assert.equal(await api.getCatalogCategoryBySlug('orphan', 'en'), null)
  assert.equal(await api.getCatalogCategoryBySlug('nonexistent', 'en'), null)
  assert.equal(reads.categories, 1)
  assert.equal(cache.size, 1)
})

test('catalog caches by language, page, order and scope while sharing totals and excluding invalid offsets', async () => {
  const { api, reads } = fixture()
  const params = { page: 1, locale: 'en', sort: 'catalog' }
  const listing = await api.getCatalogListing(params)
  assert.deepEqual(await api.getCatalogListing(params), listing)
  assert.equal(listing.products[0].priceTiers[0].price, 4.3)
  assert.equal(listing.products[0].price, 5.2)
  assert.equal(listing.products[0].requiresVariantSelection, false)
  const { select } = reads.cards[0]
  assert.equal(select.translations, false)
  for (const field of ['stock', 'cost', 'source', 'specifications', 'content', 'description']) {
    assert.equal(select[field], undefined)
  }
  assert.equal(select.images.take, 1)
  await api.getCatalogListing({ ...params, page: 2, sort: 'price-desc' })
  assert.equal(reads.cards[1].skip, 12)
  assert.deepEqual(reads.cards[1].orderBy, [{ price: 'desc' }, { id: 'asc' }])
  const invalid = await api.getCatalogListing({ ...params, page: 99999 })
  assert.equal(invalid.pagination.totalPages, 2)
  assert.deepEqual(invalid.products, [])
  assert.equal(reads.cards.length, 2)
  assert.equal(reads.counts.length, 1)
  const fr = await api.getCatalogListing({ ...params, locale: 'fr', sort: 'name' })
  assert.equal(fr.products[0].name, 'Gant')
  assert.equal(fr.products[0].requiresVariantSelection, true)
  assert.deepEqual(reads.cards[2].where.product, locale.frVisibilityFilter('fr'))
  assert.deepEqual(reads.cards[2].orderBy, [{ name: 'asc' }, { productId: 'asc' }])
  await api.getCatalogListing({ ...params, scope: { categoryIds: ['root', 'child'] } })
  assert.deepEqual(reads.counts[2], { isActive: true, categoryId: { in: ['root', 'child'] } })
})

test('pagination and recommendations break equal sort keys by product ID', async () => {
  const { api, reads } = fixture()
  for (const sort of ['catalog', 'newest', 'name', 'price-asc', 'price-desc']) {
    await api.getCatalogListing({ locale: 'en', page: 2, sort })
    assert.deepEqual(reads.cards.at(-1).orderBy.at(-1), { id: 'asc' }, sort)
  }
  await api.getCatalogProductCards({ orderBy: 'featured', limit: 4 }, 'en')
  assert.deepEqual(reads.cards.at(-1).orderBy, [
    { isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' },
  ])
})

test('free text searches bypass persistent caches and keep Other Supplies constraints separate', async () => {
  const { api, reads, cache } = fixture()
  const scope = { categoryIds: ['other'], includeUncategorized: true }
  const params = { locale: 'fr', search: 'glove', page: 1, sort: 'catalog', scope }
  await api.getCatalogListing(params)
  await api.getCatalogListing(params)
  assert.equal(cache.size, 0)
  assert.equal(reads.cards.length, 2)
  const { where } = reads.cards[0]
  assert.deepEqual(where, reads.counts[0])
  assert.deepEqual(where.translations.some, locale.publishedFrench)
  assert.equal(where.OR[0].translations.some.name.contains, 'glove')
  assert.deepEqual(where.AND, [{ OR: [{ categoryId: { in: ['other'] } }, { categoryId: null }] }])
})

test('related and curated cards request no totals, use visible category names and require active products', async () => {
  const { api, reads } = fixture()
  const cards = await api.getCatalogProductCards({ ids: ['p1'], limit: 1, includeCategory: true }, 'fr')
  assert.equal(cards[0].category.name, 'fr-category')
  assert.deepEqual(reads.cards[0].where, { ...locale.frVisibilityFilter('fr'), id: { in: ['p1'] } })
  await api.getCatalogProductCards({ categoryId: 'child', limit: 4 }, 'en')
  assert.deepEqual(reads.cards[1].where, { isActive: true, categoryId: 'child' })
  assert.equal(reads.counts.length, 0)
})
