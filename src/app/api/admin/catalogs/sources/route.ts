import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'

import { requireAdmin } from '@/lib/auth-utils'
import type { CatalogItemInput, CatalogSpecRow } from '@/lib/catalog-pdf/types'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function extractSpecsFromJson(raw: unknown): CatalogSpecRow[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    const rows: CatalogSpecRow[] = []
    for (const entry of raw) {
      if (typeof entry === 'string' && entry.trim()) {
        const idx = entry.indexOf(':')
        if (idx > 0) {
          rows.push({ label: entry.slice(0, idx).trim(), value: entry.slice(idx + 1).trim() })
        } else {
          rows.push({ label: 'Spec', value: entry.trim() })
        }
      } else if (entry && typeof entry === 'object') {
        const obj = entry as Record<string, unknown>
        const label = String(obj.label ?? obj.name ?? obj.key ?? '').trim()
        const value = String(obj.value ?? obj.val ?? '').trim()
        if (label && value) rows.push({ label, value })
      }
    }
    return rows.slice(0, 12)
  }
  if (typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .map(([k, v]) => ({ label: k.trim(), value: String(v ?? '').trim() }))
      .filter((r) => r.label && r.value)
      .slice(0, 12)
  }
  return []
}

function extractStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean)
    .slice(0, 8)
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') === 'quotation' ? 'quotation' : 'store'
    const q = (searchParams.get('q') || '').trim()
    const categoryId = (searchParams.get('categoryId') || '').trim()

    if (type === 'quotation') {
      const products = await prisma.quotationProduct.findMany({
        where: q
          ? {
              OR: [
                { nameEn: { contains: q, mode: 'insensitive' } },
                { nameZh: { contains: q, mode: 'insensitive' } },
                { model: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { internalNumber: { contains: q, mode: 'insensitive' } },
              ],
            }
          : undefined,
        orderBy: { updatedAt: 'desc' },
        take: 40,
        include: {
          images: {
            where: { isCustomerVisible: true },
            orderBy: { sortOrder: 'asc' },
            take: 4,
          },
        },
      })

      const items: CatalogItemInput[] = products.map((p) => {
        const certs = [
          ...extractStringArray(p.standards),
          ...extractStringArray(p.certificates),
        ].slice(0, 8)

        return {
          sourceType: 'QUOTATION_PRODUCT',
          productId: p.productId,
          quotationProductId: p.id,
          nameEn: p.nameEn || p.nameZh || p.internalNumber,
          nameZh: p.nameZh || null,
          model: p.model || p.internalNumber,
          sku: p.sku || null,
          summary: null,
          specifications: extractSpecsFromJson(p.specifications),
          certifications: certs,
          moqText: p.moq ? `${p.moq.toString()} ${p.unit}` : null,
          priceText: null,
          showPrice: false,
          isHidden: false,
          productUrl: null,
          images: p.images.map((img) => ({
            url: `/api/admin/quotation-images/${img.id}`,
            privateQuotationKey: img.objectKey,
            alt: img.displayName || p.nameEn || undefined,
            sha256: img.sha256,
          })),
          sortOrder: 0,
        }
      })

      return NextResponse.json({ success: true, data: items })
    }

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(categoryId ? { categoryId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { slug: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      take: 40,
      include: {
        images: { orderBy: { sortOrder: 'asc' }, take: 4 },
        category: { select: { name: true } },
        priceTiers: { orderBy: { minQuantity: 'asc' }, take: 1 },
      },
    })

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.laifappe.com').replace(/\/+$/, '')

    const items: CatalogItemInput[] = products.map((p) => ({
      sourceType: 'STORE_PRODUCT',
      productId: p.id,
      quotationProductId: null,
      nameEn: p.name,
      nameZh: null,
      model: p.sku || null,
      sku: p.sku || null,
      summary: p.description ? p.description.slice(0, 320) : null,
      specifications: extractSpecsFromJson(p.specifications),
      certifications: p.category?.name ? [p.category.name] : [],
      moqText: p.priceTiers[0] ? `${p.priceTiers[0].minQuantity} pcs` : null,
      priceText: `$${p.price.toString()}`,
      showPrice: false,
      isHidden: false,
      productUrl: `${siteUrl}/products/${p.slug}`,
      images: p.images.map((img) => ({
        url: img.url,
        alt: img.alt || p.name,
      })),
      sortOrder: 0,
    }))

    return NextResponse.json({ success: true, data: items })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '搜索产品失败' },
      { status: 500 },
    )
  }
}
