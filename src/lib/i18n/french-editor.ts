import { Prisma, type TranslationStatus } from '@prisma/client'
import type { NonDefaultLocale } from '@/i18n/routing'
import type { PublicationKind } from '../french-publication'
import { caseViewSchema, hasCasePrivateImages } from '../cases/types'
import { productTranslationLabel, productTranslationSource } from './product-translation-source'
import { isLocaleExcluded } from './french-release'
import { sameFrenchStructure } from './french-text'

type FieldType = 'text' | 'multiline' | 'json'
export type FrenchEditorField = { key: string; label: string; type: FieldType; required: boolean; source: string; value: string }
export type FrenchEditor = { fields: FrenchEditorField[]; status: TranslationStatus | null; updatedAt: string | null; excluded: boolean }
export type FrenchEditorInput = { fields: Record<string, string>; status: TranslationStatus; expectedUpdatedAt: string | null }
type Tx = Prisma.TransactionClient
type Field = readonly [key: string, label: string, type?: FieldType]

const seo = [['seoTitle', 'SEO 标题'], ['seoDescription', 'SEO 描述', 'multiline'], ['seoKeywords', 'SEO 关键词']] as const
const meta = [['metaTitle', 'SEO 标题'], ['metaDescription', 'SEO 描述', 'multiline']] as const
const fieldsByKind: Record<PublicationKind, readonly Field[]> = {
  product: [['name', '商品名称'], ['description', '商品描述', 'multiline'], ['specifications', '商品规格', 'json'],
    ['content', '详情内容', 'json'], ...meta, ['metaKeywords', 'SEO 关键词'], ['ogTitle', '分享标题'], ['ogDescription', '分享描述', 'multiline']],
  category: [['name', '分类名称'], ['description', '分类描述', 'multiline'], ...meta],
  blog: [['title', '文章标题'], ['excerpt', '摘要', 'multiline'], ['content', '文章正文', 'json'], ...seo],
  solution: [['title', '方案标题'], ['excerpt', '方案摘要', 'multiline'], ...seo],
  case: [['title', '案例标题'], ['summary', '摘要', 'multiline'], ['country', '国家'], ['industry', '行业'],
    ['buyerProfile', '买家背景', 'multiline'], ['coverAlt', '封面替代文字'], ['procurement', '采购清单', 'json'],
    ['customization', '定制要求', 'multiline'], ['sections', '案例段落', 'json'], ['timeline', '时间线', 'json'],
    ['gallery', '图片信息', 'json'], ['relatedLinks', '相关链接', 'json'], seo[0], seo[1]],
}

export class FrenchEditorError extends Error {}

function display(value: unknown, type: FieldType): string {
  if (value == null) return ''
  return type === 'json' ? JSON.stringify(value, null, 2) : String(value)
}

type TranslationRow = { status: TranslationStatus; updatedAt: Date } & Record<string, unknown>
type Row = Record<string, unknown> & { translations: TranslationRow[] }

function editorFields(definitions: readonly Field[], row: Row, prefix = '', group = ''): FrenchEditorField[] {
  const translated = row.translations[0]
  return definitions.map(([key, label, type = 'text']) => {
    const source = row[key]
    return {
      key: prefix + key, label: group + label, type, required: !prefix && (key === 'title' || key === 'name'),
      source: display(source, type), value: display(translated?.[key], type),
    }
  })
}

const images = [['alt', '替代文字']] as const
const variants = [['name', '名称'], ['options', '选项', 'json']] as const
const sections = [['title', '标题'], ['data', '段落内容', 'json']] as const
const caseTranslationSchema = caseViewSchema.pick({
  title: true, summary: true, industry: true, country: true, buyerProfile: true, coverAlt: true,
  customization: true, seoTitle: true, seoDescription: true, procurement: true, sections: true,
  timeline: true, gallery: true, relatedLinks: true,
})

function localizedSelect(fields: readonly Field[], locale: NonDefaultLocale) {
  const select = Object.fromEntries(fields.map(([key]) => [key, true])) as Record<string, true>
  return { ...select, id: true, translations: { where: { locale }, select: { ...select, status: true, updatedAt: true } } } as const
}

