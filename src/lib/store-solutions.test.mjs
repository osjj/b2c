import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

// Exercise the actual page and actions without a database, network or Next server.
const require = createRequire(import.meta.url)
function load(path, imports = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
    },
  })
  const exports = {}
  new Function('require', 'exports', outputText)(id => {
    if (id in imports) return imports[id]
    if (id.startsWith('@/') || id.startsWith('next/')) throw Error('Unmocked dependency ' + id)
    return require(id)
  }, exports)
  return exports
}

const routing = load('src/i18n/routing.ts')
const localizedContent = load('src/lib/localized-content.ts', { '@/i18n/routing': routing })
const construction = 'construction-site-ppe-solution'
const mining = 'ppe-safety-equipment-for-mining-quarrying'
const regular = { id: '1', slug: 'workwear', title: 'Workwear', usageScenes: ['steel-work'] }
async function render(locale, scene, cards, pageNumber = '1', translatedCards = {}) {
  let reads = 0
  const page = load('src/app/[locale]/(store)/solutions/page.tsx', {
    '@/i18n/params': { getLocaleParams: params => params },
    '@/i18n/routing': routing,
    '@/i18n/metadata': { createPageMetadata: () => ({}) },
    'next-intl/server': {
      setRequestLocale() {},
      getTranslations: () => require('next-intl').createTranslator({ locale, messages: require('../messages/' + locale + '/content.json') }),
    },
    'next/image': { default: () => null },
    'next/navigation': { notFound() { throw new Error('404') } },
    '@/i18n/navigation': { Link: ({ href, children }) => createElement('a', { href }, children) },
    '@/modules/home-new/lib/navigation-data': { getNavigationCategories: () => [] },
    '@/modules/home-new/components/PageAlternatePaths': { PageAlternatePaths: ({ alternatePaths }) =>
      createElement('span', { 'data-fr': alternatePaths.fr, 'data-es': alternatePaths.es }) },
    '@/lib/store-solution-cards': { getStoreSolutionCards: lang => {
      reads++
      if (lang === locale) return cards
      assert.ok(routing.nonDefaultLocales.includes(lang))
      return translatedCards[lang] ?? []
    } },
    '@/components/store/request-quote-button': { RequestQuoteButton: 'button' },
    '@/components/store/store-pagination': { StorePagination: () => null },
    '@/lib/store-solution-categories': load('src/lib/store-solution-categories.ts'),
    '@/lib/store-solutions-pagination': load('src/lib/store-solutions-pagination.ts'),
    '@/types/solution': load('src/lib/usage-scenes.ts'),
    './solutions-index.module.css': { default: {} },
  })
  const result = await page.default({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({ scene, page: pageNumber }) })
  assert.equal(reads, Number(pageNumber) > 1 ? (locale === 'en' ? 3 : 2) : 1)
  return renderToStaticMarkup(result)
}

test('priority links require published cards in the same locale', async () => {
  const hub = { id: '2', slug: construction, title: 'Site EPI', usageScenes: ['construction'] }
  const english = await render('en', undefined, [hub, regular])
  assert.equal(english.split('href="/solutions/' + construction + '"').length, 2)
  assert.ok(english.includes('Construction PPE Hub'))
  assert.ok(!english.includes('/solutions/' + mining))
  assert.ok((await render('fr', undefined, [hub])).includes('Site EPI'))
  assert.ok((await render('es', undefined, [{ ...hub, title: 'EPP de obra' }])).includes('EPP de obra'))
  assert.ok(!(await render('en', undefined, [])).includes('/solutions/' + construction))
  assert.ok(!(await render('fr', undefined, [regular])).includes('/solutions/' + construction))
  assert.ok(!(await render('es', undefined, [regular])).includes('/solutions/' + construction))
})

test('unknown and repeated scenes render all solutions while known filters still apply', async () => {
  const all = await render('fr', undefined, [regular])
  assert.match(all, /Toutes les solutions/)
  assert.match(all, /href="\/solutions\?scene=construction#all-solutions"/)
  assert.match(all, /href="\/solutions\/workwear"/)
  assert.equal(await render('fr', 'unknown', [regular]), all)
  assert.equal(await render('fr', ['construction', 'steel-work'], [regular]), all)
  assert.doesNotMatch(await render('fr', 'construction', [regular]), /href="\/solutions\/workwear"/)
})

test('solution pagination rejects missing pages but keeps empty first-page filters usable', async () => {
  for (const locale of ['en', 'fr', 'es']) {
    await assert.doesNotReject(render(locale, 'construction', [regular]))
    await assert.rejects(render(locale, 'construction', [regular], '2'), { message: '404' })
    await assert.rejects(render(locale, undefined, [regular], '999999'), { message: '404' })
  }
})

