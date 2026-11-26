import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { generateCatalogPdfBuffer } from '@/lib/catalog-pdf/playwright-pdf'
import { getCatalogById, serializeCatalogFile } from '@/lib/catalog-pdf/repository'
import { sanitizeCatalogFilename, uploadGeneratedCatalogPdf } from '@/lib/catalog-pdf/storage'
import { catalogQualityPresetSchema } from '@/lib/catalog-pdf/types'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const publishSchema = z.object({
  quality: catalogQualityPresetSchema.default('standard'),
  updateLatest: z.boolean().default(true),
  notes: z.string().trim().max(300).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const rawBody = await request.json().catch(() => ({}))
    const options = publishSchema.parse(rawBody)

    const catalog = await getCatalogById(id)
    if (!catalog) {
      return NextResponse.json({ success: false, error: '产品目录不存在' }, { status: 404 })
    }

    const nextVersion = catalog.currentVersion + 1
    const result = await generateCatalogPdfBuffer(catalog, {
      quality: options.quality,
      watermark: false,
    })

    const baseFilename = `${sanitizeCatalogFilename(catalog.slug || catalog.title, 'catalog')}-v${nextVersion}.pdf`
    const uploaded = await uploadGeneratedCatalogPdf({
      slug: catalog.slug,
      version: nextVersion,
      filename: baseFilename,
      bytes: result.pdfBuffer,
      updateLatest: options.updateLatest,
    })

    const createdFile = await prisma.$transaction(async (tx) => {
      await tx.productCatalogFile.updateMany({
        where: { catalogId: catalog.id, isLatest: true },
        data: { isLatest: false },
      })

      await tx.productCatalog.update({
        where: { id: catalog.id },
        data: {
          currentVersion: nextVersion,
          status: 'PUBLISHED',
        },
      })

      return tx.productCatalogFile.create({
        data: {
          catalogId: catalog.id,
          source: 'GENERATED',
          version: nextVersion,
          qualityPreset: options.quality,
          filename: baseFilename,
          objectKey: uploaded.objectKey,
          publicUrl: uploaded.publicUrl,
          sizeBytes: uploaded.sizeBytes,
          pageCount: result.pageCount,
          sha256: uploaded.sha256,
          isLatest: true,
          notes: options.notes || null,
          createdBy: actor.id || actor.email || 'admin',
        },
      })
    })

    return NextResponse.json({
      success: true,
      data: {
        file: serializeCatalogFile(createdFile),
        latestPublicUrl: uploaded.latestPublicUrl,
        version: nextVersion,
        pageCount: result.pageCount,
        imageCount: result.imageCount,
      },
    })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '发布上传到 R2 失败' },
      { status: 500 },
    )
  }
}