export async function readLocaleEditor(tx: Tx, kind: PublicationKind, id: string, locale: NonDefaultLocale = 'fr'): Promise<FrenchEditor> {
  const select = { ...localizedSelect(fieldsByKind[kind], locale), slug: true } as const
  const where = { id }
  let row: (Row & { slug: string }) | null
  const nested: FrenchEditorField[] = []
  switch (kind) {
    case 'product': {
      const product = await tx.product.findUnique({ where, select: { ...select, name: true, specifications: true,
        images: { orderBy: { sortOrder: 'asc' }, select: { ...localizedSelect(images, locale), alt: true } },
        variants: { orderBy: { id: 'asc' }, select: localizedSelect(variants, locale) },
      } })
      const stored: TranslationRow | undefined = product?.translations[0]
      row = product && { ...product, ...productTranslationSource(product, locale, stored?.specifications) }
      product?.images.forEach((image, i) => nested.push(...editorFields(images, {
        ...image, alt: productTranslationLabel(image.alt, product.slug, locale),
      }, 'image:' + image.id + ':', '图片 ' + (i + 1) + ' · ')))
      product?.variants.forEach((variant, i) => nested.push(...editorFields(variants, variant, 'variant:' + variant.id + ':', '变体 ' + (i + 1) + ' · ')))
      break
    }
    case 'solution': {
      const solution = await tx.solution.findUnique({ where, select: { ...select,
        sections: { orderBy: { sort: 'asc' }, select: { ...localizedSelect(sections, locale), key: true } },
      } })
      row = solution
      solution?.sections.forEach(section => nested.push(...editorFields(sections, section, 'section:' + section.id + ':', section.key + ' · ')))
      break
    }
    case 'category': row = await tx.category.findUnique({ where, select }); break
    case 'blog': row = await tx.blogPost.findUnique({ where, select }); break
    case 'case': row = await tx.caseStudy.findUnique({ where, select }); break
  }
  if (!row) throw new FrenchEditorError('找不到对应的英文记录。')
  const translation = row.translations[0]
  return { fields: [...editorFields(fieldsByKind[kind], row), ...nested], status: translation?.status ?? null,
    updatedAt: translation?.updatedAt.toISOString() ?? null, excluded: isLocaleExcluded(kind, row.slug, locale) }
}

export async function readFrenchEditor(tx: Tx, kind: PublicationKind, id: string): Promise<FrenchEditor> {
  return readLocaleEditor(tx, kind, id, 'fr')
}

function parseJson(field: FrenchEditorField, raw: string): Prisma.InputJsonValue | null {
  if (!raw.trim()) return null
  try {
    const value = JSON.parse(raw)
    if (field.source && !sameFrenchStructure(JSON.parse(field.source), value, field.key.split(':').at(-1)!)) {
      throw new FrenchEditorError(field.label + ' 的结构、机器标识或原始数据发生变化。')
    }
    return value
  } catch (error) {
    if (error instanceof FrenchEditorError) throw error
    throw new FrenchEditorError(field.label + ' 需要有效的 JSON。')
  }
}

