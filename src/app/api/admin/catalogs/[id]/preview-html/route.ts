import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { renderCatalogHtml } from '@/lib/catalog-pdf/html-renderer'
import { getCatalogById } from '@/lib/catalog-pdf/repository'
import { catalogUpdateSchema, type CatalogDTO } from '@/lib/catalog-pdf/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const catalog = await getCatalogById(id)
    if (!catalog) {
      return NextResponse.json({ success: false, error: '产品目录不存在' }, { status: 404 })
    }
    const rendered = renderCatalogHtml(catalog, { watermark: false })
    return NextResponse.json({ success: true, data: rendered })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '生成预览失败' },
      { status: 500 },
    )
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const existing = await getCatalogById(id)
    if (!existing) {
      return NextResponse.json({ success: false, error: '产品目录不存在' }, { status: 404 })
    }
    const payload = catalogUpdateSchema.parse(await request.json())
    const draftCatalog: CatalogDTO = {
      ...existing,
      ...payload,
      subtitle: payload.subtitle ?? null,
      description: payload.description ?? null,
      status: payload.status ?? existing.status,
      showOnStorefront: payload.showOnStorefront ?? existing.showOnStorefront,
    }
    const rendered = renderCatalogHtml(draftCatalog, { watermark: false })
    return NextResponse.json({ success: true, data: rendered })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '预览渲染失败' },
      { status: 400 },
    )
  }
}
