// Execute real case actions against a transaction double, never the shared DB.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const nodeRequire = createRequire(import.meta.url)
const { Prisma } = nodeRequire('@prisma/client')
const state = { authorized: true, writes: 0, transactions: 0, race: false, rows: [], invalidations: [], reads: [] }
const translationsMatching = (row, where) => (row.translations ?? []).filter((item) =>
  Object.entries(where).every(([key, value]) => item[key] === value))
const selected = (row, select) => row && Object.fromEntries(Object.entries(select).filter(([, fields]) => fields).map(([key, fields]) => [
  key, key === 'translations' ? translationsMatching(row, fields.where).map((item) => selected(item, fields.select)) : row[key],
]))
const matches = (row, where) => (!where.id || row.id === where.id) && (!where.slug || row.slug === where.slug)
  && (!where.status || row.status === where.status)
  && (!where.translations || translationsMatching(row, where.translations.some).length > 0)
  && (where.publicationApproved === undefined || row.publicationApproved === where.publicationApproved)
  && (!where.publishedAt || (row.publishedAt && row.publishedAt <= where.publishedAt.lte))
const db = {
  caseStudy: {
    create: async ({ data, select }) => {
      if (state.rows.some((row) => row.slug === data.slug)) {
        throw new Prisma.PrismaClientKnownRequestError('Duplicate slug', { code: 'P2002', clientVersion: 'test' })
      }
      const row = { id: `c${String(state.rows.length + 1).padStart(24, '0')}`, version: 1, createdAt: new Date(), updatedAt: new Date(), ...data }
      state.rows.push(row)
      state.writes++
      return selected(row, select)
    },
    findUnique: async ({ where, select }) => {
      state.reads.push({ where, select })
      const row = state.rows.find((entry) => matches(entry, where))
      return select ? selected(row, select) : row
    },
    findFirst: async ({ where, select }) => {
      state.reads.push({ where, select })
      return selected(state.rows.find((row) => matches(row, where)), select)
    },
    findMany: async ({ where = {}, select }) => {
      state.reads.push({ where, select })
      return state.rows.filter((row) => matches(row, where)).map((row) => select ? selected(row, select) : row)
    },
    updateMany: async ({ where, data }) => {
      const row = state.rows.find((entry) => entry.id === where.id && entry.version === where.version)
      if (!row || state.race) return { count: 0 }
      if (state.rows.some((entry) => entry.id !== row.id && entry.slug === data.slug)) {
        throw new Prisma.PrismaClientKnownRequestError('Duplicate slug', { code: 'P2002', clientVersion: 'test' })
      }
      Object.assign(row, data, { version: row.version + data.version.increment })
      state.writes++
      return { count: 1 }
    },
  },
  $transaction: async (work) => {
    state.transactions++
    const backup = structuredClone(state)
    try { return await work(db) } catch (error) { Object.assign(state, backup); throw error }
  },
}
const built = await build({
  stdin: {
    contents: 'export { saveCaseStudy } from "./src/actions/admin/cases"; export { emptyCaseInput } from "./src/lib/cases/types"; export { listPublishedCases, listPublishedCaseCards, getPublishedCase, getAdminCase } from "./src/lib/cases/data";',
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
  plugins: [{ name: 'case-boundary-isolation', setup(plugin) {
    plugin.onResolve({ filter: /^@\/lib\/prisma$/ }, () => ({ path: 'db', namespace: 'mock' }))
    plugin.onResolve({ filter: /^@\/lib\/auth-utils$/ }, () => ({ path: 'auth', namespace: 'mock' }))
    plugin.onResolve({ filter: /^next\/cache$/ }, () => ({ path: 'cache', namespace: 'mock' }))
    plugin.onResolve({ filter: /^server-only$/ }, () => ({ path: 'server-only', namespace: 'mock' }))
    plugin.onResolve({ filter: /^@\/lib\/french-publication$/ }, () => ({ path: 'publication', namespace: 'mock' }))
    plugin.onResolve({ filter: /indexnow|r2|email|pusher/i }, () => { throw new Error('Cases must not invoke external mutation hooks') })
    plugin.onResolve({ filter: /^case-test-state$/ }, () => ({ path: 'case-test-state', external: true }))
    plugin.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
      loader: 'js', resolveDir: process.cwd(),
      contents: path === 'publication' ? 'export async function watchFrenchPublication(){return async () => {}}'
        : path === 'server-only' ? '' : path === 'db'
        ? 'export const prisma = require("case-test-state").db;'
        : path === 'auth'
          ? 'export async function requireAdmin() { if (!require("case-test-state").state.authorized) throw new Error("Denied"); return { id: "test-admin" }; }'
          : 'export function revalidatePath(path) { require("case-test-state").state.invalidations.push(path); } export const revalidateTag = revalidatePath;',
    }))
  } }],
})
const bundledModule = { exports: {} }
new Function('require', 'module', 'exports', built.outputFiles[0].text)(
  (name) => name === 'case-test-state' ? { state, db } : nodeRequire(name), bundledModule, bundledModule.exports,
)
const { saveCaseStudy, emptyCaseInput, listPublishedCases, listPublishedCaseCards, getPublishedCase, getAdminCase } = bundledModule.exports
const input = {
  ...emptyCaseInput(), title: 'Confirmed procurement record', slug: 'confirmed-procurement-record',
  summary: 'A source-backed PPE order.', country: 'South Africa', industry: 'Mining', cooperationDate: '2026-08-02',
  procurement: [{ name: 'Safety helmets', quantity: 500, unit: 'pieces', note: 'Blue logo' }],
  sections: [{ title: 'Procurement context', body: 'Documented sample review.' }], privateNotes: 'PRIVATE_REVIEW_MARKER',
}
const privateImage = `/api/admin/case-images/c${'9'.repeat(24)}/${'a'.repeat(64)}.png`
const privateInput = { ...input, coverImage: privateImage, coverAlt: 'Private original', gallery: [{ url: privateImage, alt: 'Private original', caption: 'Draft evidence' }] }
state.authorized = false
await assert.rejects(saveCaseStudy(input), /Denied/)
assert.equal(state.transactions, 0)
state.authorized = true
assert.equal((await saveCaseStudy({ ...input, cooperationDate: '2026-02-30' })).success, false)
assert.equal((await saveCaseStudy({ ...input, procurement: [{ ...input.procurement[0], quantity: -1 }] })).success, false)
assert.equal((await saveCaseStudy({ ...input, relatedLinks: [{ label: 'Unsafe', href: 'javascript:alert(1)' }] })).success, false)
assert.equal((await saveCaseStudy(privateInput)).success, false, 'Private refs require an existing case')
assert.equal((await saveCaseStudy({ ...privateInput, status: 'PUBLISHED', publicationApproved: true })).success, false, 'Private images cannot be published')
assert.equal(state.transactions, 0)