test('solution archive switches to equivalent translated pages independently by locale', async () => {
  const cards = Array.from({ length: 10 }, (_, i) => ({ ...regular, id: String(i), slug: 'workwear-' + i }))
  assert.match(await render('en', 'steel-work', cards, '2'), /data-fr="\/solutions\?scene=steel-work#all-solutions"/)
  const fromEnglish = await render('en', 'steel-work', cards, '2', { fr: cards })
  assert.match(fromEnglish, /data-fr="\/solutions"/)
  assert.match(fromEnglish, /data-es="\/solutions\?scene=steel-work#all-solutions"/)
  assert.match(await render('es', 'steel-work', cards, '2'), /data-fr="\/solutions\?scene=steel-work#all-solutions"/)
  assert.match(await render('fr', 'steel-work', cards, '2', { es: cards }), /data-es="\/solutions"/)
})

function solutionActions(solution, nextCache = {}) {
  const revalidate = load('src/i18n/revalidate.ts', {
    'next/cache': nextCache, './routing': routing,
    '@/lib/cases/mining-order': load('src/lib/cases/mining-order.ts'),
  })
  const prisma = { solution, $transaction: fn => fn({ solution, solutionProductLink: { deleteMany: async () => ({}) } }) }
  return load('src/actions/solutions.ts', {
    '@/lib/prisma': { prisma }, '@/lib/auth-utils': { requireAdmin: async () => ({}) },
    '@/lib/french-publication': { watchFrenchPublication: async () => async () => {} },
    '@/lib/indexnow-auto': { collectSolutionIndexNowUrls: () => [], scheduleIndexNowUrls() {} },
    '@/lib/solution-recommendations': load('src/lib/solution-recommendations.ts'),
    '@/lib/localized-content': localizedContent, '@/i18n/routing': routing,
    '@/i18n/revalidate': revalidate, 'next/cache': nextCache, 'next/navigation': { redirect() {} },
    '@/lib/home-cache': load('src/lib/home-cache.ts', { 'next/cache': nextCache, '@/i18n/revalidate': revalidate }),
  })
}

test('solution cards and section bodies read only published text for the requested language', async () => {
  const published = { locale: 'es', status: 'PUBLISHED' }
  const actions = solutionActions({
    findMany: async ({ where, select }) => {
      assert.equal(where.isActive, true)
      assert.deepEqual(where.translations, { some: published })
      assert.deepEqual(select.translations, { where: published, select: { title: true, excerpt: true } })
      assert.equal(select.usageScenes, true)
      return [{ ...regular, translations: [{ title: 'Ropa' }] }, { ...regular, translations: [] }]
    },
    findFirst: async ({ where, include }) => {
      assert.deepEqual(where.translations, { some: published })
      assert.deepEqual(include.sections.where.translations, { some: published })
      assert.deepEqual(include.sections.include.translations.where, published)
      return {
        ...regular, translations: [{ locale: 'fr', title: 'Vêtements' }, { locale: 'es', title: 'Ropa' }],
        sections: [
          { title: 'Setup', translations: [{ locale: 'es', title: 'Ajuste' }] },
          { title: 'Hidden', translations: [] },
        ],
      }
    },
  })
  assert.deepEqual(await actions.getPublishedSolutionCards('es'), [{ ...regular, title: 'Ropa' }])
  const detail = await actions.getSolutionBySlug('workwear', 'es')
  assert.deepEqual(detail.availableLocales, ['en', 'fr', 'es'])
  assert.equal(detail.title, 'Ropa')
  assert.deepEqual(detail.sections.map(section => section.title), ['Ajuste'])
})

test('a successful solution write expires affected detail URLs in all locales, including cached misses', async () => {
  const paths = []
  const tags = []
  const nextCache = { revalidatePath: path => paths.push(path), revalidateTag: tag => tags.push(tag) }
  const solution = {
    findUnique: async ({ where }) => where.id ? { slug: 'old', isActive: true } : null,
    findFirst: async () => null, create: async () => ({}), update: async () => ({}), delete: async () => ({}),
  }
  const actions = solutionActions(solution, nextCache)
  const form = new FormData()
  form.set('title', 'New')
  form.set('slug', 'new')
  form.set('usageScenes', 'construction')
  form.set('isActive', 'true')
  const check = (...slugs) => {
    for (const locale of ['en', 'fr', 'es']) {
      for (const path of ['', 'blog', 'solutions', ...slugs.map(slug => 'solutions/' + slug)]) {
        assert.equal(paths.filter(p => p === '/' + locale + (path && '/' + path)).length, 1)
      }
    }
    assert.ok(tags.includes('home-solutions'))
    assert.ok(tags.includes('published-fr-paths'))
    assert.ok(tags.includes('published-es-paths'))
    paths.length = tags.length = 0
  }
  await actions.createSolution({}, form)
  check('new')
  await actions.updateSolution('1', {}, form)
  check('old', 'new')
  form.set('slug', 'old')
  await actions.updateSolution('1', {}, form)
  check('old')
  await actions.toggleSolutionActive('1')
  check('old')
  await actions.deleteSolution('1')
  check('old')
  solution.delete = async () => { throw Error('rejected') }
  await assert.rejects(actions.deleteSolution('1'), /rejected/)
  assert.deepEqual(paths, [])
  assert.deepEqual(tags, [])
})
