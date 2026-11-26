import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { duplicateCatalog } from '@/lib/catalog-pdf/repository'

export const runtime = 'nodejs'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const duplicated = await duplicateCatalog(id, actor.id || actor.email || 'admin')
    if (!duplicated) {
      return NextResponse.json({ success: false, error: '原目录不存在' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: duplicated }, { status: 201 })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '复制目录失败' },
      { status: 500 },
    )
  }
}