const created = await saveCaseStudy({ ...input, status: 'PUBLISHED', publicationApproved: false })
assert.equal(created.success, true)
assert.equal(state.rows[0].status, 'PUBLISHED', 'First submit respects the selected Published status')
assert.equal(state.rows[0].publicationApproved, true, 'Legacy eligibility follows status without an approval checkbox')
assert.ok(state.rows[0].publishedAt instanceof Date)
assert.equal((await getPublishedCase(input.slug)).id, created.id, 'A newly published case is immediately publicly eligible')
assert.equal(state.rows[0].privateNotes, input.privateNotes)
assert.equal((await saveCaseStudy(input)).success, false, 'Duplicate slug rejected')
assert.equal(state.rows.length, 1)
const transactionsBeforePrivate = state.transactions
assert.equal((await saveCaseStudy(privateInput, created.id, 1)).success, false, 'Cross-case image references rejected')
assert.equal(state.transactions, transactionsBeforePrivate, 'Foreign private images rejected before DB access')
const ownPrivateImage = privateImage.replace(`c${'9'.repeat(24)}`, created.id)
const ownPrivate = { ...privateInput, coverImage: ownPrivateImage, gallery: [{ ...privateInput.gallery[0], url: ownPrivateImage }] }

assert.equal((await saveCaseStudy(input, created.id)).success, false, 'Version required')
assert.equal((await saveCaseStudy(input, 'missing-id', 1)).success, false)
const saved = await saveCaseStudy(ownPrivate, created.id, 1)
assert.equal(saved.success, true)
assert.equal(saved.version, 2)
assert.equal(state.rows[0].gallery[0].url, ownPrivateImage, 'Same-case draft images survive a save')
assert.equal(state.rows[0].publicationApproved, false, 'Returning to draft clears the compatibility flag')
assert.equal(state.rows[0].publishedAt, null)
assert.equal((await saveCaseStudy({ ...ownPrivate, status: 'PUBLISHED', publicationApproved: true }, created.id, 2)).success, false)
assert.equal((await saveCaseStudy(input, created.id, 1)).success, false, 'Stale editor rejected')
state.race = true
assert.equal((await saveCaseStudy(input, created.id, 2)).success, false, 'Atomic update prevents a race')
state.race = false
assert.equal(state.rows[0].version, 2)

