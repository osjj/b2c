import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { deleteCatalogR2Object } from '@/lib/catalog-pdf/storage'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const fileId = z.string().cuid().parse((await params).fileId)
    const existing = await prisma.productCatalogFile.findUnique({ where: { id: fileId } })
    if (!existing) {
      return NextResponse.json({ success: false, error: '文件记录不存在' }, { status: 404 })
    }

    await deleteCatalogR2Object(existing.objectKey).catch(() => {})
    await prisma.productCatalogFile.delete({ where: { id: fileId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '删除文件失败' },
      { status: 500 },
    )
  }
}
