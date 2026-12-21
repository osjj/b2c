import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { PrismaClient } from '@prisma/client'
import { translateFrenchFields, translateLocalizedFields, sameFrenchStructure } from './french-text'
import { generateFrenchDraft, setFrenchTreeStatus } from './french-authoring'
import { frenchReleaseBatch, isFrenchExcluded, isLocaleExcluded, localeReleaseBatch } from './french-release'

test('batch rules include the home collection and apply locale-specific exclusions', () => {
  assert.equal(frenchReleaseBatch('product', 'en388-latex-coated-polyester-work-gloves-oil-chemical'), 1)
  assert.equal(frenchReleaseBatch('collection', 'best-sellers'), 1)
  assert.equal(frenchReleaseBatch('product', 'new-product'), 2)
  assert.equal(frenchReleaseBatch('category', 'new-root', true), 1)
  assert.equal(frenchReleaseBatch('category', 'child'), 2)
  assert.equal(frenchReleaseBatch('blog', 'new-guide'), 3)
  assert.equal(frenchReleaseBatch('blog', 'osha-ppe-requirements-construction'), null)
  assert.equal(isFrenchExcluded('blog', 'osha-us-only-standards'), true)

  assert.equal(localeReleaseBatch('blog', 'osha-ppe-requirements-construction', false, 'es'), 1)
  assert.equal(isLocaleExcluded('blog', 'osha-ppe-requirements-construction', 'es'), false)
  assert.equal(localeReleaseBatch('product', 'en388-latex-coated-polyester-work-gloves-oil-chemical', false, 'es'), 1)
  assert.equal(localeReleaseBatch('category', 'new-root', true, 'es'), 1)
})

test('Spanish translation uses the Spanish PPE glossary while preserving protected structure', async () => {
  const [result] = await translateLocalizedFields(
    [{ name: 'Cut-resistant gloves', description: 'EN 388 Level 4 gloves for mining' }],
    'es',
    async parts => parts.map(text => 'ES ' + text),
  )
  assert.equal(result.name, 'Guantes anticorte')
  assert.equal(result.description, 'ES EN 388 Level 4 gloves for mining')
})

test('translation preserves source structure, identifiers, markup and quantities', async () => {
  const input = {specifications: [{key: 'material', name: 'Material', value: 'Woven fibre'}], options: {finish: 'Blue'},
    content: {time: 123, version: '2.30.0', blocks: [{type: 'paragraph', id: 'eng-id',
      data: {text: '<a data-char=">" href="/products/helmet">Read about EN 397</a>, 40 mm.'}},
      {type: 'image', data: {file: {url: '/img/en.jpg', name: 'EnglishPhoto.jpg'}, caption: 'Hard hat'}}]},
    name: 'Cut-resistant gloves'}
  const [result] = await translateFrenchFields([JSON.parse(JSON.stringify(input))], async parts => parts.map(t => 'FR ' + t))
  assert.equal(result.name, 'Gants anti-coupure')
  assert.deepEqual(result.specifications, [{key: 'material', name: 'FR Material', value: 'FR Woven fibre'}])
  assert.deepEqual(result.options, {finish: 'FR Blue'})
  const content = result.content as unknown as typeof input.content
  assert.match(content.blocks[0].data.text!, /<a data-char=">" href="\/products\/helmet">Read about EN 397<\/a>, 40 mm\./)
  assert.equal(content.blocks[1].data.caption, 'Casque de chantier')
  assert.deepEqual(content.blocks[1].data.file, input.content.blocks[1].data.file)
  assert.equal(content.blocks[0].id, 'eng-id')
  assert.equal(content.version, '2.30.0')
  assert.equal(sameFrenchStructure(input.specifications, [{key: 'matiere', name: 'Matière', value: 'Tissu'}], 'specifications'), false)
  assert.equal(sameFrenchStructure(input.content, result.content, 'content'), true)
  await assert.rejects(translateFrenchFields([{description: 'Buy <b>10</b> pairs'}], async () => ['10 paires']), /protected/)
  await assert.rejects(translateFrenchFields([{name: 'Buy boots'}], async () => ['Acheter 500 bottes']), /measurements/)

  // Natural French grammar may reorder standards/numbers and use decimal commas while keeping exact values.
  const [reordered] = await translateFrenchFields(
    [{ description: 'EN 388 Level 4 cut resistance, 1.5 mm palm thickness' }],
    async () => ['Résistance à la coupure de niveau ⟦1⟧ selon ⟦0⟧, épaisseur de paume ⟦2⟧ mm'],
  )
  assert.equal(reordered.description, 'Résistance à la coupure de niveau 4 selon EN 388, épaisseur de paume 1.5 mm')
  assert.equal(
    sameFrenchStructure(
      { description: 'EN 388 Level 4 cut resistance, 1.5 mm' },
      { description: 'Résistance niveau 4 selon EN 388, 1,5 mm' },
      'description',
    ),
    true,
  )
  assert.equal(
    sameFrenchStructure(
      { description: '1.5 mm thickness' },
      { description: 'Épaisseur de 2,5 mm' },
      'description',
    ),
    false,
  )
})

