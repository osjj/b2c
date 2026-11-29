import { NextResponse } from 'next/server'
import { unstable_rethrow } from 'next/navigation'
import { ZodError, z } from 'zod'

import { requireAdmin } from '@/lib/auth-utils'
import {
  DEFAULT_CATALOG_AI_IMAGE_MODEL,
  generateCatalogAiEditedImages,
} from '@/lib/catalog-pdf/ai-image-edit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 180

const aiEditImageSchema = z.object({
  prompt: z.string().trim().min(1, '请输入图片编辑提示词').max(4000),
  productName: z.string().trim().max(240).optional(),
  aspectRatio: z.enum(['1:1', '4:3', '3:4', '16:9', '9:16', 'auto']).default('1:1'),
  count: z.number().int().min(1).max(2).default(1),
  model: z.string().trim().min(1).max(100).default(DEFAULT_CATALOG_AI_IMAGE_MODEL),
  referenceImages: z
    .array(
      z.object({
        url: z.string().trim().max(2000),
        privateQuotationKey: z.string().trim().max(500).optional(),
      }),
    )
    .max(4)
    .default([]),
})

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await requireAdmin()
    const rawBody = await request.json()
    const input = aiEditImageSchema.parse(rawBody)

    const result = await generateCatalogAiEditedImages(input)
    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || '请求参数无效' },
        { status: 400 },
      )
    }
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'AI 图片生成失败' },
      { status: 500 },
    )
  }
}