const published = await saveCaseStudy({ ...input, status: 'PUBLISHED' }, created.id, 2)
assert.equal(published.success, true)
assert.equal(state.rows[0].status, 'PUBLISHED')
assert.ok(state.rows[0].publishedAt instanceof Date)
assert.equal(state.rows[0].publicationApproved, true)
const withdrawn = await saveCaseStudy(input, created.id, 3)
assert.equal(withdrawn.success, true)
assert.equal(state.rows[0].status, 'DRAFT')
assert.equal(state.rows[0].publishedAt, null)
assert.equal(state.rows[0].publicationApproved, false)
assert.ok(['/en/cases', '/fr/cases'].every(path => state.invalidations.includes(path)))
assert.ok(state.invalidations.includes('/sitemap.xml'))
assert.ok(state.invalidations.includes('published-fr-paths'))

// A first submission can go live before optional content is completed.
const minimalCreated = await saveCaseStudy({ ...emptyCaseInput(), title: 'Finish content later', slug: 'finish-content-later', status: 'PUBLISHED' })
assert.equal(minimalCreated.success, true)
const minimalPublic = await getPublishedCase('finish-content-later')
assert.equal(minimalPublic.id, minimalCreated.id)
assert.equal(minimalPublic.summary, '')
assert.deepEqual(minimalPublic.sections, [])
const defaultDraft = await saveCaseStudy({ ...emptyCaseInput(), title: 'Default draft', slug: 'default-draft', publicationApproved: true })
const defaultDraftRow = state.rows.find(row => row.id === defaultDraft.id)
assert.equal(defaultDraftRow.status, 'DRAFT')
assert.equal(defaultDraftRow.publicationApproved, false, 'Clients cannot make a draft eligible with the legacy flag')
assert.equal(defaultDraftRow.publishedAt, null)
assert.equal(await getPublishedCase('default-draft'), null)
const autoAltCreated = await saveCaseStudy({
  ...emptyCaseInput(), title: 'Upload then publish', slug: 'upload-then-publish', status: 'PUBLISHED',
  coverImage: '/cases/cover.png', coverAlt: '', gallery: [{ url: '/cases/detail.png', alt: '  ', caption: '' }],
})
assert.equal(autoAltCreated.success, true)
const autoAltPublic = await getPublishedCase('upload-then-publish')
assert.equal(autoAltPublic.coverAlt, 'Upload then publish — cover image')
assert.equal(autoAltPublic.gallery[0].alt, 'Upload then publish — image 1')

// An outdated editor may have loaded the current version while stripping newly
// added JSON fields. Version locking alone must not allow that metadata loss.
const layoutInput = {
  ...input, slug: 'contextual-layout-record',
  sections: [
    { key: 'visit', title: 'Buyer visit', body: 'Recorded sample review.' },
    { key: 'packing', title: 'Packing', body: 'Recorded packing progress.' },
  ],
  gallery: [
    { url: '/cases/visit.png', alt: 'Buyer visit', caption: 'Original visit', placement: 'section:visit' },
    { url: '/cases/packing.png', alt: 'Packing', caption: 'Original packing', placement: 'section:packing' },
  ],
}
const layoutCreated = await saveCaseStudy(layoutInput)
assert.equal(layoutCreated.success, true)
const layoutRecord = state.rows.find((row) => row.id === layoutCreated.id)
assert.ok(layoutRecord)
const writesBeforeOmission = state.writes
const invalidationsBeforeOmission = state.invalidations.length
const metadataSnapshot = structuredClone({ sections: layoutRecord.sections, gallery: layoutRecord.gallery })
const omittedLayout = {
  ...layoutInput,
  sections: layoutInput.sections.map(({ title, body }) => ({ title, body })),
  gallery: layoutInput.gallery.map(({ url, alt, caption }) => ({ url, alt, caption })),
}
const omittedResult = await saveCaseStudy(omittedLayout, layoutCreated.id, 1)
assert.equal(omittedResult.success, false, 'Old editor metadata omissions are rejected')
assert.match(omittedResult.reason, /Reload the case before saving/)
assert.deepEqual(Object.keys(omittedResult.errors), ['sections.0.key', 'sections.1.key', 'gallery.0.placement', 'gallery.1.placement'])
assert.equal(state.writes, writesBeforeOmission, 'Missing layout metadata does not reach updateMany')
assert.equal(state.invalidations.length, invalidationsBeforeOmission, 'Rejected layout does not invalidate routes')
assert.equal(layoutRecord.version, 1)
assert.deepEqual({ sections: layoutRecord.sections, gallery: layoutRecord.gallery }, metadataSnapshot)
const omittedGallery = await saveCaseStudy({ ...layoutInput, gallery: omittedLayout.gallery }, layoutCreated.id, 1)
assert.equal(omittedGallery.success, false, 'Retained gallery URLs require explicit layout information')
assert.deepEqual(Object.keys(omittedGallery.errors), ['gallery.0.placement', 'gallery.1.placement'])
assert.equal(state.writes, writesBeforeOmission)

