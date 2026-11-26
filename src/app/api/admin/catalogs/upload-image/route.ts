import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'

import { requireAdmin } from '@/lib/auth-utils'
import {
  MAX_UPLOAD_INPUT_BYTES,
  optimizeCatalogUploadImage,
} from '@/lib/catalog-pdf/image-pipeline'
import { uploadCatalogAssetImage } from '@/lib/catalog-pdf/storage'

export const runtime = 'nodejs'

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin()
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: '请选择要上传的图片' }, { status: 400 })
    }
    if (!file.size || file.size > MAX_UPLOAD_INPUT_BYTES) {
      return NextResponse.json(
        { success: false, error: '图片大小不能超过 12 MB' },
        { status: 413 },
      )
    }

    const optimized = await optimizeCatalogUploadImage({
      bytes: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    })

    const uploaded = await uploadCatalogAssetImage({
      bytes: optimized.bytes,
      contentType: optimized.contentType,
      sha256: optimized.sha256,
    })

    return NextResponse.json({
      success: true,
      data: {
        url: uploaded.publicUrl,
        objectKey: uploaded.objectKey,
        sha256: optimized.sha256,
        sizeBytes: optimized.sizeBytes,
        width: optimized.width,
        height: optimized.height,
        contentType: optimized.contentType,
      },
    })
  } catch (error) {
    unstable_rethrow(error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '图片上传失败' },
      { status: 400 },
    )
  }
}
