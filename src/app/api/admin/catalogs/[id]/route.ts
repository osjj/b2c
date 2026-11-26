import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { ZodError, z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { deleteCatalog, getCatalogById, updateCatalog } from '@/lib/catalog-pdf/repository'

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
    return NextResponse.json({ success: true, data: catalog })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '读取目录失败' },
      { status: error instanceof ZodError ? 400 : 500 },
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const body = await request.json()
    const updated = await updateCatalog(id, body)
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || '目录内容校验失败' },
        { status: 400 },
      )
    }
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '保存目录失败' },
      { status: 500 },
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    await deleteCatalog(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '删除目录失败' },
      { status: 500 },
    )
  }
}