const rearrangedLayout = {
  ...layoutInput,
  sections: [...layoutInput.sections].reverse().map((section) => ({ ...section, title: `Updated ${section.title}`, body: `Updated ${section.body}` })),
  gallery: [...layoutInput.gallery].reverse(),
}
assert.equal((await saveCaseStudy(rearrangedLayout, layoutCreated.id, 1)).success, true, 'Stable keys support reorder and rename')
const removedSection = {
  ...rearrangedLayout,
  sections: rearrangedLayout.sections.filter(({ key }) => key !== 'visit'),
  gallery: rearrangedLayout.gallery.map((image) => ({ ...image, placement: image.placement === 'section:visit' ? '' : image.placement })),
}
assert.equal((await saveCaseStudy(removedSection, layoutCreated.id, 2)).success, true, 'Explicit deletion and image unassignment remain available')
assert.equal(layoutRecord.version, 3)
assert.equal(layoutRecord.gallery.find(({ url }) => url === '/cases/visit.png').placement, '')

// New reading fields must survive the real validated save/projection path.
// A current-version payload from an older editor cannot erase them by omission.
const readingInput = {
  ...layoutInput, slug: 'document-and-product-link-record',
  procurement: input.procurement.map((item) => ({ ...item, href: '/categories/head-protection' })),
  gallery: layoutInput.gallery.map((image, index) => ({ ...image, kind: index === 0 ? 'document' : 'photo' })),
}
const readingCreated = await saveCaseStudy(readingInput)
assert.equal(readingCreated.success, true)
const readingReopened = await getAdminCase(readingCreated.id)
assert.equal(readingReopened.procurement[0].href, '/categories/head-protection', 'Admin reopen retains procurement href')
assert.equal(readingReopened.gallery[0].kind, 'document', 'Admin reopen retains document kind')
const readingPublished = await saveCaseStudy({ ...readingInput, status: 'PUBLISHED', publicationApproved: true }, readingCreated.id, 1)
assert.equal(readingPublished.success, true)
const readingPublic = await getPublishedCase(readingInput.slug)
assert.equal(readingPublic.procurement[0].href, '/categories/head-protection', 'Public projection retains procurement href')
assert.equal(readingPublic.gallery[0].kind, 'document', 'Public projection retains document kind')
assert.equal('privateNotes' in readingPublic, false)
const oldReadingPayload = {
  ...readingInput,
  procurement: readingInput.procurement.map(({ name, quantity, unit, note }) => ({ name, quantity, unit, note })),
  gallery: readingInput.gallery.map(({ url, alt, caption, placement }) => ({ url, alt, caption, placement })),
}
const readingWrites = state.writes
const readingInvalidations = state.invalidations.length
const readingSnapshot = structuredClone(state.rows.find(({ id }) => id === readingCreated.id))
const readingOmitted = await saveCaseStudy(oldReadingPayload, readingCreated.id, 2)
assert.equal(readingOmitted.success, false)
assert.deepEqual(Object.keys(readingOmitted.errors), ['gallery.0.kind', 'gallery.1.kind', 'procurement.0.href'])
assert.equal(state.writes, readingWrites, 'Reading-field omissions do not reach updateMany')
assert.equal(state.invalidations.length, readingInvalidations, 'Reading-field omissions do not invalidate routes')
assert.deepEqual(state.rows.find(({ id }) => id === readingCreated.id), readingSnapshot)
const changedReading = {
  ...readingInput, status: 'PUBLISHED', publicationApproved: true,
  procurement: readingInput.procurement.map((item) => ({ ...item, href: '' })),
  gallery: [...readingInput.gallery].reverse().map((image) => ({ ...image, kind: 'photo' })),
}
assert.equal((await saveCaseStudy(changedReading, readingCreated.id, 2)).success, true, 'Explicit unlink and role change remain available after gallery reorder')
const changedPublic = await getPublishedCase(readingInput.slug)
assert.equal(changedPublic.procurement[0].href, '')
assert.equal(changedPublic.gallery[1].kind, 'photo')
assert.equal(changedPublic.gallery[1].url, readingInput.gallery[0].url)

