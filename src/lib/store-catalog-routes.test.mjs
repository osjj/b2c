import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { createTranslator } from 'next-intl'
import ts from 'typescript'

// Run the actual page entry points with an isolated catalog and router.
const require = createRequire(import.meta.url)
const root = new URL('../app/[locale]/(store)/', import.meta.url)
const parent = { id: 'p1', slug: 'body-protection', isActive: true }
const child = { id: 'c1', slug: 'rainwear', parent, isActive: true }
const categories = [parent, child, { id: 'p2', slug: 'other-supplies', isActive: true }]
const mocks = {
  'react/jsx-runtime': require('react/jsx-runtime'),
  'next-intl/server': {
    setRequestLocale() {},
    getTranslations: async () => createTranslator({ locale: 'en', messages: require('../messages/en/catalog.json') }),
  },
  'next/navigation': { notFound() { throw new Error('404') } },
  '@/i18n/navigation': { permanentRedirect({ locale, href }) { throw new Error(locale + ' ' + href) } },
  '@/i18n/alternate-paths': require('../i18n/alternate-paths.ts'),
  '@/i18n/routing': require('../i18n/routing.ts'),
  '@/i18n/params': { getLocaleParams: params => params },
  '@/components/store/catalog-listing.module.css': { default: {} },
  '@/lib/catalog-sort': require('./catalog-sort.ts'),
  '@/lib/category-pagination': require('./category-pagination.ts'),
  '@/lib/published-product-count': { getProductsPageLocales: async () => ['en', 'fr', 'es'] },
  '@/lib/product-category-navigation': { buildProductCategoryNavigation: () => [] },
  '@/modules/home-new/lib/navigation-data': { getNavigationCategories: async () => categories },
  '@/lib/store-catalog-data': {
    getCatalogCategoryBySlug: async slug => categories.find(row => row.slug === slug),
    getCatalogListing: async ({ page, search }) => ({
      products: [], pagination: { page, totalPages: search ? 0 : 2 },
    }),
    getCatalogProductCards: async () => [],
  },
}

function loadPage(path) {
  const file = new URL(path + '/page.tsx', root)
  const localRequire = createRequire(file)
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const page = {}
  new Function('require', 'exports', outputText)(id =>
    id.endsWith('/category-redirect') ? localRequire(id) : mocks[id] ?? {}, page)
  return (searchParams, params = {}) => page.default({
    params: Promise.resolve({ locale: 'en', ...params }), searchParams: Promise.resolve(searchParams),
  })
}

const products = loadPage('products')
const category = loadPage('categories/[slug]')
const nested = loadPage('categories/[slug]/[child]')

test('catalog returns 404 after the last page in every language and permits an empty first search page', async () => {
  for (const locale of ['en', 'fr', 'es']) {
    await assert.doesNotReject(products({ page: '2' }, { locale }))
    await assert.rejects(products({ page: '999999' }, { locale }), { message: '404' })
    await assert.doesNotReject(products({ search: 'no-match' }, { locale }))
    await assert.rejects(products({ search: 'no-match', page: '2' }, { locale }), { message: '404' })
  }
})

test('legacy product filters resolve IDs and slugs while preserving only valid category parameters', async () => {
  await assert.rejects(products({ category: 'body-protection', page: '002', sort: 'price-desc', search: 'old' }),
    { message: 'en /categories/body-protection?page=2&sort=price-desc' })
  await assert.rejects(products({ category: 'c1', page: '1', sort: 'name' }, { locale: 'fr' }),
    { message: 'fr /categories/body-protection/rainwear?sort=name' })
  await assert.rejects(products({ category: 'c1', page: '2', sort: 'name' }, { locale: 'es' }),
    { message: 'es /categories/body-protection/rainwear?page=2&sort=name' })
  await assert.rejects(products({ category: 'p1', page: '0', sort: ['name', 'catalog'] }),
    { message: 'en /categories/body-protection' })
  await assert.doesNotReject(products({ category: 'unknown' }))
})

test('flat, moved and uncategorized URLs keep pagination and valid sort without forwarding extra keys', async () => {
  await assert.rejects(category({ page: '2', sort: 'newest' }, { slug: 'rainwear' }),
    { message: 'en /categories/body-protection/rainwear?page=2&sort=newest' })
  await assert.rejects(nested({ sort: 'price-asc' }, { slug: 'old', child: 'rainwear', locale: 'fr' }),
    { message: 'fr /categories/body-protection/rainwear?sort=price-asc' })
  await assert.rejects(category({ page: '3', sort: 'bad', other: 'anything' }, { slug: 'uncategorized' }),
    { message: 'en /categories/other-supplies?page=3' })
})
