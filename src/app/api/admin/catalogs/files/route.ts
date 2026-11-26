import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { serializeCatalogFile } from '@/lib/catalog-pdf/repository'
import {
  MAX_EXTERNAL_CATALOG_PDF_BYTES,
  uploadExternalCatalogPdf,
} from '@/lib/catalog-pdf/storage'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  try {
    await requireAdmin()
    const files = await prisma.productCatalogFile.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        catalog: { select: { id: true, title: true, slug: true } },
      },
      take: 100,
    })

    return NextResponse.json({
      success: true,
      data: files.map((f) => ({
        ...serializeCatalogFile(f),
        catalogTitle: f.catalog?.title ?? null,
        catalogSlug: f.catalog?.slug ?? null,
      })),
    })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '加载目录文件失败' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireAdmin()
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: '请选择要上传的 PDF 文件' }, { status: 400 })
    }
    if (!file.size || file.size > MAX_EXTERNAL_CATALOG_PDF_BYTES) {
      return NextResponse.json(
        { success: false, error: 'PDF 文件大小不能超过 50 MB' },
        { status: 413 },
      )
    }

    const catalogIdRaw = form.get('catalogId')
    const catalogId =
      typeof catalogIdRaw === 'string' && catalogIdRaw.trim()
        ? z.string().cuid().parse(catalogIdRaw.trim())
        : null
    const notesRaw = form.get('notes')
    const notes = typeof notesRaw === 'string' ? notesRaw.trim().slice(0, 300) || null : null

    const uploaded = await uploadExternalCatalogPdf({
      filename: file.name,
      bytes: Buffer.from(await file.arrayBuffer()),
    })

    const record = await prisma.productCatalogFile.create({
      data: {
        catalogId,
        source: 'UPLOADED',
        filename: uploaded.filename,
        objectKey: uploaded.objectKey,
        publicUrl: uploaded.publicUrl,
        sizeBytes: uploaded.sizeBytes,
        sha256: uploaded.sha256,
        isLatest: false,
        notes,
        createdBy: actor.id || actor.email || 'admin',
      },
    })

    return NextResponse.json({ success: true, data: serializeCatalogFile(record) }, { status: 201 })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '上传 PDF 到 R2 失败' },
      { status: 400 },
    )
  }
}