// Read boundaries: real query predicates, not a hand-written public fallback.
const now = new Date()
const baseRecord = { ...input, version: 1, createdAt: now, updatedAt: now, cooperationDate: new Date('2026-08-02'), publicationApproved: true, publishedAt: new Date(now.getTime() - 1000) }
state.rows = [
  { ...baseRecord, id: 'draft', slug: 'draft', status: 'DRAFT', publishedAt: null },
  { ...baseRecord, id: 'published', slug: 'published', status: 'PUBLISHED' },
  { ...baseRecord, id: 'unapproved', slug: 'unapproved', status: 'PUBLISHED', publicationApproved: false },
  { ...baseRecord, id: 'future', slug: 'future', status: 'PUBLISHED', publishedAt: new Date(now.getTime() + 60000) },
  { ...baseRecord, id: 'archived', slug: 'archived', status: 'ARCHIVED' },
  { ...baseRecord, id: 'private-published', slug: 'private-published', status: 'PUBLISHED', coverImage: privateImage, coverAlt: 'Private original' },
]
state.authorized = false
const publicCases = await listPublishedCases()
assert.deepEqual(publicCases.map((entry) => entry.slug), ['published'])
assert.equal('privateNotes' in publicCases[0], false)
assert.equal('publicationApproved' in publicCases[0], false)
assert.equal('status' in publicCases[0], false)
assert.equal(state.reads.at(-1).select.privateNotes, undefined)
for (const slug of ['draft', 'unapproved', 'future', 'archived', 'private-published']) assert.equal(await getPublishedCase(slug), null)
assert.equal((await getPublishedCase('published')).id, 'published')
const publicRecord = state.rows.find((row) => row.slug === 'published')
const translated = { ...baseRecord, locale: 'fr', status: 'DRAFT', title: 'Étude de cas', summary: '' }
publicRecord.translations = [translated]
assert.equal(await getPublishedCase('published', 'fr'), null)
assert.deepEqual(await listPublishedCases('fr'), [])
assert.deepEqual((await getPublishedCase('published')).availableLocales, ['en'])
translated.status = 'PUBLISHED'
assert.equal((await getPublishedCase('published')).title, baseRecord.title)
assert.deepEqual((await getPublishedCase('published')).availableLocales, ['en', 'fr'])
const frCase = await getPublishedCase('published', 'fr')
assert.equal(frCase.title, 'Étude de cas')
assert.equal(frCase.summary, '', 'An empty French field never falls back to the English source')
assert.deepEqual((await listPublishedCases('fr')).map((row) => row.slug), ['published'])
assert.deepEqual((await listPublishedCaseCards('en')).map((row) => row.slug), ['published'])
assert.equal(state.reads.at(-1).select.translations, false)
for (const unused of ['sections', 'timeline', 'privateNotes', 'buyerProfile']) {
  assert.equal(state.reads.at(-1).select[unused], undefined)
}
assert.equal(state.reads.at(-1).select.gallery, true)
const gallery = publicRecord.gallery
publicRecord.gallery = [{ url: privateImage, alt: 'Private file', caption: '' }]
assert.deepEqual(await listPublishedCaseCards('en'), [])
assert.deepEqual(await listPublishedCaseCards('fr'), [])
publicRecord.gallery = gallery
assert.deepEqual((await listPublishedCases('en'))[0].availableLocales, ['en', 'fr'])
assert.equal((await listPublishedCaseCards('fr'))[0].title, 'Étude de cas')
assert.equal(state.reads.at(-1).select.translations.select.sections, undefined)
assert.equal(state.reads.at(-1).select.translations.select.gallery, true)
translated.status = 'DRAFT'
assert.deepEqual(await listPublishedCaseCards('fr'), [])
translated.status = 'PUBLISHED'
translated.gallery = [{ url: privateImage, alt: 'Document non publié', caption: '' }]
assert.deepEqual(await listPublishedCaseCards('fr'), [])
publicRecord.publicationApproved = false
assert.deepEqual(await listPublishedCaseCards('en'), [])
publicRecord.publicationApproved = true
assert.equal(await getPublishedCase('published', 'fr'), null)
assert.deepEqual((await getPublishedCase('published')).availableLocales, ['en'], 'A translation with private media is never advertised')
const readCount = state.reads.length
await assert.rejects(getAdminCase('draft'), /Denied/)
assert.equal(state.reads.length, readCount, 'Unauthorized private reads do not reach the database')
state.authorized = true
assert.equal((await getAdminCase('draft')).privateNotes, input.privateNotes)
process.stdout.write('PASS: real case actions/read queries; one-submit first-save publication and legacy flag normalization, technical validation, authorization, duplicate slug, optimistic race/layout guards, public projection, publish/withdraw and invalidation verified with mocks. No database or storage contacted.\n')
