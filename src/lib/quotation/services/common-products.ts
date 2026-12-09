import { prisma } from '@/lib/prisma'
import type { CommonProductOption } from '../simple-input'
import { commonProductDefaultsSchema } from '../simple-input'
import { readCommonProductCategory } from '../common-product-category'
import { commonProductDetailsSchema } from '../common-product-details'

async function readProductSettings(ids: string[]) {
  const settings = await prisma.setting.findMany({
    where: { key: { in: ids.flatMap((id) => [`quotation.product-defaults.${id}`, `quotation.product-category.${id}`]) } },
    select: { key: true, value: true },
  })
  return new Map(settings.map((entry) => [entry.key, entry.value]))
}

function productDefaults(id: string, settings: ReadonlyMap<string, unknown>) {
  const price = commonProductDefaultsSchema.parse(settings.get(`quotation.product-defaults.${id}`) ?? {})
  return {
    ...price, description: price.description ?? '',
    category: readCommonProductCategory(settings.get(`quotation.product-category.${id}`)),
  }
}

function textLines(value: unknown): string {
  return Array.isArray(value) ? value.filter((line) => typeof line === 'string').join('\n') : ''
}

export async function readCommonProducts(): Promise<CommonProductOption[]> {
  const products = await prisma.quotationProduct.findMany({
    where: { status: { not: 'INACTIVE' } },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true, nameEn: true, nameZh: true, internalNumber: true, model: true, sku: true,
      unit: true, specifications: true,
      images: {
        where: {
          isCustomerVisible: true,
          contentType: { in: ['image/jpeg', 'image/png'] },
          sourceFile: {
            securityStatus: 'CLEAN', deletedAt: null, salesQuotationId: null,
            contentType: { in: ['image/jpeg', 'image/png'] },
            sizeBytes: { gt: 0, lte: 5 * 1024 * 1024 },
          },
        },
        orderBy: { sortOrder: 'asc' }, take: 8,
        select: { sourceFileId: true, displayName: true },
      },
    },
  })
  if (!products.length) return []
  const settings = await readProductSettings(products.map((product) => product.id))
  return products.map((product) => ({
    id: product.id, name: product.nameEn || product.nameZh || '',
    nameEn: product.nameEn, nameZh: product.nameZh, internalNumber: product.internalNumber,
    model: product.model, sku: product.sku,
    specifications: textLines(product.specifications),
    ...productDefaults(product.id, settings), unit: product.unit, active: true,
    images: product.images.flatMap((image) => image.sourceFileId ? [{ id: image.sourceFileId, kind: 'source' as const, name: image.displayName || '产品图片' }] : []),
  }))
}

export async function readCommonProductDetails(id: string) {
  const product = await prisma.quotationProduct.findUnique({
    where: { id },
    select: {
      id: true, internalNumber: true, nameEn: true, nameZh: true, model: true, sku: true,
      status: true, unit: true, moq: true, specifications: true, standards: true, certificates: true,
      internalNotes: true, productSource: true, costPriceText: true,
      sources: {
        orderBy: { createdAt: 'desc' },
        select: { sourceType: true, supplierName: true, sourceUrl: true, notes: true, createdAt: true },
      },
      costRecords: {
        orderBy: { effectiveAt: 'desc' },
        select: { amount: true, currency: true, exchangeRate: true, effectiveAt: true, notes: true },
      },
    },
  })
  if (!product) return null
  const settings = await readProductSettings([id])
  const defaults = productDefaults(id, settings)
  return commonProductDetailsSchema.parse({
    ...product, ...defaults, moq: product.moq?.toFixed() ?? null,
    packaging: defaults.packaging ?? '', unitCost: defaults.unitCost ?? null,
    specifications: textLines(product.specifications), standards: textLines(product.standards), certificates: textLines(product.certificates),
    sources: product.sources.map((source) => ({ ...source, createdAt: source.createdAt.toISOString() })),
    costRecords: product.costRecords.map((record) => ({
      ...record, amount: record.amount.toFixed(), exchangeRate: record.exchangeRate?.toFixed() ?? null,
      effectiveAt: record.effectiveAt.toISOString(),
    })),
  })
}
