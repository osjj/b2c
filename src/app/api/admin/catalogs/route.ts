import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { ZodError } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { createCatalog, listCatalogs } from '@/lib/catalog-pdf/repository'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin()
    const catalogs = await listCatalogs()
    return NextResponse.json({ success: true, data: catalogs })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '加载目录列表失败' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireAdmin()
    const body = await request.json()
    const created = await createCatalog(body, actor.id || actor.email || 'admin')
    return NextResponse.json({ success: true, data: created }, { status: 201 })
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || '参数校验失败' },
        { status: 400 },
      )
    }
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '创建目录失败' },
      { status: 500 },
    )
  }
}