export async function writeLocaleEditor(tx: Tx, kind: PublicationKind, id: string, input: FrenchEditorInput, locale: NonDefaultLocale = 'fr') {
  const current = await readLocaleEditor(tx, kind, id, locale)
  if (current.excluded) throw new FrenchEditorError(`此内容已列入${locale === 'es' ? '西语' : '法语'}跳过清单。`)
  if (current.updatedAt !== input.expectedUpdatedAt) throw new FrenchEditorError('内容已更新，请重新载入后再保存。')
  const values = input.fields
  const allowed = new Set(current.fields.map(field => field.key))
  if (Object.keys(values).some(key => !allowed.has(key))) throw new FrenchEditorError('表单字段已变更，请刷新页面。')
  const strings: Record<string, string> = {}
  const json: Record<string, Prisma.InputJsonValue | null> = {}
  for (const field of current.fields) {
    const raw = Object.hasOwn(values, field.key) ? values[field.key] : field.value
    if (typeof raw !== 'string' || (field.required && !raw.trim())) throw new FrenchEditorError('请填写' + field.label + '。')
    if (field.type === 'json') json[field.key] = parseJson(field, raw)
    else strings[field.key] = raw.trim()
  }
  const text = (key: string) => strings[key] || null
  const jsonOrNull = (key: string) => json[key] ?? Prisma.DbNull
  const seoFields = { seoTitle: text('seoTitle'), seoDescription: text('seoDescription'), seoKeywords: text('seoKeywords') }
  const metaFields = { metaTitle: text('metaTitle'), metaDescription: text('metaDescription') }
  switch (kind) {
    case 'product': {
      const data = { name: strings.name, description: text('description'), content: jsonOrNull('content'), specifications: jsonOrNull('specifications'),
        ...metaFields, metaKeywords: text('metaKeywords'), ogTitle: text('ogTitle'), ogDescription: text('ogDescription') }
      await tx.productTranslation.upsert({ where: { productId_locale: { productId: id, locale } }, create: { productId: id, locale, ...data }, update: data })
      break
    }
    case 'category': {
      const data = { name: strings.name, description: text('description'), ...metaFields }
      await tx.categoryTranslation.upsert({ where: { categoryId_locale: { categoryId: id, locale } }, create: { categoryId: id, locale, ...data }, update: data })
      break
    }
    case 'blog': {
      const data = { title: strings.title, excerpt: text('excerpt'), content: jsonOrNull('content'), ...seoFields }
      await tx.blogPostTranslation.upsert({ where: { blogPostId_locale: { blogPostId: id, locale } }, create: { blogPostId: id, locale, ...data }, update: data })
      break
    }
    case 'solution': {
      const data = { title: strings.title, excerpt: text('excerpt'), ...seoFields }
      await tx.solutionTranslation.upsert({ where: { solutionId_locale: { solutionId: id, locale } }, create: { solutionId: id, locale, ...data }, update: data })
      break
    }
    case 'case': {
      const data = { title: strings.title, summary: strings.summary, industry: strings.industry, country: strings.country,
        buyerProfile: strings.buyerProfile, coverAlt: strings.coverAlt, customization: strings.customization, seoTitle: strings.seoTitle,
        seoDescription: strings.seoDescription, procurement: json.procurement ?? [], sections: json.sections ?? [], timeline: json.timeline ?? [],
        gallery: json.gallery ?? [], relatedLinks: json.relatedLinks ?? [] }
      const reviewed = caseTranslationSchema.safeParse(data)
      if (!reviewed.success) throw new FrenchEditorError('案例字段格式无效：' + reviewed.error.issues[0].path.join('.'))
      if (input.status === 'PUBLISHED' && hasCasePrivateImages({ coverImage: '', gallery: reviewed.data.gallery })) {
        throw new FrenchEditorError('案例包含后台专用图片，无法发布。')
      }
      await tx.caseStudyTranslation.upsert({ where: { caseStudyId_locale: { caseStudyId: id, locale } }, create: { caseStudyId: id, locale, ...data }, update: data })
      break
    }
  }
  // Keys came from the current parent's relations. Never accept a child ID supplied independently by a client.
  for (const field of current.fields) {
    if (!field.key.includes(':')) continue
    const [child, childId, key] = field.key.split(':')
    if (child === 'image' && (strings[field.key] || field.value)) {
      const data = { alt: text(field.key) }
      await tx.productImageTranslation.upsert({ where: { productImageId_locale: { productImageId: childId, locale } }, create: { productImageId: childId, locale, ...data }, update: data })
    } else if (child === 'variant' && key === 'name') {
      const options = json['variant:' + childId + ':options']
      if (!strings[field.key] && !options && !field.value) continue
      if (!strings[field.key]) throw new FrenchEditorError('请填写变体名称。')
      const data = { name: strings[field.key], options: options ?? Prisma.DbNull }
      await tx.productVariantTranslation.upsert({ where: { productVariantId_locale: { productVariantId: childId, locale } }, create: { productVariantId: childId, locale, ...data }, update: data })
    } else if (child === 'section' && key === 'title') {
      const contentKey = 'section:' + childId + ':data'
      const oldContent = current.fields.find(item => item.key === contentKey)?.value
      if (!strings[field.key] && !json[contentKey] && !field.value && !oldContent) continue
      const data = { title: text(field.key), data: json[contentKey] ?? {} }
      await tx.solutionSectionTranslation.upsert({ where: { solutionSectionId_locale: { solutionSectionId: childId, locale } }, create: { solutionSectionId: childId, locale, ...data }, update: data })
    }
  }
}

export async function writeFrenchEditor(tx: Tx, kind: PublicationKind, id: string, input: FrenchEditorInput) {
  return writeLocaleEditor(tx, kind, id, input, 'fr')
}
