import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import test from 'node:test'
import { PrismaClient } from '@prisma/client'
import { build } from 'esbuild'

const url = process.env.MAILBOX_TEST_DATABASE_URL || process.env.COMMERCE_TEST_DATABASE_URL

test('ordinary English form saves keep retained section, image and attribute IDs and their published French content', { skip: !url }, async () => {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname))
  const db = new PrismaClient({ datasourceUrl: url })
  const require = createRequire(import.meta.url)
  const slug = 'reviewed-' + randomUUID()
  const mocks = {
    '@/lib/prisma': 'export const prisma = require("fixture")',
    '@/lib/auth-utils': 'export async function requireAdmin(){}',
    '@/lib/french-publication': 'export async function watchFrenchPublication(){return async () => {}}',
    '@/lib/embeddings': 'export function buildProductEmbeddingText(){};export async function generateEmbedding(){}',
    'next/cache': 'export function revalidatePath(){}; export function revalidateTag(){}',
    'next/server': 'export function after(){}',
    'server-only': '',
    'next/navigation': 'export function redirect(){throw new Error("SAVED")}; export function unstable_rethrow(){}',
  }
  const bundle = await build({
    stdin: { contents: 'export {getProductBySlug,updateProduct} from "./src/actions/products";export {updateSolution} from "./src/actions/solutions";export {resolveCommerceItems} from "./src/lib/commerce-catalog"', resolveDir: process.cwd() },
    bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
    plugins: [{ name: 'isolated-english-admin', setup(plugin) {
      plugin.onResolve({ filter: /^fixture$/ }, ({ path }) => ({ path, external: true }))
      plugin.onResolve({ filter: /.*/ }, ({ path }) => path in mocks ? { path, namespace: 'mock' } : undefined)
      plugin.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: mocks[path], loader: 'js' }))
    } }],
  })
  const actionModule = { exports: {} }
  new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(actionModule, actionModule.exports, name => name === 'fixture' ? db : require(name))
  const { getProductBySlug, updateProduct, updateSolution, resolveCommerceItems } = actionModule.exports
  const localized = { locale: 'fr', status: 'PUBLISHED' }
  try {
    const attr = await db.attribute.create({ data: { name: 'Lining', code: slug, type: 'TEXT' } })
    const product = await db.product.create({ data: { name: 'Gloves', slug, price: 10,
      translations: { create: { ...localized, name: 'Gants' } },
      images: { create: ['/red.jpg', '/unused.jpg'].map(url => ({ url, alt: 'Photo', translations: { create: { ...localized, alt: 'Photo rouge' } } })) },
      attributeValues: { create: { attributeId: attr.id, textValue: 'Cotton', translations: { create: { ...localized, textValue: 'Coton' } } } },
    }, include: { images: true, attributeValues: true } })
    const form = new FormData()
    for (const [key, value] of Object.entries({ name: 'Edited gloves', slug, price: '12', description: '', isActive: 'true',
      images: JSON.stringify([{ url: '/blue.jpg', alt: 'Blue' }, { url: '/red.jpg', alt: 'Red' }]), attributeValues: JSON.stringify({ [attr.id]: 'Cotton' }),
    })) form.set(key, value)
    await assert.rejects(updateProduct(product.id, {}, form), /SAVED/)
    const retainedImage = await db.productImage.findUniqueOrThrow({ where: { id: product.images.find(i => i.url === '/red.jpg').id }, include: { translations: true } })
    assert.equal(retainedImage.sortOrder, 1)
    assert.equal(retainedImage.alt, 'Red')
    assert.equal(retainedImage.translations[0].alt, 'Photo rouge')
    assert.equal(retainedImage.translations[0].status, 'PUBLISHED')
    assert.equal(await db.productImage.count({ where: { id: product.images.find(i => i.url === '/unused.jpg').id } }), 0)
    const value = await db.productAttributeValue.findUniqueOrThrow({ where: { id: product.attributeValues[0].id }, include: { translations: true } })
    assert.equal(value.translations[0].textValue, 'Coton')
    assert.equal(value.translations[0].status, 'PUBLISHED')

    const variant = await db.productVariant.create({ data: { productId: product.id, name: 'Large', sku: slug + '-L', price: 16, stock: 2 } })
    const unavailable = await getProductBySlug(slug, 'fr')
    assert.deepEqual(unavailable.variants, [])
    assert.equal(unavailable.requiresVariantSelection, true)
    assert.equal((await getProductBySlug(slug, 'en')).variants.length, 1)
    const request = { productId: product.id, quantity: 1 }
    await assert.rejects(resolveCommerceItems([request], 'fr'))
    await assert.rejects(resolveCommerceItems([{ ...request, variantId: variant.id }], 'fr'))
    await db.productVariantTranslation.create({ data: { ...localized, productVariantId: variant.id, name: 'Grande taille' } })
    assert.deepEqual((await getProductBySlug(slug, 'fr')).variants.map(v => v.id), [variant.id])
    await assert.rejects(resolveCommerceItems([request], 'fr'), 'a published variant cannot be bypassed with its parent')
    const [resolved] = await resolveCommerceItems([{ ...request, variantId: variant.id }], 'fr')
    assert.deepEqual([resolved.name, resolved.variantId, resolved.price], ['Grande taille', variant.id, 16])

    const solution = await db.solution.create({ data: { id: slug, slug, title: 'Solution',
      sections: { create: ['kept', 'removed'].map(key => ({ id: slug + key, key, type: 'paragraphs', sort: 0, data: { paragraphs: ['Text'] },
        translations: { create: { ...localized, title: 'Titre', data: { paragraphs: ['Texte'] } } } })) },
    } })
    const sections = [{ key: 'kept', type: 'paragraphs', title: 'Edited title', sort: 2, data: { paragraphs: ['Text'] } }]
    const solutionForm = new FormData()
    for (const [key, value] of Object.entries({ title: 'Updated solution', slug, isActive: 'true', usageScenes: 'mining', sections: JSON.stringify(sections) })) {
      solutionForm.set(key, value)
    }
    await assert.rejects(updateSolution(solution.id, {}, solutionForm), /SAVED/)
    const section = await db.solutionSection.findUniqueOrThrow({ where: { id: slug + 'kept' }, include: { translations: true } })
    assert.equal(section.title, 'Edited title')
    assert.deepEqual(section.translations[0].data, { paragraphs: ['Texte'] })
    assert.equal(section.translations[0].status, 'PUBLISHED')
    assert.equal(await db.solutionSection.count({ where: { id: slug + 'removed' } }), 0)
  } finally {
    await db.product.deleteMany({ where: { slug } })
    await db.attribute.deleteMany({ where: { code: slug } })
    await db.solution.deleteMany({ where: { id: slug } })
    await db.$disconnect()
  }
})
