import 'server-only'

import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isQuotationWorkbenchEnabled } from '@/lib/quotation/feature'
import {
  CertificateError, listResultSchema, productsResultSchema,
  type CertificateQuery, type ProductOption, type ProductQuery,
} from './types'

const shopSelect = { id: true, name: true, sku: true } as const
const commonSelect = {
  id: true, nameEn: true, nameZh: true, sku: true, model: true, internalNumber: true,
} as const
const fileSelect = { id: true, filename: true, contentType: true, sizeBytes: true } as const

function shopOption(row: Prisma.ProductGetPayload<{ select: typeof shopSelect }>): ProductOption {
  return { kind: 'product', id: row.id, name: row.name, code: row.sku || '' }
}

function commonOption(row: Prisma.QuotationProductGetPayload<{ select: typeof commonSelect }>): ProductOption {
  return {
    kind: 'common', id: row.id, name: row.nameEn || row.nameZh || row.internalNumber,
    code: [row.internalNumber, row.sku, row.model].filter(Boolean).join(' · '),
  }
}

function productSearch(q: string) {
  const text = { contains: q, mode: 'insensitive' as const }
  const shop: Prisma.ProductWhereInput = q ? { OR: [{ name: text }, { sku: text }] } : {}
  const common: Prisma.QuotationProductWhereInput = q ? {
    OR: [{ nameZh: text }, { nameEn: text }, { sku: text }, { model: text }, { internalNumber: text }],
  } : {}
  return { text, shop, common }
}

export function checkCommonAccess() {
  if (!isQuotationWorkbenchEnabled()) throw new CertificateError(403, '报价工作台未启用。')
}

export async function searchProducts({ kind, q = '', page = 1 }: ProductQuery) {
  const { shop, common } = productSearch(q)
  const take = 16
  const skip = (page - 1) * take
  if (kind === 'common') {
    checkCommonAccess()
    const [total, rows] = await prisma.$transaction([
      prisma.quotationProduct.count({ where: common }),
      prisma.quotationProduct.findMany({
        where: common, select: commonSelect, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }], take, skip,
      }),
    ])
    return productsResultSchema.parse({ items: rows.map(commonOption), pages: Math.max(1, Math.ceil(total / take)) })
  }
  const [total, rows] = await prisma.$transaction([
    prisma.product.count({ where: shop }),
    prisma.product.findMany({
      where: shop, select: shopSelect, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }], take, skip,
    }),
  ])
  return productsResultSchema.parse({ items: rows.map(shopOption), pages: Math.max(1, Math.ceil(total / take)) })
}

export async function listCertificates({ q = '', filter = 'active', page = 1, target }: CertificateQuery) {
  const commonEnabled = isQuotationWorkbenchEnabled()
  const where: Prisma.InternalCertificateWhereInput = { archived: filter === 'archived' }
  if (target?.kind === 'common') {
    checkCommonAccess()
    where.common = { some: { productId: target.id } }
  } else if (target) {
    where.products = { some: { productId: target.id } }
  }
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  if (filter === 'expired') where.expiresAt = { lt: today }
  if (filter === 'expiring') where.expiresAt = { gte: today, lte: new Date(today.getTime() + 30 * 86400000) }
  if (q) {
    const { text, shop, common } = productSearch(q)
    where.OR = [
      { name: text }, { standard: text }, { number: text }, { model: text },
      { files: { some: { removedAt: null, filename: text } } },
      { products: { some: { product: shop } } },
    ]
    if (commonEnabled) where.OR.push({ common: { some: { product: common } } })
  }
  const take = 12
  const [total, rows] = await prisma.$transaction([
    prisma.internalCertificate.count({ where }),
    prisma.internalCertificate.findMany({
      where, skip: (page - 1) * take, take,
      orderBy: [
        ...(filter === 'expiring' || filter === 'expired' ? [{ expiresAt: 'asc' as const }] : []),
        { updatedAt: 'desc' }, { id: 'asc' },
      ],
      select: {
        id: true, name: true, standard: true, number: true, model: true, notes: true,
        version: true, archived: true, expiresAt: true,
        files: { where: { removedAt: null }, select: fileSelect, orderBy: [{ createdAt: 'asc' }, { filename: 'asc' }] },
        products: { select: { product: { select: shopSelect } } },
        common: {
          where: commonEnabled ? {} : { productId: { in: [] } },
          select: { product: { select: commonSelect } },
        },
      },
    }),
  ], { isolationLevel: 'RepeatableRead' })

  return listResultSchema.parse({
    total, pages: Math.max(1, Math.ceil(total / take)), commonEnabled,
    items: rows.map(({ products, common, expiresAt, ...row }) => ({
      ...row, expiresAt: expiresAt?.toISOString().slice(0, 10) ?? null,
      products: [...products.map(link => shopOption(link.product)), ...common.map(link => commonOption(link.product))],
    })),
  })
}