const databaseUrl = process.env.I18N_TEST_DATABASE_URL || process.env.MAILBOX_TEST_DATABASE_URL
test('draft generation, publish and withdrawal across the twelve PostgreSQL translation tables are idempotent', {skip: !databaseUrl}, async () => {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(databaseUrl!).hostname))
  const db = new PrismaClient({datasourceUrl: databaseUrl})
  const key = randomUUID()
  const fake = async (parts: string[]) => parts.map(text => 'FR ' + text)
  try {
    const category = await db.category.create({data: {id: key, slug: key, name: 'Category'}})
    const collection = await db.collection.create({data: {id: key, slug: key, name: 'Collection'}})
    const blog = await db.blogPost.create({data: {id: key, slug: key, title: 'Inspection guide', content: {blocks: []}}})
    const solution = await db.solution.create({data: {id: key, slug: key, title: 'Working at height',
      sections: {create: {id: key, type: 'paragraphs', key: 'intro', data: {paragraphs:['Choose an anchor.']}}}}})
    const study = await db.caseStudy.create({data: {id: key, slug: key, title: 'Canadian order', summary: 'Public summary', privateNotes: 'SECRET'}})
    const attribute = await db.attribute.create({data: {id: key, code: key, type: 'SELECT', name: 'Fit',
      options: {create: {id: key, value: 'Regular'}}}})
    const product = await db.product.create({data: {id: key, slug: key, name: 'Work gloves', price: 50, categoryId: key,
      specifications: [{key: 'material', name: 'Material', value: 'Woven'}, {key: 'source', name: 'Supplier', value: 'SECRET'}],
      images: {create: {id: key, url: '/cover.jpg', alt: 'Safety helmet'}},
      variants: {create: {id: key, sku: key, name: 'Large', price: 52, stock: 2, options: {size: 'Large'}}},
      attributeValues: {create: {id: key, attributeId: attribute.id, optionId: key, textValue: 'Regular'}}}})
    const treeSizes = {product: 6, category: 1, collection: 1, solution: 2, blog: 1, case: 1}
    for (const [kind, row] of [['product', product], ['category', category], ['collection', collection], ['solution', solution], ['blog', blog], ['case', study]] as const) {
      const result = await generateFrenchDraft(kind, row.id, async parts => {
        assert.equal(parts.some(part => part.includes('SECRET')), false)
        return fake(parts)
      }, db)
      assert.equal(result.created, treeSizes[kind])
    }
    const owned = {where: {productId_locale: {productId: key, locale: 'fr'}}}
    assert.equal((await db.productTranslation.findUniqueOrThrow(owned)).status, 'DRAFT')
    await db.productTranslation.update({...owned, data: {name: 'Texte révisé'}})
    assert.deepEqual(await generateFrenchDraft('product', key, async () => { throw Error('unexpected AI call') }, db), {created: 0, existing: 6})
    for (const kind of ['product', 'category', 'collection', 'solution', 'blog', 'case'] as const) {
      assert.equal(await db.$transaction(tx => setFrenchTreeStatus(tx, kind, key, 'PUBLISHED')), treeSizes[kind])
      assert.equal(await db.$transaction(tx => setFrenchTreeStatus(tx, kind, key, 'PUBLISHED')), 0)
    }
    const row = await db.productTranslation.findUniqueOrThrow(owned)
    assert.equal(row.name, 'Texte révisé')
    assert.equal(row.status, 'PUBLISHED')
    assert.equal((await db.product.findUniqueOrThrow({where:{id: key}})).name, 'Work gloves')
    assert.equal(await db.$transaction(tx => setFrenchTreeStatus(tx, 'product', key, 'DRAFT')), 4)
    assert.equal((await db.attributeTranslation.findFirstOrThrow({where:{attributeId: key}})).status, 'PUBLISHED')
  } finally {
    const where = {id: key}
    await db.$transaction([db.product.deleteMany({where}), db.attribute.deleteMany({where}),
      db.category.deleteMany({where}), db.collection.deleteMany({where}), db.blogPost.deleteMany({where}),
      db.solution.deleteMany({where}), db.caseStudy.deleteMany({where})])
    await db.$disconnect()
  }
})
