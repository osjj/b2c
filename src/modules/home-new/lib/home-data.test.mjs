import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { AsyncLocalStorage } from 'node:async_hooks';
import { getAppPageStaticInfo } from 'next/dist/build/analysis/get-page-static-info.js';
import { loadBindings } from 'next/dist/build/swc/index.js';
// Exercise the installed Next cache implementation without connecting to a database.
globalThis.AsyncLocalStorage = AsyncLocalStorage;
const nextCache = (await import('next/cache.js')).default;
const { workAsyncStorage } = await import('next/dist/server/app-render/work-async-storage.external.js');
function loadTs(relative, imports) {
    const source = fs.readFileSync(path.resolve(relative), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const compiledModule = { exports: {} };
    vm.runInThisContext(`(function(require,module,exports){${compiled}\n})`, { filename: relative })((id) => {
        if (!(id in imports))
            throw new Error(`Unexpected test dependency: ${id}`);
        return imports[id];
    }, compiledModule, compiledModule.exports);
    return compiledModule.exports;
}
const routing = loadTs('src/i18n/routing.ts', { 'next-intl/routing': { defineRouting: config => config } });
const localizedContent = loadTs('src/lib/localized-content.ts', { '@/i18n/routing': routing });
const miningOrder = loadTs('src/lib/cases/mining-order.ts', {});
const revalidation = loadTs('src/i18n/revalidate.ts', {
    'next/cache': nextCache, './routing': routing,
    '@/lib/cases/mining-order': miningOrder,
});
test('only the referenced case refreshes its three order examples in every language', () => {
    const paths = [];
    const { revalidateStorefrontPath } = loadTs('src/i18n/revalidate.ts', {
        'next/cache': { revalidateTag() {}, revalidatePath: path => paths.push(path) },
        './routing': routing, '@/lib/cases/mining-order': miningOrder,
    });
    revalidateStorefrontPath('/cases/another-order');
    assert.equal(paths.length, 3);
    paths.length = 0;
    revalidateStorefrontPath(miningOrder.miningOrderPath);
    for (const locale of ['en', 'fr', 'es']) {
        for (const target of ['/wholesale-ppe', '/oem-custom-ppe', '/categories/foot-protection/safety-rain-boots']) {
            assert.ok(paths.includes('/' + locale + target));
        }
    }
});
const homeCache = loadTs('src/lib/home-cache.ts', {
    'next/cache': nextCache, '@/i18n/revalidate': revalidation,
});
function solutionCards(getPublishedSolutionCards) {
    return loadTs('src/lib/store-solution-cards.ts', {
        'server-only': {}, 'next/cache': nextCache, '@/lib/home-cache': homeCache,
        '@/actions/solutions': { getPublishedSolutionCards },
    });
}
test('navigation reads a lean active tree and isolates published coverage by language', async () => {
    const rows = [
        { id: 'root', slug: 'head-protection', parentId: null, name: 'Head', isActive: true, sortOrder: 1 },
        { id: 'child', slug: 'hearing-protection', parentId: 'root', name: 'Ears', isActive: true, sortOrder: 2 },
        { id: 'hidden', slug: 'empty', parentId: null, name: 'Empty', isActive: true, sortOrder: 3 },
    ];
    let coverageCalls = 0;
    const { getNavigationCategories } = loadTs('src/modules/home-new/lib/navigation-data.ts', {
        'server-only': {},
        react: { cache: fn => fn },
        'next/cache': { unstable_cache(fn, keys, options) {
            assert.deepEqual(options, { revalidate: 300, tags: ['storefront-navigation'] });
            return fn;
        } },
        '@/lib/catalog-locale': {
            publishedLocale: locale => ({ locale, status: 'PUBLISHED' }),
            getLocaleCategoryVisibility: async locale => {
                coverageCalls++;
                return { visibleIds: new Set(locale === 'es' ? ['root'] : ['root', 'child']) };
            },
        },
        '@/lib/prisma': { prisma: { category: { async findMany({ where, select, orderBy }) {
            assert.deepEqual(where, { isActive: true });
            assert.deepEqual(orderBy, { sortOrder: 'asc' });
            if (!select.translations) {
                assert.deepEqual(Object.keys(select).sort(), Object.keys(rows[0]).sort());
                return rows;
            }
            const locale = select.translations.where.locale;
            assert.deepEqual(select.translations.where, { locale, status: 'PUBLISHED' });
            return rows.map(row => ({ ...row, translations: [{ name: row.name + '-' + locale }] }));
        } } } },
    });
    const en = await getNavigationCategories('en');
    assert.equal(coverageCalls, 0);
    assert.equal(en.length, 3);
    assert.equal(en[0].children[0].name, 'Ears');
    const fr = await getNavigationCategories('fr');
    assert.equal(coverageCalls, 1);
    assert.equal(fr.length, 2);
    assert.equal(fr[0].children[0].name, 'Ears-fr');
    assert.equal(fr[1].parent.slug, 'head-protection');
    assert.equal(fr[1].parent.name, 'Head-fr');
    assert.equal('translations' in fr[0], false);
    const es = await getNavigationCategories('es');
    assert.equal(coverageCalls, 2);
    assert.equal(es.length, 1);
    assert.equal(es[0].name, 'Head-es');
    assert.deepEqual(es[0].children, []);
});
function fixture() {
    const entries = new Map();
    let stale = false, productCalls = 0, solutionCalls = 0, fail = false, price = 12;
    const incrementalCache = {
        generateCacheKey: async (key) => key,
        get: async (key) => entries.has(key) ? { value: entries.get(key).value, isStale: stale } : null,
        set: async (key, value, options) => entries.set(key, { value, options }),
    };
    const data = loadTs('src/modules/home-new/lib/home-data.ts', {
        'next/cache': nextCache, '@/lib/home-cache': homeCache,
        '@/actions/collections': { getCollectionProducts: async (slug, limit, locale) => {
                assert.equal(slug, 'best-sellers');
                assert.equal(limit, 5);
                productCalls++;
                if (fail)
                    throw new Error('Simulated DB unavailable');
                return { collection: { name: 'Best sellers' }, products: [{ id: 'p1-' + locale, price }] };
            } },
        '@/lib/store-solution-cards': solutionCards(async locale => {
                solutionCalls++;
                if (fail)
                    throw new Error('Simulated DB unavailable');
                return Array.from({ length: 8 }, (_, i) => ({
                    id: 's' + (i + 1) + '-' + locale, title: 'Mining',
                    slug: i === 7 && locale === 'en' ? 'construction-site-ppe-solution' : 'guide-' + i,
                }));
            }),
    });
    async function render(fn) {
        const store = { route: '/', page: '/page', incrementalCache, isStaticGeneration: true };
        return workAsyncStorage.run(store, async () => {
            const result = await fn();
            await Promise.all(Object.values(store.pendingRevalidates || {}));
            return result;
        });
    }
    return { entries, data, render, incrementalCache, counts: () => ({ productCalls, solutionCalls }), setStale: value => { stale = value; }, setFail: value => { fail = value; }, setPrice: value => { price = value; } };
}
test('prebuilt locale homepages allow ISR to render again after publication expires their cache', async () => {
    await loadBindings();
    const routeInfo = file => getAppPageStaticInfo({
        pageFilePath: path.resolve('src/app/[locale]', file + '.tsx'),
        page: '/[locale]/' + file, pageType: 'app', nextConfig: {}, isDev: false,
    });
    const [layout, page] = await Promise.all([routeInfo('layout'), routeInfo('page')]);
    assert.ok(layout.generateStaticParams);
    assert.equal(page.config.dynamic, 'force-static');
    assert.equal(page.config.revalidate, 300);
    // With fallback disabled, Next 16 returns 404 on an explicit ISR cache miss.
    for (const segment of [layout, page]) assert.notEqual(segment.config?.dynamicParams, false);
});
test('public getters reuse successful Next cache entries, with independent 300 second tags', async () => {
    const f = fixture();
    for (let i = 0; i < 2; i++)
        await f.render(() => Promise.all([f.data.getHomeFeaturedProducts(), f.data.getHomeSolutions()]));
    assert.deepEqual(f.counts(), { productCalls: 1, solutionCalls: 1 });
    assert.deepEqual([...f.entries.values()].flatMap(e => e.options.tags).sort(), ['home-products', 'home-solutions']);
    assert.ok([...f.entries.values()].every(e => e.value.revalidate === 300));
});
test('home data caches each locale separately across renders', async () => {
    const f = fixture();
    for (const locale of ['en', 'fr', 'es', 'es', 'fr', 'en']) {
        const [collection, solutions] = await f.render(() => Promise.all([
            f.data.getHomeFeaturedProducts(locale), f.data.getHomeSolutions(locale),
        ]));
        assert.equal(collection.products[0].id, 'p1-' + locale);
        assert.equal(solutions.solutions.length, 5);
        assert.equal(solutions.solutions[0].id, 's1-' + locale);
        assert.equal(solutions.publishedPaths.has('/solutions/construction-site-ppe-solution'), locale === 'en');
        assert.equal(solutions.publishedPaths.has('/solutions/ppe-safety-equipment-for-mining-quarrying'), false);
    }
    assert.deepEqual(f.counts(), { productCalls: 3, solutionCalls: 3 });
});
test('a failed cold read rejects without storing null, and a later read recovers', async () => {
    const f = fixture();
    f.setFail(true);
    await assert.rejects(f.render(() => f.data.getHomeFeaturedProducts()), /DB unavailable/);
    assert.equal(f.entries.size, 0);
    f.setFail(false);
    assert.equal((await f.render(() => f.data.getHomeFeaturedProducts())).products[0].price, 12);
});
test('Next stale refresh failure retains the last successful price', async (t) => {
    const f = fixture();
    await f.render(() => f.data.getHomeFeaturedProducts());
    f.setStale(true);
    f.setFail(true);
    const expectedWarning = t.mock.method(console, 'error', () => { });
    const result = await f.render(() => f.data.getHomeFeaturedProducts());
    assert.equal(result.products[0].price, 12);
    assert.equal(expectedWarning.mock.callCount(), 1);
    assert.equal(JSON.parse([...f.entries.values()][0].value.data.body).products[0].price, 12);
    f.setFail(false);
    f.setPrice(17);
    assert.equal((await f.render(() => f.data.getHomeFeaturedProducts())).products[0].price, 17);
});
for (const section of ['products', 'solutions'])
    test(`${section} invalidation expires data immediately and invalidates homepage HTML`, async () => {
        const f = fixture();
        await f.render(() => Promise.all([f.data.getHomeFeaturedProducts(), f.data.getHomeSolutions()]));
        const store = { route: '/api/admin/test', page: '/api/admin/test/route', incrementalCache: f.incrementalCache };
        workAsyncStorage.run(store, () => homeCache.invalidateHomeCache(section));
        assert.ok(store.pendingRevalidatedTags.some(e => e.tag === `home-${section}` && e.profile?.expire === 0));
        for (const locale of ['en', 'fr', 'es']) assert.ok(store.pendingRevalidatedTags.some(e => e.tag === '_N_T_/' + locale));
        // Apply the invalidation tokens to the fixture cache, as a cache handler would.
        for (const [key, entry] of f.entries)
            if (entry.options.tags.includes(`home-${section}`))
                f.entries.delete(key);
        f.setPrice(29);
        const result = await f.render(() => Promise.all([f.data.getHomeFeaturedProducts(), f.data.getHomeSolutions()]));
        assert.deepEqual(f.counts(), section === 'products' ? { productCalls: 2, solutionCalls: 1 } : { productCalls: 1, solutionCalls: 2 });
        assert.equal(result[0].products[0].price, section === 'products' ? 29 : 12);
    });

test('Blog archives cache only valid pages per locale and restore dates across renders', async () => {
    const { render, entries, incrementalCache } = fixture();
    const reads = { counts: 0, pages: 0, solutions: 0 };
    const { getStoreSolutionCards } = solutionCards(async locale => {
        reads.solutions++;
        return [{ title: locale }];
    });
    const titles = { en: 'English', fr: 'Français', es: 'Español' };
    const data = loadTs('src/lib/store-blog-data.ts', {
        'server-only': {}, 'next/cache': nextCache, react: { cache: fn => fn },
        '@/lib/home-cache': homeCache, '@/i18n/revalidate': revalidation,
        '@/lib/store-blog-pagination': loadTs('src/lib/store-blog-pagination.ts', {}),
        '@/i18n/routing': routing, '@/lib/localized-content': localizedContent,
        '@/lib/prisma': { prisma: { blogPost: {
            async count({ where }) {
                reads.counts++;
                assert.equal(where.isPublished, true);
                if (where.translations) assert.equal(where.translations.some.status, 'PUBLISHED');
                return where.translations?.some.locale === 'fr' ? 1 : 13;
            },
            async findMany({ where, select, skip, take }) {
                reads.pages++;
                assert.equal(take, 12);
                assert.equal(where.isPublished, true);
                assert.equal(select.content, undefined);
                if (where.translations) assert.deepEqual(select.translations.where, where.translations.some);
                else assert.equal(select.translations, false);
                return [{
                    id: String(skip), title: 'English', excerpt: null, coverImage: null, slug: 'article',
                    createdAt: new Date('2026-01-01'), publishedAt: skip ? null : new Date('2026-02-01'),
                    translations: where.translations ? [{ title: titles[where.translations.some.locale], excerpt: null }] : undefined,
                }];
            },
        } } },
    });
    assert.deepEqual(await render(() => data.getBlogPageLocales(1)), ['en', 'fr', 'es']);
    assert.equal(reads.counts, 0);
    for (const page of [2, 99, Number.MAX_SAFE_INTEGER]) {
        assert.equal(await render(() => data.getPublishedBlogPage('fr', page)), null);
    }
    assert.deepEqual(reads, { counts: 1, pages: 0, solutions: 0 });
    assert.equal(entries.size, 1);
    for (const [locale, page] of [['en', 1], ['en', 2], ['fr', 1], ['es', 1], ['es', 2], ['en', 1], ['fr', 1], ['es', 2], ['en', 2]]) {
        const [listing, solutions] = await render(() => Promise.all([
            data.getPublishedBlogPage(locale, page), getStoreSolutionCards(locale),
        ]));
        assert.equal(listing.posts[0].title, titles[locale]);
        assert.equal(listing.posts[0].id, page === 2 ? '12' : '0');
        assert.equal(listing.posts[0].date.toISOString().slice(0, 10), page === 2 ? '2026-01-01' : '2026-02-01');
        assert.equal(solutions[0].title, locale);
    }
    assert.deepEqual(await render(() => data.getBlogPageLocales(2)), ['en', 'es']);
    assert.deepEqual(await render(() => data.getBlogPageLocales(3)), ['en']);
    assert.deepEqual(reads, { counts: 3, pages: 5, solutions: 3 });
    const tags = [...entries.values()].map(entry => entry.options.tags[0]);
    assert.equal(tags.filter(tag => tag === 'published-blog-posts').length, 8);
    assert.equal(tags.filter(tag => tag === 'home-solutions').length, 3);
    const store = { route: '/api/test', page: '/api/test/route', incrementalCache };
    workAsyncStorage.run(store, () => revalidation.revalidateStorefrontPath('/blog', undefined, 'es'));
    assert.ok(store.pendingRevalidatedTags.some(e => e.tag === 'published-blog-posts' && e.profile?.expire === 0));
    assert.ok(store.pendingRevalidatedTags.some(e => e.tag === 'published-es-paths' && e.profile?.expire === 0));
    assert.ok(!store.pendingRevalidatedTags.some(e => e.tag === 'published-fr-paths'));
    for (const locale of ['en', 'fr', 'es']) assert.ok(store.pendingRevalidatedTags.some(e => e.tag === '_N_T_/' + locale + '/blog'));
});

test('blog details load only the requested body and published alternate locale codes', async () => {
    const source = { slug: 'guide', isPublished: true };
    const alternates = { where: { locale: { in: ['fr', 'es'] }, status: 'PUBLISHED' }, select: { locale: true } };
    const post = { ...source, title: 'Guide', translations: [{ locale: 'es' }] };
    const { getBlogPostBySlug } = loadTs('src/actions/blog.ts', {
        '@/i18n/routing': routing, '@/lib/localized-content': localizedContent,
        '@/lib/prisma': { prisma: {
            blogPost: { async findFirst({ where, include }) {
                assert.deepEqual(where, source);
                assert.deepEqual(include.translations, alternates);
                return { ...post, content: { body: 'English' } };
            } },
            blogPostTranslation: { async findFirst({ where, select }) {
                assert.deepEqual(where.blogPost, source);
                assert.equal(where.status, 'PUBLISHED');
                assert.equal(select.content, true);
                assert.equal(select.blogPost.omit.content, true);
                assert.deepEqual(select.blogPost.include.translations, alternates);
                return where.locale === 'es' ? { blogPost: post, title: 'Guía', content: { body: 'Español' } } : null;
            } },
        } },
    });
    const english = await getBlogPostBySlug('guide', 'en');
    assert.deepEqual(english.availableLocales, ['en', 'es']);
    assert.equal(english.content.body, 'English');
    const spanish = await getBlogPostBySlug('guide', 'es');
    assert.deepEqual(spanish.availableLocales, ['en', 'es']);
    assert.equal(spanish.title, 'Guía');
    assert.equal(spanish.content.body, 'Español');
    assert.equal(await getBlogPostBySlug('guide', 'fr'), null);
});
