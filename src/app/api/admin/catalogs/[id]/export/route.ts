import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import { generateCatalogPdfBuffer } from '@/lib/catalog-pdf/playwright-pdf'
import { getCatalogById } from '@/lib/catalog-pdf/repository'
import { sanitizeCatalogFilename } from '@/lib/catalog-pdf/storage'
import { catalogQualityPresetSchema } from '@/lib/catalog-pdf/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const exportSchema = z.object({
  quality: catalogQualityPresetSchema.default('standard'),
  watermark: z.boolean().default(false),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireAdmin()
    const id = z.string().cuid().parse((await params).id)
    const rawBody = await request.json().catch(() => ({}))
    const options = exportSchema.parse(rawBody)

    const catalog = await getCatalogById(id)
    if (!catalog) {
      return NextResponse.json({ success: false, error: '产品目录不存在' }, { status: 404 })
    }

    const result = await generateCatalogPdfBuffer(catalog, options)
    const filename = `${sanitizeCatalogFilename(catalog.slug || catalog.title, 'catalog')}-${options.quality}.pdf`

    return new NextResponse(new Uint8Array(result.pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'X-Catalog-Pages': String(result.pageCount),
        'X-Catalog-Images': String(result.imageCount),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'PDF 导出失败' },
      { status: 500 },
    )
  }
}
