import { Prisma, type PrismaClient, type TranslationStatus } from '@prisma/client'
import type { NonDefaultLocale } from '@/i18n/routing'
import { prisma } from '@/lib/prisma'
import { getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'
import { localizeCase, publicCaseSelect } from '@/lib/cases/publication'
import { isLocaleExcluded, type FrenchEntity } from './french-release'
import { translateLocalizedFields, type FrenchFields, type FrenchTranslator } from './french-text'

type Db = Prisma.TransactionClient
const productFields = { name: true, description: true, specifications: true, content: true, metaTitle: true,
  metaDescription: true, metaKeywords: true, ogTitle: true, ogDescription: true } as const
const categoryFields = {name: true, description: true, metaTitle: true, metaDescription: true} as const
const articleFields = {title: true, excerpt: true, seoTitle: true, seoDescription: true, seoKeywords: true} as const
const caseFields = {title: true, summary: true, country: true, industry: true, buyerProfile: true, coverAlt: true,
  procurement: true, customization: true, sections: true, timeline: true, gallery: true, relatedLinks: true,
  seoTitle: true, seoDescription: true} as const
const localeLabel = (locale: NonDefaultLocale) => locale === 'es' ? '西语' : '法语'
const identityFor = (locale: NonDefaultLocale) => ({id: true, translations: {where: {locale}, select: {id: true, status: true}}}) as const
const foreignKeys = {
  productTranslation: 'productId', categoryTranslation: 'categoryId', collectionTranslation: 'collectionId',
  blogPostTranslation: 'blogPostId', caseStudyTranslation: 'caseStudyId', solutionTranslation: 'solutionId',
  productImageTranslation: 'productImageId', productVariantTranslation: 'productVariantId',
  attributeTranslation: 'attributeId', attributeOptionTranslation: 'attributeOptionId',
  productAttributeValueTranslation: 'productAttributeValueId', solutionSectionTranslation: 'solutionSectionId',
} as const
type Model = keyof typeof foreignKeys
type Existing = {id: string; status: TranslationStatus}
type SourceRow = {id: string; translations: Existing[]}
type Unit = {model: Model; owner: string; existing?: Existing; fields: FrenchFields}

function unit(model: Model, row: SourceRow, fields: Record<string, unknown>): Unit {
  // The callers below only select the target model's public text and JSON fields.
  return {model, owner: row.id, existing: row.translations[0], fields: fields as FrenchFields}
}
function pickFields<T extends Record<string, unknown>>(row: T, select: Record<string, true>) {
  return Object.fromEntries(Object.keys(select).map(key => [key, row[key]]))
}

async function readTree(db: Db, kind: FrenchEntity, id: string, locale: NonDefaultLocale) {
  const identity = identityFor(locale)
  const where = { id }
  switch (kind) {
    case 'product': {
      const row = await db.product.findUniqueOrThrow({where, select: {...identity, slug: true, ...productFields,
        images: {select: {...identity, alt: true}}, variants: {select: {...identity, name: true, options: true}},
        attributeValues: {select: {...identity, textValue: true, optionId: true, optionIds: true, attribute: {
          select: {...identity, name: true, options: {select: {...identity, value: true}}},
        }}},
      }})
      const fields = pickFields(row, productFields)
      if (fields.specifications != null) fields.specifications = getStorefrontVisibleProductSpecifications(fields.specifications)
      const units = [unit('productTranslation', row, fields)]
      for (const image of row.images) units.push(unit('productImageTranslation', image, {alt: image.alt}))
      for (const variant of row.variants) units.push(unit('productVariantTranslation', variant, {name: variant.name, options: variant.options}))
      for (const value of row.attributeValues) {
        units.push(unit('productAttributeValueTranslation', value, {textValue: value.textValue}))
        units.push(unit('attributeTranslation', value.attribute, {name: value.attribute.name}))
        const selected = new Set([value.optionId, ...value.optionIds])
        for (const option of value.attribute.options.filter(option => selected.has(option.id))) {
          units.push(unit('attributeOptionTranslation', option, {value: option.value}))
        }
      }
      return {slug: row.slug, units}
    }
    case 'category': {
      const row = await db.category.findUniqueOrThrow({where, select: {...identity, slug: true, ...categoryFields}})
      return {slug: row.slug, units: [unit('categoryTranslation', row, pickFields(row, categoryFields))]}
    }
    case 'collection': {
      const row = await db.collection.findUniqueOrThrow({where, select: {...identity, slug: true, name: true, description: true}})
      return {slug: row.slug, units: [unit('collectionTranslation', row, {name: row.name, description: row.description})]}
    }
    case 'blog': {
      const fields = {...articleFields, content: true} as const
      const row = await db.blogPost.findUniqueOrThrow({where, select: {...identity, slug: true, ...fields}})
      return {slug: row.slug, units: [unit('blogPostTranslation', row, pickFields(row, fields))]}
    }
    case 'solution': {
      const row = await db.solution.findUniqueOrThrow({where, select: {...identity, slug: true, ...articleFields,
        sections: {select: {...identity, title: true, data: true}},
      }})
      return {slug: row.slug, units: [unit('solutionTranslation', row, pickFields(row, articleFields)), ...row.sections.map(section =>
        unit('solutionSectionTranslation', section, {title: section.title, data: section.data}))]}
    }
    case 'case': {
      const row = await db.caseStudy.findUniqueOrThrow({where, select: {...identity, slug: true, ...caseFields}})
      return {slug: row.slug, units: [unit('caseStudyTranslation', row, pickFields(row, caseFields))]}
    }
  }
}

async function insertMissing(db: Db, row: Unit, fields: FrenchFields, locale: NonDefaultLocale) {
  const data: Record<string, unknown> = { ...fields, [foreignKeys[row.model]]: row.owner, locale, status: 'DRAFT' }
  for (const key of ['content', 'specifications', 'options']) {
    if (data[key] === null) data[key] = Prisma.DbNull
  }
  // Model, foreign key and projected fields form one of the twelve fixed pairs above.
  // Prisma's union of generated delegates cannot express their correlated create input.
  const writer = db[row.model] as unknown as {
    createMany(args: {data: Record<string, unknown>; skipDuplicates: true}): Promise<{count: number}>
  }
  return (await writer.createMany({data, skipDuplicates: true})).count
}

/** Generate only absent rows. A rerun never overwrites another editor's copy or publication decision. */
export async function generateLocaleDraft(
  kind: FrenchEntity,
  id: string,
  locale: NonDefaultLocale = 'fr',
  translator?: FrenchTranslator,
  client: PrismaClient = prisma,
) {
  const before = await readTree(client, kind, id, locale)
  if (isLocaleExcluded(kind, before.slug, locale)) throw new Error(`此内容已列为永久跳过${localeLabel(locale)}翻译`)
  const missing = before.units.filter(row => !row.existing)
  if (!missing.length) return {created: 0, existing: before.units.length}
  const results = await translateLocalizedFields(missing.map(row => row.fields), locale, translator)

  const created = await client.$transaction(async db => {
    const after = await readTree(db, kind, id, locale)
    if (after.slug !== before.slug) throw new Error('英文内容已更改，请重新生成')
    const current = new Map(after.units.map(row => [row.model + '/' + row.owner, row]))
    let writes = 0
    for (const [index, source] of missing.entries()) {
      const live = current.get(source.model + '/' + source.owner)
      if (!live || JSON.stringify(live.fields) !== JSON.stringify(source.fields)) throw new Error('英文内容已更改，请重新生成')
      if (!live.existing) writes += await insertMissing(db, source, results[index], locale)
    }
    return writes
  }, {isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000})
  return {created, existing: before.units.length - created}
}

export async function generateFrenchDraft(kind: FrenchEntity, id: string, translator?: FrenchTranslator, client: PrismaClient = prisma) {
  return generateLocaleDraft(kind, id, 'fr', translator, client)
}

/** Run in the caller's transaction so a parent and its owned children change status atomically. */
export async function setLocaleTreeStatus(
  db: Db,
  kind: FrenchEntity,
  id: string,
  status: TranslationStatus,
  locale: NonDefaultLocale = 'fr',
) {
  const tree = await readTree(db, kind, id, locale)
  const label = localeLabel(locale)
  if (status === 'PUBLISHED' && isLocaleExcluded(kind, tree.slug, locale)) throw new Error(`此内容已列为永久跳过${label}发布`)
  if (!tree.units[0].existing) throw new Error(`请先保存${label}草稿`)
  if (kind === 'case' && status === 'PUBLISHED') {
    const candidate = await db.caseStudy.findUniqueOrThrow({where: {id}, select: {
      ...publicCaseSelect, translations: {where: {locale}, select: {locale: true, updatedAt: true, ...caseFields}},
    }})
    if (!localizeCase(candidate, locale)) throw new Error(`案例包含无效的${label}字段或后台专用图片`)
  }
  const models = new Map<Model, string[]>()
  for (const row of tree.units) {
    if (!row.existing || row.existing.status === status) continue
    // Attribute names/options are shared across products and can remain visible on another published SKU.
    if (status === 'DRAFT' && (row.model === 'attributeTranslation' || row.model === 'attributeOptionTranslation')) continue
    const ids = models.get(row.model) ?? []
    ids.push(row.existing.id)
    models.set(row.model, ids)
  }
  let changed = 0
  for (const [model, ids] of models) {
    const writer: {updateMany(args: {
      where: {id: {in: string[]}; locale: string}; data: {status: TranslationStatus}
    }): Promise<{count: number}>} = db[model]
    changed += (await writer.updateMany({where: {id: {in: ids}, locale}, data: {status}})).count
  }
  return changed
}

export async function setFrenchTreeStatus(db: Db, kind: FrenchEntity, id: string, status: TranslationStatus) {
  return setLocaleTreeStatus(db, kind, id, status, 'fr')
}
