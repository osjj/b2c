import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { PrismaClient } from '@prisma/client'
import { readFrenchEditor, writeFrenchEditor } from '../src/lib/i18n/french-editor'
import { getStorefrontVisibleProductSpecifications } from '../src/lib/product-specification-visibility'

const url = process.env.MAILBOX_TEST_DATABASE_URL || process.env.COMMERCE_TEST_DATABASE_URL

test('editing a historical French title preserves private rows while storefront omits them', async () => {
  const updatedAt = new Date('2026-01-01T00:00:00Z')
  const specifications = [{ name: 'Matière', value: 'Coton' }, { name: 'Identifiant de l’offre', value: '12345' }]
  let saved: unknown
  const tx = {
    product: { findUnique: async () => ({
      name: 'Gloves', slug: 'gloves', images: [], variants: [],
      specifications: [{ name: 'Material', value: 'Cotton' }, { name: 'Offer ID', value: '12345' }],
      translations: [{ name: 'Gants', status: 'PUBLISHED', updatedAt, specifications }],
    }) },
    productTranslation: { upsert: async ({ update }: { update: { specifications: unknown } }) => {
      saved = update.specifications
    } },
  } as unknown as Parameters<typeof writeFrenchEditor>[0]
  await writeFrenchEditor(tx, 'product', 'gloves', {
    fields: { name: 'Gants en coton' }, status: 'PUBLISHED', expectedUpdatedAt: updatedAt.toISOString(),
  })
  assert.deepEqual(saved, specifications)
  assert.deepEqual(getStorefrontVisibleProductSpecifications(saved), [specifications[0]])
})

test('French editor saves public fields and owned children, rejecting stale, unrelated and structurally changed input', { skip: !url }, async () => {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url!).hostname))
  const db = new PrismaClient({ datasourceUrl: url })
  try {
    const rollback = new Error('rollback editor fixture')
    await assert.rejects(db.$transaction(async tx => {
      const slug = randomUUID()
      const source = [{ key: 'material', name: 'Material', value: 'Cotton' }, { key: 'cost', name: 'Cost', value: 'private-price' }]
      const product = await tx.product.create({ data: { name: 'Gloves', slug, price: 10, specifications: source,
        images: { create: { url: '/gloves.jpg', alt: 'Gloves' } },
        variants: { create: { name: 'Red', sku: slug, price: 10, options: { Color: 'Red' } } },
      }, include: { images: true, variants: true } })
      const id = product.id
      const empty = await readFrenchEditor(tx, 'product', id)
      assert.equal(empty.status, null)
      assert.equal(empty.fields[0].source, 'Gloves')
      assert.doesNotMatch(JSON.stringify(empty), /private-price/)
      const imageKey = 'image:' + product.images[0].id + ':alt'
      const variant = 'variant:' + product.variants[0].id + ':'
      const fields = { name: 'Gants', specifications: JSON.stringify([{ key: 'material', name: 'Matière', value: 'Coton' }]),
        [imageKey]: 'Gants rouges', [variant + 'name']: 'Rouge', [variant + 'options']: JSON.stringify({ Color: 'Rouge' }) }
      const input = { fields, status: 'DRAFT' as const, expectedUpdatedAt: null }
      await writeFrenchEditor(tx, 'product', id, input)
      const saved = await readFrenchEditor(tx, 'product', id)
      assert.equal(saved.status, 'DRAFT')
      assert.equal(saved.fields.find(f => f.key === imageKey)?.value, 'Gants rouges')
      assert.equal(saved.fields.find(f => f.key === variant + 'name')?.value, 'Rouge')
      await assert.rejects(writeFrenchEditor(tx, 'product', id, input), /重新载入/)
      const edit = { ...input, expectedUpdatedAt: saved.updatedAt }
      await assert.rejects(writeFrenchEditor(tx, 'product', id, { ...edit, fields: { ...fields, ['image:foreign:alt']: 'test' } }), /字段/)
      await assert.rejects(writeFrenchEditor(tx, 'product', id, { ...edit, fields: { ...fields, specifications: JSON.stringify([{ key: 'changed', name: 'Matière', value: 'Coton' }]) } }), /结构/)
      const english = await tx.product.findUniqueOrThrow({ where: { id }, select: { name: true, specifications: true } })
      assert.deepEqual(english, { name: 'Gloves', specifications: source })
      throw rollback
    }), error => error === rollback)
  } finally { await db.$disconnect() }
})
